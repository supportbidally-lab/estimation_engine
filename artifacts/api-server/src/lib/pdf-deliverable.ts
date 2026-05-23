import PDFDocument from "pdfkit";
import type { EstimateResult } from "./estimate";
import { stampBidallyBadge } from "./pdf-badge";

const RATE_LOW = 38;
const RATE_HIGH = 65;

const NAVY = "#0D2B45";
const GOLD = "#C9A84C";
const CREAM = "#FAF3E0";
const LGRAY = "#F4F3EF";
const WHITE = "#FFFFFF";
const DARK = "#1a1a18";
const MID = "#4a4a46";
const LIGHT_TEXT = "#8a8880";
const ACCENT_BLUE = "#163855";

interface ScopeItem {
  item: string;
  category?: string;
  unit: string;
  qty: number;
  baseHours: number;
  drawingRefs?: string[];
  notes?: string;
}

interface ScopeRoom {
  room: string;
  roomType?: string;
  items: ScopeItem[];
}

interface ScopeLevel {
  level: string;
  rooms: ScopeRoom[];
}

interface RfiItem {
  id: string;
  subject: string;
  description: string;
  drawingRef?: string;
  priority: string;
  discipline: string;
}

interface RiskItem {
  id: string;
  title: string;
  description: string;
  severity: string;
  category: string;
  mitigation: string;
}

interface ProjectReport {
  executiveSummary?: string;
  complexityRating?: string;
  complexityFactors?: string[];
  drawingCoverage?: Record<string, string>;
  recommendations?: string[];
}

interface ScopeData {
  projectType?: string;
  buildingLevels?: number;
  drawingTypesFound?: string[];
  detailingLevel?: string;
  totalItems?: number;
  totalBaseHours?: number;
  scopeSummary?: Record<string, { count: number; hours: number }>;
  projectCrux?: string;
  keyRisks?: string[];
  rfis?: RfiItem[];
  riskAnalysis?: RiskItem[];
  projectReport?: ProjectReport;
  levels: ScopeLevel[];
}

interface ProjectInfo {
  projectName?: string;
  company?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
}

interface Params {
  detailMult?: number;
  awiMult?: number;
  schedMult?: number;
  awiGrade?: string;
  software?: string;
}

type DeliverableType = "takeoff" | "scope" | "rfi" | "project-report" | "estimation" | "risk-analysis";

function createDoc(): InstanceType<typeof PDFDocument> {
  return new PDFDocument({
    size: "A4",
    margins: { top: 40, bottom: 60, left: 48, right: 48 },
    bufferPages: true,
  });
}

function docToBase64(doc: InstanceType<typeof PDFDocument>): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks).toString("base64")));
    doc.on("error", reject);
  });
}

function getDocMetrics(doc: InstanceType<typeof PDFDocument>) {
  const L = doc.page.margins.left;
  const PW = doc.page.width - L - doc.page.margins.right;
  const R = L + PW;
  const PAGE_BOTTOM = doc.page.height - doc.page.margins.bottom;
  return { L, PW, R, PAGE_BOTTOM };
}

function textHeight(doc: InstanceType<typeof PDFDocument>, text: string, fontSize: number, width: number, lineGap = 0): number {
  doc.fontSize(fontSize);
  return doc.heightOfString(text, { width, lineGap }) + 2;
}

