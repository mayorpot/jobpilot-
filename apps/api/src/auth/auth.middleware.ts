
import {
  Request,
  Response,
  NextFunction
} from "express";

import jwt from "jsonwebtoken";

import { prisma } from "@jobpilot/db";

import {
  JWT_SECRET,
  SESSION_COOKIE_NAME
} from "./auth.config.js";

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

export interface AuthedRequest extends Request {
  userId: string;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];

  if (!token) {
    return res.status(401).json({
      error: "Authentication required"
    });
  }

  try {
    const payload = jwt.verify(
      token,
      JWT_SECRET
    ) as jwt.JwtPayload;

    if (
      typeof payload.sub !== "string" ||
      typeof payload.tokenVersion !== "number"
    ) {
      return res.status(401).json({
        error: "Invalid session"
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        tokenVersion: true
      }
    });

    if (!user || user.tokenVersion !== payload.tokenVersion) {
      return res.status(401).json({
        error: "Session expired. Please sign in again."
      });
    }

    req.userId = user.id;

    return next();
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError
    ) {
      return res.status(401).json({
        error: "Invalid or expired session"
      });
    }

    console.error("Authentication middleware error:", error);

    return res.status(500).json({
      error: "Unable to verify authentication"
    });
  }
}
