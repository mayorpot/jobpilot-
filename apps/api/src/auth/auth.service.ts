import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  createHash,
  randomBytes,
} from "node:crypto";

import { prisma } from "@jobpilot/db";

import { JWT_SECRET } from "./auth.config.js";

const RESET_TOKEN_EXPIRY_MS = 30 * 60 * 1000;
const RESET_REQUEST_COOLDOWN_MS = 60 * 1000;

function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function registerUser(
  email: string,
  password: string,
  firstName?: string,
  lastName?: string
) {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail }
  });

  if (existingUser) {
    throw new Error("EMAIL_ALREADY_EXISTS");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      passwordHash,
      firstName,
      lastName
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true
    }
  });

  return user;
}

export async function loginUser(
  email: string,
  password: string
) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail }
  });

  if (!user) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const passwordMatches = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const token = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion
    },
    JWT_SECRET,
    {
      expiresIn: "7d"
    }
  );

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName
    }
  };
}

export async function requestPasswordReset(email: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.EMAIL_FROM;
  const webUrl = process.env.WEB_URL;

  // Check configuration before looking up the account.
  // This avoids returning different responses for registered
  // and unregistered addresses when email delivery is unavailable.
  if (!apiKey || !emailFrom || !webUrl) {
    throw new Error("EMAIL_DELIVERY_NOT_CONFIGURED");
  }

  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, email: true }
  });

  // Do not reveal whether an account exists.
  if (!user) {
    return;
  }

  const recentToken = await prisma.passwordResetToken.findFirst({
    where: {
      userId: user.id,
      createdAt: {
        gt: new Date(Date.now() - RESET_REQUEST_COOLDOWN_MS)
      },
      usedAt: null,
      expiresAt: { gt: new Date() }
    },
    select: { id: true }
  });

  if (recentToken) {
    return;
  }

  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashResetToken(rawToken);

  const resetToken = await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + RESET_TOKEN_EXPIRY_MS)
    }
  });

  const resetUrl = new URL(
    "/reset-password",
    webUrl.endsWith("/") ? webUrl : `${webUrl}/`
  );

  resetUrl.searchParams.set("token", rawToken);

  const emailPayload = {
    from: emailFrom,
    to: [user.email],
    subject: "Reset your JobPilot password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; line-height: 1.6;">
        <h2>Reset your JobPilot password</h2>
        <p>We received a request to reset the password for your JobPilot account.</p>
        <p>
          <a
            href="${resetUrl.toString()}"
            style="display: inline-block; padding: 12px 20px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px;"
          >
            Reset password
          </a>
        </p>
        <p>This link expires in 30 minutes and can only be used once.</p>
        <p>If you did not request this, you can safely ignore this email.</p>
        <p>JobPilot Security Team</p>
      </div>
    `
  };

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(emailPayload)
    });

    if (!response.ok) {
      throw new Error("RESEND_REQUEST_FAILED");
    }
  } catch {
    await prisma.passwordResetToken.delete({
      where: { id: resetToken.id }
    }).catch((cleanupError) => {
      console.error("Failed to clean up an unsent password reset token.");
    });

    throw new Error("EMAIL_DELIVERY_FAILED");
  }
}

export async function resetPassword(
  rawToken: string,
  newPassword: string
) {
  if (!rawToken || rawToken.length !== 64) {
    throw new Error("INVALID_OR_EXPIRED_RESET_TOKEN");
  }

  const tokenHash = hashResetToken(rawToken);

  const resetRecord = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      usedAt: true
    }
  });

  if (
    !resetRecord ||
    resetRecord.usedAt ||
    resetRecord.expiresAt <= new Date()
  ) {
    throw new Error("INVALID_OR_EXPIRED_RESET_TOKEN");
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    const claimedToken = await tx.passwordResetToken.updateMany({
      where: {
        id: resetRecord.id,
        usedAt: null,
        expiresAt: { gt: now }
      },
      data: {
        usedAt: now
      }
    });

    // Only one request can successfully claim this token.
    if (claimedToken.count !== 1) {
      throw new Error("INVALID_OR_EXPIRED_RESET_TOKEN");
    }

    await tx.user.update({
      where: { id: resetRecord.userId },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 }
      }
    });

    // Invalidate any other outstanding reset links.
    await tx.passwordResetToken.deleteMany({
      where: {
        userId: resetRecord.userId,
        id: { not: resetRecord.id }
      }
    });
  });
}
