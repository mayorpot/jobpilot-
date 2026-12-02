import { Router, type Response } from "express";
import { z } from "zod";
import { prisma } from "@jobpilot/db";

import {
  requireAuth,
  type AuthenticatedRequest,
} from "../auth/auth.middleware.js";

const router = Router();

router.use(requireAuth);

const applicationStatuses = [
  "SAVED",
  "DRAFT",
  "READY",
  "PENDING_APPROVAL",
  "APPROVED",
  "SUBMITTED",
  "ASSESSMENT",
  "INTERVIEWING",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
] as const;

const statusSchema = z.enum(applicationStatuses);

const applicationInclude = {
  job: {
    include: {
      company: {
        select: {
          name: true,
          website: true,
        },
      },
      source: {
        select: {
          name: true,
          type: true,
        },
      },
    },
  },
  resume: {
    select: {
      id: true,
      fileName: true,
      isPrimary: true,
    },
  },
} as const;

function getUserId(
  req: AuthenticatedRequest,
  res: Response
): string | null {
  if (!req.userId) {
    res.status(401).json({
      error: "Authentication required",
    });

    return null;
  }

  return req.userId;
}

function getApplicationId(
  req: AuthenticatedRequest,
  res: Response
): string | null {
  const rawId = req.params.id;
  const applicationId = Array.isArray(rawId) ? rawId[0] : rawId;

  if (!applicationId) {
    res.status(400).json({
      error: "Application ID is required",
    });

    return null;
  }

  return applicationId;
}

