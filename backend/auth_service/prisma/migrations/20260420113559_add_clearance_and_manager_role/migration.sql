-- AlterEnum - Add MANAGER and USER values to Role enum
-- First, rename the old enum
ALTER TYPE "Role" RENAME TO "Role_old";

-- Create the new enum with all values
CREATE TYPE "Role" AS ENUM ('ADMIN', 'MANAGER', 'USER');

-- Convert existing data: ADMIN stays ADMIN, PLAYER becomes USER
ALTER TABLE "users" ALTER COLUMN "role" TYPE "Role" USING
  CASE 
    WHEN "role"::text = 'ADMIN' THEN 'ADMIN'::"Role"
    WHEN "role"::text = 'PLAYER' THEN 'USER'::"Role"
    ELSE 'USER'::"Role"
  END;

-- Drop the old enum
DROP TYPE "Role_old";

-- Add clearance_level column to users table
ALTER TABLE "users" ADD COLUMN "clearance_level" INTEGER NOT NULL DEFAULT 1;

-- Add is_active column to users table
ALTER TABLE "users" ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true;

-- Add indexes for clearance_level and role for efficient queries
CREATE INDEX "users_role_idx" ON "users"("role");
CREATE INDEX "users_clearance_level_idx" ON "users"("clearance_level");
