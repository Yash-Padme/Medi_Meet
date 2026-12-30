import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";
import VideoCall from "./video-call-ui";

export default async function VideoCallPage({ searchParams }) {
  const { sessionId, token, appointmentId } = await searchParams;

  // Determine on the server whether the signed-in user is this appointment's doctor
  let canWritePrescription = false;
  if (appointmentId) {
    try {
      const { userId } = await auth();
      if (userId) {
        const user = await db.user.findUnique({
          where: { clerkUserId: userId },
          select: { id: true, role: true },
        });
        if (user?.role === "DOCTOR") {
          const appt = await db.appointment.findUnique({
            where: { id: appointmentId },
            select: { doctorId: true, status: true },
          });
          if (appt && appt.doctorId === user.id && appt.status !== "CANCELLED") {
            canWritePrescription = true;
          }
        }
      }
    } catch (error) {
      console.error("Failed to verify video call prescription access:", error);
    }
  }

  return (
    <VideoCall
      sessionId={sessionId}
      token={token}
      appointmentId={appointmentId}
      canWritePrescription={canWritePrescription}
    />
  );
}
