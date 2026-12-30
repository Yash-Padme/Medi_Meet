import { z } from "zod";

export const medicationSchema = z.object({
  name: z.string().trim().min(1, "Medication name is required").max(120),
  purpose: z.string().trim().max(160).optional().default(""),
  dosage: z.string().trim().max(80).optional().default(""),
  route: z.string().trim().max(60).optional().default(""),
  frequency: z.string().trim().max(100).optional().default(""),
});

export const prescriptionSchema = z.object({
  appointmentId: z.string().trim().min(1, "Appointment ID is required"),
  patientName: z.string().trim().min(1, "Patient name is required").max(120),
  patientAge: z
    .union([z.number().int().min(0).max(130), z.nan(), z.null(), z.undefined()])
    .transform((v) => (typeof v === "number" && !Number.isNaN(v) ? v : null)),
  patientDob: z.string().trim().max(40).optional().default(""),
  patientGender: z.string().trim().max(30).optional().default(""),
  patientPhone: z.string().trim().max(30).optional().default(""),
  patientAddress: z.string().trim().max(300).optional().default(""),
  allergies: z.string().trim().max(300).optional().default(""),
  healthCondition: z.string().trim().max(500).optional().default(""),
  medications: z.array(medicationSchema).max(30).default([]),
  notes: z.string().trim().max(3000).optional().default(""),
  physicianPhone: z.string().trim().max(30).optional().default(""),
});

export function generatePrescriptionNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `RX-${y}${m}${d}-${suffix}`;
}

/**
 * Strip/replace characters outside WinAnsi so standard pdf-lib fonts never throw.
 */
export function sanitizePdfText(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[^\x09\x0A\x20-\x7E\xA1-\xFF]/g, "");
}
