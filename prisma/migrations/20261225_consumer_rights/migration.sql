CREATE TABLE "ConsumerRightsRequest" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "inputHash" TEXT NOT NULL,
  "locale" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "contract" TEXT NOT NULL,
  "termination" TEXT,
  "desiredDate" TEXT,
  "reason" TEXT,
  "receipt" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "emailSentAt" TIMESTAMP(3),
  "emailAttempts" INTEGER NOT NULL DEFAULT 0,
  "nextAttemptAt" TIMESTAMP(3),
  "processedAt" TIMESTAMP(3),
  "operatorNote" TEXT
);
CREATE INDEX "ConsumerRightsRequest_processedAt_createdAt_idx" ON "ConsumerRightsRequest"("processedAt","createdAt");
CREATE INDEX "ConsumerRightsRequest_emailSentAt_nextAttemptAt_idx" ON "ConsumerRightsRequest"("emailSentAt","nextAttemptAt");
CREATE INDEX "ConsumerRightsRequest_email_createdAt_idx" ON "ConsumerRightsRequest"("email","createdAt");
