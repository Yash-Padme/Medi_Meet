"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import {
  generatePrescriptionNumber,
  prescriptionSchema,
} from "@/lib/prescription-schema";
import { generatePrescriptionPdf } from "@/lib/prescription-pdf";
import { sendPrescriptionEmail } from "@/lib/email";

/**
 * Load an appointment's prescription (if any) and pre-filled patient/physician defaults.
 * Accessible only by the appointment's doctor or patient.
 */
export async function getPrescriptionContext(appointmentId) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }

  if (!appointmentId) {
    throw new Error("Appointment ID is required");
  }

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
    select: { id: true, role: true },
  });

  if (!user) {
    throw new Error("User not found");
  }

  const appointment = await db.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      patient: {
        select: { id: true, name: true, email: true },
      },
      doctor: {
        select: { id: true, name: true, email: true, specialty: true },
      },
      prescription: true,
    },
  });

  if (!appointment) {
    throw new Error("Appointment not found");
  }

  if (appointment.doctorId !== user.id && appointment.patientId !== user.id) {
    throw new Error("You are not authorized to view this prescription");
  }

  return {
    userRole: appointment.doctorId === user.id ? "DOCTOR" : "PATIENT",
    appointment: {
      id: appointment.id,
      startTime: appointment.startTime,
      endTime: appointment.endTime,
      status: appointment.status,
      patientDescription: appointment.patientDescription || "",
    },
    defaults: {
      patientName: appointment.patient.name || "",
      patientEmail: appointment.patient.email || "",
      healthCondition: appointment.patientDescription || "",
      physicianName: appointment.doctor.name || "",
      physicianEmail: appointment.doctor.email || "",
      physicianSpecialty: appointment.doctor.specialty || "",
    },
    prescription: appointment.prescription || null,
  };
}

/**
 * Create or update a prescription for an appointment (doctor only),
 * generate the PDF matching the MediMeet template, and optionally email it
 * to the patient's registered email address.
 */
export async function saveAndSendPrescription(rawInput, { sendEmail = true } = {}) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }

  const parsed = prescriptionSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstErr = parsed.error.issues[0]?.message || "Invalid prescription data";
    throw new Error(firstErr);
  }

  const data = parsed.data;

  const doctor = await db.user.findUnique({
    where: { clerkUserId: userId, role: "DOCTOR" },
    select: { id: true, name: true, email: true, specialty: true },
  });

  if (!doctor) {
    throw new Error("Only doctors can write prescriptions");
  }

  const appointment = await db.appointment.findUnique({
    where: { id: data.appointmentId },
    include: {
      patient: {
        select: { id: true, name: true, email: true },
      },
      prescription: true,
    },
  });

  if (!appointment || appointment.doctorId !== doctor.id) {
    throw new Error("Appointment not found or not authorized");
  }

  if (appointment.status === "CANCELLED") {
    throw new Error("Cannot issue a prescription for a cancelled appointment");
  }

  if (data.medications.length === 0 && !data.notes.trim()) {
    throw new Error("Add at least one medication or a prescription note");
  }

  // Always trust registered patient email and physician identity from DB
  const patientEmail = appointment.patient.email;
  const prescriptionNo =
    appointment.prescription?.prescriptionNo || generatePrescriptionNumber();

  const payload = {
    prescriptionNo,
    patientName: data.patientName || appointment.patient.name || "Patient",
    patientEmail,
    patientAge: data.patientAge ?? null,
    patientDob: data.patientDob || null,
    patientGender: data.patientGender || null,
    patientPhone: data.patientPhone || null,
    patientAddress: data.patientAddress || null,
    allergies: data.allergies || null,
    healthCondition: data.healthCondition || appointment.patientDescription || null,
    medications: data.medications,
    notes: data.notes || null,
    physicianName: doctor.name || "Doctor",
    physicianEmail: doctor.email,
    physicianPhone: data.physicianPhone || null,
    physicianSpecialty: doctor.specialty || null,
  };

  let prescription = await db.prescription.upsert({
    where: { appointmentId: appointment.id },
    create: {
      appointmentId: appointment.id,
      ...payload,
    },
    update: payload,
  });

  let emailSent = false;
  let emailError = null;

  if (sendEmail) {
    const pdfBytes = await generatePrescriptionPdf(prescription);
    const emailResult = await sendPrescriptionEmail({
      toEmail: patientEmail,
      patientName: prescription.patientName,
      physicianName: prescription.physicianName,
      physicianSpecialty: prescription.physicianSpecialty,
      prescriptionNo: prescription.prescriptionNo,
      pdfBytes,
    });

    emailSent = emailResult.sent;
    emailError = emailResult.error || null;

    if (emailSent) {
      prescription = await db.prescription.update({
        where: { id: prescription.id },
        data: {
          sentAt: new Date(),
          sentToEmail: patientEmail,
        },
      });
    }
  }

  revalidatePath("/doctor");
  revalidatePath("/appointments");

  return {
    success: true,
    prescription,
    emailSent,
    emailError,
  };
}

/**
 * Re-generate and re-send an existing prescription PDF to the patient's email.
 */
export async function resendPrescriptionEmail(appointmentId) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }

  const doctor = await db.user.findUnique({
    where: { clerkUserId: userId, role: "DOCTOR" },
    select: { id: true },
  });

  if (!doctor) {
    throw new Error("Only doctors can send prescriptions");
  }

  const appointment = await db.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      patient: { select: { email: true } },
      prescription: true,
    },
  });

  if (!appointment || appointment.doctorId !== doctor.id) {
    throw new Error("Appointment not found or not authorized");
  }

  if (!appointment.prescription) {
    throw new Error("No prescription has been saved for this appointment yet");
  }

  const toEmail = appointment.patient.email;
  const pdfBytes = await generatePrescriptionPdf(appointment.prescription);
  const emailResult = await sendPrescriptionEmail({
    toEmail,
    patientName: appointment.prescription.patientName,
    physicianName: appointment.prescription.physicianName,
    physicianSpecialty: appointment.prescription.physicianSpecialty,
    prescriptionNo: appointment.prescription.prescriptionNo,
    pdfBytes,
  });

  if (!emailResult.sent) {
    throw new Error(emailResult.error || "Failed to send prescription email");
  }

  const updated = await db.prescription.update({
    where: { id: appointment.prescription.id },
    data: {
      sentAt: new Date(),
      sentToEmail: toEmail,
    },
  });

  revalidatePath("/doctor");
  revalidatePath("/appointments");

  return { success: true, prescription: updated };
}
