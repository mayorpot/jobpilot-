
import { Router, Request, Response } from "express";
import {
  createHmac,
  timingSafeEqual
} from "node:crypto";
import { prisma } from "@jobpilot/db";
import { getWhatsAppConfig } from "./whatsapp.config.js";

const router = Router();

/**
 * Meta webhook verification.
 * GET /webhooks/whatsapp
 */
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
    console.error("WhatsApp webhook configuration error:", error);
    return res.sendStatus(503);
  }
});

/**
 * Validate Meta's X-Hub-Signature-256 header.
 */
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

/**
 * Receive WhatsApp messages and delivery events.
 * POST /webhooks/whatsapp
 */
router.post("/", async (req: Request, res: Response) => {
  try {
    const config = getWhatsAppConfig();

    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).json({
        error: "Expected raw webhook body"
      });
    }

    const signature = req.header("x-hub-signature-256");

    if (!verifyMetaSignature(req.body, signature, config.appSecret)) {
      return res.status(401).json({
        error: "Invalid webhook signature"
      });
    }

    const payload = JSON.parse(req.body.toString("utf8"));

    if (payload.object !== "whatsapp_business_account") {
      return res.sendStatus(404);
    }

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value;

        for (const message of value?.messages ?? []) {
          const providerMessageId = message.id;
          const fromPhone = message.from;

          const messageText =
            message.type === "text"
              ? message.text?.body ?? null
              : null;

          if (
            typeof providerMessageId !== "string" ||
            typeof fromPhone !== "string"
          ) {
            continue;
          }

          try {
            await prisma.whatsAppInboundMessage.create({
              data: {
                providerMessageId,
                fromPhone,
                messageText
              }
            });
          } catch (error) {
            // Meta can retry webhook deliveries.
            // A previously stored message is not processed twice.
            if (
              typeof error === "object" &&
              error !== null &&
              "code" in error &&
              error.code === "P2002"
            ) {
              continue;
            }

            throw error;
          }

          console.log("WhatsApp inbound message received:", {
            fromPhone,
            messageType: message.type
          });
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
