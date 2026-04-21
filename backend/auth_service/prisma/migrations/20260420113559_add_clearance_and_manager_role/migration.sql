-- Add clearance_level column to users table
ALTER TABLE "users" ADD COLUMN "clearance_level" INTEGER NOT NULL DEFAULT 1;

-- Add is_active column to users table
ALTER TABLE "users" ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true;

-- Add indexes for clearance_level and role for efficient queries
CREATE INDEX "users_role_idx" ON "users"("role");
CREATE INDEX "users_clearance_level_idx" ON "users"("clearance_level");
