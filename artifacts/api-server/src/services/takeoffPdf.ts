import PDFDocument from "pdfkit";
import {
  TakeoffItem,
  TakeoffMeta,
  ProjectInfo,
  groupByLevelThenRoom,
  totalQty,
} from "./takeoffTypes";

const DARK_NAVY = "#1B2A4A";
const MEDIUM_NAVY = "#2C3E6B";
const ACCENT_BLUE = "#4472C4";
const LIGHT_BLUE = "#D6E4F0";
const VERY_LIGHT_BLUE = "#EDF2F9";
const WHITE = "#FFFFFF";
const BLACK = "#000000";
const GRAY = "#666666";

const PAGE_W = 792;
const PAGE_H = 612;
const MARGIN = 54;
const USABLE_W = PAGE_W - 2 * MARGIN;
const PORTRAIT_W = 612;
const PORTRAIT_H = 792;

function addFooter(doc: any, projectName: string) {
  const y = doc.page.height - 36;
  doc.save();
  doc.fontSize(7).fillColor(GRAY);
  doc.text(
    `A2Z Millwork Design LLC | ${projectName} — Architectural Millwork Takeoff`,
    MARGIN,
    y,
    { width: doc.page.width - 2 * MARGIN, align: "left", lineBreak: false },
  );
  doc.text(
    `Page ${doc.bufferedPageRange().count}`,
    MARGIN,
    y,
    { width: doc.page.width - 2 * MARGIN, align: "right", lineBreak: false },
  );
  doc.restore();
}

function drawRule(doc: any, y: number, width?: number) {
  doc.save().strokeColor(ACCENT_BLUE).lineWidth(1).moveTo(MARGIN, y).lineTo(MARGIN + (width || USABLE_W), y).stroke().restore();
}

function newLandscapePage(doc: any, projectName: string) {
  doc.addPage({ size: "LETTER", layout: "landscape", margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } });
  addFooter(doc, projectName);
}

function newPortraitPage(doc: any, projectName: string) {
  doc.addPage({ size: "LETTER", layout: "portrait", margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } });
  addFooter(doc, projectName);
}

function checkPage(doc: any, needed: number, projectName: string, landscape = true) {
  const maxY = doc.page.height - MARGIN - 36;
  if (doc.y + needed > maxY) {
    if (landscape) newLandscapePage(doc, projectName);
    else newPortraitPage(doc, projectName);
    return true;
  }
  return false;
}

function drawTableHeader(doc: any, cols: { label: string; width: number }[], y: number): number {
  const rowH = 18;
  doc.save();
  doc.rect(MARGIN, y, cols.reduce((s, c) => s + c.width, 0), rowH).fill(DARK_NAVY);
  let x = MARGIN;
  doc.fontSize(7).fillColor(WHITE);
  for (const col of cols) {
    doc.text(col.label, x + 3, y + 4, { width: col.width - 6, align: "left", lineBreak: false });
    x += col.width;
  }
  doc.restore();
  return y + rowH;
}

function drawTableRow(doc: any, cols: { width: number }[], values: string[], y: number, idx: number): number {
  const rowH = Math.max(16, ...values.map((v, i) => {
    const lines = Math.ceil((v?.length || 1) * 5.5 / Math.max(cols[i].width - 6, 30));
    return Math.max(1, Math.min(lines, 4)) * 10 + 6;
  }));

  const fill = idx % 2 === 0 ? LIGHT_BLUE : VERY_LIGHT_BLUE;
  doc.save();
  doc.rect(MARGIN, y, cols.reduce((s, c) => s + c.width, 0), rowH).fill(fill);
  let x = MARGIN;
  doc.fontSize(6.5).fillColor(BLACK);
  for (let i = 0; i < cols.length; i++) {
    const val = values[i] || "";
    doc.text(val, x + 3, y + 3, { width: cols[i].width - 6, height: rowH - 4, lineBreak: true, ellipsis: true });
    x += cols[i].width;
  }
  doc.restore();
  return y + rowH;
}

function drawSubHeader(doc: any, text: string, y: number, totalWidth: number): number {
  const rowH = 16;
  doc.save();
  doc.rect(MARGIN, y, totalWidth, rowH).fill(MEDIUM_NAVY);
  doc.fontSize(8).fillColor(WHITE).text(text, MARGIN + 6, y + 4, { width: totalWidth - 12 });
  doc.restore();
  return y + rowH;
}

