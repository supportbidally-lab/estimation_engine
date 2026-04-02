import PDFDocument from "pdfkit";
import {
  CATEGORY_COLORS,
  type ScopeItem,
  type ScopeMeta,
  type ClarificationItem,
  type ScopeCategory,
  groupScopeByRoom,
} from "./scopeTypes";
import { stampBidallyBadge } from "../lib/pdf-badge";

const NAVY = "#0D2B45";
const GOLD = "#C9A84C";
const CREAM = "#FAFAF8";
const WHITE = "#FFFFFF";
const LIGHT_GRAY = "#F5F5F5";

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  included: { label: "IN SCOPE", color: "#16A34A" },
  excluded: { label: "EXCLUDED / NIC", color: "#DC2626" },
  by_others: { label: "BY OTHERS", color: "#EA580C" },
  needs_clarification: { label: "NEEDS CLARIFICATION", color: "#CA8A04" },
};

export async function generateScopeReferencePdf(
  items: ScopeItem[],
  meta: ScopeMeta,
  projectInfo: Record<string, string>,
  opts?: { tier?: string },
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "LETTER", margin: 50, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pw = 612;
    const ph = 792;
    const m = 50;
    const cw = pw - 2 * m;

    drawCoverPage(doc, pw, ph, m, cw, meta, projectInfo);
    doc.addPage();

    drawColorLegend(doc, pw, m, cw);
    doc.addPage();

    drawScopeSummary(doc, pw, m, cw, items, meta);

    const grouped = groupScopeByRoom(items);
    for (const [roomKey, roomItems] of Object.entries(grouped)) {
      doc.addPage();
      drawRoomSection(doc, pw, m, cw, roomKey, roomItems);
    }

    if (meta.conflicts?.length > 0) {
      doc.addPage();
      drawConflictsPage(doc, pw, m, cw, meta);
    }

    const range = (doc as any).bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      (doc as any).switchToPage(i);
      if (i > 0) {
        doc.fontSize(7).fillColor("#999999")
          .text(`Bidally AI — Scope of Work Reference — ${meta.project_name || projectInfo.project_name || "Project"}`, m, ph - 30, { width: cw * 0.7, align: "left" })
          .text(`Page ${i + 1} of ${range.count}`, m, ph - 30, { width: cw, align: "right" });
      }
    }

    if (!opts?.tier || opts.tier === "community") {
      stampBidallyBadge(doc);
    }

    doc.end();
  });
}

function drawCoverPage(
  doc: PDFKit.PDFDocument,
  pw: number, ph: number, m: number, cw: number,
  meta: ScopeMeta, projectInfo: Record<string, string>
) {
  doc.rect(0, 0, pw, ph).fill(NAVY);

  doc.rect(m, m, cw, 6).fill(GOLD);

  doc.fontSize(12).fillColor(GOLD).text("BIDALLY AI", m, m + 30, { width: cw });
  doc.fontSize(10).fillColor("#AAAAAA").text("by A2Z Millwork Design LLC", m, m + 48, { width: cw });

  const projectName = meta.project_name || projectInfo.project_name || "Untitled Project";
  doc.fontSize(36).fillColor(WHITE).text(projectName, m, ph * 0.3, { width: cw });

  doc.fontSize(16).fillColor(GOLD).text("Scope of Work Reference", m, ph * 0.3 + 60, { width: cw });

  const details: [string, string][] = [];
  if (projectInfo.client_name) details.push(["Client", projectInfo.client_name]);
  if (meta.architect) details.push(["Architect", meta.architect]);
  if (meta.date) details.push(["Drawing Date", meta.date]);
  if (meta.revision) details.push(["Revision", meta.revision]);
  if (projectInfo.project_type) details.push(["Project Type", projectInfo.project_type]);
  if (projectInfo.building_type) details.push(["Building Type", projectInfo.building_type]);
  if (projectInfo.awi_grade) details.push(["AWI Grade", projectInfo.awi_grade]);
  details.push(["Total Items", String(meta.total_items)]);
  details.push(["In Scope", String(meta.included_count)]);
  details.push(["Excluded / NIC", String(meta.excluded_count)]);
  if (meta.clarification_count > 0) details.push(["Needs Clarification", String(meta.clarification_count)]);
  details.push(["Date Prepared", new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })]);

  let y = ph * 0.5;
  doc.fontSize(8).fillColor("#AAAAAA");
  for (const [label, value] of details) {
    doc.text(`${label}:`, m, y, { width: 120, continued: false });
    doc.fillColor(WHITE).text(value, m + 125, y);
    doc.fillColor("#AAAAAA");
    y += 16;
  }

  doc.rect(m, ph - m - 6, cw, 6).fill(GOLD);
  doc.fontSize(8).fillColor("#666666").text("Prepared by Bidally AI — bidally.ai", m, ph - m - 20, { width: cw, align: "center" });
}

