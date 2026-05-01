import PDFDocument from "pdfkit";
import {
  TakeoffItem,
  TakeoffMeta,
  ProjectInfo,
  groupByLevelThenRoom,
  totalQty,
} from "./takeoffTypes";
import type { BrandingInput } from "../lib/pdf-builder";
import { getThemeForProfile, PLATFORM_NAME, DEFAULT_NAVY, DEFAULT_GOLD } from "../lib/brandTheme";

const DEFAULT_TAKEOFF_TAGLINE = "Manufacturer's Estimation Platform";
const MEDIUM_NAVY = "#2C3E6B";
const ACCENT_BLUE = "#4472C4";
const LIGHT_BLUE = "#D6E4F0";
const VERY_LIGHT_BLUE = "#EDF2F9";

function brandCompany(b?: BrandingInput): string {
  return getThemeForProfile(b).companyName;
}
function brandTagline(b?: BrandingInput): string {
  return (b?.companyTagline?.trim()) || DEFAULT_TAKEOFF_TAGLINE;
}
function dn(doc: any): string {
  return ((doc as any)?._theme?.navy as string) || DEFAULT_NAVY;
}
function gd(doc: any): string {
  return ((doc as any)?._theme?.gold as string) || DEFAULT_GOLD;
}
const WHITE = "#FFFFFF";
const BLACK = "#000000";
const GRAY = "#666666";

const PAGE_W = 792;
const PAGE_H = 612;
const MARGIN = 50;
const USABLE_W = PAGE_W - 2 * MARGIN;
const PORTRAIT_W = 612;
const PORTRAIT_H = 792;

function getBranding(doc: any): BrandingInput | undefined {
  return doc?._branding as BrandingInput | undefined;
}