export async function generateTakeoffPDF(
  items: TakeoffItem[],
  meta: TakeoffMeta,
  projectInfo: ProjectInfo,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const projectName = projectInfo?.project_name || meta?.project_name || "Millwork Takeoff";
    const tb = meta?.title_block;

    const doc = new PDFDocument({
      size: "LETTER",
      layout: "portrait",
      margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
      bufferPages: true,
      info: {
        Title: `${projectName} — Architectural Millwork Takeoff`,
        Author: "A2Z Millwork Design LLC",
        Creator: "Bidally AI",
      },
    });

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pW = PORTRAIT_W - 2 * MARGIN;

    buildCoverPage(doc, projectName, projectInfo, meta, pW);
    addFooter(doc, projectName);

    buildTOCPage(doc, projectName, meta, pW);

    buildExecutiveSummary(doc, projectName, meta, pW);

    buildProjectOverview(doc, projectName, meta, projectInfo, pW);

    buildSummaryByArea(doc, items, projectName);

    buildDetailedTakeoff(doc, items, projectName);

    buildHardwareSchedule(doc, meta, projectName);

    buildMaterialSpecs(doc, meta, projectName);

    buildDrawingIndex(doc, meta, projectName);

    doc.end();
  });
}

function buildCoverPage(doc: any, projectName: string, pi: ProjectInfo, meta: TakeoffMeta, pW: number) {
  const tb = meta?.title_block;
  let y = 120;

  doc.rect(0, 0, PORTRAIT_W, 80).fill(DARK_NAVY);
  doc.fontSize(14).fillColor(WHITE).text("BIDALLY AI", MARGIN, 28, { width: pW, align: "center" });
  doc.fontSize(8).fillColor(WHITE).text("A2Z Millwork Design LLC", MARGIN, 48, { width: pW, align: "center" });

  y = 110;
  doc.fontSize(22).fillColor(DARK_NAVY).text("Architectural Millwork", MARGIN, y, { width: pW, align: "center" });
  y += 30;
  doc.fontSize(22).fillColor(ACCENT_BLUE).text("Takeoff Report", MARGIN, y, { width: pW, align: "center" });
  y += 50;

  drawRule(doc, y, pW);
  y += 20;

  doc.fontSize(16).fillColor(DARK_NAVY).text(projectName, MARGIN, y, { width: pW, align: "center" });
  y += 40;

  const fields: [string, string][] = [
    ["Project Address", pi?.project_address || tb?.project_address || ""],
    ["Building Area", pi?.square_footage ? `${pi.square_footage} SF` : tb?.building_area || ""],
    ["Building Type", pi?.building_type || tb?.occupancy_type || ""],
    ["Drawing Set", `${tb?.revision || ""} — ${tb?.date || ""}`],
    ["", ""],
    ["Architect", pi?.architect_name || tb?.architect || ""],
    ["Architect Address", tb?.architect_address || ""],
    ["", ""],
    ["Client / Owner", pi?.client_name || tb?.client_name || ""],
    ["Client Address", tb?.client_address || ""],
    ["", ""],
    ["AWI Standard", pi?.awi_grade || tb?.applicable_standards || "Custom Grade"],
    ["", ""],
    ["Prepared By", "A2Z Millwork Design LLC"],
    ["Date", new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })],
  ];

  for (const [label, value] of fields) {
    if (!label) { y += 8; continue; }
    if (!value) continue;
    doc.fontSize(9).fillColor(GRAY).text(label + ":", MARGIN + 40, y, { continued: false });
    doc.fontSize(9).fillColor(BLACK).text(value, MARGIN + 180, y);
    y += 16;
  }
}

function buildTOCPage(doc: any, projectName: string, meta: TakeoffMeta, pW: number) {
  newPortraitPage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(16).fillColor(DARK_NAVY).text("Table of Contents", MARGIN, y);
  y += 30;
  drawRule(doc, y, pW);
  y += 15;

  const sections = [
    "1. Executive Summary",
    "2. Project Overview & General Millwork Notes",
    "3. Takeoff Summary by Area",
    "4. Detailed Millwork Takeoff",
    "5. Hardware Schedule",
    "6. Material Specifications",
    "7. Drawing Reference Index",
  ];

  for (const s of sections) {
    doc.fontSize(11).fillColor(DARK_NAVY).text(s, MARGIN + 20, y);
    y += 22;
  }
}

function buildExecutiveSummary(doc: any, projectName: string, meta: TakeoffMeta, pW: number) {
  newPortraitPage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(16).fillColor(DARK_NAVY).text("1. Executive Summary", MARGIN, y);
  y += 28;
  drawRule(doc, y, pW);
  y += 15;

  const summary = meta?.executive_summary || `This report presents the architectural millwork takeoff for ${projectName}. The analysis covers ${meta?.sheets_analyzed || 0} drawing sheets and identifies all millwork scope items organized by area and room.`;

  doc.fontSize(10).fillColor(BLACK).text(summary, MARGIN, y, { width: pW, lineGap: 4 });
}

