import PDFDocument from "pdfkit";
import {
  SCOPE_CATEGORY_COLORS,
  type RfiItem,
  type RfiMeta,
  groupRfiByScope,
  sortByPriority,
} from "./rfiTypes";
import { stampBidallyBadge } from "../lib/pdf-badge";

const NAVY = "#0D2B45";
const GOLD = "#C9A84C";
const WHITE = "#FFFFFF";
const LIGHT_GRAY = "#F5F5F5";

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

const PRIORITY_COLORS: Record<string, string> = {
  Critical: "#DC2626",
  High: "#EA580C",
  Medium: "#CA8A04",
  Low: "#2563EB",
};

const DIRECTED_TO_COLORS: Record<string, string> = {
  Architect: "#7C3AED",
  "General Contractor": "#EA580C",
  Engineer: "#2563EB",
  Owner: "#16A34A",
  "Design Team": "#EC4899",
};

export async function generateRfiPdf(
  items: RfiItem[],
  meta: RfiMeta,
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

    drawSummaryPage(doc, pw, ph, m, cw, items, meta);

    const grouped = groupRfiByScope(items);
    for (const [scope, scopeItems] of Object.entries(grouped)) {
      doc.addPage();
      drawScopeSection(doc, pw, ph, m, cw, scope, sortByPriority(scopeItems));
    }

    const range = (doc as any).bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      (doc as any).switchToPage(i);
      if (i > 0) {
        doc.fontSize(7).fillColor("#999999")
          .text(`Bidally AI — RFI Log — ${meta.project_name || projectInfo.project_name || "Project"}`, m, ph - 30, { width: cw * 0.7, align: "left" })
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
  meta: RfiMeta, projectInfo: Record<string, string>
) {
  doc.rect(0, 0, pw, ph).fill(NAVY);
  doc.rect(m, m, cw, 6).fill(GOLD);

  doc.fontSize(12).fillColor(GOLD).text("BIDALLY AI", m, m + 30, { width: cw });
  doc.fontSize(10).fillColor("#AAAAAA").text("by A2Z Millwork Design LLC", m, m + 48, { width: cw });

  const projectName = meta.project_name || projectInfo.project_name || "Untitled Project";
  doc.fontSize(36).fillColor(WHITE).text(projectName, m, ph * 0.3, { width: cw });
  doc.fontSize(16).fillColor(GOLD).text("RFI Log — Request for Information", m, ph * 0.3 + 60, { width: cw });

  const details: [string, string][] = [];
  if (projectInfo.client_name) details.push(["Client", projectInfo.client_name]);
  if (meta.architect || projectInfo.architect_name) details.push(["Architect", meta.architect || projectInfo.architect_name]);
  if (projectInfo.general_contractor) details.push(["General Contractor", projectInfo.general_contractor]);
  if (meta.date) details.push(["Drawing Date", meta.date]);
  details.push(["Total RFIs", String(meta.total_rfis)]);
  if (meta.critical_count > 0) details.push(["Critical", String(meta.critical_count)]);
  if (meta.high_count > 0) details.push(["High Priority", String(meta.high_count)]);
  details.push(["Sheets Reviewed", meta.sheets_reviewed.length > 0 ? meta.sheets_reviewed.join(", ") : "All"]);
  details.push(["Date Prepared", new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })]);

  let y = ph * 0.5;
  doc.fontSize(8).fillColor("#AAAAAA");
  for (const [label, value] of details) {
    doc.text(`${label}:`, m, y, { width: 140, continued: false });
    doc.fillColor(WHITE).text(value, m + 145, y);
    doc.fillColor("#AAAAAA");
    y += 16;
  }

  doc.rect(m, ph - m - 6, cw, 6).fill(GOLD);
  doc.fontSize(8).fillColor("#666666").text("Prepared by Bidally AI — bidally.ai", m, ph - m - 20, { width: cw, align: "center" });
}

