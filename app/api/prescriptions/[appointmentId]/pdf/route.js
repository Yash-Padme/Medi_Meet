import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";
import { generatePrescriptionPdf } from "@/lib/prescription-pdf";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { appointmentId } = await params;
    if (!appointmentId) {
      return NextResponse.json({ error: "Appointment ID is required" }, { status: 400 });
    }

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const appointment = await db.appointment.findUnique({
      where: { id: appointmentId },
      include: { prescription: true },
    });

    if (!appointment) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    if (appointment.doctorId !== user.id && appointment.patientId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!appointment.prescription) {
      return NextResponse.json(
        { error: "No prescription found for this appointment" },
        { status: 404 }
      );
    }

    const pdfBytes = await generatePrescriptionPdf(appointment.prescription);
    const filename = `prescription-${appointment.prescription.prescriptionNo}.pdf`;

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Failed to generate prescription PDF:", error);
    return NextResponse.json(
      { error: "Failed to generate prescription PDF" },
      { status: 500 }
    );
  }
}