function addFooter(doc: any, projectName: string) {
  const y = doc.page.height - 32;
  const branding = getBranding(doc);
  doc.save();
  doc.fontSize(7).fillColor(GRAY);
  doc.text(
    `${brandCompany(branding)} — Manufacturer's Takeoff | ${projectName}`,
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
  const maxY = doc.page.height - MARGIN - 40;
  if (doc.y + needed > maxY) {
    if (landscape) newLandscapePage(doc, projectName);
    else newPortraitPage(doc, projectName);
    return true;
  }
  return false;
}

function measureCellHeight(doc: any, text: string, width: number, fontSize: number): number {
  doc.save();
  doc.fontSize(fontSize);
  const h = doc.heightOfString(text || " ", { width: Math.max(width - 8, 10), lineGap: 1.5 });
  doc.restore();
  return h + 8;
}

function drawTableHeader(doc: any, cols: { label: string; width: number }[], y: number): number {
  const rowH = 22;
  const totalW = cols.reduce((s, c) => s + c.width, 0);
  doc.save();
  doc.rect(MARGIN, y, totalW, rowH).fill(dn(doc));
  let x = MARGIN;
  doc.fontSize(7.5).fillColor(WHITE);
  for (const col of cols) {
    doc.text(col.label, x + 4, y + 6, { width: col.width - 8, align: "left", lineBreak: false });
    x += col.width;
  }
  doc.restore();
  return y + rowH;
}

function measureTableRowHeight(doc: any, cols: { width: number }[], values: string[], fontSize = 7): number {
  let maxH = 18;
  for (let i = 0; i < cols.length; i++) {
    const h = measureCellHeight(doc, values[i] || "", cols[i].width, fontSize);
    if (h > maxH) maxH = h;
  }
  const HEADER_RESERVE = 22;
  const FOOTER_RESERVE = 40;
  const usableAfterHeader = doc.page.height - 2 * MARGIN - HEADER_RESERVE - FOOTER_RESERVE;
  return Math.min(maxH, Math.max(usableAfterHeader, 60));
}

function drawTableRow(doc: any, cols: { width: number }[], values: string[], y: number, idx: number): number {
  const fontSize = 7;
  const maxH = measureTableRowHeight(doc, cols, values, fontSize);

  const fill = idx % 2 === 0 ? LIGHT_BLUE : VERY_LIGHT_BLUE;
  const totalW = cols.reduce((s, c) => s + c.width, 0);
  doc.save();
  doc.rect(MARGIN, y, totalW, maxH).fill(fill);

  doc.save();
  doc.rect(MARGIN, y, totalW, maxH).strokeColor("#CCCCCC").lineWidth(0.25).stroke();
  let x = MARGIN;
  for (let i = 0; i < cols.length - 1; i++) {
    x += cols[i].width;
    doc.moveTo(x, y).lineTo(x, y + maxH).strokeColor("#DDDDDD").lineWidth(0.2).stroke();
  }
  doc.restore();

  x = MARGIN;
  doc.fontSize(fontSize).fillColor(BLACK);
  for (let i = 0; i < cols.length; i++) {
    const val = values[i] || "";
    doc.text(val, x + 4, y + 4, {
      width: cols[i].width - 8,
      height: maxH - 6,
      lineBreak: true,
      lineGap: 1.5,
    });
    x += cols[i].width;
  }
  doc.restore();
  return y + maxH;
}

function drawSubHeader(doc: any, text: string, y: number, totalWidth: number): number {
  const rowH = 18;
  doc.save();
  doc.rect(MARGIN, y, totalWidth, rowH).fill(MEDIUM_NAVY);
  doc.fontSize(8).fillColor(WHITE).text(text, MARGIN + 8, y + 4, { width: totalWidth - 16 });
  doc.restore();
  return y + rowH;
}

export async function generateTakeoffPDF(
  items: TakeoffItem[],
  meta: TakeoffMeta,
  projectInfo: ProjectInfo,
  branding?: BrandingInput,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const projectName = projectInfo?.project_name || meta?.project_name || "Millwork Takeoff";
    const tb = meta?.title_block;
    const companyName = brandCompany(branding);

    const doc = new PDFDocument({
      size: "LETTER",
      layout: "portrait",
      margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
      bufferPages: true,
      info: {
        Title: `${projectName} — Manufacturer's Millwork Takeoff`,
        Author: companyName,
        Creator: "Bidally AI",
      },
    });
    (doc as any)._branding = branding;
    (doc as any)._theme = getThemeForProfile(branding);

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pW = PORTRAIT_W - 2 * MARGIN;

    buildCoverPage(doc, projectName, projectInfo, meta, pW, items.length);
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

function buildCoverPage(doc: any, projectName: string, pi: ProjectInfo, meta: TakeoffMeta, pW: number, itemCount: number) {
  const tb = meta?.title_block;
  const branding = getBranding(doc);
  const company = brandCompany(branding).toUpperCase();
  const tagline = brandTagline(branding);

  doc.rect(0, 0, PORTRAIT_W, 85).fill(dn(doc));
  doc.fontSize(10).fillColor(gd(doc)).text(company, MARGIN, 22, { width: pW, align: "center" });
  doc.fontSize(16).fillColor(WHITE).text("BIDALLY AI", MARGIN, 38, { width: pW, align: "center" });
  doc.fontSize(8).fillColor(WHITE).text(tagline, MARGIN, 60, { width: pW, align: "center" });

  let y = 110;
  doc.fontSize(22).fillColor(dn(doc)).text("Manufacturer's Millwork", MARGIN, y, { width: pW, align: "center" });
  y += 30;
  doc.fontSize(22).fillColor(ACCENT_BLUE).text("Takeoff Report", MARGIN, y, { width: pW, align: "center" });
  y += 50;

  drawRule(doc, y, pW);
  y += 20;

  doc.fontSize(16).fillColor(dn(doc)).text(projectName, MARGIN, y, { width: pW, align: "center" });
  y += 40;

  const labelX = MARGIN + 30;
  const valX = MARGIN + 190;

  const sections: { title: string; items: [string, string][] }[] = [
    {
      title: "PROJECT",
      items: [
        ["Address", pi?.project_address || tb?.project_address || ""],
        ["Area", pi?.square_footage ? `${pi.square_footage} SF` : tb?.building_area || ""],
        ["Type", pi?.building_type || tb?.occupancy_type || ""],
        ["Drawing Set", `Rev. ${tb?.revision || "—"} — ${tb?.date || ""}`],
        ["AWI Standard", pi?.awi_grade || tb?.applicable_standards || "Custom Grade"],
      ],
    },
    {
      title: "ARCHITECT / DESIGNER",
      items: [
        ["Firm", pi?.architect_name || tb?.architect || ""],
        ["Address", tb?.architect_address || ""],
      ],
    },
    {
      title: "CLIENT / OWNER",
      items: [
        ["Name", pi?.client_name || tb?.client_name || ""],
        ["Address", tb?.client_address || ""],
      ],
    },
    {
      title: "MANUFACTURER",
      items: [
        ["Firm", brandCompany(branding)],
        ["Platform", "Bidally AI"],
        ["Takeoff Date", new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })],
        ["Sheets Analyzed", String(meta?.sheets_analyzed || 0)],
        ["Line Items", String(itemCount)],
        ["Confidence", meta?.drawing_confidence || "Medium"],
      ],
    },
  ];

  for (const section of sections) {
    doc.save();
    doc.rect(labelX - 10, y - 2, pW - 40, 16).fill(dn(doc));
    doc.fontSize(8).fillColor(WHITE).text(section.title, labelX - 6, y + 1);
    doc.restore();
    y += 20;

    for (const [label, value] of section.items) {
      if (!value) continue;
      doc.fontSize(9).fillColor(GRAY).text(`${label}:`, labelX, y);
      doc.fontSize(9).fillColor(BLACK).text(value, valX, y, { width: pW - (valX - MARGIN) - 20 });
      y += 15;
    }
    y += 8;
  }
}

