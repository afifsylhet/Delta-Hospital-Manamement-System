-- M05: department head, active status
ALTER TABLE "departments" ADD COLUMN "head_user_id" TEXT;
ALTER TABLE "departments" ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true;
CREATE INDEX "departments_is_active_idx" ON "departments"("is_active");
ALTER TABLE "departments" ADD CONSTRAINT "departments_head_user_id_fkey" FOREIGN KEY ("head_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