function drawHeader(
  doc: InstanceType<typeof PDFDocument>,
  title: string,
  subtitle: string,
  pi: ProjectInfo,
  refNum: string,
  today: string
) {
  const { L, PW, R } = getDocMetrics(doc);

  doc.rect(0, 0, doc.page.width, 100).fill(NAVY);
  doc.rect(0, 100, doc.page.width, 3).fill(GOLD);

  doc.fontSize(16).fillColor(WHITE).text("Bid", L, 25, { continued: true });
  doc.fillColor(GOLD).text("ally ", { continued: true });
  doc.fillColor(WHITE).text("AI", { continued: true });
  doc.fontSize(9).fillColor("rgba(255,255,255,0.4)").text("  by A2Z Millwork Design LLC");

  doc.fontSize(7).fillColor("rgba(255,255,255,0.35)").text(
    "3800 N Lamar Blvd #200, Austin TX 78756  ·  support@bidally.ai  ·  +1 (512) 547-6984",
    L, 55
  );

  const rightX = R - 220;
  doc.fontSize(7).fillColor("rgba(255,255,255,0.5)").text(title.toUpperCase(), rightX, 25, { width: 220, align: "right" });
  doc.fontSize(11).fillColor(GOLD).text(refNum, rightX, 42, { width: 220, align: "right" });
  doc.fontSize(8).fillColor("rgba(255,255,255,0.55)").text(today, rightX, 58, { align: "right", width: 220 });

  let y = 112;

  const projName = pi.projectName || "Project";
  const clientName = [pi.firstName, pi.lastName].filter(Boolean).join(" ") || pi.company || "Valued Client";
  doc.rect(L, y, PW, 32).fill(LGRAY);
  doc.fontSize(8).fillColor(NAVY).text("Project: ", L + 14, y + 6, { continued: true });
  doc.fillColor(DARK).text(projName);
  doc.fontSize(8).fillColor(NAVY).text("Client: ", L + 14, y + 18, { continued: true });
  doc.fillColor(DARK).text(clientName);

  return y + 40;
}

function drawFooterOnAllPages(doc: InstanceType<typeof PDFDocument>, refNum: string) {
  const { L, PW } = getDocMetrics(doc);
  const totalPages = doc.bufferedPageRange();
  for (let i = 0; i < totalPages.count; i++) {
    doc.switchToPage(i);
    const fy = doc.page.height - 35;
    doc.save();
    doc.rect(L, fy, PW, 0.5).fill("#E0DED8");
    doc.fontSize(6).fillColor(LIGHT_TEXT);
    doc.text(`Bidally AI  ·  A2Z Millwork Design LLC  ·  Ref: ${refNum}`, L, fy + 6, { width: PW * 0.7 });
    doc.text(`Page ${i + 1}`, L, fy + 6, { width: PW, align: "right" });
    doc.restore();
  }
}

function sectionTitle(doc: InstanceType<typeof PDFDocument>, title: string, y: number): number {
  const { L, PW, PAGE_BOTTOM } = getDocMetrics(doc);
  if (y + 34 > PAGE_BOTTOM) { doc.addPage(); y = doc.page.margins.top + 10; }
  y += 8;
  doc.rect(L, y, PW, 26).fill(NAVY);
  doc.fontSize(9).fillColor(GOLD).text(title, L + 14, y + 8, { characterSpacing: 1.5 });
  return y + 30;
}

function ensureSpace(doc: InstanceType<typeof PDFDocument>, needed: number, y: number): number {
  const { PAGE_BOTTOM } = getDocMetrics(doc);
  if (y + needed > PAGE_BOTTOM) { doc.addPage(); return doc.page.margins.top + 10; }
  return y;
}