function buildTOCPage(doc: any, projectName: string, meta: TakeoffMeta, pW: number) {
  newPortraitPage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(16).fillColor(dn(doc)).text("Table of Contents", MARGIN, y);
  y += 30;
  drawRule(doc, y, pW);
  y += 20;

  const sections = [
    "1. Executive Summary",
    "2. Project Overview & General Millwork Notes",
    "3. Takeoff Summary by Area",
    "4. Detailed Millwork Takeoff (Manufacturer's Scope)",
    "5. Hardware Schedule",
    "6. Material Specifications",
    "7. Drawing Reference Index",
  ];

  for (const s of sections) {
    doc.fontSize(11).fillColor(dn(doc)).text(s, MARGIN + 20, y);
    y += 24;
  }

  y += 30;
  doc.fontSize(9).fillColor(GRAY).text(
    "This document is prepared from the manufacturer's perspective for shop drawing development, material procurement, and fabrication planning. All millwork items are organized by building area and room to facilitate production scheduling and installation sequencing.",
    MARGIN + 20,
    y,
    { width: pW - 40, lineGap: 3 },
  );
}

function buildExecutiveSummary(doc: any, projectName: string, meta: TakeoffMeta, pW: number) {
  newPortraitPage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(16).fillColor(dn(doc)).text("1. Executive Summary", MARGIN, y);
  y += 28;
  drawRule(doc, y, pW);
  y += 18;

  const summary = meta?.executive_summary || `This manufacturer's takeoff report presents the complete architectural millwork scope for ${projectName}. The analysis covers ${meta?.sheets_analyzed || 0} drawing sheets and identifies all millwork items requiring fabrication, organized by building area and room for production planning.`;

  doc.fontSize(10).fillColor(BLACK).text(summary, MARGIN, y, { width: pW, lineGap: 5 });
}

function buildProjectOverview(doc: any, projectName: string, meta: TakeoffMeta, pi: ProjectInfo, pW: number) {
  newPortraitPage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(16).fillColor(dn(doc)).text("2. Project Overview & General Millwork Notes", MARGIN, y);
  y += 28;
  drawRule(doc, y, pW);
  y += 18;

  doc.fontSize(12).fillColor(dn(doc)).text("Project Overview", MARGIN, y);
  y += 20;

  const overviewLines = [
    `Project: ${projectName}`,
    pi?.project_address ? `Address: ${pi.project_address}` : "",
    pi?.square_footage ? `Building Area: ${pi.square_footage} SF` : "",
    pi?.building_type ? `Building Type: ${pi.building_type}` : "",
    pi?.architect_name ? `Architect: ${pi.architect_name}` : "",
    pi?.general_contractor ? `General Contractor: ${pi.general_contractor}` : "",
    pi?.awi_grade ? `AWI Grade: ${pi.awi_grade}` : "",
    `Sheets Analyzed: ${meta?.sheets_analyzed || 0}`,
    `Overall AI Confidence: ${meta?.drawing_confidence || "Medium"}`,
  ].filter(Boolean);

  for (const line of overviewLines) {
    doc.fontSize(9.5).fillColor(BLACK).text(`  ${line}`, MARGIN + 10, y, { width: pW - 20, lineGap: 2 });
    y += 16;
  }

  y += 14;
  if (meta?.general_millwork_notes) {
    doc.fontSize(12).fillColor(dn(doc)).text("General Millwork Notes (from Drawings)", MARGIN, y);
    y += 20;
    doc.fontSize(9).fillColor(BLACK).text(meta.general_millwork_notes, MARGIN + 10, y, { width: pW - 20, lineGap: 4 });
    y = doc.y + 14;
  }

  if (meta?.general_notes) {
    checkPage(doc, 60, projectName, false);
    y = doc.y > MARGIN + 10 ? doc.y : y;
    doc.fontSize(12).fillColor(dn(doc)).text("Additional Drawing Notes", MARGIN, y);
    y += 20;
    doc.fontSize(9).fillColor(BLACK).text(meta.general_notes, MARGIN + 10, y, { width: pW - 20, lineGap: 4 });
  }
}

