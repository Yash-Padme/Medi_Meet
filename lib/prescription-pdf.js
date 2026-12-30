import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { format } from "date-fns";
import { sanitizePdfText } from "./prescription-schema.js";

// Palette matching the MediMeet sample prescription template (burgundy + warm gold)
const BURGUNDY = rgb(107 / 255, 15 / 255, 53 / 255); // #6B0F35
const BURGUNDY_LIGHT = rgb(249 / 255, 243 / 255, 246 / 255); // subtle zebra row tint
const GOLD = rgb(212 / 255, 180 / 255, 131 / 255); // #D4B483
const BORDER = rgb(208 / 255, 208 / 255, 208 / 255);
const TEXT_DARK = rgb(34 / 255, 34 / 255, 34 / 255);
const TEXT_MUTED = rgb(102 / 255, 102 / 255, 102 / 255);
const WHITE = rgb(1, 1, 1);

const PAGE_W = 595.28; // A4 portrait width (pt)
const PAGE_H = 841.89; // A4 portrait height (pt)
const MARGIN_X = 42;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const BOTTOM_LIMIT = 56;

function wrapText(text, font, fontSize, maxWidth) {
  const safe = sanitizePdfText(text);
  if (!safe) return [""];

  const paragraphs = safe.split("\n");
  const lines = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push("");
      continue;
    }

    const words = para.split(/\s+/);
    let current = "";

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Break overly long single words so they never overflow columns
        if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
          let chunk = "";
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }

    if (current) lines.push(current);
  }

  return lines.length > 0 ? lines : [""];
}

/**
 * Generate a formatted PDF prescription matching the sample burgundy template.
 * Returns Uint8Array of PDF bytes.
 */