function drawColorLegend(doc: PDFKit.PDFDocument, pw: number, m: number, cw: number) {
  doc.fontSize(18).fillColor(NAVY).text("Color Legend", m, m);
  doc.fontSize(9).fillColor("#666666").text("Each millwork category is assigned a distinct color used throughout this document.", m, m + 25, { width: cw });

  doc.moveTo(m, m + 45).lineTo(m + cw, m + 45).strokeColor(GOLD).lineWidth(2).stroke();

  let y = m + 60;
  const entries = Object.entries(CATEGORY_COLORS) as [ScopeCategory, { hex: string; label: string }][];

  for (const [category, { hex, label }] of entries) {
    const rgb = hexToRgb(hex);
    doc.rect(m, y, 20, 16).fill(rgb);
    doc.fontSize(11).fillColor(NAVY).text(category, m + 30, y + 2);
    doc.fontSize(9).fillColor("#888888").text(`(${label})`, m + 250, y + 3);
    y += 28;
  }

  y += 20;
  doc.fontSize(14).fillColor(NAVY).text("Inclusion Status Markers", m, y);
  y += 25;

  for (const [, { label, color }] of Object.entries(STATUS_LABELS)) {
    const rgb = hexToRgb(color);
    doc.rect(m, y, 20, 16).fill(rgb);
    doc.fontSize(11).fillColor(NAVY).text(label, m + 30, y + 2);
    y += 28;
  }
}

function drawScopeSummary(
  doc: PDFKit.PDFDocument, pw: number, m: number, cw: number,
  items: ScopeItem[], meta: ScopeMeta
) {
  doc.fontSize(18).fillColor(NAVY).text("Scope Summary", m, m);
  doc.moveTo(m, m + 25).lineTo(m + cw, m + 25).strokeColor(GOLD).lineWidth(2).stroke();

  let y = m + 40;

  const catCounts: Record<string, { total: number; included: number; excluded: number }> = {};
  for (const item of items) {
    const cat = item.category;
    if (!catCounts[cat]) catCounts[cat] = { total: 0, included: 0, excluded: 0 };
    catCounts[cat].total++;
    if (item.inclusion_status === "included") catCounts[cat].included++;
    else catCounts[cat].excluded++;
  }

  doc.fontSize(9).fillColor("#888888");
  doc.text("Category", m, y, { width: 200 });
  doc.text("Total", m + 250, y, { width: 50 });
  doc.text("Included", m + 310, y, { width: 60 });
  doc.text("Excluded", m + 380, y, { width: 60 });
  y += 18;

  doc.moveTo(m, y - 3).lineTo(m + cw, y - 3).strokeColor("#E5E5E5").lineWidth(1).stroke();

  for (const [cat, counts] of Object.entries(catCounts)) {
    const catColor = (CATEGORY_COLORS as any)[cat];
    if (catColor) {
      doc.rect(m, y, 12, 12).fill(hexToRgb(catColor.hex));
    }
    doc.fontSize(10).fillColor(NAVY).text(cat, m + 18, y);
    doc.text(String(counts.total), m + 250, y, { width: 50 });
    doc.fillColor("#16A34A").text(String(counts.included), m + 310, y, { width: 60 });
    doc.fillColor("#DC2626").text(String(counts.excluded), m + 380, y, { width: 60 });
    doc.fillColor(NAVY);
    y += 22;
  }

  y += 10;
  doc.moveTo(m, y).lineTo(m + cw, y).strokeColor(GOLD).lineWidth(1).stroke();
  y += 8;
  doc.fontSize(11).fillColor(NAVY).font("Helvetica-Bold")
    .text("TOTAL", m + 18, y)
    .text(String(items.length), m + 250, y);
  doc.font("Helvetica");

  if (meta.sheets?.length > 0) {
    y += 40;
    doc.fontSize(14).fillColor(NAVY).text("Sheet Index", m, y);
    y += 22;
    doc.fontSize(8).fillColor("#888888");
    doc.text("Sheet #", m, y, { width: 80 });
    doc.text("Title", m + 85, y, { width: 200 });
    doc.text("Type", m + 290, y, { width: 100 });
    doc.text("Millwork?", m + 400, y, { width: 60 });
    y += 14;

    for (const sheet of meta.sheets) {
      doc.fontSize(9).fillColor(NAVY);
      doc.text(sheet.sheet_number, m, y, { width: 80 });
      doc.text(sheet.sheet_title, m + 85, y, { width: 200 });
      doc.text(sheet.drawing_type, m + 290, y, { width: 100 });
      doc.fillColor(sheet.has_millwork ? "#16A34A" : "#999999")
        .text(sheet.has_millwork ? "Yes" : "No", m + 400, y, { width: 60 });
      y += 16;
      if (y > 700) {
        doc.addPage();
        y = m;
      }
    }
  }
}

