-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- AlterTable
ALTER TABLE "users" ADD COLUMN "first_name" TEXT NOT NULL DEFAULT 'Unknown';
ALTER TABLE "users" ADD COLUMN "last_name" TEXT NOT NULL DEFAULT 'User';
ALTER TABLE "users" ADD COLUMN "phone" TEXT;
ALTER TABLE "users" ADD COLUMN "gender" "Gender";
ALTER TABLE "users" ADD COLUMN "employee_id" TEXT;
ALTER TABLE "users" ADD COLUMN "avatar_url" TEXT;
ALTER TABLE "users" ADD COLUMN "department_id" TEXT;

UPDATE "users"
SET
  "first_name" = split_part("name", ' ', 1),
  "last_name" = COALESCE(
    NULLIF(trim(substring("name" FROM position(' ' IN "name") + 1)), ''),
    split_part("name", ' ', 1)
  );

-- CreateIndex
CREATE UNIQUE INDEX "users_employee_id_key" ON "users"("employee_id");
CREATE INDEX "users_status_idx" ON "users"("status");
CREATE INDEX "users_department_id_idx" ON "users"("department_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
