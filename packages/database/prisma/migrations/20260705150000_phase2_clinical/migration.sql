-- Phase 2: Patients, Doctors, Encounters, Categories

CREATE TYPE "DocumentType" AS ENUM ('PATIENT', 'INVOICE', 'VOUCHER', 'LAB_ORDER', 'ADMISSION', 'PRESCRIPTION');
CREATE TYPE "PatientType" AS ENUM ('OUTPATIENT', 'INPATIENT');
CREATE TYPE "PatientStatus" AS ENUM ('ACTIVE', 'ARCHIVED');
CREATE TYPE "BloodGroup" AS ENUM ('A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE', 'AB_POSITIVE', 'AB_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE', 'UNKNOWN');
CREATE TYPE "EncounterStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'SIGNED');
CREATE TYPE "EncounterType" AS ENUM ('OPD', 'IPD', 'EMERGENCY');
CREATE TYPE "ClinicalNoteType" AS ENUM ('SUBJECTIVE', 'OBJECTIVE', 'ASSESSMENT', 'PLAN', 'GENERAL');
CREATE TYPE "DiagnosisType" AS ENUM ('PRIMARY', 'SECONDARY');
CREATE TYPE "BillingCategoryType" AS ENUM ('INCOME', 'EXPENSE');

CREATE TABLE "document_sequences" (
    "id" TEXT NOT NULL,
    "type" "DocumentType" NOT NULL,
    "prefix" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "last_number" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "document_sequences_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "document_sequences_type_year_key" ON "document_sequences"("type", "year");

CREATE TABLE "patients" (
    "id" TEXT NOT NULL,
    "patient_number" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "date_of_birth" DATE,
    "age" INTEGER,
    "blood_group" "BloodGroup",
    "type" "PatientType" NOT NULL DEFAULT 'OUTPATIENT',
    "status" "PatientStatus" NOT NULL DEFAULT 'ACTIVE',
    "address" TEXT,
    "emergency_contact_name" TEXT,
    "emergency_contact_phone" TEXT,
    "emergency_contact_relation" TEXT,
    "id_proof_type" TEXT,
    "id_proof_number" TEXT,
    "allergies" JSONB NOT NULL DEFAULT '[]',
    "chronic_conditions" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    CONSTRAINT "patients_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "patients_patient_number_key" ON "patients"("patient_number");
CREATE INDEX "patients_phone_idx" ON "patients"("phone");
CREATE INDEX "patients_status_idx" ON "patients"("status");
CREATE INDEX "patients_type_idx" ON "patients"("type");

CREATE TABLE "patient_documents" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "document_type" TEXT NOT NULL,
    "file_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "patient_documents_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "patient_documents_patient_id_idx" ON "patient_documents"("patient_id");
ALTER TABLE "patient_documents" ADD CONSTRAINT "patient_documents_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "doctors" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "name" TEXT NOT NULL,
    "specialty" TEXT,
    "qualification" TEXT,
    "registration_number" TEXT,
    "department_id" TEXT,
    "consultation_fee" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "revisit_policy" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    CONSTRAINT "doctors_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "doctors_user_id_key" ON "doctors"("user_id");
CREATE INDEX "doctors_department_id_idx" ON "doctors"("department_id");
CREATE INDEX "doctors_is_active_idx" ON "doctors"("is_active");
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "encounters" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "doctor_id" TEXT NOT NULL,
    "department_id" TEXT NOT NULL,
    "type" "EncounterType" NOT NULL DEFAULT 'OPD',
    "status" "EncounterStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "chief_complaint" TEXT,
    "signed_at" TIMESTAMP(3),
    "signed_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "encounters_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "encounters_patient_id_created_at_idx" ON "encounters"("patient_id", "created_at" DESC);
CREATE INDEX "encounters_doctor_id_idx" ON "encounters"("doctor_id");
CREATE INDEX "encounters_status_idx" ON "encounters"("status");
ALTER TABLE "encounters" ADD CONSTRAINT "encounters_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "encounters" ADD CONSTRAINT "encounters_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "encounters" ADD CONSTRAINT "encounters_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "vital_signs" (
    "id" TEXT NOT NULL,
    "encounter_id" TEXT NOT NULL,
    "bp_systolic" INTEGER,
    "bp_diastolic" INTEGER,
    "pulse" INTEGER,
    "temperature" DECIMAL(4,1),
    "weight" DECIMAL(5,2),
    "height" DECIMAL(5,2),
    "sp_o2" INTEGER,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "vital_signs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "vital_signs_encounter_id_idx" ON "vital_signs"("encounter_id");
ALTER TABLE "vital_signs" ADD CONSTRAINT "vital_signs_encounter_id_fkey" FOREIGN KEY ("encounter_id") REFERENCES "encounters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "clinical_notes" (
    "id" TEXT NOT NULL,
    "encounter_id" TEXT NOT NULL,
    "type" "ClinicalNoteType" NOT NULL DEFAULT 'GENERAL',
    "content" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "is_private" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "clinical_notes_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "clinical_notes_encounter_id_idx" ON "clinical_notes"("encounter_id");
ALTER TABLE "clinical_notes" ADD CONSTRAINT "clinical_notes_encounter_id_fkey" FOREIGN KEY ("encounter_id") REFERENCES "encounters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "clinical_notes" ADD CONSTRAINT "clinical_notes_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "diagnoses" (
    "id" TEXT NOT NULL,
    "encounter_id" TEXT NOT NULL,
    "code" TEXT,
    "description" TEXT NOT NULL,
    "type" "DiagnosisType" NOT NULL DEFAULT 'PRIMARY',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "diagnoses_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "diagnoses_encounter_id_idx" ON "diagnoses"("encounter_id");
ALTER TABLE "diagnoses" ADD CONSTRAINT "diagnoses_encounter_id_fkey" FOREIGN KEY ("encounter_id") REFERENCES "encounters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "billing_categories" (
    "id" TEXT NOT NULL,
    "type" "BillingCategoryType" NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "default_price" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "allow_discount" BOOLEAN NOT NULL DEFAULT false,
    "max_discount" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "require_remarks" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    CONSTRAINT "billing_categories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "billing_categories_code_key" ON "billing_categories"("code");
CREATE INDEX "billing_categories_type_idx" ON "billing_categories"("type");

CREATE TABLE "billing_items" (
    "id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "price" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),
    CONSTRAINT "billing_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "billing_items_category_id_idx" ON "billing_items"("category_id");
CREATE UNIQUE INDEX "billing_items_category_id_code_key" ON "billing_items"("category_id", "code");
ALTER TABLE "billing_items" ADD CONSTRAINT "billing_items_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "billing_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