function buildSummaryByArea(doc: any, items: TakeoffItem[], projectName: string) {
  newLandscapePage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(14).fillColor(dn(doc)).text("3. Takeoff Summary by Area", MARGIN, y);
  y += 26;

  const cols = [
    { label: "Area / Room", width: 130 },
    { label: "Room #", width: 50 },
    { label: "Level", width: 60 },
    { label: "Scope of Work", width: 150 },
    { label: "Items", width: 40 },
    { label: "Qty", width: 40 },
    { label: "Fab. Type", width: 90 },
    { label: "Drawing Ref", width: 70 },
    { label: "Scale", width: 62 },
  ];
  const totalW = cols.reduce((s, c) => s + c.width, 0);

  y = drawTableHeader(doc, cols, y);

  const levelMap = groupByLevelThenRoom(items);
  let dataIdx = 0;

  for (const [level, roomMap] of levelMap) {
    if (checkPage(doc, 40, projectName)) {
      y = MARGIN + 10;
      y = drawTableHeader(doc, cols, y);
    } else {
      y = doc.y > MARGIN + 10 ? Math.max(doc.y, y) : y;
    }
    y = drawSubHeader(doc, `▸ ${level}`, y, totalW);

    for (const [room, roomItems] of roomMap) {
      const scopes = [...new Set(roomItems.map(i => i.scope_of_work || i.category))].join(", ");
      const refs = [...new Set(roomItems.map(i => i.sheet_ref).filter(Boolean))].join(", ");
      const scales = [...new Set(roomItems.map(i => i.drawing_scale).filter(Boolean))].join(", ");
      const roomNums = [...new Set(roomItems.map(i => i.room_number).filter(Boolean))].join(", ");
      const fabTypes = [...new Set(roomItems.map(i => i.fabrication_type).filter(Boolean))].join(", ");

      const rowValues = [
        room, roomNums, level, scopes,
        String(roomItems.length), String(totalQty(roomItems)),
        fabTypes, refs, scales,
      ];
      doc.y = y;
      const rowH = measureTableRowHeight(doc, cols, rowValues);
      if (checkPage(doc, rowH + 4, projectName)) {
        y = MARGIN + 10;
        y = drawTableHeader(doc, cols, y);
      }
      y = drawTableRow(doc, cols, rowValues, y, dataIdx++);
    }
  }
  doc.y = y;
}

