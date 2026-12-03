
import { Router, Request, Response } from "express";
import {
  createHmac,
  timingSafeEqual,
  createHash
} from "node:crypto";
import { prisma } from "@jobpilot/db";
import { getWhatsAppConfig } from "./whatsapp.config.js";
import { sendWhatsAppText } from "./whatsapp.service.js";

const router = Router();

const MAX_LINK_ATTEMPTS = 5;
const LINK_ATTEMPT_WINDOW_MINUTES = 15;
const MAX_PROCESSING_ATTEMPTS = 5;
const PROCESSING_STALE_MINUTES = 5;

function hashCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

function verifyMetaSignature(
  rawBody: Buffer,
  signature: string | undefined,
  appSecret: string
): boolean {
  if (!signature || !signature.startsWith("sha256=")) {
    return false;
  }

  const suppliedSignature = signature.slice(7);

  if (!/^[a-f0-9]{64}$/i.test(suppliedSignature)) {
    return false;
  }

  const expectedSignature = createHmac("sha256", appSecret)
    .update(rawBody)
    .digest("hex");

  const supplied = Buffer.from(suppliedSignature, "hex");
  const expected = Buffer.from(expectedSignature, "hex");

  return (
    supplied.length === expected.length &&
    timingSafeEqual(supplied, expected)
  );
}

async function replyToWhatsApp(phone: string, message: string) {
  try {
    await sendWhatsAppText(phone, message);
  } catch (error) {
    console.error("WhatsApp reply delivery failed:", error);
  }
}