export async function generatePrescriptionPdf(prescription) {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - 46;

  const drawFooter = (targetPage) => {
    targetPage.drawLine({
      start: { x: MARGIN_X, y: 38 },
      end: { x: PAGE_W - MARGIN_X, y: 38 },
      thickness: 0.6,
      color: BORDER,
    });
    const footerText = "For use by licensed healthcare providers only. Generated via MediMeet.";
    const fw = fontRegular.widthOfTextAtSize(footerText, 8);
    targetPage.drawText(footerText, {
      x: (PAGE_W - fw) / 2,
      y: 24,
      size: 8,
      font: fontRegular,
      color: TEXT_MUTED,
    });
  };

  const ensureSpace = (neededHeight) => {
    if (y - neededHeight < BOTTOM_LIMIT) {
      drawFooter(page);
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - 46;
      return true;
    }
    return false;
  };

  const drawSectionHeading = (title) => {
    ensureSpace(34);
    page.drawText(sanitizePdfText(title), {
      x: MARGIN_X,
      y,
      size: 12,
      font: fontBold,
      color: BURGUNDY,
    });
    y -= 7;
    page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: PAGE_W - MARGIN_X, y },
      thickness: 1.2,
      color: GOLD,
    });
    y -= 16;
  };

  const drawLabeledField = (label, value, x, width, topY) => {
    page.drawText(sanitizePdfText(label), {
      x,
      y: topY,
      size: 8.5,
      font: fontBold,
      color: BURGUNDY,
    });

    const displayVal = sanitizePdfText(value || "—");
    const lines = wrapText(displayVal, fontRegular, 9.5, width - 2);
    let lineY = topY - 13;
    for (const line of lines) {
      page.drawText(line, {
        x,
        y: lineY,
        size: 9.5,
        font: fontRegular,
        color: TEXT_DARK,
      });
      lineY -= 12;
    }

    const underlineY = Math.min(topY - 18, lineY + 7);
    page.drawLine({
      start: { x, y: underlineY },
      end: { x: x + width, y: underlineY },
      thickness: 0.6,
      color: BORDER,
    });

    return topY - underlineY + 11;
  };

  // --- Header ---
  const brandText = "MediMeet";
  page.drawText(brandText, {
    x: MARGIN_X,
    y: y + 2,
    size: 13,
    font: fontBold,
    color: BURGUNDY,
  });
  page.drawText("Telemedicine Consultation Receipt", {
    x: MARGIN_X,
    y: y - 10,
    size: 8,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  const title = "PRESCRIPTION";
  const titleW = fontBold.widthOfTextAtSize(title, 22);
  page.drawText(title, {
    x: PAGE_W - MARGIN_X - titleW,
    y: y - 2,
    size: 22,
    font: fontBold,
    color: BURGUNDY,
  });
  y -= 20;

  // Dual-tone rule (burgundy left, gold right)
  const splitX = MARGIN_X + CONTENT_W * 0.58;
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: splitX, y },
    thickness: 1.5,
    color: BURGUNDY,
  });
  page.drawLine({
    start: { x: splitX, y },
    end: { x: PAGE_W - MARGIN_X, y },
    thickness: 1.5,
    color: GOLD,
  });
  y -= 24;

  // --- Prescription No. & Date ---
  const issuedDate = prescription.issuedAt ? new Date(prescription.issuedAt) : new Date();
  const formattedDate = Number.isNaN(issuedDate.getTime())
    ? format(new Date(), "MMMM d, yyyy")
    : format(issuedDate, "MMMM d, yyyy");

  const colGap = 24;
  const halfW = (CONTENT_W - colGap) / 2;
  const metaH1 = drawLabeledField("Prescription No.", prescription.prescriptionNo, MARGIN_X, halfW, y);
  const metaH2 = drawLabeledField("Prescription Date", formattedDate, MARGIN_X + halfW + colGap, halfW, y);
  y -= Math.max(metaH1, metaH2) + 8;

  // --- Patient Information ---
  drawSectionHeading("Patient Information");

  const drawRow2 = (l1, v1, l2, v2) => {
    const estH = 34;
    ensureSpace(estH);
    const h1 = drawLabeledField(l1, v1, MARGIN_X, halfW, y);
    const h2 = drawLabeledField(l2, v2, MARGIN_X + halfW + colGap, halfW, y);
    y -= Math.max(h1, h2) + 3;
  };

  drawRow2(
    "Name",
    prescription.patientName,
    "Age",
    prescription.patientAge !== null && prescription.patientAge !== undefined
      ? `${prescription.patientAge} years`
      : ""
  );
  drawRow2("Date of Birth", prescription.patientDob, "Phone Number", prescription.patientPhone);
  drawRow2("Gender", prescription.patientGender, "Email", prescription.patientEmail);

  // Full-width Address
  const addrLines = wrapText(prescription.patientAddress || "—", fontRegular, 9.5, CONTENT_W - 2);
  ensureSpace(addrLines.length * 12 + 22);
  const addrH = drawLabeledField("Address", prescription.patientAddress, MARGIN_X, CONTENT_W, y);
  y -= addrH + 3;

  drawRow2(
    "Allergies",
    prescription.allergies,
    "Notable Health Condition",
    prescription.healthCondition
  );
  y -= 6;

  // --- Prescribed Medications Table ---
  drawSectionHeading("List of Prescribed Medications");

  const cols = [
    { label: "Medication Name", key: "name", width: CONTENT_W * 0.25 },
    { label: "Purpose", key: "purpose", width: CONTENT_W * 0.2 },
    { label: "Dosage", key: "dosage", width: CONTENT_W * 0.16 },
    { label: "Route", key: "route", width: CONTENT_W * 0.16 },
    { label: "Frequency", key: "frequency", width: CONTENT_W * 0.23 },
  ];

  const drawTableHeader = () => {
    const headerH = 22;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - headerH,
      width: CONTENT_W,
      height: headerH,
      color: BURGUNDY,
    });
    let cx = MARGIN_X;
    for (const col of cols) {
      page.drawText(col.label, {
        x: cx + 6,
        y: y - 14.5,
        size: 8.5,
        font: fontBold,
        color: WHITE,
      });
      cx += col.width;
    }
    y -= headerH;
  };

  ensureSpace(48);
  drawTableHeader();

  const rawMeds = Array.isArray(prescription.medications) ? prescription.medications : [];
  const validMeds = rawMeds.filter(
    (m) => m && typeof m === "object" && sanitizePdfText(m.name).trim().length > 0
  );

  // Pad with blank rows so the table looks structured even with few medications
  const minRows = Math.max(validMeds.length, 4);
  for (let i = 0; i < minRows; i++) {
    const med = validMeds[i] || { name: "", purpose: "", dosage: "", route: "", frequency: "" };
    const cellLines = cols.map((col) =>
      wrapText(med[col.key] || "", fontRegular, 8.5, col.width - 12)
    );
    const maxLineCount = Math.max(1, ...cellLines.map((l) => l.length));
    const rowH = Math.max(22, maxLineCount * 11 + 10);

    if (ensureSpace(rowH + 4)) {
      drawTableHeader();
    }

    // Alternating row tint
    if (i % 2 === 1) {
      page.drawRectangle({
        x: MARGIN_X,
        y: y - rowH,
        width: CONTENT_W,
        height: rowH,
        color: BURGUNDY_LIGHT,
      });
    }

    // Row border + vertical dividers
    page.drawRectangle({
      x: MARGIN_X,
      y: y - rowH,
      width: CONTENT_W,
      height: rowH,
      borderColor: BORDER,
      borderWidth: 0.6,
    });

    let cx = MARGIN_X;
    cols.forEach((col, colIdx) => {
      if (colIdx > 0) {
        page.drawLine({
          start: { x: cx, y },
          end: { x: cx, y: y - rowH },
          thickness: 0.6,
          color: BORDER,
        });
      }
      const lines = cellLines[colIdx];
      let textY = y - 13.5;
      for (const line of lines) {
        page.drawText(line, {
          x: cx + 6,
          y: textY,
          size: 8.5,
          font: colIdx === 0 && med.name ? fontBold : fontRegular,
          color: TEXT_DARK,
        });
        textY -= 11;
      }
      cx += col.width;
    });

    y -= rowH;
  }

  y -= 18;

  // --- Prescription Notes / Doctor's Advice ---
  const noteText = sanitizePdfText(prescription.notes || "");
  if (noteText.trim()) {
    drawSectionHeading("Prescription Notes & Advice");
    const noteLines = wrapText(noteText, fontRegular, 9.5, CONTENT_W - 20);
    const boxPadY = 10;
    let idx = 0;

    while (idx < noteLines.length) {
      const available = Math.max(40, y - BOTTOM_LIMIT - 16);
      const maxFit = Math.max(1, Math.floor((available - boxPadY * 2) / 13));
      const slice = noteLines.slice(idx, idx + maxFit);
      const boxH = slice.length * 13 + boxPadY * 2;

      if (idx > 0) {
        ensureSpace(boxH + 16);
      }

      page.drawRectangle({
        x: MARGIN_X,
        y: y - boxH,
        width: CONTENT_W,
        height: boxH,
        color: BURGUNDY_LIGHT,
        borderColor: BORDER,
        borderWidth: 0.6,
      });

      let ny = y - boxPadY - 9;
      for (const line of slice) {
        page.drawText(line, {
          x: MARGIN_X + 10,
          y: ny,
          size: 9.5,
          font: fontRegular,
          color: TEXT_DARK,
        });
        ny -= 13;
      }

      y -= boxH + 14;
      idx += maxFit;
      if (idx < noteLines.length) {
        drawFooter(page);
        page = pdfDoc.addPage([PAGE_W, PAGE_H]);
        y = PAGE_H - 46;
      }
    }
  }

  // --- Physician Information ---
  ensureSpace(125);
  page.drawLine({
    start: { x: MARGIN_X, y: y + 6 },
    end: { x: PAGE_W - MARGIN_X, y: y + 6 },
    thickness: 0.8,
    color: BURGUNDY,
  });
  y -= 8;

  drawSectionHeading("Physician Information");

  const physicianDisplay = prescription.physicianName?.startsWith("Dr.")
    ? prescription.physicianName
    : `Dr. ${prescription.physicianName || "Physician"}`;

  const pRow1H1 = drawLabeledField("Physician Name", physicianDisplay, MARGIN_X, halfW, y);
  const pRow1H2 = drawLabeledField(
    "Specialty",
    prescription.physicianSpecialty,
    MARGIN_X + halfW + colGap,
    halfW,
    y
  );
  y -= Math.max(pRow1H1, pRow1H2) + 4;

  const pRow2H1 = drawLabeledField(
    "Physician Phone Number",
    prescription.physicianPhone,
    MARGIN_X,
    halfW,
    y
  );
  const pRow2H2 = drawLabeledField(
    "Physician Email",
    prescription.physicianEmail,
    MARGIN_X + halfW + colGap,
    halfW,
    y
  );
  y -= Math.max(pRow2H1, pRow2H2) + 28;

  // --- Signature & Date ---
  ensureSpace(40);
  const sigW = CONTENT_W * 0.52;
  const dateX = MARGIN_X + CONTENT_W * 0.62;
  const dateW = CONTENT_W * 0.38;

  page.drawText(sanitizePdfText(physicianDisplay), {
    x: MARGIN_X + 2,
    y: y + 5,
    size: 11,
    font: fontItalic,
    color: BURGUNDY,
  });
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: MARGIN_X + sigW, y },
    thickness: 0.8,
    color: TEXT_DARK,
  });
  page.drawText("Physician Signature", {
    x: MARGIN_X,
    y: y - 12,
    size: 8.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  page.drawText(formattedDate, {
    x: dateX + 2,
    y: y + 5,
    size: 9.5,
    font: fontRegular,
    color: TEXT_DARK,
  });
  page.drawLine({
    start: { x: dateX, y },
    end: { x: dateX + dateW, y },
    thickness: 0.8,
    color: TEXT_DARK,
  });
  page.drawText("Date", {
    x: dateX,
    y: y - 12,
    size: 8.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  drawFooter(page);

  return pdfDoc.save();
}
