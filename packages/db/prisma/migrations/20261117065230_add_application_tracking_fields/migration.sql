-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ApplicationStatus" ADD VALUE 'SAVED';
ALTER TYPE "ApplicationStatus" ADD VALUE 'ASSESSMENT';
ALTER TYPE "ApplicationStatus" ADD VALUE 'INTERVIEWING';
ALTER TYPE "ApplicationStatus" ADD VALUE 'OFFER';

-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "followUpAt" TIMESTAMP(3),
ADD COLUMN     "notes" TEXT,
ALTER COLUMN "status" SET DEFAULT 'SAVED';

-- CreateIndex
CREATE INDEX "Application_userId_followUpAt_idx" ON "Application"("userId", "followUpAt");
