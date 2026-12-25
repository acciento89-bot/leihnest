ALTER TABLE "ConsumerRightsRequest" ADD COLUMN "verifiedContractReference" TEXT, ADD COLUMN "actualTerminationDate" TEXT, ADD COLUMN "resolutionReceipt" TEXT;
CREATE TABLE "ConsumerMailDelivery" (
 "id" TEXT PRIMARY KEY, "reference" TEXT NOT NULL, "kind" TEXT NOT NULL, "recipient" TEXT, "locale" TEXT NOT NULL,
 "subject" TEXT NOT NULL, "body" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "sentAt" TIMESTAMP(3), "attempts" INTEGER NOT NULL DEFAULT 0, "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "leaseToken" TEXT, "leaseUntil" TIMESTAMP(3)
);
CREATE INDEX "ConsumerMailDelivery_sentAt_nextAttemptAt_idx" ON "ConsumerMailDelivery"("sentAt","nextAttemptAt");
CREATE INDEX "ConsumerMailDelivery_reference_idx" ON "ConsumerMailDelivery"("reference");
CREATE TABLE "CheckoutConsent" (
 "id" TEXT PRIMARY KEY, "groupId" TEXT NOT NULL, "userId" TEXT NOT NULL, "email" TEXT NOT NULL, "locale" TEXT NOT NULL,
 "interval" TEXT NOT NULL, "termsVersion" TEXT NOT NULL, "snapshot" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "stripeSessionId" TEXT UNIQUE, "stripeSubscriptionId" TEXT, "confirmedAt" TIMESTAMP(3), "confirmedPriceMinor" INTEGER, "currency" TEXT, "confirmation" TEXT
);
CREATE INDEX "CheckoutConsent_groupId_createdAt_idx" ON "CheckoutConsent"("groupId","createdAt");
-- Preserve durable customer confirmations from the earlier local-only review schema.
INSERT INTO "ConsumerMailDelivery" (id,reference,kind,recipient,locale,subject,body,"createdAt","sentAt",attempts)
 SELECT id||':receipt',id,'receipt',email,locale,CASE WHEN locale='de' THEN 'LeihNest – Eingangsbestätigung' ELSE 'LeihNest – acknowledgement of receipt' END,
 receipt,"createdAt","emailSentAt","emailAttempts" FROM "ConsumerRightsRequest";
INSERT INTO "ConsumerMailDelivery" (id,reference,kind,locale,subject,body,"createdAt")
 SELECT id||':operator',id,'operator','de','LeihNest – Vorgangsreferenz',id,"createdAt" FROM "ConsumerRightsRequest" WHERE "processedAt" IS NULL;
