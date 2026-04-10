import PDFDocument from "pdfkit";
import {
  TakeoffItem,
  TakeoffMeta,
  ProjectInfo,
  groupByLevelThenRoom,
  dimStr,
  totalQty,
  confidenceStats,
} from "./takeoffTypes";
import { stampBidallyBadge } from "../lib/pdf-badge";

const NAVY = "#0D2B45";
const GOLD = "#C9A84C";
const WHITE = "#FFFFFF";
const LGRAY = "#F5F5F5";
const DGRAY = "#333333";
const MGRAY = "#888888";
const GREEN = "#27AE60";
const ORANGE = "#E67E22";
const RED = "#C0392B";
const BLUE = "#2980B9";

const PAGE_W = 792;
const PAGE_H = 612;
const MARGIN = 36;
const CONTENT_W = PAGE_W - MARGIN * 2;

type RGB = [number, number, number];

function hexToRgb(hex: string): RGB {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function fillColor(doc: PDFKit.PDFDocument, hex: string) {
  const [r, g, b] = hexToRgb(hex);
  doc.fillColor(`rgb(${r},${g},${b})`);
}

function strokeColor(doc: PDFKit.PDFDocument, hex: string) {
  const [r, g, b] = hexToRgb(hex);
  doc.strokeColor(`rgb(${r},${g},${b})`);
}

function rect(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  stroke?: string
) {
  fillColor(doc, fill);
  if (stroke) {
    strokeColor(doc, stroke);
    doc.rect(x, y, w, h).fillAndStroke();
  } else {
    doc.rect(x, y, w, h).fill();
  }
}

function text(
  doc: PDFKit.PDFDocument,
  str: string,
  x: number,
  y: number,
  opts: {
    color?: string;
    size?: number;
    bold?: boolean;
    align?: "left" | "center" | "right";
    width?: number;
  } = {}
) {
  const {
    color = DGRAY,
    size = 8,
    bold = false,
    align = "left",
    width,
  } = opts;
  fillColor(doc, color);
  doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(size);
  const textOpts: any = { align, lineBreak: true };
  if (width) textOpts.width = width;
  doc.text(str, x, y, textOpts);
}

function addPageNumber(doc: PDFKit.PDFDocument, pageNum: number) {
  fillColor(doc, MGRAY);
  doc
    .font("Helvetica")
    .fontSize(7)
    .text(
      `Page ${pageNum} | Bidally AI Takeoff | CONFIDENTIAL`,
      MARGIN,
      PAGE_H - 20,
      { width: CONTENT_W, align: "right" }
    );
}

function drawHeader(
  doc: PDFKit.PDFDocument,
  meta: TakeoffMeta,
  projectInfo: ProjectInfo
) {
  rect(doc, 0, 0, PAGE_W, 56, NAVY);
  fillColor(doc, WHITE);
  doc.font("Helvetica-Bold").fontSize(15);
  doc.text("BIDALLY AI", MARGIN, 10);
  fillColor(doc, GOLD);
  doc.font("Helvetica").fontSize(8);
  doc.text("A2Z Millwork Design LLC | AWI Gold Partner", MARGIN, 28);

  fillColor(doc, WHITE);
  doc.font("Helvetica-Bold").fontSize(13);
  doc.text("MILLWORK QUANTITY TAKEOFF", 0, 12, {
    width: PAGE_W,
    align: "center",
  });
  fillColor(doc, GOLD);
  doc.font("Helvetica").fontSize(8);
  doc.text(
    projectInfo.project_name || meta.project_name || "Unnamed Project",
    0,
    28,
    { width: PAGE_W, align: "center" }
  );

  const now = new Date().toLocaleString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  fillColor(doc, WHITE);
  doc.font("Helvetica").fontSize(7);
  doc.text(`Generated: ${now}`, PAGE_W - MARGIN - 160, 10, { width: 160, align: "right" });
  doc.text(`Confidence: ${meta.drawing_confidence}`, PAGE_W - MARGIN - 160, 21, {
    width: 160,
    align: "right",
  });
  doc.text(`AWI Grade: ${projectInfo.awi_grade || "Premium"}`, PAGE_W - MARGIN - 160, 32, {
    width: 160,
    align: "right",
  });
  doc.text(`Sheets: ${meta.sheets_analyzed || "—"}`, PAGE_W - MARGIN - 160, 43, {
    width: 160,
    align: "right",
  });
}

function drawInfoStrip(
  doc: PDFKit.PDFDocument,
  meta: TakeoffMeta,
  projectInfo: ProjectInfo,
  items: TakeoffItem[],
  y: number
) {
  rect(doc, MARGIN, y, CONTENT_W, 24, LGRAY, GOLD);
  const cols = [
    ["Client", projectInfo.client_name || "—"],
    ["Project", projectInfo.project_name || meta.project_name || "—"],
    ["Drawing Type", meta.drawing_type],
    ["Scale", meta.scale],
    ["Total Items", String(items.length)],
  ];
  const colW = CONTENT_W / cols.length;
  cols.forEach(([label, val], i) => {
    fillColor(doc, NAVY);
    doc.font("Helvetica-Bold").fontSize(7);
    doc.text(label, MARGIN + i * colW + 6, y + 4, { width: colW - 8 });
    fillColor(doc, DGRAY);
    doc.font("Helvetica").fontSize(8);
    doc.text(val, MARGIN + i * colW + 6, y + 13, {
      width: colW - 8,
      ellipsis: true,
    });
  });
  return y + 32;
}

interface ColDef {
  label: string;
  width: number;
  align?: "left" | "center" | "right";
}

function drawTableHeader(
  doc: PDFKit.PDFDocument,
  cols: ColDef[],
  x: number,
  y: number,
  rowH = 16
) {
  let cx = x;
  rect(doc, x, y, cols.reduce((s, c) => s + c.width, 0), rowH, NAVY);
  cols.forEach((col) => {
    fillColor(doc, WHITE);
    doc.font("Helvetica-Bold").fontSize(7);
    doc.text(col.label, cx + 3, y + 4, {
      width: col.width - 6,
      align: col.align || "left",
      lineBreak: false,
    });
    cx += col.width;
  });
  return y + rowH;
}

function drawTableRow(
  doc: PDFKit.PDFDocument,
  cols: ColDef[],
  vals: string[],
  x: number,
  y: number,
  bg: string,
  rowH = 15
) {
  const totalW = cols.reduce((s, c) => s + c.width, 0);
  rect(doc, x, y, totalW, rowH, bg);
  strokeColor(doc, "#DDDDDD");
  doc.rect(x, y, totalW, rowH).stroke();

  let cx = x;
  cols.forEach((col, i) => {
    const val = vals[i] || "";
    let color = DGRAY;
    if (val === "Simple") color = GREEN;
    else if (val === "Medium" && col.label === "Complexity") color = ORANGE;
    else if (val === "Complex") color = RED;
    else if (val === "High" && col.label === "Conf.") color = GREEN;
    else if (val === "Medium" && col.label === "Conf.") color = ORANGE;
    else if (val === "Low") color = RED;

    const isBold = ["Simple", "Medium", "Complex", "High", "Low"].includes(val) &&
      (col.label === "Complexity" || col.label === "Conf.");

    fillColor(doc, color);
    doc.font(isBold ? "Helvetica-Bold" : "Helvetica").fontSize(7);
    doc.text(val, cx + 3, y + 4, {
      width: col.width - 6,
      align: col.align || "left",
      lineBreak: false,
      ellipsis: true,
    });
    cx += col.width;
  });
  return y + rowH;
}

function drawConfidenceSummary(doc: PDFKit.PDFDocument, items: TakeoffItem[], y: number): number {
  const stats = confidenceStats(items);
  const total = items.length;

  rect(doc, MARGIN, y, CONTENT_W, 18, NAVY);
  fillColor(doc, WHITE);
  doc.font("Helvetica-Bold").fontSize(9);
  doc.text("  CONFIDENCE SUMMARY", MARGIN, y + 4, { width: CONTENT_W });
  y += 20;

  const barW = 200;
  const barH = 12;
  const barX = MARGIN + 120;

  const levels = [
    { label: "High Confidence", count: stats.high, color: GREEN, desc: "Dimensions explicit, items labeled" },
    { label: "Medium Confidence", count: stats.medium, color: ORANGE, desc: "Estimated from scale or context" },
    { label: "Low Confidence", count: stats.low, color: RED, desc: "Needs manual verification" },
  ];

  for (const level of levels) {
    const pct = total ? (level.count / total) * 100 : 0;

    fillColor(doc, NAVY);
    doc.font("Helvetica-Bold").fontSize(8);
    doc.text(level.label, MARGIN, y + 2, { width: 115 });

    rect(doc, barX, y + 1, barW, barH, LGRAY);
    if (pct > 0) {
      rect(doc, barX, y + 1, (barW * pct) / 100, barH, level.color);
    }

    fillColor(doc, DGRAY);
    doc.font("Helvetica-Bold").fontSize(8);
    doc.text(`${level.count}`, barX + barW + 8, y + 2, { width: 30 });

    fillColor(doc, MGRAY);
    doc.font("Helvetica").fontSize(7);
    doc.text(`(${pct.toFixed(0)}%) — ${level.desc}`, barX + barW + 40, y + 3, { width: 250 });

    y += 18;
  }

  return y + 6;
}

function drawMissingInfoAlerts(doc: PDFKit.PDFDocument, meta: TakeoffMeta, y: number, pageNum: number): { y: number; pageNum: number } {
  const alerts = meta.missing_info_alerts || [];
  if (alerts.length === 0) return { y, pageNum };

  if (y > PAGE_H - 100) {
    addPageNumber(doc, pageNum);
    doc.addPage();
    pageNum++;
    drawHeader(doc, meta, {} as ProjectInfo);
    y = 64;
  }

  rect(doc, MARGIN, y, CONTENT_W, 18, "#E74C3C");
  fillColor(doc, WHITE);
  doc.font("Helvetica-Bold").fontSize(9);
  doc.text(`  MISSING INFORMATION ALERTS (${alerts.length})`, MARGIN, y + 4, { width: CONTENT_W });
  y += 20;

  const severityColor: Record<string, string> = { Critical: RED, Warning: ORANGE, Info: BLUE };

  for (const alert of alerts) {
    if (y > PAGE_H - 40) {
      addPageNumber(doc, pageNum);
      doc.addPage();
      pageNum++;
      y = 64;
    }

    const sColor = severityColor[alert.severity] || MGRAY;
    rect(doc, MARGIN, y, 4, 14, sColor);

    fillColor(doc, sColor);
    doc.font("Helvetica-Bold").fontSize(7);
    doc.text(alert.severity.toUpperCase(), MARGIN + 8, y + 1, { width: 50 });

    fillColor(doc, NAVY);
    doc.font("Helvetica-Bold").fontSize(7);
    doc.text(alert.type, MARGIN + 62, y + 1, { width: 150 });

    fillColor(doc, DGRAY);
    doc.font("Helvetica").fontSize(7);
    doc.text(alert.description, MARGIN + 220, y + 1, { width: CONTENT_W - 280, lineBreak: false, ellipsis: true });

    if (alert.sheet_ref) {
      fillColor(doc, MGRAY);
      doc.font("Helvetica").fontSize(6);
      doc.text(alert.sheet_ref, MARGIN + CONTENT_W - 50, y + 2, { width: 45, align: "right" });
    }

    y += 16;
  }

  return { y: y + 6, pageNum };
}

export async function generateTakeoffPDF(
  items: TakeoffItem[],
  meta: TakeoffMeta,
  projectInfo: ProjectInfo,
  opts?: { tier?: string },
): Promise<Buffer> {
  const safeMeta: TakeoffMeta = {
    project_name: meta?.project_name || "",
    drawing_type: meta?.drawing_type || "Mixed",
    scale: meta?.scale || "Unknown",
    general_notes: meta?.general_notes || "",
    drawing_confidence: meta?.drawing_confidence || "Medium",
    sheets_analyzed: meta?.sheets_analyzed || 1,
    title_block: meta?.title_block || { project_name: "", architect: "", date: "", revision: "", sheet_numbers: [] },
    missing_info_alerts: meta?.missing_info_alerts || [],
    assumptions: meta?.assumptions || [],
    hardware_schedule: meta?.hardware_schedule || [],
  };

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: [PAGE_W, PAGE_H],
      margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
      autoFirstPage: false,
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const totalQ = totalQty(items);
    let pageNum = 0;

    doc.addPage();
    pageNum++;
    drawHeader(doc, safeMeta, projectInfo);
    let y = 64;
    y = drawInfoStrip(doc, safeMeta, projectInfo, items, y);

    if (safeMeta.title_block && (safeMeta.title_block.architect || safeMeta.title_block.revision)) {
      rect(doc, MARGIN, y, CONTENT_W, 18, "#EBF5FB");
      fillColor(doc, NAVY);
      doc.font("Helvetica").fontSize(7);
      const tbParts = [];
      if (safeMeta.title_block.architect) tbParts.push(`Architect: ${safeMeta.title_block.architect}`);
      if (safeMeta.title_block.revision) tbParts.push(`Rev: ${safeMeta.title_block.revision}`);
      if (safeMeta.title_block.date) tbParts.push(`Date: ${safeMeta.title_block.date}`);
      if (safeMeta.title_block.sheet_numbers.length) tbParts.push(`Sheets: ${safeMeta.title_block.sheet_numbers.join(", ")}`);
      doc.text(`  ${tbParts.join("  |  ")}`, MARGIN, y + 5, { width: CONTENT_W });
      y += 22;
    }

    y = drawConfidenceSummary(doc, items, y);

    rect(doc, MARGIN, y, CONTENT_W, 18, NAVY);
    fillColor(doc, WHITE);
    doc.font("Helvetica-Bold").fontSize(9);
    doc.text("  TAKEOFF SUMMARY BY LEVEL / AREA", MARGIN, y + 4, {
      width: CONTENT_W,
    });
    y += 18;

    const levelMap = groupByLevelThenRoom(items);

    const sumCols: ColDef[] = [
      { label: "Level", width: 100 },
      { label: "Room / Area", width: 170 },
      { label: "Line Items", width: 70, align: "center" },
      { label: "Total Qty", width: 70, align: "center" },
      { label: "% of Scope", width: 60, align: "center" },
      { label: "High Conf.", width: 50, align: "center" },
    ];
    y = drawTableHeader(doc, sumCols, MARGIN, y);

    let rowIdx = 0;
    for (const [level, roomMap] of levelMap) {
      for (const [room, roomItems] of roomMap) {
        const roomQty = totalQty(roomItems);
        const pct = totalQ ? ((roomQty / totalQ) * 100).toFixed(1) + "%" : "0%";
        const highConf = roomItems.filter(i => (i.confidence || "Medium") === "High").length;
        const bg = rowIdx % 2 === 0 ? WHITE : LGRAY;
        y = drawTableRow(
          doc,
          sumCols,
          [level, room, String(roomItems.length), String(roomQty), pct, String(highConf)],
          MARGIN,
          y,
          bg
        );
        rowIdx++;
        if (y > PAGE_H - 60) {
          addPageNumber(doc, pageNum);
          doc.addPage();
          pageNum++;
          drawHeader(doc, safeMeta, projectInfo);
          y = 64;
          y = drawTableHeader(doc, sumCols, MARGIN, y);
        }
      }
    }

    const sumTotalW = sumCols.reduce((s, c) => s + c.width, 0);
    rect(doc, MARGIN, y, sumTotalW, 16, GOLD);
    fillColor(doc, NAVY);
    doc.font("Helvetica-Bold").fontSize(8);
    doc.text("TOTAL", MARGIN + 3, y + 4, { width: 94 });
    doc.text("", MARGIN + 100 + 3, y + 4, { width: 164 });
    doc.text(String(items.length), MARGIN + 270 + 3, y + 4, { width: 64, align: "center" });
    doc.text(String(totalQ), MARGIN + 340 + 3, y + 4, { width: 64, align: "center" });
    doc.text("100%", MARGIN + 410 + 3, y + 4, { width: 54, align: "center" });
    y += 24;

    if (safeMeta.general_notes) {
      fillColor(doc, MGRAY);
      doc.font("Helvetica").fontSize(7);
      doc.text(`Notes: ${safeMeta.general_notes}`, MARGIN, y, {
        width: CONTENT_W,
        lineBreak: true,
      });
      y += 16;
    }

    const alertResult = drawMissingInfoAlerts(doc, safeMeta, y, pageNum);
    y = alertResult.y;
    pageNum = alertResult.pageNum;

    addPageNumber(doc, pageNum);

    const detailCols: ColDef[] = [
      { label: "#", width: 22, align: "center" },
      { label: "Item Name", width: 110 },
      { label: "Description", width: 160 },
      { label: "Dimensions", width: 72, align: "center" },
      { label: "Qty", width: 26, align: "center" },
      { label: "Unit", width: 24, align: "center" },
      { label: "Material", width: 68 },
      { label: "Finish", width: 55 },
      { label: "Complexity", width: 48, align: "center" },
      { label: "Conf.", width: 36, align: "center" },
      { label: "Sheet", width: 34, align: "center" },
      { label: "Notes", width: 65 },
    ];

    let rowGlobal = 1;

    for (const [level, roomMap] of levelMap) {
      doc.addPage();
      pageNum++;
      drawHeader(doc, safeMeta, projectInfo);
      y = 64;

      rect(doc, MARGIN, y, CONTENT_W, 20, "#163855");
      fillColor(doc, WHITE);
      doc.font("Helvetica-Bold").fontSize(10);
      doc.text(`  ▸  ${level}`, MARGIN, y + 5, { width: CONTENT_W });
      y += 20;

      for (const [room, roomItems] of roomMap) {
        if (y > PAGE_H - 80) {
          addPageNumber(doc, pageNum);
          doc.addPage();
          pageNum++;
          drawHeader(doc, safeMeta, projectInfo);
          y = 64;
          rect(doc, MARGIN, y, CONTENT_W, 16, "#163855");
          fillColor(doc, WHITE);
          doc.font("Helvetica-Bold").fontSize(9);
          doc.text(`  ▸  ${level} (continued)`, MARGIN, y + 4, { width: CONTENT_W });
          y += 16;
        }

        rect(doc, MARGIN, y, CONTENT_W, 16, "#FAF3E0");
        fillColor(doc, NAVY);
        doc.font("Helvetica-Bold").fontSize(8);
        doc.text(`    ${room}`, MARGIN, y + 4, { width: CONTENT_W });
        y += 16;

        y = drawTableHeader(doc, detailCols, MARGIN, y);
        rowIdx = 0;

        for (const item of roomItems) {
          if (y > PAGE_H - 50) {
            addPageNumber(doc, pageNum);
            doc.addPage();
            pageNum++;
            drawHeader(doc, safeMeta, projectInfo);
            y = 64;
            rect(doc, MARGIN, y, CONTENT_W, 14, "#163855");
            fillColor(doc, WHITE);
            doc.font("Helvetica-Bold").fontSize(8);
            doc.text(`  ${level} > ${room} (continued)`, MARGIN, y + 3, {
              width: CONTENT_W,
            });
            y += 14;
            y = drawTableHeader(doc, detailCols, MARGIN, y);
            rowIdx = 0;
          }

          let bg = rowIdx % 2 === 0 ? WHITE : LGRAY;
          if (item.revision_flag) bg = "#FEF9E7";

          y = drawTableRow(
            doc,
            detailCols,
            [
              String(rowGlobal),
              item.item_name,
              item.description || "",
              dimStr(item),
              String(item.quantity),
              item.unit,
              item.material,
              item.finish,
              item.complexity,
              item.confidence || "Medium",
              item.sheet_ref || "—",
              item.notes || "",
            ],
            MARGIN,
            y,
            bg
          );
          rowIdx++;
          rowGlobal++;
        }

        const roomQty = totalQty(roomItems);
        rect(doc, MARGIN, y, CONTENT_W, 14, "#E8F0E8");
        fillColor(doc, NAVY);
        doc.font("Helvetica-Bold").fontSize(7);
        doc.text(
          `Subtotal — ${room}: ${roomItems.length} items, ${roomQty} units`,
          MARGIN + 3,
          y + 3,
          { width: CONTENT_W - 6 }
        );
        y += 18;
      }

      addPageNumber(doc, pageNum);
    }

    const assumptions = safeMeta.assumptions || [];
    if (assumptions.length > 0) {
      doc.addPage();
      pageNum++;
      drawHeader(doc, safeMeta, projectInfo);
      y = 64;

      rect(doc, MARGIN, y, CONTENT_W, 18, BLUE);
      fillColor(doc, WHITE);
      doc.font("Helvetica-Bold").fontSize(9);
      doc.text(`  ASSUMPTIONS LOG (${assumptions.length})`, MARGIN, y + 4, { width: CONTENT_W });
      y += 20;

      fillColor(doc, MGRAY);
      doc.font("Helvetica").fontSize(7);
      doc.text(
        "Items below were estimated by the AI rather than read explicitly from the drawings. Verify these against the actual construction documents.",
        MARGIN,
        y,
        { width: CONTENT_W }
      );
      y += 16;

      const asmCols: ColDef[] = [
        { label: "#", width: 24, align: "center" },
        { label: "Item Reference", width: 180 },
        { label: "What Was Assumed", width: 260 },
        { label: "Basis", width: 256 },
      ];
      y = drawTableHeader(doc, asmCols, MARGIN, y);

      assumptions.forEach((a, i) => {
        if (y > PAGE_H - 40) {
          addPageNumber(doc, pageNum);
          doc.addPage();
          pageNum++;
          drawHeader(doc, safeMeta, projectInfo);
          y = 64;
          y = drawTableHeader(doc, asmCols, MARGIN, y);
        }
        const bg = i % 2 === 0 ? WHITE : LGRAY;
        y = drawTableRow(doc, asmCols, [String(i + 1), a.item_ref, a.what_was_assumed, a.basis], MARGIN, y, bg);
      });

      addPageNumber(doc, pageNum);
    }

    const hwSchedule = safeMeta.hardware_schedule || [];
    if (hwSchedule.length > 0) {
      doc.addPage();
      pageNum++;
      drawHeader(doc, safeMeta, projectInfo);
      y = 64;

      rect(doc, MARGIN, y, CONTENT_W, 18, GOLD);
      fillColor(doc, NAVY);
      doc.font("Helvetica-Bold").fontSize(9);
      doc.text(`  HARDWARE SCHEDULE (${hwSchedule.length} items)`, MARGIN, y + 4, { width: CONTENT_W });
      y += 20;

      const hwCols: ColDef[] = [
        { label: "#", width: 24, align: "center" },
        { label: "Hardware Item", width: 200 },
        { label: "Associated Cabinet", width: 180 },
        { label: "Qty", width: 40, align: "center" },
        { label: "Type", width: 80, align: "center" },
        { label: "Notes", width: 196 },
      ];
      y = drawTableHeader(doc, hwCols, MARGIN, y);

      hwSchedule.forEach((h, i) => {
        if (y > PAGE_H - 40) {
          addPageNumber(doc, pageNum);
          doc.addPage();
          pageNum++;
          drawHeader(doc, safeMeta, projectInfo);
          y = 64;
          y = drawTableHeader(doc, hwCols, MARGIN, y);
        }
        const bg = i % 2 === 0 ? WHITE : LGRAY;
        y = drawTableRow(doc, hwCols, [String(i + 1), h.item_name, h.associated_cabinet, String(h.quantity), h.type, h.notes], MARGIN, y, bg);
      });

      addPageNumber(doc, pageNum);
    }

    const lastY = PAGE_H - 30;
    fillColor(doc, MGRAY);
    doc.font("Helvetica").fontSize(6.5);
    doc.text(
      "DISCLAIMER: This takeoff is generated using AI-assisted analysis and is intended as a preliminary estimate only. " +
        "All quantities should be verified against final construction documents. " +
        "A2Z Millwork Design LLC | Austin, TX & Windsor, ON | AWI Gold Partner | www.a2zmillwork.com",
      MARGIN,
      lastY,
      { width: CONTENT_W, align: "center" }
    );

    if (!opts?.tier || opts.tier === "community") {
      stampBidallyBadge(doc);
    }

    doc.end();
  });
}
