import nodemailer from "nodemailer";

function getTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    return null;
  }

  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Send the generated prescription PDF to the patient's registered email address.
 * Returns { sent: true } or { sent: false, error: string }.
 */
export async function sendPrescriptionEmail({
  toEmail,
  patientName,
  physicianName,
  physicianSpecialty,
  prescriptionNo,
  pdfBytes,
}) {
  const transporter = getTransporter();
  if (!transporter) {
    return {
      sent: false,
      error:
        "Email is not configured yet. Add SMTP_USER and SMTP_PASS (Gmail App Password) to your .env file to email prescriptions.",
    };
  }

  if (!toEmail) {
    return { sent: false, error: "Patient email address is missing." };
  }

  const safeDoctor = physicianName?.startsWith("Dr.")
    ? physicianName
    : `Dr. ${physicianName || "Your Doctor"}`;
  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER;

  try {
    await transporter.sendMail({
      from: `"MediMeet" <${fromAddress}>`,
      to: toEmail,
      subject: `Your Medical Prescription (${prescriptionNo}) from ${safeDoctor}`,
      text: [
        `Hello ${patientName || "Patient"},`,
        "",
        `Please find attached your medical prescription (${prescriptionNo}) issued by ${safeDoctor}${
          physicianSpecialty ? ` (${physicianSpecialty})` : ""
        }.`,
        "",
        "If you have any questions about your medication or dosage, please follow up with your doctor.",
        "",
        "— MediMeet Healthcare",
      ].join("\n"),
      html: `
        <div style="font-family: Arial, sans-serif; color: #222; max-width: 560px; margin: 0 auto; border: 1px solid #e5e5e5; border-radius: 8px; overflow: hidden;">
          <div style="background-color: #6B0F35; color: #fff; padding: 20px 24px;">
            <h2 style="margin: 0; font-size: 20px;">MediMeet Prescription</h2>
            <p style="margin: 4px 0 0; font-size: 13px; color: #f3e6ec;">Prescription No: ${escapeHtml(prescriptionNo)}</p>
          </div>
          <div style="padding: 24px;">
            <p style="margin-top: 0;">Hello ${escapeHtml(patientName || "Patient")},</p>
            <p>
              <strong>${escapeHtml(safeDoctor)}</strong>${
                physicianSpecialty ? ` (${escapeHtml(physicianSpecialty)})` : ""
              } has issued your medical prescription. The signed PDF receipt is attached to this email.
            </p>
            <div style="background: #f9f3f6; border-left: 3px solid #D4B483; padding: 12px 16px; margin: 18px 0; font-size: 13px;">
              <strong>Please note:</strong> Always follow the dosage and instructions written on your prescription. Consult your physician if you experience any side effects.
            </div>
            <p style="font-size: 12px; color: #666; margin-bottom: 0;">
              For use by licensed healthcare providers only. Sent via MediMeet.
            </p>
          </div>
        </div>
      `,
      attachments: [
        {
          filename: `prescription-${prescriptionNo}.pdf`,
          content: Buffer.from(pdfBytes),
          contentType: "application/pdf",
        },
      ],
    });

    return { sent: true };
  } catch (error) {
    console.error("Failed to send prescription email:", error);
    return {
      sent: false,
      error: `Could not send email: ${error.message || "Unknown SMTP error"}`,
    };
  }
}