function genRefNum(): string {
  const d = new Date();
  return `A2Z-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
}

export async function buildDeliverablePdf(
  type: DeliverableType,
  scope: ScopeData,
  pi: ProjectInfo,
  params: Params,
  est: EstimateResult,
  opts?: { tier?: string }
): Promise<string> {
  const doc = createDoc();
  const promise = docToBase64(doc);
  const refNum = genRefNum();
  const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const detailMult = Number(params.detailMult || 1.35);
  const awiMult = Number(params.awiMult || 1.0);

  const titles: Record<DeliverableType, [string, string]> = {
    "takeoff": ["Online Takeoff Report", "Detailed millwork item takeoff extracted from architectural drawings"],
    "scope": ["Scope of Work Report", "Complete scope overview with categorized items"],
    "rfi": ["RFI Log", "Requests for Information generated from drawing analysis"],
    "project-report": ["Project Intelligence Report", "Executive summary, complexity analysis, and recommendations"],
    "estimation": ["Cost Estimation Report", "Ballpark estimate with hours breakdown and pricing"],
    "risk-analysis": ["Risk Analysis Report", "Identified risks with severity ratings and mitigations"],
  };

  const [title, subtitle] = titles[type];
  let y = drawHeader(doc, title, subtitle, pi, refNum, today);

  const { L, PW, R, PAGE_BOTTOM } = getDocMetrics(doc);

  switch (type) {
    case "takeoff": {
      y = sectionTitle(doc, "DETAILED TAKEOFF — ITEM BY ITEM", y);

      const COL = {
        item: { x: L + 14, w: 185 },
        cat:  { x: L + 204, w: 60 },
        unit: { x: L + 268, w: 35 },
        qty:  { x: L + 308, w: 32 },
        base: { x: L + 345, w: 42 },
        adj:  { x: L + 392, w: 42 },
        refs: { x: L + 438, w: PW - 438 + L },
      };

      function drawTableHeader(yPos: number): number {
        doc.rect(L, yPos, PW, 20).fill(ACCENT_BLUE);
        doc.fontSize(6.5).fillColor("rgba(255,255,255,0.7)");
        doc.text("Millwork Item", COL.item.x, yPos + 6, { width: COL.item.w });
        doc.text("Category", COL.cat.x, yPos + 6, { width: COL.cat.w, align: "center" });
        doc.text("Unit", COL.unit.x, yPos + 6, { width: COL.unit.w, align: "center" });
        doc.text("Qty", COL.qty.x, yPos + 6, { width: COL.qty.w, align: "center" });
        doc.text("Base", COL.base.x, yPos + 6, { width: COL.base.w, align: "center" });
        doc.text("Adj Hrs", COL.adj.x, yPos + 6, { width: COL.adj.w, align: "center" });
        doc.text("Dwg Refs", COL.refs.x, yPos + 6, { width: COL.refs.w });
        return yPos + 20;
      }

      y = drawTableHeader(y);
      let rowIdx = 0;

      for (const lv of scope.levels || []) {
        y = ensureSpace(doc, 26, y);
        doc.rect(L, y, PW, 24).fill(NAVY);
        doc.fontSize(8.5).fillColor(GOLD).text(`▸  ${lv.level}`, L + 14, y + 7);
        y += 24;

        for (const rm of lv.rooms || []) {
          y = ensureSpace(doc, 22, y);
          doc.rect(L, y, PW, 20).fill(CREAM);
          doc.fontSize(7.5).fillColor(NAVY).text(`${rm.room}${rm.roomType ? ` (${rm.roomType})` : ""}`, L + 24, y + 6);
          y += 20;

          for (const it of rm.items || []) {
            const adj = Math.round(it.baseHours * detailMult * awiMult * 10) / 10;
            const refs = (it.drawingRefs || []).join(", ");
            const itemH = textHeight(doc, it.item, 7.5, COL.item.w);
            const refsH = refs ? textHeight(doc, refs, 6.5, COL.refs.w) : 0;
            const notesH = it.notes ? textHeight(doc, it.notes, 6.5, COL.item.w + COL.cat.w) : 0;
            const rowH = Math.max(20, itemH + 6, refsH + 6) + (notesH > 0 ? notesH + 2 : 0);

            y = ensureSpace(doc, rowH + 2, y);
            if (y <= doc.page.margins.top + 12) y = drawTableHeader(y);

            doc.rect(L, y, PW, rowH).fill(rowIdx % 2 === 0 ? LGRAY : WHITE);
            doc.fontSize(7.5).fillColor(DARK).text(it.item, COL.item.x, y + 5, { width: COL.item.w });
            doc.fontSize(6.5).fillColor(LIGHT_TEXT).text(it.category || "—", COL.cat.x, y + 6, { width: COL.cat.w, align: "center" });
            doc.fontSize(7.5).fillColor(MID).text(it.unit, COL.unit.x, y + 5, { width: COL.unit.w, align: "center" });
            doc.fontSize(7.5).fillColor(DARK).text(String(it.qty), COL.qty.x, y + 5, { width: COL.qty.w, align: "center" });
            doc.fontSize(7.5).fillColor(LIGHT_TEXT).text(String(it.baseHours), COL.base.x, y + 5, { width: COL.base.w, align: "center" });
            doc.fontSize(7.5).fillColor(NAVY).text(String(adj), COL.adj.x, y + 5, { width: COL.adj.w, align: "center" });
            if (refs) doc.fontSize(6.5).fillColor(LIGHT_TEXT).text(refs, COL.refs.x, y + 6, { width: COL.refs.w });

            if (it.notes) {
              const notesY = y + Math.max(20, itemH + 6) - 2;
              doc.fontSize(6.5).fillColor(LIGHT_TEXT).text(`↳ ${it.notes}`, COL.item.x + 6, notesY, { width: COL.item.w + COL.cat.w });
            }

            y += rowH;
            rowIdx++;
          }
        }
      }

      doc.rect(L, y, PW, 28).fill(NAVY);
      doc.fontSize(9).fillColor(GOLD).text("TOTAL", L + 14, y + 8);
      doc.fontSize(9).fillColor(WHITE).text(`${scope.totalItems || 0} items`, L + 280, y + 8, { width: 70, align: "center" } as any);
      doc.fontSize(9).fillColor(GOLD).text(`${scope.totalBaseHours || 0} base hrs`, L + 370, y + 8, { width: 100, align: "right" } as any);
      break;
    }

    case "scope": {
      if (scope.projectCrux) {
        const cruxH = textHeight(doc, scope.projectCrux, 8.5, PW - 32, 3);
        const boxH = Math.max(cruxH + 24, 40);
        y = ensureSpace(doc, boxH + 4, y);
        doc.rect(L, y, 3, boxH).fill(GOLD);
        doc.rect(L + 3, y, PW - 3, boxH).fill(CREAM);
        doc.fontSize(6.5).fillColor(GOLD).text("PROJECT SUMMARY", L + 16, y + 8, { characterSpacing: 1.2 });
        doc.fontSize(8.5).fillColor(MID).text(scope.projectCrux, L + 16, y + 22, { width: PW - 32, lineGap: 3 });
        y += boxH + 8;
      }

      y = sectionTitle(doc, "SCOPE OVERVIEW BY CATEGORY", y);

      const ss = scope.scopeSummary || {};
      const catLabels: [string, string][] = [
        ["casework", "Casework & Cabinetry"],
        ["millwork", "Architectural Millwork"],
        ["trim", "Trim & Moulding"],
        ["countertop", "Countertops"],
        ["doors", "Doors & Frames"],
        ["specialty", "Specialty Items"],
      ];
      const activeCats = catLabels.filter(([cat]) => ss[cat] && ss[cat].count > 0);

      if (activeCats.length > 0) {
        doc.rect(L, y, PW, 20).fill(ACCENT_BLUE);
        doc.fontSize(7).fillColor("rgba(255,255,255,0.7)");
        doc.text("Category", L + 14, y + 6, { width: 260 });
        doc.text("Items", L + 280, y + 6, { width: 70, align: "center" });
        doc.text("Base Hours", L + 370, y + 6, { width: 100, align: "right" });
        y += 20;

        for (let i = 0; i < activeCats.length; i++) {
          const [cat, lbl] = activeCats[i];
          y = ensureSpace(doc, 22, y);
          doc.rect(L, y, PW, 22).fill(i % 2 === 0 ? LGRAY : WHITE);
          doc.fontSize(8.5).fillColor(DARK).text(lbl, L + 14, y + 6, { width: 260 });
          doc.fontSize(8.5).fillColor(MID).text(String(ss[cat].count), L + 280, y + 6, { width: 70, align: "center" });
          doc.fontSize(8.5).fillColor(MID).text(`${ss[cat].hours} hrs`, L + 370, y + 6, { width: 100, align: "right" });
          y += 22;
        }

        doc.rect(L, y, PW, 24).fill(NAVY);
        doc.fontSize(9).fillColor(GOLD).text("TOTAL", L + 14, y + 7);
        doc.fontSize(9).fillColor(WHITE).text(String(scope.totalItems || 0), L + 280, y + 7, { width: 70, align: "center" } as any);
        doc.fontSize(9).fillColor(GOLD).text(`${scope.totalBaseHours || 0} hrs`, L + 370, y + 7, { width: 100, align: "right" } as any);
        y += 32;
      }

      y = sectionTitle(doc, "DETAILED SCOPE OF WORK", y);

      for (const lv of scope.levels || []) {
        y = ensureSpace(doc, 26, y);
        doc.rect(L, y, PW, 24).fill(NAVY);
        doc.fontSize(8.5).fillColor(GOLD).text(`▸  ${lv.level}`, L + 14, y + 7);
        y += 24;

        for (const rm of lv.rooms || []) {
          y = ensureSpace(doc, 22, y);
          doc.rect(L, y, PW, 20).fill(CREAM);
          doc.fontSize(7.5).fillColor(NAVY).text(`${rm.room}${rm.roomType ? ` (${rm.roomType})` : ""}`, L + 24, y + 6);
          y += 20;

          for (const it of rm.items || []) {
            const itemText = `${it.item} — ${it.qty} ${it.unit}, ${it.baseHours} base hrs${it.notes ? ` (${it.notes})` : ""}`;
            const h = textHeight(doc, itemText, 8, PW - 40);
            const rowH = Math.max(h + 8, 20);
            y = ensureSpace(doc, rowH, y);
            doc.fontSize(8).fillColor(DARK).text(`•  ${itemText}`, L + 28, y + 4, { width: PW - 42 });
            y += rowH;
          }
        }
      }
      break;
    }

    case "rfi": {
      const rfis = scope.rfis || [];
      y = sectionTitle(doc, `REQUEST FOR INFORMATION — ${rfis.length} RFIs`, y);

      if (rfis.length === 0) {
        y = ensureSpace(doc, 40, y);
        doc.rect(L, y, PW, 36).fill(LGRAY);
        doc.fontSize(9).fillColor(MID).text("No RFIs were generated — drawings appear to contain sufficient detail.", L + 14, y + 12, { width: PW - 28, align: "center" });
      } else {
        for (let i = 0; i < rfis.length; i++) {
          const rfi = rfis[i];
          const descH = textHeight(doc, rfi.description, 7.5, PW - 32, 2);
          const cardH = Math.max(descH + 38, 52);
          y = ensureSpace(doc, cardH + 6, y);

          const pColor = rfi.priority === "High" ? "#B8302A" : rfi.priority === "Medium" ? "#C96B2A" : "#2D7A3F";
          const pBg = rfi.priority === "High" ? "#FDF0EF" : rfi.priority === "Medium" ? "#FDF6EF" : "#F0FDF4";

          doc.rect(L, y, 3, cardH).fill(pColor);
          doc.rect(L + 3, y, PW - 3, cardH).fill(i % 2 === 0 ? LGRAY : WHITE);

          doc.fontSize(7).fillColor(NAVY).text(rfi.id, L + 14, y + 8, { continued: true });
          doc.fillColor(LIGHT_TEXT).text(`  ·  ${rfi.discipline}`, { continued: true });
          doc.fillColor(LIGHT_TEXT).text(`  ·  Dwg: ${rfi.drawingRef || "—"}`);

          doc.fontSize(8.5).fillColor(DARK).text(rfi.subject, L + 14, y + 22, { width: PW - 120 });

          doc.roundedRect(R - 70, y + 6, 56, 16, 3).fill(pBg);
          doc.fontSize(6.5).fillColor(pColor).text(rfi.priority.toUpperCase(), R - 68, y + 11, { width: 52, align: "center" });

          doc.fontSize(7.5).fillColor(MID).text(rfi.description, L + 14, y + 36, { width: PW - 32, lineGap: 2 });

          y += cardH + 4;
        }
      }
      break;
    }

    case "project-report": {
      const report = scope.projectReport || {};
      y = sectionTitle(doc, "PROJECT INTELLIGENCE REPORT", y);

      if (report.executiveSummary) {
        const sumH = textHeight(doc, report.executiveSummary, 8.5, PW - 32, 3);
        const boxH = sumH + 24;
        y = ensureSpace(doc, boxH + 4, y);
        doc.rect(L, y, 3, boxH).fill(GOLD);
        doc.rect(L + 3, y, PW - 3, boxH).fill(CREAM);
        doc.fontSize(6.5).fillColor(GOLD).text("EXECUTIVE SUMMARY", L + 16, y + 8, { characterSpacing: 1.2 });
        doc.fontSize(8.5).fillColor(MID).text(report.executiveSummary, L + 16, y + 22, { width: PW - 32, lineGap: 3 });
        y += boxH + 8;
      }

      if (report.complexityRating) {
        y = ensureSpace(doc, 28, y);
        const crBg = report.complexityRating === "Very High" || report.complexityRating === "High" ? "#FDF3EF" : LGRAY;
        const crColor = report.complexityRating === "Very High" ? "#B8302A" : report.complexityRating === "High" ? "#C96B2A" : NAVY;
        doc.rect(L, y, PW, 26).fill(crBg);
        doc.fontSize(8.5).fillColor(NAVY).text("Complexity Rating: ", L + 14, y + 7, { continued: true });
        doc.fontSize(9).fillColor(crColor).text(report.complexityRating);
        y += 30;
      }

      if (report.complexityFactors && report.complexityFactors.length > 0) {
        y = ensureSpace(doc, 20, y);
        doc.fontSize(6.5).fillColor(GOLD).text("COMPLEXITY FACTORS", L + 14, y, { characterSpacing: 1.2 });
        y += 14;
        for (const factor of report.complexityFactors) {
          y = ensureSpace(doc, 16, y);
          doc.fontSize(7.5).fillColor(MID).text(`•  ${factor}`, L + 14, y, { width: PW - 28 });
          const fH = textHeight(doc, `•  ${factor}`, 7.5, PW - 28);
          y += Math.max(fH, 12) + 2;
        }
        y += 4;
      }

      if (report.drawingCoverage && Object.keys(report.drawingCoverage).length > 0) {
        y = ensureSpace(doc, 40, y);
        doc.fontSize(6.5).fillColor(GOLD).text("DRAWING COVERAGE", L + 14, y, { characterSpacing: 1.2 });
        y += 14;

        doc.rect(L, y, PW, 18).fill(ACCENT_BLUE);
        doc.fontSize(6.5).fillColor("rgba(255,255,255,0.7)");
        doc.text("Drawing Type", L + 14, y + 5, { width: 260 });
        doc.text("Coverage", L + 300, y + 5, { width: PW - 300 + L - 14, align: "right" });
        y += 18;

        let dci = 0;
        for (const [dtype, coverage] of Object.entries(report.drawingCoverage)) {
          y = ensureSpace(doc, 20, y);
          const covColor = coverage === "Complete" ? "#2D7A3F" : coverage === "Partial" ? "#B87D2A" : "#B8302A";
          doc.rect(L, y, PW, 20).fill(dci % 2 === 0 ? LGRAY : WHITE);
          doc.fontSize(8).fillColor(DARK).text(dtype, L + 14, y + 5, { width: 260 });
          doc.fontSize(8).fillColor(covColor).text(coverage, L + 300, y + 5, { width: PW - 300 + L - 14, align: "right" });
          y += 20;
          dci++;
        }
        y += 8;
      }

      if (report.recommendations && report.recommendations.length > 0) {
        y = ensureSpace(doc, 30, y);
        doc.fontSize(6.5).fillColor(GOLD).text("RECOMMENDATIONS", L + 14, y, { characterSpacing: 1.2 });
        y += 14;
        for (const rec of report.recommendations) {
          const recH = textHeight(doc, `▸  ${rec}`, 8, PW - 32);
          y = ensureSpace(doc, recH + 6, y);
          doc.rect(L, y, PW, recH + 6).fill(LGRAY);
          doc.fontSize(8).fillColor(MID).text(`▸  ${rec}`, L + 14, y + 3, { width: PW - 32, lineGap: 2 });
          y += recH + 8;
        }
      }
      break;
    }

    case "estimation": {
      y = sectionTitle(doc, "COST ESTIMATION SUMMARY", y);

      y = ensureSpace(doc, 60, y);
      doc.rect(L, y, PW, 50).fill(NAVY);
      doc.fontSize(7).fillColor("rgba(255,255,255,0.4)").text("BALLPARK ESTIMATE — INDICATIVE ONLY", L + 14, y + 8, { width: PW - 28 });
      doc.fontSize(16).fillColor(GOLD).text(
        `$${est.priceLow.toLocaleString("en-US")} – $${est.priceHigh.toLocaleString("en-US")}`,
        L + 14, y + 22, { width: PW - 28, align: "center" } as any
      );
      y += 58;

      const summRows = [
        ["Base hours (from AI scope extraction)", `${est.baseHours} hrs`],
        ["Detail & AWI grade multiplier", `×${detailMult.toFixed(2)} × ${awiMult.toFixed(2)}`],
        ["Drawing hours (adjusted)", `${est.adjustedHours} hrs`],
        ["Shop coordination & production setup (job staging, cut-list, hardware pull, QC)", `+${est.coordHoursLow}–${est.coordHoursHigh} hrs`],
        ["Total estimated hours range", `${est.totalHoursLow}–${est.totalHoursHigh} hrs`],
        ["Hourly rate range", `$${RATE_LOW}–$${RATE_HIGH} / hr`],
        ["AWI Grade", params.awiGrade || "Custom"],
        ["Software", params.software || "AutoCAD"],
      ];

      for (let i = 0; i < summRows.length; i++) {
        y = ensureSpace(doc, 24, y);
        doc.rect(L, y, PW, 24).fill(i % 2 === 0 ? LGRAY : WHITE);
        doc.fontSize(8.5).fillColor(DARK).text(summRows[i][0], L + 14, y + 7, { width: PW * 0.6 });
        doc.fontSize(8.5).fillColor(NAVY).text(summRows[i][1], L + 14, y + 7, { width: PW - 28, align: "right" });
        y += 24;
      }

      doc.rect(L, y, PW, 28).fill(NAVY);
      doc.fontSize(10).fillColor(WHITE).text("BALLPARK ESTIMATE", L + 14, y + 8);
      doc.fontSize(11).fillColor(GOLD).text(
        `$${est.priceLow.toLocaleString("en-US")} – $${est.priceHigh.toLocaleString("en-US")}`,
        L + 14, y + 8, { width: PW - 28, align: "right" } as any
      );
      y += 36;

      y = ensureSpace(doc, 50, y);
      const disc = "This is a ballpark estimate generated from AI analysis. Actual pricing may vary after manual review. A binding revised proposal will be emailed within 24 business hours.";
      const discH = textHeight(doc, disc, 7, PW - 32, 2.5);
      const discBoxH = discH + 22;
      doc.rect(L, y, 3, discBoxH).fill(GOLD);
      doc.rect(L + 3, y, PW - 3, discBoxH).fill(CREAM);
      doc.fontSize(6.5).fillColor(GOLD).text("DISCLAIMER", L + 16, y + 6, { characterSpacing: 1.2 });
      doc.fontSize(7).fillColor(LIGHT_TEXT).text(disc, L + 16, y + 18, { width: PW - 32, lineGap: 2.5 });
      break;
    }

    case "risk-analysis": {
      const risks = scope.riskAnalysis || [];
      y = sectionTitle(doc, `RISK ANALYSIS — ${risks.length} RISKS IDENTIFIED`, y);

      if (risks.length === 0) {
        y = ensureSpace(doc, 40, y);
        doc.rect(L, y, PW, 36).fill(LGRAY);
        doc.fontSize(9).fillColor(MID).text("No significant risks identified from the provided drawings.", L + 14, y + 12, { width: PW - 28, align: "center" });
      } else {
        if (scope.keyRisks && scope.keyRisks.length > 0) {
          doc.fontSize(6.5).fillColor(GOLD).text("KEY FLAGS", L + 14, y, { characterSpacing: 1.2 });
          y += 14;
          for (const kr of scope.keyRisks) {
            const rH = textHeight(doc, `⚑  ${kr}`, 8, PW - 32);
            const bH = Math.max(rH + 12, 28);
            y = ensureSpace(doc, bH + 4, y);
            doc.rect(L, y, 3, bH).fill("#B8302A");
            doc.rect(L + 3, y, PW - 3, bH).fill("#FDF0EF");
            doc.fontSize(8).fillColor(MID).text(`⚑  ${kr}`, L + 16, y + 6, { width: PW - 32, lineGap: 2 });
            y += bH + 4;
          }
          y += 8;
        }

        for (let i = 0; i < risks.length; i++) {
          const risk = risks[i];
          const descH = textHeight(doc, risk.description, 7.5, PW - 32, 2);
          const mitH = textHeight(doc, `Mitigation: ${risk.mitigation}`, 7, PW - 32, 2);
          const cardH = Math.max(descH + mitH + 36, 56);
          y = ensureSpace(doc, cardH + 6, y);

          const sevColor = risk.severity === "Critical" ? "#B8302A" : risk.severity === "High" ? "#C96B2A" : risk.severity === "Medium" ? "#B87D2A" : "#2D7A3F";
          const sevBg = risk.severity === "Critical" ? "#FDF0EF" : risk.severity === "High" ? "#FDF3EF" : risk.severity === "Medium" ? "#FDF6EF" : "#F0FDF4";

          doc.rect(L, y, 3, cardH).fill(sevColor);
          doc.rect(L + 3, y, PW - 3, cardH).fill(i % 2 === 0 ? LGRAY : WHITE);

          doc.fontSize(7).fillColor(NAVY).text(risk.id, L + 14, y + 8, { continued: true });
          doc.fillColor(LIGHT_TEXT).text(`  ·  ${risk.category}`);

          doc.roundedRect(R - 70, y + 5, 56, 16, 3).fill(sevBg);
          doc.fontSize(6.5).fillColor(sevColor).text(risk.severity.toUpperCase(), R - 68, y + 10, { width: 52, align: "center" });

          doc.fontSize(8.5).fillColor(DARK).text(risk.title, L + 14, y + 22, { width: PW - 90 });

          const descStartY = y + 22 + textHeight(doc, risk.title, 8.5, PW - 90) + 2;
          doc.fontSize(7.5).fillColor(MID).text(risk.description, L + 14, descStartY, { width: PW - 32, lineGap: 2 });

          const mitY = y + cardH - mitH - 4;
          doc.fontSize(7).fillColor(ACCENT_BLUE).text(`✓ Mitigation: ${risk.mitigation}`, L + 14, mitY, { width: PW - 32, lineGap: 2 });

          y += cardH + 4;
        }
      }
      break;
    }
  }

  drawFooterOnAllPages(doc, refNum);

  if (!opts?.tier || opts.tier === "community") {
    stampBidallyBadge(doc);
  }

  doc.end();
  return promise;
}