// GET /applications
// List only the authenticated user's applications.
// Closed and expired vacancies remain visible.
router.get("/", async (req: AuthenticatedRequest, res) => {
  const userId = getUserId(req, res);

  if (!userId) return;

  const querySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(25),
    status: statusSchema.optional(),
  });

  const parsedQuery = querySchema.safeParse({
    page: req.query.page,
    limit: req.query.limit,
    status: req.query.status,
  });

  if (!parsedQuery.success) {
    return res.status(400).json({
      error: "Invalid pagination or status parameters",
    });
  }

  const { page, limit, status } = parsedQuery.data;

  const where = {
    userId,
    ...(status ? { status } : {}),
  };

  try {
    const [total, applications] = await prisma.$transaction([
      prisma.application.count({ where }),

      prisma.application.findMany({
        where,
        include: applicationInclude,
        orderBy: {
          updatedAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return res.json({
      data: applications,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("[applications-api] Listing failed:", error);

    return res.status(500).json({
      error: "Unable to retrieve applications",
    });
  }
});

// POST /applications
// Save an active job to the authenticated user's tracker.
router.post("/", async (req: AuthenticatedRequest, res) => {
  const userId = getUserId(req, res);

  if (!userId) return;

  const bodySchema = z.object({
    jobId: z.string().min(1).max(100),
  });

  const parsedBody = bodySchema.safeParse(req.body);

  if (!parsedBody.success) {
    return res.status(400).json({
      error: "A valid job ID is required",
    });
  }

  const { jobId } = parsedBody.data;

  try {
    const job = await prisma.job.findFirst({
      where: {
        id: jobId,
        status: "ACTIVE",
      },
      select: {
        id: true,
      },
    });

    if (!job) {
      return res.status(404).json({
        error: "Active job not found",
      });
    }

    const existing = await prisma.application.findUnique({
      where: {
        userId_jobId: {
          userId,
          jobId,
        },
      },
      include: applicationInclude,
    });

    if (existing) {
      return res.status(200).json({
        data: existing,
        message: "This job is already in your application tracker",
      });
    }

    const application = await prisma.application.create({
      data: {
        userId,
        jobId,
        status: "SAVED",
      },
      include: applicationInclude,
    });

    return res.status(201).json({
      data: application,
      message: "Job saved to your application tracker",
    });
  } catch (error) {
    // Handle simultaneous duplicate requests safely.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      const existing = await prisma.application.findUnique({
        where: {
          userId_jobId: {
            userId,
            jobId,
          },
        },
        include: applicationInclude,
      });

      if (existing) {
        return res.status(200).json({
          data: existing,
          message: "This job is already in your application tracker",
        });
      }
    }

    console.error("[applications-api] Creation failed:", error);

    return res.status(500).json({
      error: "Unable to save job to application tracker",
    });
  }
});

// GET /applications/:id
// Retrieve one application belonging to the authenticated user.
router.get("/:id", async (req: AuthenticatedRequest, res) => {
  const userId = getUserId(req, res);

  if (!userId) return;

  const applicationId = getApplicationId(req, res);

  if (!applicationId) return;

  try {
    const application = await prisma.application.findFirst({
      where: {
        id: applicationId,
        userId,
      },
      include: applicationInclude,
    });

    if (!application) {
      return res.status(404).json({
        error: "Application not found",
      });
    }

    return res.json({
      data: application,
    });
  } catch (error) {
    console.error("[applications-api] Retrieval failed:", error);

    return res.status(500).json({
      error: "Unable to retrieve application",
    });
  }
});

// PATCH /applications/:id
// Update an application owned by the authenticated user.
router.patch("/:id", async (req: AuthenticatedRequest, res) => {
  const userId = getUserId(req, res);

  if (!userId) return;

  const applicationId = getApplicationId(req, res);

  if (!applicationId) return;

  const bodySchema = z
    .object({
      status: statusSchema.optional(),
      notes: z.string().max(5000).nullable().optional(),
      followUpAt: z.iso.datetime().nullable().optional(),
      resumeId: z.string().min(1).nullable().optional(),
      coverLetter: z.string().max(30000).nullable().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided",
    });

  const parsedBody = bodySchema.safeParse(req.body);

  if (!parsedBody.success) {
    return res.status(400).json({
      error: "Invalid application update",
      details: parsedBody.error.flatten(),
    });
  }

  const update = parsedBody.data;

  try {
    const existing = await prisma.application.findFirst({
      where: {
        id: applicationId,
        userId,
      },
      select: {
        id: true,
        submittedAt: true,
      },
    });

    if (!existing) {
      return res.status(404).json({
        error: "Application not found",
      });
    }

    if (update.resumeId) {
      const resume = await prisma.resume.findFirst({
        where: {
          id: update.resumeId,
          userId,
        },
        select: {
          id: true,
        },
      });

      if (!resume) {
        return res.status(400).json({
          error: "The selected resume does not belong to your account",
        });
      }
    }

    const {
      followUpAt,
      resumeId,
      ...otherUpdate
    } = update;

    const data = {
      ...otherUpdate,

      ...(resumeId !== undefined
        ? {
            resume: resumeId
              ? { connect: { id: resumeId } }
              : { disconnect: true },
          }
        : {}),

      ...(followUpAt !== undefined
        ? {
            followUpAt: followUpAt
              ? new Date(followUpAt)
              : null,
          }
        : {}),

      ...(update.status === "SUBMITTED" && !existing.submittedAt
        ? {
            submittedAt: new Date(),
          }
        : {}),
    };

    const application = await prisma.application.update({
      where: {
        id: applicationId,
      },
      data,
      include: applicationInclude,
    });

    return res.json({
      data: application,
      message: "Application updated successfully",
    });
  } catch (error) {
    console.error("[applications-api] Update failed:", error);

    return res.status(500).json({
      error: "Unable to update application",
    });
  }
});

// DELETE /applications/:id
// Delete only the user's tracker record, never the underlying job.
router.delete("/:id", async (req: AuthenticatedRequest, res) => {
  const userId = getUserId(req, res);

  if (!userId) return;

  const applicationId = getApplicationId(req, res);

  if (!applicationId) return;

  try {
    const result = await prisma.application.deleteMany({
      where: {
        id: applicationId,
        userId,
      },
    });

    if (result.count === 0) {
      return res.status(404).json({
        error: "Application not found",
      });
    }

    return res.json({
      message: "Application removed from your tracker",
    });
  } catch (error) {
    console.error("[applications-api] Deletion failed:", error);

    return res.status(500).json({
      error: "Unable to remove application",
    });
  }
});

export default router;