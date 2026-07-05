-- AlterTable: M04 hospital & system settings fields
ALTER TABLE "hospital_settings" ADD COLUMN "logo_url" TEXT;
ALTER TABLE "hospital_settings" ADD COLUMN "date_format" TEXT NOT NULL DEFAULT 'DD/MM/YYYY';
ALTER TABLE "hospital_settings" ADD COLUMN "low_stock_threshold" INTEGER NOT NULL DEFAULT 10;
ALTER TABLE "hospital_settings" ADD COLUMN "expiry_warning_days" INTEGER NOT NULL DEFAULT 30;
ALTER TABLE "hospital_settings" ADD COLUMN "revisit_window_days" INTEGER NOT NULL DEFAULT 30;
ALTER TABLE "hospital_settings" ADD COLUMN "idle_timeout_minutes" INTEGER NOT NULL DEFAULT 30;
ALTER TABLE "hospital_settings" ADD COLUMN "theme_default" TEXT NOT NULL DEFAULT 'system';
ALTER TABLE "hospital_settings" ADD COLUMN "otp_expiry_minutes" INTEGER NOT NULL DEFAULT 10;
ALTER TABLE "hospital_settings" ADD COLUMN "smtp_host" TEXT;
ALTER TABLE "hospital_settings" ADD COLUMN "smtp_port" INTEGER;
ALTER TABLE "hospital_settings" ADD COLUMN "smtp_user" TEXT;
ALTER TABLE "hospital_settings" ADD COLUMN "smtp_pass" TEXT;
ALTER TABLE "hospital_settings" ADD COLUMN "email_from" TEXT;
