-- AlterTable
ALTER TABLE "users" ALTER COLUMN "first_name" DROP DEFAULT,
ALTER COLUMN "last_name" DROP DEFAULT;

-- RenameIndex
ALTER INDEX "salary_disbursements_staff_user_id_pay_period_month_pay_period_" RENAME TO "salary_disbursements_staff_user_id_pay_period_month_pay_per_key";
