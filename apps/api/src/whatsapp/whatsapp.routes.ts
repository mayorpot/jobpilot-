import { Router } from "express";
import { randomInt, createHash } from "node:crypto";
import { prisma } from "@jobpilot/db";
import {
  requireAuth,
  AuthenticatedRequest
} from "../auth/auth.middleware.js";

const router = Router();

const CODE_EXPIRY_MINUTES = 10;

function hashCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

// Generate a one-time account-linking code.
router.post(
  "/link-code",
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.userId!;

      const existing = await prisma.whatsAppConnection.findUnique({
        where: { userId }
      });

      const activeCode = await prisma.whatsAppLinkCode.findUnique({
        where: { userId }
      });

      if (activeCode && activeCode.expiresAt > new Date()) {
        const secondsRemaining = Math.ceil(
          (60_000 - (Date.now() - activeCode.createdAt.getTime())) / 1000
        );

        if (secondsRemaining > 0) {
          return res.status(429).json({
            error: `Please wait ${secondsRemaining} seconds before requesting another code.`
          });
        }
      }

      if (existing?.phoneNumberVerifiedAt) {
        return res.status(409).json({
          error: "A WhatsApp number is already linked."
        });
      }

      const code = String(randomInt(10000000, 100000000));
      const expiresAt = new Date(Date.now() + CODE_EXPIRY_MINUTES * 60_000);

      await prisma.$transaction([
        prisma.whatsAppLinkCode.deleteMany({ where: { userId } }),
        prisma.whatsAppLinkCode.create({
          data: {
            userId,
            codeHash: hashCode(code),
            expiresAt
          }
        })
      ]);

      return res.status(201).json({
        code,
        expiresAt,
        expiresInMinutes: CODE_EXPIRY_MINUTES
      });
    } catch (error) {
      console.error("WhatsApp link-code error:", error);
      return res.status(500).json({
        error: "Unable to generate linking code."
      });
    }
  }
);

// Get WhatsApp connection and notification preferences.
router.get(
  "/connection",
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const connection = await prisma.whatsAppConnection.findUnique({
        where: { userId: req.userId! },
        select: {
          phoneNumber: true,
          phoneNumberVerifiedAt: true,
          consentAt: true,
          optedOutAt: true,
          notificationsEnabled: true,
          jobAlertsEnabled: true,
          applicationUpdatesEnabled: true,
          interviewRemindersEnabled: true
        }
      });

      return res.json({
        connected: Boolean(connection?.phoneNumberVerifiedAt),
        connection
      });
    } catch (error) {
      console.error("WhatsApp status error:", error);
      return res.status(500).json({
        error: "Unable to retrieve WhatsApp connection."
      });
    }
  }
);

// Update notification categories after explicit WhatsApp consent.
router.patch(
  "/preferences",
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const {
        jobAlertsEnabled,
        applicationUpdatesEnabled,
        interviewRemindersEnabled
      } = req.body ?? {};

      const values = [
        jobAlertsEnabled,
        applicationUpdatesEnabled,
        interviewRemindersEnabled
      ];

      if (values.some(value => typeof value !== "boolean")) {
        return res.status(400).json({
          error: "All notification preferences must be boolean values."
        });
      }

      const connection = await prisma.whatsAppConnection.findUnique({
        where: { userId: req.userId! }
      });

      if (!connection?.phoneNumberVerifiedAt) {
        return res.status(400).json({
          error: "Link your WhatsApp number first."
        });
      }

      if (!connection.consentAt || connection.optedOutAt) {
        return res.status(403).json({
          error: "Send START to JobPilot on WhatsApp before enabling notifications."
        });
      }

      const enabled =
        jobAlertsEnabled ||
        applicationUpdatesEnabled ||
        interviewRemindersEnabled;

      const updated = await prisma.whatsAppConnection.update({
        where: { userId: req.userId! },
        data: {
          jobAlertsEnabled,
          applicationUpdatesEnabled,
          interviewRemindersEnabled,
          notificationsEnabled: enabled
        },
        select: {
          notificationsEnabled: true,
          jobAlertsEnabled: true,
          applicationUpdatesEnabled: true,
          interviewRemindersEnabled: true
        }
      });

      return res.json({ preferences: updated });
    } catch (error) {
      console.error("WhatsApp preferences error:", error);
      return res.status(500).json({
        error: "Unable to update WhatsApp preferences."
      });
    }
  }
);

// Disconnect the authenticated user's WhatsApp number.
router.delete(
  "/connection",
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      await prisma.$transaction([
        prisma.whatsAppLinkCode.deleteMany({
          where: { userId: req.userId! }
        }),
        prisma.whatsAppConnection.deleteMany({
          where: { userId: req.userId! }
        })
      ]);

      return res.json({
        message: "WhatsApp account disconnected."
      });
    } catch (error) {
      console.error("WhatsApp disconnect error:", error);
      return res.status(500).json({
        error: "Unable to disconnect WhatsApp."
      });
    }
  }
);

export default router;