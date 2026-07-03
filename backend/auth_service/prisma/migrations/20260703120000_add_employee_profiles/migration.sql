-- Create employee profile table for organization-facing user metadata.
CREATE TABLE "employee_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "display_name" TEXT,
    "job_title" TEXT,
    "department" TEXT,
    "team" TEXT,
    "phone" TEXT,
    "office_location" TEXT,
    "manager_id" TEXT,
    "hired_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "employee_profiles_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "employee_profiles_user_id_key" ON "employee_profiles"("user_id");
CREATE UNIQUE INDEX "employee_profiles_employee_id_key" ON "employee_profiles"("employee_id");
CREATE INDEX "employee_profiles_employee_id_idx" ON "employee_profiles"("employee_id");
CREATE INDEX "employee_profiles_department_idx" ON "employee_profiles"("department");
CREATE INDEX "employee_profiles_team_idx" ON "employee_profiles"("team");
CREATE INDEX "employee_profiles_manager_id_idx" ON "employee_profiles"("manager_id");

ALTER TABLE "employee_profiles"
ADD CONSTRAINT "employee_profiles_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "employee_profiles"
ADD CONSTRAINT "employee_profiles_manager_id_fkey"
FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill existing accounts with a minimal professional profile.
INSERT INTO "employee_profiles" (
    "id",
    "user_id",
    "employee_id",
    "first_name",
    "last_name",
    "display_name",
    "created_at",
    "updated_at"
)
SELECT
    'profile-' || "id",
    "id",
    'EMP-' || UPPER(SUBSTRING(REPLACE("id", '-', ''), 1, 8)),
    "username",
    'User',
    "username",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "users"
WHERE NOT EXISTS (
    SELECT 1
    FROM "employee_profiles"
    WHERE "employee_profiles"."user_id" = "users"."id"
);