function drawRoomSection(
  doc: PDFKit.PDFDocument, pw: number, m: number, cw: number,
  roomKey: string, items: ScopeItem[]
) {
  doc.rect(m, m, cw, 35).fill(NAVY);
  doc.fontSize(14).fillColor(WHITE).text(roomKey, m + 12, m + 10, { width: cw - 24 });

  let y = m + 50;
  doc.fontSize(9).fillColor("#888888");
  doc.text(`${items.length} millwork item${items.length > 1 ? "s" : ""} in this area`, m, y);
  y += 20;

  for (const item of items) {
    if (y > 680) {
      doc.addPage();
      y = m;
    }

    const catColor = (CATEGORY_COLORS as any)[item.category];
    const statusInfo = STATUS_LABELS[item.inclusion_status] || STATUS_LABELS.included;

    doc.rect(m, y, 4, 55).fill(catColor ? hexToRgb(catColor.hex) : hexToRgb("#999999"));

    doc.rect(m + 4, y, cw - 4, 55).fill(LIGHT_GRAY);

    doc.fontSize(11).fillColor(NAVY).text(`${item.id} — ${item.item_name}`, m + 14, y + 5, { width: cw - 150 });

    const statusRgb = hexToRgb(statusInfo.color);
    doc.rect(m + cw - 120, y + 4, 110, 16).fill(statusRgb);
    doc.fontSize(7).fillColor(WHITE).text(statusInfo.label, m + cw - 118, y + 8, { width: 106, align: "center" });

    doc.fontSize(8).fillColor("#555555");
    const desc = item.description || `${item.quantity} ${item.unit} — ${item.material}, ${item.finish}`;
    doc.text(desc, m + 14, y + 22, { width: cw - 30, lineBreak: true });

    const refs: string[] = [];
    if (item.sheet_ref_plan) refs.push(`Plan: ${item.sheet_ref_plan}`);
    if (item.sheet_ref_elevation) refs.push(`Elev: ${item.sheet_ref_elevation}`);
    if (item.category) refs.push(`Cat: ${item.category}`);
    if (refs.length) {
      doc.fontSize(7).fillColor("#999999").text(refs.join("  |  "), m + 14, y + 42, { width: cw - 30 });
    }

    y += 65;
  }
}

