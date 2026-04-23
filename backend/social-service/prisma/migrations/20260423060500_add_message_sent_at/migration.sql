-- Ensure Message.sent_at exists for current Prisma schema
ALTER TABLE "Message"
ADD COLUMN IF NOT EXISTS "sent_at" TIMESTAMP(3);

-- Backfill from legacy created_at column when available
UPDATE "Message"
SET "sent_at" = COALESCE("sent_at", "created_at", CURRENT_TIMESTAMP)
WHERE "sent_at" IS NULL;

-- Enforce defaults/constraints expected by Prisma model
ALTER TABLE "Message"
ALTER COLUMN "sent_at" SET DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "Message"
ALTER COLUMN "sent_at" SET NOT NULL;
