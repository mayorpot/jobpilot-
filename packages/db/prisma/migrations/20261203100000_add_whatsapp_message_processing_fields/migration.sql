-- Add processing state to WhatsApp inbound messages.
ALTER TABLE "WhatsAppInboundMessage"
ADD COLUMN "processedAt" TIMESTAMP(3),
ADD COLUMN "processingAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "processingError" TEXT,
ADD COLUMN "processingStartedAt" TIMESTAMP(3);

-- Index messages by processing state for retry and recovery.
CREATE INDEX "WhatsAppInboundMessage_processedAt_processingStartedAt_idx"
ON "WhatsAppInboundMessage"("processedAt", "processingStartedAt");
