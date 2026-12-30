-- CreateTable
CREATE TABLE "Prescription" (
    "id" TEXT NOT NULL,
    "prescriptionNo" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "patientName" TEXT NOT NULL,
    "patientEmail" TEXT NOT NULL,
    "patientAge" INTEGER,
    "patientDob" TEXT,
    "patientGender" TEXT,
    "patientPhone" TEXT,
    "patientAddress" TEXT,
    "allergies" TEXT,
    "healthCondition" TEXT,
    "medications" JSONB NOT NULL DEFAULT '[]',
    "notes" TEXT,
    "physicianName" TEXT NOT NULL,
    "physicianEmail" TEXT NOT NULL,
    "physicianPhone" TEXT,
    "physicianSpecialty" TEXT,
    "sentAt" TIMESTAMP(3),
    "sentToEmail" TEXT,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Prescription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Prescription_prescriptionNo_key" ON "Prescription"("prescriptionNo");

-- CreateIndex
CREATE UNIQUE INDEX "Prescription_appointmentId_key" ON "Prescription"("appointmentId");

-- CreateIndex
CREATE INDEX "Prescription_appointmentId_idx" ON "Prescription"("appointmentId");

-- AddForeignKey
ALTER TABLE "Prescription" ADD CONSTRAINT "Prescription_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
