-- CreateEnum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ChangeSource') THEN
    CREATE TYPE "ChangeSource" AS ENUM ('INITIAL_ANALYSIS', 'CLIENT_RESPONSE', 'EMPLOYEE_EDIT', 'AI_BRIEF_GENERATION');
  END IF;
END $$;

-- AlterTable
ALTER TABLE "Brief"
  ADD COLUMN IF NOT EXISTS "structuredBrief" JSONB,
  ADD COLUMN IF NOT EXISTS "riskAnalysis" JSONB,
  ADD COLUMN IF NOT EXISTS "changeSource" "ChangeSource" NOT NULL DEFAULT 'INITIAL_ANALYSIS',
  ADD COLUMN IF NOT EXISTS "changeSummary" TEXT,
  ADD COLUMN IF NOT EXISTS "createdById" TEXT;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Brief_createdById_fkey'
  ) THEN
    ALTER TABLE "Brief"
      ADD CONSTRAINT "Brief_createdById_fkey"
      FOREIGN KEY ("createdById") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