function buildDetailedTakeoff(doc: any, items: TakeoffItem[], projectName: string) {
  newLandscapePage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(14).fillColor(dn(doc)).text("4. Detailed Millwork Takeoff — Manufacturer's Scope", MARGIN, y);
  y += 26;

  const cols = [
    { label: "#", width: 24 },
    { label: "Millwork Item", width: 100 },
    { label: "Description", width: 120 },
    { label: "Material", width: 72 },
    { label: "Finish", width: 62 },
    { label: "Hardware", width: 80 },
    { label: "Qty", width: 28 },
    { label: "Dims (W×H×D)", width: 68 },
    { label: "Unit", width: 28 },
    { label: "Fab. Type", width: 60 },
    { label: "Dwg Ref", width: 50 },
  ];
  const totalW = cols.reduce((s, c) => s + c.width, 0);

  y = drawTableHeader(doc, cols, y);

  const levelMap = groupByLevelThenRoom(items);
  let dataIdx = 0;

  for (const [level, roomMap] of levelMap) {
    if (checkPage(doc, 40, projectName)) {
      y = MARGIN + 10;
      y = drawTableHeader(doc, cols, y);
    } else {
      y = doc.y > MARGIN + 10 ? Math.max(doc.y, y) : y;
    }
    y = drawSubHeader(doc, `▸ ${level}`, y, totalW);

    for (const [room, roomItems] of roomMap) {
      if (checkPage(doc, 34, projectName)) {
        y = MARGIN + 10;
        y = drawTableHeader(doc, cols, y);
      } else {
        y = doc.y > MARGIN + 10 ? Math.max(doc.y, y) : y;
      }
      y = drawSubHeader(doc, `  ${room}${roomItems[0]?.room_number ? ` (#${roomItems[0].room_number})` : ""}`, y, totalW);

      for (const item of roomItems) {
        const dims = [
          item.width_inches ? `${item.width_inches}"` : "",
          item.height_inches ? `${item.height_inches}"` : "",
          item.depth_inches ? `${item.depth_inches}"` : "",
        ].filter(Boolean).join(" × ") || "—";

        const rowValues = [
          String(item.item_number),
          item.item_name,
          item.description,
          item.material,
          item.finish,
          item.hardware || "",
          String(item.quantity),
          dims,
          item.unit,
          item.fabrication_type || "",
          [item.sheet_ref, item.section_detail_ref].filter(Boolean).join(" / "),
        ];
        doc.y = y;
        const rowH = measureTableRowHeight(doc, cols, rowValues);
        if (checkPage(doc, rowH + 4, projectName)) {
          y = MARGIN + 10;
          y = drawTableHeader(doc, cols, y);
        }

        y = drawTableRow(doc, cols, rowValues, y, dataIdx++);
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

  doc.fontSize(14).fillColor(dn(doc)).text("5. Hardware Schedule", MARGIN, y);
  y += 26;

  const cols = [
    { label: "#", width: 24 },
    { label: "Hardware Item", width: 110 },
    { label: "Manufacturer", width: 85 },
    { label: "Model / Catalog #", width: 80 },
    { label: "Finish", width: 65 },
    { label: "Application", width: 100 },
    { label: "Where Used", width: 100 },
    { label: "Qty", width: 35 },
    { label: "Notes", width: 93 },
  ];

  y = drawTableHeader(doc, cols, y);

  hw.forEach((h, i) => {
    const rowValues = [
      String(i + 1),
      h.item_name,
      h.manufacturer,
      h.model_number,
      h.finish,
      h.application || "",
      h.where_used || "",
      String(h.quantity),
      h.notes || "",
    ];
    doc.y = y;
    const rowH = measureTableRowHeight(doc, cols, rowValues);
    if (checkPage(doc, rowH + 4, projectName)) {
      y = MARGIN + 10;
      y = drawTableHeader(doc, cols, y);
    }
    y = drawTableRow(doc, cols, rowValues, y, i);
  });
  doc.y = y;
}

function buildMaterialSpecs(doc: any, meta: TakeoffMeta, projectName: string) {
  const mats = meta?.material_specs || [];
  if (!mats.length) return;

  newLandscapePage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(14).fillColor(dn(doc)).text("6. Material Specifications", MARGIN, y);
  y += 26;

  const cols = [
    { label: "#", width: 24 },
    { label: "Code", width: 45 },
    { label: "Category", width: 75 },
    { label: "Manufacturer", width: 80 },
    { label: "Product / Color", width: 90 },
    { label: "Description", width: 110 },
    { label: "Where Used", width: 100 },
    { label: "Est. Qty", width: 50 },
    { label: "Lead Time / Notes", width: 118 },
  ];

  y = drawTableHeader(doc, cols, y);

  mats.forEach((m, i) => {
    const rowValues = [
      String(i + 1),
      m.material_code,
      m.material_category,
      m.manufacturer,
      m.product_name,
      m.description,
      m.where_used,
      m.estimated_quantity,
      [m.lead_time_notes, m.substitution_notes].filter(Boolean).join(" | "),
    ];
    doc.y = y;
    const rowH = measureTableRowHeight(doc, cols, rowValues);
    if (checkPage(doc, rowH + 4, projectName)) {
      y = MARGIN + 10;
      y = drawTableHeader(doc, cols, y);
    }
    y = drawTableRow(doc, cols, rowValues, y, i);
  });
  doc.y = y;
}

function buildDrawingIndex(doc: any, meta: TakeoffMeta, projectName: string) {
  const di = meta?.drawing_index || [];
  if (!di.length) return;

  newLandscapePage(doc, projectName);
  let y = MARGIN;

  doc.fontSize(14).fillColor(dn(doc)).text("7. Drawing Reference Index", MARGIN, y);
  y += 26;

  const cols = [
    { label: "Page", width: 38 },
    { label: "Sheet #", width: 65 },
    { label: "Sheet Title", width: 190 },
    { label: "Scale", width: 75 },
    { label: "Category", width: 110 },
    { label: "Millwork", width: 55 },
    { label: "Millwork Type / Scope", width: 159 },
  ];

  y = drawTableHeader(doc, cols, y);

  di.forEach((d, i) => {
    const rowValues = [
      String(d.page_number),
      d.sheet_number,
      d.sheet_title,
      d.drawing_scale,
      d.category,
      d.contains_millwork ? "Yes" : "No",
      d.millwork_type,
    ];
    doc.y = y;
    const rowH = measureTableRowHeight(doc, cols, rowValues);
    if (checkPage(doc, rowH + 4, projectName)) {
      y = MARGIN + 10;
      y = drawTableHeader(doc, cols, y);
    }
    y = drawTableRow(doc, cols, rowValues, y, i);
  });
  doc.y = y;
}