function drawConflictsPage(
  doc: PDFKit.PDFDocument, pw: number, m: number, cw: number,
  meta: ScopeMeta
) {
  doc.fontSize(18).fillColor(NAVY).text("Conflicts & Issues", m, m);
  doc.moveTo(m, m + 25).lineTo(m + cw, m + 25).strokeColor("#DC2626").lineWidth(2).stroke();

  let y = m + 40;
  for (const conflict of meta.conflicts) {
    if (y > 700) { doc.addPage(); y = m; }
    const sevColor = conflict.severity === "Critical" ? "#DC2626" : conflict.severity === "Warning" ? "#EA580C" : "#2563EB";
    doc.rect(m, y, 4, 30).fill(hexToRgb(sevColor));
    doc.fontSize(9).fillColor(NAVY).text(`[${conflict.severity}] ${conflict.type}`, m + 12, y + 2, { width: cw - 20 });
    doc.fontSize(8).fillColor("#555555").text(conflict.description, m + 12, y + 14, { width: cw - 20 });
    if (conflict.sheet_ref) {
      doc.fontSize(7).fillColor("#999999").text(`Sheet: ${conflict.sheet_ref}`, m + 12, y + 26);
    }
    y += 40;
  }
}

export async function generateClarificationPdf(
  clarificationItems: ScopeItem[],
  clarifications: ClarificationItem[],
  projectInfo: Record<string, string>,
  opts?: { tier?: string },
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "LETTER", margin: 50, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const m = 50;
    const pw = 612;
    const cw = pw - 2 * m;

    doc.fontSize(18).fillColor(NAVY).text("Clarification / RFI List", m, m);
    doc.fontSize(10).fillColor("#666666").text(
      `Project: ${projectInfo.project_name || "—"}  |  Date: ${new Date().toLocaleDateString()}`,
      m, m + 25, { width: cw }
    );
    doc.moveTo(m, m + 42).lineTo(m + cw, m + 42).strokeColor(GOLD).lineWidth(2).stroke();

    let y = m + 55;
    let num = 1;

    for (const clr of clarifications) {
      if (y > 700) { doc.addPage(); y = m; }
      const priColor = clr.priority === "High" ? "#DC2626" : clr.priority === "Medium" ? "#EA580C" : "#2563EB";
      doc.rect(m, y, cw, 1).fill(hexToRgb("#E5E5E5"));
      y += 5;
      doc.fontSize(10).fillColor(NAVY).text(`${num}. ${clr.question}`, m, y, { width: cw - 100 });
      doc.fontSize(7).fillColor(hexToRgb(priColor)).text(`[${clr.priority}]`, m + cw - 80, y + 1);
      y += 16;
      if (clr.context) {
        doc.fontSize(8).fillColor("#555555").text(clr.context, m + 15, y, { width: cw - 30 });
        y += 14;
      }
      if (clr.sheet_ref) {
        doc.fontSize(7).fillColor("#999999").text(`Sheet Ref: ${clr.sheet_ref}  |  Item: ${clr.item_ref}`, m + 15, y);
        y += 12;
      }
      y += 8;
      num++;
    }

    if (clarificationItems.length > 0 && clarifications.length > 0) {
      y += 10;
      doc.fontSize(12).fillColor(NAVY).text("Items Needing Clarification", m, y);
      y += 20;
    }

    for (const item of clarificationItems) {
      if (y > 700) { doc.addPage(); y = m; }
      doc.fontSize(9).fillColor(NAVY).text(`${item.id} — ${item.item_name}`, m, y, { width: cw });
      y += 14;
      doc.fontSize(8).fillColor("#555555").text(item.description || item.notes, m + 15, y, { width: cw - 30 });
      y += 14;
      doc.fontSize(7).fillColor("#999999").text(`Location: ${item.location_room}  |  Plan: ${item.sheet_ref_plan}  |  Elev: ${item.sheet_ref_elevation}`, m + 15, y);
      y += 20;
    }

    if (!opts?.tier || opts.tier === "community") {
      stampBidallyBadge(doc);
    }

    doc.end();
  });
}