function drawSummaryPage(
  doc: PDFKit.PDFDocument,
  pw: number, ph: number, m: number, cw: number,
  items: RfiItem[], meta: RfiMeta
) {
  doc.fontSize(18).fillColor(NAVY).text("RFI Summary", m, m);
  doc.moveTo(m, m + 25).lineTo(m + cw, m + 25).strokeColor(GOLD).lineWidth(2).stroke();

  let y = m + 40;

  doc.fontSize(12).fillColor(NAVY).text("Priority Breakdown", m, y);
  y += 20;
  const priorities = [
    { label: "Critical", count: meta.critical_count, color: PRIORITY_COLORS.Critical },
    { label: "High", count: meta.high_count, color: PRIORITY_COLORS.High },
    { label: "Medium", count: meta.medium_count, color: PRIORITY_COLORS.Medium },
    { label: "Low", count: meta.low_count, color: PRIORITY_COLORS.Low },
  ];
  for (const p of priorities) {
    doc.rect(m, y, 14, 14).fill(hexToRgb(p.color));
    doc.fontSize(10).fillColor(NAVY).text(`${p.label}: ${p.count}`, m + 22, y + 1);
    y += 22;
  }

  y += 15;
  doc.fontSize(12).fillColor(NAVY).text("By Directed To", m, y);
  y += 20;
  for (const [party, count] of Object.entries(meta.by_directed_to)) {
    const color = DIRECTED_TO_COLORS[party] || "#374151";
    doc.rect(m, y, 14, 14).fill(hexToRgb(color));
    doc.fontSize(10).fillColor(NAVY).text(`${party}: ${count}`, m + 22, y + 1);
    y += 22;
  }

  y += 15;
  doc.fontSize(12).fillColor(NAVY).text("By Scope Category", m, y);
  y += 20;
  for (const [scope, count] of Object.entries(meta.by_scope)) {
    const color = SCOPE_CATEGORY_COLORS[scope] || "#374151";
    doc.rect(m, y, 14, 14).fill(hexToRgb(color));
    doc.fontSize(10).fillColor(NAVY).text(`${scope}: ${count}`, m + 22, y + 1);
    y += 22;
    if (y > 700) { doc.addPage(); y = m; }
  }
}

function drawScopeSection(
  doc: PDFKit.PDFDocument,
  pw: number, ph: number, m: number, cw: number,
  scope: string, items: RfiItem[]
) {
  const scopeColor = SCOPE_CATEGORY_COLORS[scope] || "#374151";

  doc.rect(m, m, cw, 35).fill(hexToRgb(scopeColor));
  doc.fontSize(14).fillColor(WHITE).text(scope, m + 12, m + 10, { width: cw - 24 });

  let y = m + 50;
  doc.fontSize(9).fillColor("#888888");
  doc.text(`${items.length} RFI${items.length > 1 ? "s" : ""} in this scope category`, m, y);
  y += 20;

  for (const item of items) {
    if (y > 640) { doc.addPage(); y = m; }

    const priColor = PRIORITY_COLORS[item.priority] || "#CA8A04";
    const dirColor = DIRECTED_TO_COLORS[item.directed_to] || "#374151";

    doc.rect(m, y, 4, 0).fill(hexToRgb(priColor));

    const startY = y;

    doc.fontSize(10).fillColor(NAVY).text(`${item.id} — ${item.subject}`, m + 14, y, { width: cw - 150 });

    doc.rect(m + cw - 130, y, 60, 14).fill(hexToRgb(priColor));
    doc.fontSize(7).fillColor(WHITE).text(item.priority, m + cw - 128, y + 3, { width: 56, align: "center" });

    doc.rect(m + cw - 65, y, 60, 14).fill(hexToRgb(dirColor));
    doc.fontSize(6).fillColor(WHITE).text(item.directed_to, m + cw - 63, y + 3, { width: 56, align: "center" });

    y += 18;
    doc.fontSize(8).fillColor("#555555").text(item.description, m + 14, y, { width: cw - 30 });
    y = doc.y + 6;

    doc.fontSize(8).fillColor(NAVY).text("Suggested Question:", m + 14, y, { width: cw - 30 });
    y += 12;
    doc.fontSize(8).fillColor("#333333").text(`"${item.suggested_question}"`, m + 14, y, { width: cw - 30 });
    y = doc.y + 4;

    doc.fontSize(7).fillColor("#888888").text(`Why ${item.directed_to}: ${item.why_directed_to}`, m + 14, y, { width: cw - 30 });
    y = doc.y + 4;

    if (item.impact_if_unresolved) {
      doc.fontSize(7).fillColor("#DC2626").text(`Impact: ${item.impact_if_unresolved}`, m + 14, y, { width: cw - 30 });
      y = doc.y + 4;
    }

    const refs: string[] = [];
    if (item.sheet_ref) refs.push(`Sheet: ${item.sheet_ref}`);
    if (item.detail_ref) refs.push(`Detail: ${item.detail_ref}`);
    if (item.location) refs.push(`Location: ${item.location}`);
    if (item.related_spec_section) refs.push(`Spec: ${item.related_spec_section}`);
    if (refs.length) {
      doc.fontSize(7).fillColor("#999999").text(refs.join("  |  "), m + 14, y, { width: cw - 30 });
      y = doc.y + 4;
    }

    const blockHeight = y - startY;
    doc.rect(m, startY, 4, blockHeight).fill(hexToRgb(priColor));

    doc.rect(m + 4, startY - 2, cw - 4, 1).fill(hexToRgb("#E5E5E5"));

    y += 10;
  }
}