async function processIncomingMessage(
  phone: string,
  rawText: string
) {
  const text = rawText.trim();
  const command = text.toUpperCase();

  // LINK <8-digit-code>
  const linkMatch = text.match(/^LINK\s+(\d{8})$/i);

  if (linkMatch) {
    // Count recent LINK attempts from this WhatsApp number.
    // The current inbound message has already been stored.
    const since = new Date(
      Date.now() - LINK_ATTEMPT_WINDOW_MINUTES * 60_000
    );

    const recentAttempts =
      await prisma.whatsAppInboundMessage.count({
        where: {
          fromPhone: phone,
          createdAt: { gte: since },
          messageText: {
            startsWith: "LINK ",
            mode: "insensitive"
          }
        }
      });

    if (recentAttempts > MAX_LINK_ATTEMPTS) {
      await replyToWhatsApp(
        phone,
        "Too many linking attempts. Please wait 15 minutes before trying again."
      );
      return;
    }

    const codeHash = hashCode(linkMatch[1]);

    try {
      await prisma.$transaction(async (tx) => {
        const linkCode = await tx.whatsAppLinkCode.findUnique({
          where: { codeHash }
        });

        if (!linkCode || linkCode.expiresAt <= new Date()) {
          throw new Error("INVALID_OR_EXPIRED_LINK_CODE");
        }

        const existingConnection =
          await tx.whatsAppConnection.findUnique({
            where: { userId: linkCode.userId }
          });

        if (existingConnection?.phoneNumberVerifiedAt) {
          throw new Error("ACCOUNT_ALREADY_LINKED");
        }

        await tx.whatsAppConnection.upsert({
          where: { userId: linkCode.userId },
          create: {
            userId: linkCode.userId,
            phoneNumber: phone,
            phoneNumberVerifiedAt: new Date(),
            consentAt: null,
            optedOutAt: null,
            notificationsEnabled: false,
            jobAlertsEnabled: false,
            applicationUpdatesEnabled: false,
            interviewRemindersEnabled: false
          },
          update: {
            phoneNumber: phone,
            phoneNumberVerifiedAt: new Date(),
            consentAt: null,
            optedOutAt: null,
            notificationsEnabled: false,
            jobAlertsEnabled: false,
            applicationUpdatesEnabled: false,
            interviewRemindersEnabled: false
          }
        });

        await tx.whatsAppLinkCode.delete({
          where: { userId: linkCode.userId }
        });
      });

      await replyToWhatsApp(
        phone,
        "Your WhatsApp number is now linked to JobPilot successfully. Notifications are still OFF. Reply START to give consent, then enable the notification types in your JobPilot Settings."
      );
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "INVALID_OR_EXPIRED_LINK_CODE") {
          await replyToWhatsApp(
            phone,
            "That linking code is invalid or has expired. Generate a new code from JobPilot Settings and try again."
          );
          return;
        }

        if (error.message === "ACCOUNT_ALREADY_LINKED") {
          await replyToWhatsApp(
            phone,
            "Your JobPilot account already has a verified WhatsApp number. Disconnect it from JobPilot Settings before linking another number."
          );
          return;
        }
      }

      if (isUniqueConstraintError(error)) {
        await replyToWhatsApp(
          phone,
          "This WhatsApp number is already linked to another JobPilot account."
        );
        return;
      }

      throw error;
    }

    return;
  }

  // START — explicit consent to receive notifications.
  if (command === "START") {
    const connection = await prisma.whatsAppConnection.findUnique({
      where: { phoneNumber: phone }
    });

    if (!connection?.phoneNumberVerifiedAt) {
      await replyToWhatsApp(
        phone,
        "Your number is not linked yet. Sign in to JobPilot, open Settings, generate a linking code and send LINK followed by the code to this number."
      );
      return;
    }

    await prisma.whatsAppConnection.update({
      where: { userId: connection.userId },
      data: {
        consentAt: new Date(),
        optedOutAt: null,
        notificationsEnabled: false
      }
    });

    await replyToWhatsApp(
      phone,
      "Thank you. Your consent to receive JobPilot WhatsApp notifications has been recorded. Choose job alerts, application updates or interview reminders in JobPilot Settings. Reply STOP at any time to opt out."
    );

    return;
  }

  // STOP — immediately disable every notification category.
  if (command === "STOP" || command === "UNSUBSCRIBE") {
    const connection = await prisma.whatsAppConnection.findUnique({
      where: { phoneNumber: phone }
    });

    if (connection) {
      await prisma.whatsAppConnection.update({
        where: { userId: connection.userId },
        data: {
          notificationsEnabled: false,
          jobAlertsEnabled: false,
          applicationUpdatesEnabled: false,
          interviewRemindersEnabled: false,
          optedOutAt: new Date()
        }
      });
    }

    await replyToWhatsApp(
      phone,
      "You have been opted out of JobPilot WhatsApp notifications. No further notification messages will be sent. You can reconnect or manage your preferences from JobPilot Settings."
    );

    return;
  }

  if (command === "HELP") {
    await replyToWhatsApp(
      phone,
      "JobPilot WhatsApp Help\n\nLINK 12345678 — link your account using the code from JobPilot Settings.\nSTART — give consent for notifications.\nSTOP — opt out of notifications.\nHELP — show these instructions.\n\nManage notification categories in your JobPilot dashboard."
    );
    return;
  }

  await replyToWhatsApp(
    phone,
    "Welcome to JobPilot. Available commands:\n\nLINK 12345678 — link your account\nSTART — give notification consent\nSTOP — opt out\nHELP — get assistance\n\nYou can manage your preferences in JobPilot Settings."
  );
}

async function processStoredMessage(messageId: string) {
  const staleBefore = new Date(
    Date.now() - PROCESSING_STALE_MINUTES * 60_000
  );

  // Claim the message. A recent claim belongs to another active request.
  const claim = await prisma.whatsAppInboundMessage.updateMany({
    where: {
      id: messageId,
      processedAt: null,
      processingAttempts: { lt: MAX_PROCESSING_ATTEMPTS },
      OR: [
        { processingStartedAt: null },
        { processingStartedAt: { lt: staleBefore } }
      ]
    },
    data: {
      processingStartedAt: new Date(),
      processingAttempts: { increment: 1 },
      processingError: null
    }
  });

  if (claim.count === 0) {
    return;
  }

  try {
    const message = await prisma.whatsAppInboundMessage.findUnique({
      where: { id: messageId }
    });

    if (!message) {
      throw new Error("Inbound WhatsApp message not found.");
    }

    if (message.messageText) {
      await processIncomingMessage(
        message.fromPhone,
        message.messageText
      );
    }

    await prisma.whatsAppInboundMessage.update({
      where: { id: messageId },
      data: {
        processedAt: new Date(),
        processingStartedAt: null,
        processingError: null
      }
    });
  } catch (error) {
    await prisma.whatsAppInboundMessage.update({
      where: { id: messageId },
      data: {
        processingStartedAt: null,
        processingError:
          error instanceof Error
            ? error.message.slice(0, 2000)
            : "Unknown processing error"
      }
    });

    throw error;
  }
}

