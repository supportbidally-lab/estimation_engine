import PDFDocument from "pdfkit";
import {
  TakeoffItem,
  TakeoffMeta,
  ProjectInfo,
  groupByCategory,
  dimStr,
  totalQty,
  TAKEOFF_CATEGORIES,
} from "./takeoffTypes";

const NAVY = "#0D2B45";
const GOLD = "#C9A84C";
const WHITE = "#FFFFFF";
const LGRAY = "#F5F5F5";
const DGRAY = "#333333";
const MGRAY = "#888888";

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
    maxLines?: number;
  } = {}
) {
  const {
    color = DGRAY,
    size = 8,
    bold = false,
    align = "left",
    width,
    maxLines,
  } = opts;
  fillColor(doc, color);
  doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(size);
  const textOpts: any = { align, lineBreak: true };
  if (width) textOpts.width = width;
  if (maxLines) textOpts.ellipsis = true;
  doc.text(str, x, y, textOpts);
}

function addPageNumber(doc: PDFKit.PDFDocument, pageNum: number) {
  fillColor(doc, MGRAY);
  doc
    .font("Helvetica")
    .fontSize(7)
    .text(
      `Page ${pageNum} | A2Z Millwork Takeoff | CONFIDENTIAL`,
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
  doc.text("A2Z MILLWORK DESIGN LLC", MARGIN, 10);
  fillColor(doc, GOLD);
  doc.font("Helvetica").fontSize(8);
  doc.text("AWI Gold Partner | Millwork Drafting & Design", MARGIN, 28);

  fillColor(doc, WHITE);
  doc.font("Helvetica-Bold").fontSize(13);
  doc.text("MILLWORK QUANTITY TAKEOFF", 0, 12, {
    width: PAGE_W,
    align: "center",
  });
  fillColor(doc, GOLD);
  doc.font("Helvetica").fontSize(8);
  doc.text(
    projectInfo.project_name ||
      meta.project_name ||
      "Unnamed Project",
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
    if (val === "Simple") color = "#27AE60";
    else if (val === "Medium") color = "#E67E22";
    else if (val === "Complex") color = "#C0392B";

    fillColor(doc, color);
    doc
      .font(val === "Simple" || val === "Medium" || val === "Complex"
        ? "Helvetica-Bold"
        : "Helvetica")
      .fontSize(7);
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

export async function generateTakeoffPDF(
  items: TakeoffItem[],
  meta: TakeoffMeta,
  projectInfo: ProjectInfo
): Promise<Buffer> {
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

    const grouped = groupByCategory(items);
    const totalQ = totalQty(items);
    let pageNum = 0;

    doc.addPage();
    pageNum++;
    drawHeader(doc, meta, projectInfo);
    let y = 64;
    y = drawInfoStrip(doc, meta, projectInfo, items, y);

    rect(doc, MARGIN, y, CONTENT_W, 18, NAVY);
    fillColor(doc, WHITE);
    doc.font("Helvetica-Bold").fontSize(9);
    doc.text("  TAKEOFF SUMMARY BY CATEGORY", MARGIN, y + 4, {
      width: CONTENT_W,
    });
    y += 18;

    const sumCols: ColDef[] = [
      { label: "Category", width: 220 },
      { label: "Line Items", width: 80, align: "center" },
      { label: "Total Qty", width: 80, align: "center" },
      { label: "% of Scope", width: 80, align: "center" },
    ];
    y = drawTableHeader(doc, sumCols, MARGIN, y);

    let rowIdx = 0;
    for (const [cat, citems] of Object.entries(grouped)) {
      const catQty = totalQty(citems);
      const pct = totalQ ? ((catQty / totalQ) * 100).toFixed(1) + "%" : "0%";
      const bg = rowIdx % 2 === 0 ? WHITE : LGRAY;
      y = drawTableRow(
        doc,
        sumCols,
        [cat, String(citems.length), String(catQty), pct],
        MARGIN,
        y,
        bg
      );
      rowIdx++;
      if (y > PAGE_H - 60) {
        addPageNumber(doc, pageNum);
        doc.addPage();
        pageNum++;
        drawHeader(doc, meta, projectInfo);
        y = 64;
        y = drawTableHeader(doc, sumCols, MARGIN, y);
      }
    }

    rect(doc, MARGIN, y, 460, 16, GOLD);
    fillColor(doc, NAVY);
    doc.font("Helvetica-Bold").fontSize(8);
    doc.text("TOTAL", MARGIN + 3, y + 4, { width: 214 });
    doc.text(String(items.length), MARGIN + 220 + 3, y + 4, {
      width: 74,
      align: "center",
    });
    doc.text(String(totalQ), MARGIN + 300 + 3, y + 4, {
      width: 74,
      align: "center",
    });
    doc.text("100%", MARGIN + 380 + 3, y + 4, { width: 74, align: "center" });
    y += 24;

    if (meta.general_notes) {
      fillColor(doc, MGRAY);
      doc.font("Helvetica").fontSize(7);
      doc.text(`Notes: ${meta.general_notes}`, MARGIN, y, {
        width: CONTENT_W,
        lineBreak: true,
      });
    }

    addPageNumber(doc, pageNum);

    const detailCols: ColDef[] = [
      { label: "#", width: 24, align: "center" },
      { label: "Item Description", width: 160 },
      { label: "Location", width: 90 },
      { label: "Dimensions", width: 90, align: "center" },
      { label: "Qty", width: 30, align: "center" },
      { label: "Unit", width: 30, align: "center" },
      { label: "Material", width: 80 },
      { label: "Finish", width: 70 },
      { label: "Complexity", width: 60, align: "center" },
      { label: "Sheet", width: 40, align: "center" },
      { label: "Notes", width: 116 },
    ];

    let rowGlobal = 1;

    for (const [cat, citems] of Object.entries(grouped)) {
      doc.addPage();
      pageNum++;
      drawHeader(doc, meta, projectInfo);
      y = 64;

      rect(doc, MARGIN, y, CONTENT_W, 18, NAVY);
      fillColor(doc, GOLD);
      doc.font("Helvetica-Bold").fontSize(9);
      doc.text(`  ${cat.toUpperCase()}`, MARGIN, y + 4, { width: CONTENT_W });
      y += 18;

      y = drawTableHeader(doc, detailCols, MARGIN, y);
      rowIdx = 0;

      for (const item of citems) {
        if (y > PAGE_H - 50) {
          addPageNumber(doc, pageNum);
          doc.addPage();
          pageNum++;
          drawHeader(doc, meta, projectInfo);
          y = 64;
          rect(doc, MARGIN, y, CONTENT_W, 14, NAVY);
          fillColor(doc, GOLD);
          doc.font("Helvetica-Bold").fontSize(8);
          doc.text(`  ${cat.toUpperCase()} (continued)`, MARGIN, y + 3, {
            width: CONTENT_W,
          });
          y += 14;
          y = drawTableHeader(doc, detailCols, MARGIN, y);
          rowIdx = 0;
        }

        const bg = rowIdx % 2 === 0 ? WHITE : LGRAY;
        y = drawTableRow(
          doc,
          detailCols,
          [
            String(rowGlobal),
            item.item_name,
            item.location,
            dimStr(item),
            String(item.quantity),
            item.unit,
            item.material,
            item.finish,
            item.complexity,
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

      const catQty = totalQty(citems);
      rect(doc, MARGIN, y, CONTENT_W, 14, "#E8F0E8");
      fillColor(doc, NAVY);
      doc.font("Helvetica-Bold").fontSize(7);
      doc.text(
        `Subtotal — ${cat}: ${citems.length} items, ${catQty} units`,
        MARGIN + 3,
        y + 3,
        { width: CONTENT_W - 6 }
      );
      y += 18;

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

    doc.end();
  });
}