function buildProjectOverview(doc: any, projectName: string, meta: TakeoffMeta, pi: ProjectInfo, pW: number) {
  newPortraitPage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(16).fillColor(DARK_NAVY).text("2. Project Overview & General Millwork Notes", MARGIN, y);
  y += 28;
  drawRule(doc, y, pW);
  y += 15;

  doc.fontSize(11).fillColor(DARK_NAVY).text("Project Overview", MARGIN, y);
  y += 18;

  const overviewLines = [
    `Project: ${projectName}`,
    pi?.project_address ? `Address: ${pi.project_address}` : "",
    pi?.square_footage ? `Building Area: ${pi.square_footage} SF` : "",
    pi?.building_type ? `Type: ${pi.building_type}` : "",
    pi?.architect_name ? `Architect: ${pi.architect_name}` : "",
    pi?.awi_grade ? `AWI Grade: ${pi.awi_grade}` : "",
    `Sheets Analyzed: ${meta?.sheets_analyzed || 0}`,
    `Overall AI Confidence: ${meta?.drawing_confidence || "Medium"}`,
  ].filter(Boolean);

  for (const line of overviewLines) {
    doc.fontSize(9).fillColor(BLACK).text(`  ${line}`, MARGIN, y);
    y += 14;
  }

  y += 10;
  if (meta?.general_millwork_notes) {
    doc.fontSize(11).fillColor(DARK_NAVY).text("General Millwork Notes", MARGIN, y);
    y += 18;
    doc.fontSize(8.5).fillColor(BLACK).text(meta.general_millwork_notes, MARGIN + 10, y, { width: pW - 20, lineGap: 3 });
  }

  if (meta?.general_notes) {
    y = doc.y + 15;
    doc.fontSize(11).fillColor(DARK_NAVY).text("General Notes", MARGIN, y);
    y += 18;
    doc.fontSize(8.5).fillColor(BLACK).text(meta.general_notes, MARGIN + 10, y, { width: pW - 20, lineGap: 3 });
  }
}

function buildSummaryByArea(doc: any, items: TakeoffItem[], projectName: string) {
  newLandscapePage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(14).fillColor(DARK_NAVY).text("3. Takeoff Summary by Area", MARGIN, y);
  y += 24;

  const cols = [
    { label: "Area / Room", width: 140 },
    { label: "Room #", width: 55 },
    { label: "Level", width: 65 },
    { label: "Scope of Work", width: 160 },
    { label: "Items", width: 45 },
    { label: "Qty", width: 40 },
    { label: "Drawing Ref", width: 90 },
    { label: "Scale", width: 85 },
  ];

  y = drawTableHeader(doc, cols, y);

  const levelMap = groupByLevelThenRoom(items);
  let dataIdx = 0;

  for (const [level, roomMap] of levelMap) {
    checkPage(doc, 30, projectName);
    y = doc.y > MARGIN + 10 ? doc.y : y;
    y = drawSubHeader(doc, level, y, cols.reduce((s, c) => s + c.width, 0));

    for (const [room, roomItems] of roomMap) {
      checkPage(doc, 20, projectName);
      y = doc.y > MARGIN + 10 ? Math.max(doc.y, y) : y;
      const scopes = [...new Set(roomItems.map(i => i.scope_of_work || i.category))].join(", ");
      const refs = [...new Set(roomItems.map(i => i.sheet_ref).filter(Boolean))].join(", ");
      const scales = [...new Set(roomItems.map(i => i.drawing_scale).filter(Boolean))].join(", ");
      const roomNums = [...new Set(roomItems.map(i => i.room_number).filter(Boolean))].join(", ");

      y = drawTableRow(doc, cols, [
        room, roomNums, level, scopes,
        String(roomItems.length), String(totalQty(roomItems)),
        refs, scales,
      ], y, dataIdx++);
    }
  }
  doc.y = y;
}