// Retry interrupted messages opportunistically whenever Meta sends
// another webhook event. No separate queue service is required.
async function recoverPendingMessages() {
  const staleBefore = new Date(
    Date.now() - PROCESSING_STALE_MINUTES * 60_000
  );

  const pending = await prisma.whatsAppInboundMessage.findMany({
    where: {
      processedAt: null,
      processingAttempts: { lt: MAX_PROCESSING_ATTEMPTS },
      OR: [
        { processingStartedAt: null },
        { processingStartedAt: { lt: staleBefore } }
      ]
    },
    orderBy: { createdAt: "asc" },
    take: 10,
    select: { id: true }
  });

  for (const message of pending) {
    try {
      await processStoredMessage(message.id);
    } catch (error) {
      console.error(
        "WhatsApp pending message recovery failed:",
        message.id,
        error
      );
    }
  }
}

// Meta webhook verification.
router.get("/", (req: Request, res: Response) => {
  try {
    const config = getWhatsAppConfig();
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (
      mode === "subscribe" &&
      token === config.verifyToken &&
      typeof challenge === "string"
    ) {
      return res.status(200).send(challenge);
    }

    return res.sendStatus(403);
  } catch (error) {
    console.error("WhatsApp verification configuration error:", error);
    return res.sendStatus(503);
  }
});

// Receive Meta webhook events.
router.post("/", async (req: Request, res: Response) => {
  try {
    const config = getWhatsAppConfig();

    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).json({
        error: "Expected raw webhook body"
      });
    }

    if (
      !verifyMetaSignature(
        req.body,
        req.header("x-hub-signature-256"),
        config.appSecret
      )
    ) {
      return res.status(401).json({
        error: "Invalid webhook signature"
      });
    }

    const payload = JSON.parse(req.body.toString("utf8"));

    if (payload.object !== "whatsapp_business_account") {
      return res.sendStatus(404);
    }

    await recoverPendingMessages();

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value;

        for (const message of value?.messages ?? []) {
          const providerMessageId = message.id;
          const fromPhone = message.from;

          if (
            typeof providerMessageId !== "string" ||
            typeof fromPhone !== "string"
          ) {
            continue;
          }

          let storedMessage = await prisma.whatsAppInboundMessage.findUnique({
            where: { providerMessageId },
            select: { id: true }
          });

          if (!storedMessage) {
            try {
              const created = await prisma.whatsAppInboundMessage.create({
                data: {
                  providerMessageId,
                  fromPhone,
                  messageText:
                    message.type === "text"
                      ? message.text?.body ?? null
                      : null
                },
                select: { id: true }
              });

              storedMessage = created;
            } catch (error) {
              if (!isUniqueConstraintError(error)) {
                throw error;
              }

              // A concurrent Meta retry may have inserted it.
              storedMessage =
                await prisma.whatsAppInboundMessage.findUnique({
                  where: { providerMessageId },
                  select: { id: true }
                });
            }
          }

          if (!storedMessage) {
            throw new Error("Unable to retrieve stored WhatsApp message.");
          }

          console.log("WhatsApp inbound message received:", {
            fromPhone,
            messageType: message.type
          });

          await processStoredMessage(storedMessage.id);
        }
      }
    }

    return res.sendStatus(200);
  } catch (error) {
    console.error("WhatsApp webhook processing error:", error);
    return res.sendStatus(500);
  }
});

export default router;
