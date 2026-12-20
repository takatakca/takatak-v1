-- R2F privacy-rights requests. Data remains in the TAKATAK master PostgreSQL database;
-- R2F communicates only through the signed integration API.
CREATE TYPE "R2FPrivacyAction" AS ENUM ('access', 'rectification', 'deletion', 'consent_withdrawal');
CREATE TYPE "R2FPrivacyRequestStatus" AS ENUM ('received', 'processing', 'fulfilled', 'rejected');

CREATE TABLE "r2f_privacy_challenges" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "clientId" UUID NOT NULL,
  "requestId" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "codeHash" TEXT NOT NULL,
  "language" TEXT NOT NULL DEFAULT 'fr',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "emailSentAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "r2f_privacy_challenges_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "r2f_privacy_challenges_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "r2f_privacy_challenges_attempts_check" CHECK ("attempts" >= 0 AND "attempts" <= 5),
  CONSTRAINT "r2f_privacy_challenges_language_check" CHECK ("language" IN ('fr', 'en', 'es'))
);
CREATE UNIQUE INDEX "r2f_privacy_challenges_requestId_key" ON "r2f_privacy_challenges"("requestId");
CREATE INDEX "r2f_privacy_challenges_clientId_email_createdAt_idx" ON "r2f_privacy_challenges"("clientId", "email", "createdAt");
CREATE INDEX "r2f_privacy_challenges_expiresAt_idx" ON "r2f_privacy_challenges"("expiresAt");

CREATE TABLE "r2f_privacy_requests" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "clientId" UUID NOT NULL,
  "requestId" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "action" "R2FPrivacyAction" NOT NULL,
  "status" "R2FPrivacyRequestStatus" NOT NULL DEFAULT 'received',
  "language" TEXT NOT NULL DEFAULT 'fr',
  "details" VARCHAR(4000),
  "verifiedAt" TIMESTAMP(3) NOT NULL,
  "resultCount" INTEGER,
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "r2f_privacy_requests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "r2f_privacy_requests_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "r2f_privacy_requests_language_check" CHECK ("language" IN ('fr', 'en', 'es'))
);
CREATE UNIQUE INDEX "r2f_privacy_requests_requestId_key" ON "r2f_privacy_requests"("requestId");
CREATE UNIQUE INDEX "r2f_privacy_requests_reference_key" ON "r2f_privacy_requests"("reference");
CREATE UNIQUE INDEX "r2f_privacy_requests_id_clientId_key" ON "r2f_privacy_requests"("id", "clientId");
CREATE INDEX "r2f_privacy_requests_clientId_email_createdAt_idx" ON "r2f_privacy_requests"("clientId", "email", "createdAt");
CREATE INDEX "r2f_privacy_requests_clientId_status_createdAt_idx" ON "r2f_privacy_requests"("clientId", "status", "createdAt");

CREATE TABLE "r2f_privacy_request_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "requestId" UUID NOT NULL,
  "clientId" UUID NOT NULL,
  "eventType" VARCHAR(80) NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "r2f_privacy_request_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "r2f_privacy_request_events_requestId_clientId_fkey" FOREIGN KEY ("requestId", "clientId") REFERENCES "r2f_privacy_requests"("id", "clientId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "r2f_privacy_request_events_clientId_requestId_createdAt_idx" ON "r2f_privacy_request_events"("clientId", "requestId", "createdAt");

-- Private integration tables: Prisma uses the server-side owner/BYPASSRLS path.
-- No public, anon or authenticated Data API grants or policies are intended.
ALTER TABLE public."r2f_privacy_challenges" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."r2f_privacy_requests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."r2f_privacy_request_events" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."r2f_privacy_challenges" FROM PUBLIC;
REVOKE ALL ON TABLE public."r2f_privacy_requests" FROM PUBLIC;
REVOKE ALL ON TABLE public."r2f_privacy_request_events" FROM PUBLIC;

DO $r2f_privacy$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE public."r2f_privacy_challenges" FROM anon;
    REVOKE ALL ON TABLE public."r2f_privacy_requests" FROM anon;
    REVOKE ALL ON TABLE public."r2f_privacy_request_events" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE public."r2f_privacy_challenges" FROM authenticated;
    REVOKE ALL ON TABLE public."r2f_privacy_requests" FROM authenticated;
    REVOKE ALL ON TABLE public."r2f_privacy_request_events" FROM authenticated;
  END IF;
END $r2f_privacy$;