function buildDetailedTakeoff(doc: any, items: TakeoffItem[], projectName: string) {
  newLandscapePage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(14).fillColor(DARK_NAVY).text("4. Detailed Millwork Takeoff", MARGIN, y);
  y += 24;

  const cols = [
    { label: "#", width: 28 },
    { label: "Description", width: 140 },
    { label: "Material", width: 85 },
    { label: "Finish", width: 70 },
    { label: "Hardware", width: 80 },
    { label: "Qty", width: 32 },
    { label: "Dims", width: 65 },
    { label: "Unit", width: 30 },
    { label: "Dwg Ref", width: 55 },
    { label: "Notes", width: 95 },
  ];
  const totalW = cols.reduce((s, c) => s + c.width, 0);

  y = drawTableHeader(doc, cols, y);

  const levelMap = groupByLevelThenRoom(items);
  let dataIdx = 0;

  for (const [level, roomMap] of levelMap) {
    checkPage(doc, 36, projectName);
    y = doc.y > MARGIN + 10 ? Math.max(doc.y, y) : y;
    y = drawSubHeader(doc, level, y, totalW);

    for (const [room, roomItems] of roomMap) {
      checkPage(doc, 30, projectName);
      y = doc.y > MARGIN + 10 ? Math.max(doc.y, y) : y;
      y = drawSubHeader(doc, `  ${room}${roomItems[0]?.room_number ? ` (${roomItems[0].room_number})` : ""}`, y, totalW);

      for (const item of roomItems) {
        if (checkPage(doc, 22, projectName)) {
          y = MARGIN + 10;
          y = drawTableHeader(doc, cols, y);
        }

        const dims = [
          item.width_inches ? `W${item.width_inches}"` : "",
          item.height_inches ? `H${item.height_inches}"` : "",
          item.depth_inches ? `D${item.depth_inches}"` : "",
        ].filter(Boolean).join("×") || "—";

        y = drawTableRow(doc, cols, [
          String(item.item_number),
          `${item.item_name}${item.description ? ` — ${item.description}` : ""}`,
          item.material,
          item.finish,
          item.hardware || "",
          String(item.quantity),
          dims,
          item.unit,
          [item.sheet_ref, item.section_detail_ref].filter(Boolean).join(" / "),
          item.notes || "",
        ], y, dataIdx++);
      }
    }
  }
  doc.y = y;
}

function buildHardwareSchedule(doc: any, meta: TakeoffMeta, projectName: string) {
  const hw = meta?.hardware_schedule || [];
  if (!hw.length) return;

  newLandscapePage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(14).fillColor(DARK_NAVY).text("5. Hardware Schedule", MARGIN, y);
  y += 24;

  const cols = [
    { label: "#", width: 28 },
    { label: "Hardware Item", width: 120 },
    { label: "Manufacturer", width: 90 },
    { label: "Model #", width: 80 },
    { label: "Finish", width: 70 },
    { label: "Application", width: 110 },
    { label: "Qty", width: 40 },
    { label: "Notes", width: 140 },
  ];

  y = drawTableHeader(doc, cols, y);

  hw.forEach((h, i) => {
    if (checkPage(doc, 20, projectName)) {
      y = MARGIN + 10;
      y = drawTableHeader(doc, cols, y);
    }
    y = drawTableRow(doc, cols, [
      String(i + 1),
      h.item_name,
      h.manufacturer,
      h.model_number,
      h.finish,
      h.application || h.where_used,
      String(h.quantity),
      h.notes,
    ], y, i);
  });
  doc.y = y;
}

function buildMaterialSpecs(doc: any, meta: TakeoffMeta, projectName: string) {
  const mats = meta?.material_specs || [];
  if (!mats.length) return;

  newLandscapePage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(14).fillColor(DARK_NAVY).text("6. Material Specifications", MARGIN, y);
  y += 24;

  const cols = [
    { label: "#", width: 28 },
    { label: "Code", width: 50 },
    { label: "Category", width: 80 },
    { label: "Manufacturer", width: 80 },
    { label: "Product/Color", width: 100 },
    { label: "Description", width: 130 },
    { label: "Where Used", width: 120 },
    { label: "Est. Qty", width: 50 },
    { label: "Notes", width: 40 },
  ];

  y = drawTableHeader(doc, cols, y);

  mats.forEach((m, i) => {
    if (checkPage(doc, 20, projectName)) {
      y = MARGIN + 10;
      y = drawTableHeader(doc, cols, y);
    }
    y = drawTableRow(doc, cols, [
      String(i + 1),
      m.material_code,
      m.material_category,
      m.manufacturer,
      m.product_name,
      m.description,
      m.where_used,
      m.estimated_quantity,
      m.lead_time_notes || m.substitution_notes || "",
    ], y, i);
  });
  doc.y = y;
}

function buildDrawingIndex(doc: any, meta: TakeoffMeta, projectName: string) {
  const di = meta?.drawing_index || [];
  if (!di.length) return;

  newLandscapePage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(14).fillColor(DARK_NAVY).text("7. Drawing Reference Index", MARGIN, y);
  y += 24;

  const cols = [
    { label: "Page", width: 40 },
    { label: "Sheet #", width: 70 },
    { label: "Sheet Title", width: 200 },
    { label: "Scale", width: 80 },
    { label: "Category", width: 120 },
    { label: "Millwork", width: 60 },
    { label: "Millwork Type", width: 110 },
  ];

  y = drawTableHeader(doc, cols, y);

  di.forEach((d, i) => {
    if (checkPage(doc, 20, projectName)) {
      y = MARGIN + 10;
      y = drawTableHeader(doc, cols, y);
    }
    y = drawTableRow(doc, cols, [
      String(d.page_number),
      d.sheet_number,
      d.sheet_title,
      d.drawing_scale,
      d.category,
      d.contains_millwork ? "Yes" : "No",
      d.millwork_type,
    ], y, i);
  });
  doc.y = y;
}
