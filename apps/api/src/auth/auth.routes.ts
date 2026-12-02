
import { Router } from "express";
import {
  requireAuth,
  AuthenticatedRequest
} from "./auth.middleware.js";
import { prisma } from "@jobpilot/db";

import {
  loginUser,
  registerUser,
  requestPasswordReset,
  resetPassword
} from "./auth.service.js";

import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS
} from "./auth.config.js";

import {
  forgotPasswordLimiter,
  resetPasswordLimiter
} from "../middleware/auth-rate-limit.js";

const router = Router();

// ---------------------------------------------------------------------------
// REGISTER
// ---------------------------------------------------------------------------

router.post("/register", async (req, res) => {
  try {
    const {
      email,
      password,
      firstName,
      lastName
    } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        error: "Email and password are required"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        error: "Password must be at least 8 characters"
      });
    }

    const user = await registerUser(
      email,
      password,
      firstName,
      lastName
    );

    return res.status(201).json({ user });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "EMAIL_ALREADY_EXISTS"
    ) {
      return res.status(409).json({
        error: "An account with this email already exists"
      });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      error: "Unable to create account"
    });
  }
});

// ---------------------------------------------------------------------------
// LOGIN
// ---------------------------------------------------------------------------

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        error: "Email and password are required"
      });
    }

    const result = await loginUser(email, password);

    res.cookie(SESSION_COOKIE_NAME, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite:
        process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: SESSION_DURATION_MS
    });

    return res.status(200).json({
      user: result.user
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "INVALID_CREDENTIALS"
    ) {
      return res.status(401).json({
        error: "Invalid email or password"
      });
    }

    console.error("Login error:", error);

    return res.status(500).json({
      error: "Unable to login"
    });
  }
});

// ---------------------------------------------------------------------------
// REQUEST PASSWORD RESET
// POST /auth/forgot-password
// ---------------------------------------------------------------------------

router.post("/forgot-password", forgotPasswordLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      email.length > 254
    ) {
      return res.status(400).json({
        error: "A valid email address is required"
      });
    }

    await requestPasswordReset(email);

    // Deliberately identical for registered and unregistered addresses.
    return res.status(200).json({
      message:
        "If an account exists for this email, password reset instructions will be sent."
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (
        error.message === "EMAIL_DELIVERY_NOT_CONFIGURED" ||
        error.message === "EMAIL_DELIVERY_FAILED"
      )
    ) {
      console.error("Password reset email delivery error:", error.message);

      return res.status(503).json({
        error: "Password reset is temporarily unavailable. Please try again later."
      });
    }

    console.error("Forgot-password error:", error);

    return res.status(500).json({
      error: "Unable to process password reset request"
    });
  }
});

// ---------------------------------------------------------------------------
// RESET PASSWORD
// POST /auth/reset-password
// ---------------------------------------------------------------------------

router.post("/reset-password", resetPasswordLimiter, async (req, res) => {
  try {
    const { token, password } = req.body;

    if (
      typeof token !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        error: "Reset token and new password are required"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        error: "Password must be at least 8 characters"
      });
    }

    if (password.length > 128) {
      return res.status(400).json({
        error: "Password must not exceed 128 characters"
      });
    }

    await resetPassword(token, password);

    // The reset service increments tokenVersion, invalidating
    // existing sessions. The user must sign in again.
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite:
        process.env.NODE_ENV === "production" ? "none" : "lax"
    });

    return res.status(200).json({
      message: "Password reset successfully. Please sign in again."
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "INVALID_OR_EXPIRED_RESET_TOKEN"
    ) {
      return res.status(400).json({
        error: "This password reset link is invalid or has expired."
      });
    }

    console.error("Password reset error:", error);

    return res.status(500).json({
      error: "Unable to reset password"
    });
  }
});

// ---------------------------------------------------------------------------
// CURRENT USER
// ---------------------------------------------------------------------------

router.get(
  "/me",
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.userId! },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true
      }
    });

    if (!user) {
      return res.status(401).json({
        error: "User account not found"
      });
    }

    return res.json({ user });
  }
);

// ---------------------------------------------------------------------------
// LOGOUT
// ---------------------------------------------------------------------------

router.post("/logout", (_req, res) => {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite:
      process.env.NODE_ENV === "production" ? "none" : "lax"
  });

  return res.status(200).json({
    message: "Logged out successfully"
  });
});

export default router;
