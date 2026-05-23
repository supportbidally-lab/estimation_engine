import PDFDocument from "pdfkit";
import type { EstimateResult } from "./estimate";
import { stampBidallyBadge } from "./pdf-badge";
import { CREAM, LGRAY, WHITE, DARK, MID, LIGHT_TEXT, getThemeForProfile } from "./brandTheme";

const RATE_LOW = 38;
const RATE_HIGH = 65;

export interface BrandingInput {
  companyName?: string;
  companyTagline?: string;
  primaryColor?: string;
  accentColor?: string;
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  addressLine?: string;
  logoData?: string | null;
  logoFileName?: string | null;
}

function splitCompanyName(name: string): { primary: string; suffix: string } {
  const trimmed = name.trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length <= 1) return { primary: trimmed, suffix: "" };
  return { primary: parts[0], suffix: parts.slice(1).join(" ") };
}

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

export async function buildPdf(
  scope: ScopeData,
  pi: ProjectInfo,
  params: Params,
  est: EstimateResult,
  branding?: BrandingInput,
  opts?: { tier?: string },
): Promise<string> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 40, bottom: 60, left: 48, right: 48 },
      bufferPages: true,
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks).toString("base64")));
    doc.on("error", reject);

    const theme = getThemeForProfile(branding);
    const NAVY = theme.navy;
    const GOLD = theme.gold;
    const ACCENT_BLUE = "#163855";
    const COMPANY_NAME = theme.companyName;
    const COMPANY_TAGLINE = theme.companyTagline;
    const CONTACT_EMAIL = theme.contactEmail;
    const CONTACT_PHONE = theme.contactPhone;
    const ADDRESS_LINE = theme.addressLine;
    const { primary: namePrimary, suffix: nameSuffix } = splitCompanyName(COMPANY_NAME);
    const REF_PREFIX = theme.refPrefix;

    const projName = pi.projectName || "Project";
    const company = pi.company || "";
    const clientName = [pi.firstName, pi.lastName].filter(Boolean).join(" ") || company || "Valued Client";
    const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const refNum = `${REF_PREFIX}-SOW-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}${String(new Date().getDate()).padStart(2, "0")}`;
    const awiGrade = params.awiGrade || "Custom";
    const software = params.software || "AutoCAD";
    const detailMult = Number(params.detailMult || 1.35);
    const awiMult = Number(params.awiMult || 1.0);
    const L = doc.page.margins.left;
    const PW = doc.page.width - L - doc.page.margins.right;
    const R = L + PW;
    const PAGE_BOTTOM = doc.page.height - doc.page.margins.bottom;

    let pageNum = 1;

    function newPage(): number {
      doc.addPage();
      pageNum++;
      return doc.page.margins.top + 10;
    }

    function ensureSpace(needed: number, y: number): number {
      if (y + needed > PAGE_BOTTOM) return newPage();
      return y;
    }

    function drawPageFooter() {
      const fy = doc.page.height - 35;
      doc.save();
      doc.rect(L, fy, PW, 0.5).fill("#E0DED8");
      doc.fontSize(6).fillColor(LIGHT_TEXT);
      doc.text(`${COMPANY_NAME}  ·  ${COMPANY_TAGLINE}  ·  Ref: ${refNum}`, L, fy + 6, { width: PW * 0.7 });
      doc.text(`Page ${pageNum}`, L, fy + 6, { width: PW, align: "right" });
      doc.restore();
    }

    function textHeight(text: string, fontSize: number, width: number, lineGap = 0): number {
      doc.fontSize(fontSize);
      return doc.heightOfString(text, { width, lineGap }) + 2;
    }

    function sectionTitle(title: string, y: number): number {
      y = ensureSpace(34, y);
      y += 8;
      doc.rect(L, y, PW, 26).fill(NAVY);
      doc.fontSize(9).fillColor(GOLD).text(title, L + 14, y + 8, { characterSpacing: 1.5 });
      return y + 30;
    }

    function thinDivider(y: number): number {
      doc.rect(L, y, PW, 0.5).fill("#E0DED8");
      return y + 1;
    }

    // ─── COVER / HEADER ──────────────────────────────────────────────
    doc.rect(0, 0, doc.page.width, 120).fill(NAVY);
    doc.rect(0, 120, doc.page.width, 3).fill(GOLD);

    if (nameSuffix) {
      doc.fontSize(20).fillColor(WHITE).text(`${namePrimary} `, L, 30, { continued: true });
      doc.fillColor(GOLD).text(nameSuffix);
    } else {
      doc.fontSize(20).fillColor(WHITE).text(namePrimary, L, 30);
    }

    doc.fontSize(7).fillColor("rgba(255,255,255,0.5)").text(COMPANY_TAGLINE.toUpperCase(), L, 56, { characterSpacing: 1 });
    doc.fontSize(7).fillColor("rgba(255,255,255,0.35)").text(
      [ADDRESS_LINE, CONTACT_EMAIL, CONTACT_PHONE].filter(Boolean).join("  ·  "),
      L, 70
    );

    const rightX = R - 200;
    doc.fontSize(7).fillColor("rgba(255,255,255,0.5)").text("SCOPE OF WORK REPORT", rightX, 30, { width: 200, align: "right" });
    doc.fontSize(13).fillColor(GOLD).text(refNum, rightX, 46, { width: 200, align: "right" });
    doc.fontSize(8).fillColor("rgba(255,255,255,0.55)").text(today, rightX, 64, { align: "right", width: 200 });
    doc.fontSize(10).fillColor(GOLD).text(
      `$${est.priceLow.toLocaleString("en-US")} – $${est.priceHigh.toLocaleString("en-US")}`,
      rightX, 82, { align: "right", width: 200 }
    );
    doc.fontSize(6.5).fillColor("rgba(255,255,255,0.35)").text("BALLPARK ESTIMATE — INDICATIVE ONLY", rightX, 98, { align: "right", width: 200 });

    let y = 132;

    // ─── PROJECT INFO BAR ────────────────────────────────────────────
    doc.rect(L, y, PW, 38).fill(LGRAY);
    doc.fontSize(8.5).fillColor(NAVY).text("Project: ", L + 14, y + 8, { continued: true });
    doc.fillColor(DARK).text(projName);
    doc.fontSize(8.5).fillColor(NAVY).text("Client: ", L + 14, y + 22, { continued: true });
    doc.fillColor(DARK).text(`${clientName}${company ? ` — ${company}` : ""}`);
    doc.fontSize(7.5).fillColor(LIGHT_TEXT).text(`AWI Grade: ${awiGrade}   ·   Software: ${software}`, R - 220, y + 15, { width: 220, align: "right" });
    y += 46;

    // ─── PROJECT SUMMARY ─────────────────────────────────────────────
    if (scope.projectCrux) {
      const cruxH = textHeight(scope.projectCrux, 8.5, PW - 32, 3);
      const boxH = Math.max(cruxH + 24, 40);
      y = ensureSpace(boxH + 4, y);
      doc.rect(L, y, 3, boxH).fill(GOLD);
      doc.rect(L + 3, y, PW - 3, boxH).fill(CREAM);
      doc.fontSize(6.5).fillColor(GOLD).text("PROJECT SUMMARY", L + 16, y + 8, { characterSpacing: 1.2 });
      doc.fontSize(8.5).fillColor(MID).text(scope.projectCrux, L + 16, y + 22, { width: PW - 32, lineGap: 3 });
      y += boxH + 8;
    }

    // ─── SCOPE OVERVIEW ──────────────────────────────────────────────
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
      y = sectionTitle("SCOPE OVERVIEW", y);

      doc.rect(L, y, PW, 20).fill(ACCENT_BLUE);
      doc.fontSize(7).fillColor("rgba(255,255,255,0.7)");
      doc.text("Category", L + 14, y + 6, { width: 260 });
      doc.text("Items", L + 280, y + 6, { width: 70, align: "center" });
      doc.text("Base Hours", L + 370, y + 6, { width: 100, align: "right" });
      y += 20;

      for (let i = 0; i < activeCats.length; i++) {
        const [cat, lbl] = activeCats[i];
        y = ensureSpace(22, y);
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

    // ─── DETAILED SCOPE OF WORK ──────────────────────────────────────
    y = sectionTitle("DETAILED SCOPE OF WORK", y);

    const COL = {
      item: { x: L + 14, w: 185 },
      cat:  { x: L + 204, w: 60 },
      unit: { x: L + 268, w: 35 },
      qty:  { x: L + 308, w: 32 },
      base: { x: L + 345, w: 42 },
      adj:  { x: L + 392, w: 42 },
      refs: { x: L + 438, w: PW - 438 + L },
    };

    function drawScopeTableHeader(yPos: number): number {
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

    y = drawScopeTableHeader(y);
    let rowIdx = 0;

    for (const lv of scope.levels || []) {
      y = ensureSpace(26, y);
      doc.rect(L, y, PW, 24).fill(NAVY);
      doc.fontSize(8.5).fillColor(GOLD).text(`▸  ${lv.level}`, L + 14, y + 7);
      y += 24;

      for (const rm of lv.rooms || []) {
        y = ensureSpace(22, y);
        doc.rect(L, y, PW, 20).fill(CREAM);
        doc.fontSize(7.5).fillColor(NAVY).text(`${rm.room}${rm.roomType ? ` (${rm.roomType})` : ""}`, L + 24, y + 6);
        y += 20;

        for (const it of rm.items || []) {
          const adj = Math.round(it.baseHours * detailMult * awiMult * 10) / 10;
          const refs = (it.drawingRefs || []).join(", ");
          const itemText = it.item;

          const itemH = textHeight(itemText, 7.5, COL.item.w);
          const refsH = refs ? textHeight(refs, 6.5, COL.refs.w) : 0;
          const notesH = it.notes ? textHeight(it.notes, 6.5, COL.item.w + COL.cat.w) : 0;
          const rowH = Math.max(20, itemH + 6, refsH + 6) + (notesH > 0 ? notesH + 2 : 0);

          y = ensureSpace(rowH + 2, y);
          if (y <= doc.page.margins.top + 12) {
            y = drawScopeTableHeader(y);
          }

          const bg = rowIdx % 2 === 0 ? LGRAY : WHITE;
          doc.rect(L, y, PW, rowH).fill(bg);

          doc.fontSize(7.5).fillColor(DARK).text(itemText, COL.item.x, y + 5, { width: COL.item.w });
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

    // ─── ESTIMATION SUMMARY ──────────────────────────────────────────
    y += 6;
    y = sectionTitle("ESTIMATION SUMMARY", y);

    const summRows = [
      ["Drawing hours (adjusted for detail & AWI grade)", `${est.adjustedHours} hrs`],
      ["Shop coordination & production setup (job staging, cut-list, hardware pull, QC)", `+${est.coordHoursLow}–${est.coordHoursHigh} hrs`],
      ["Total estimated hours range", `${est.totalHoursLow}–${est.totalHoursHigh} hrs`],
      ["Hourly rate range", `$${RATE_LOW}–$${RATE_HIGH} / hr`],
    ];

    for (let i = 0; i < summRows.length; i++) {
      y = ensureSpace(24, y);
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

    // ─── RFI LOG ─────────────────────────────────────────────────────
    if (scope.rfis && scope.rfis.length > 0) {
      y = ensureSpace(100, y);
      if (y > PAGE_BOTTOM - 200) y = newPage();
      y = sectionTitle("REQUEST FOR INFORMATION (RFI LOG)", y);

      for (let i = 0; i < scope.rfis.length; i++) {
        const rfi = scope.rfis[i];
        const descH = textHeight(rfi.description, 7.5, PW - 32, 2);
        const cardH = Math.max(descH + 38, 52);
        y = ensureSpace(cardH + 6, y);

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
      y += 4;
    }

    // ─── RISK ANALYSIS ───────────────────────────────────────────────
    if (scope.riskAnalysis && scope.riskAnalysis.length > 0) {
      y = ensureSpace(100, y);
      if (y > PAGE_BOTTOM - 200) y = newPage();
      y = sectionTitle("RISK ANALYSIS REPORT", y);

      for (let i = 0; i < scope.riskAnalysis.length; i++) {
        const risk = scope.riskAnalysis[i];
        const descH = textHeight(risk.description, 7.5, PW - 32, 2);
        const mitH = textHeight(`Mitigation: ${risk.mitigation}`, 7, PW - 32, 2);
        const cardH = Math.max(descH + mitH + 36, 56);

        y = ensureSpace(cardH + 6, y);

        const sevColor = risk.severity === "Critical" ? "#B8302A" : risk.severity === "High" ? "#C96B2A" : risk.severity === "Medium" ? "#B87D2A" : "#2D7A3F";
        const sevBg = risk.severity === "Critical" ? "#FDF0EF" : risk.severity === "High" ? "#FDF3EF" : risk.severity === "Medium" ? "#FDF6EF" : "#F0FDF4";

        doc.rect(L, y, 3, cardH).fill(sevColor);
        doc.rect(L + 3, y, PW - 3, cardH).fill(i % 2 === 0 ? LGRAY : WHITE);

        doc.fontSize(7).fillColor(NAVY).text(risk.id, L + 14, y + 8, { continued: true });
        doc.fillColor(LIGHT_TEXT).text(`  ·  ${risk.category}`);

        doc.roundedRect(R - 70, y + 5, 56, 16, 3).fill(sevBg);
        doc.fontSize(6.5).fillColor(sevColor).text(risk.severity.toUpperCase(), R - 68, y + 10, { width: 52, align: "center" });

        doc.fontSize(8.5).fillColor(DARK).text(risk.title, L + 14, y + 22, { width: PW - 90 });

        const descStartY = y + 22 + textHeight(risk.title, 8.5, PW - 90) + 2;
        doc.fontSize(7.5).fillColor(MID).text(risk.description, L + 14, descStartY, { width: PW - 32, lineGap: 2 });

        const mitY = y + cardH - mitH - 4;
        doc.fontSize(7).fillColor(ACCENT_BLUE).text(`✓ Mitigation: ${risk.mitigation}`, L + 14, mitY, { width: PW - 32, lineGap: 2 });

        y += cardH + 4;
      }
      y += 4;
    }

    // ─── PROJECT REPORT ──────────────────────────────────────────────
    if (scope.projectReport) {
      y = ensureSpace(80, y);
      if (y > PAGE_BOTTOM - 200) y = newPage();
      y = sectionTitle("PROJECT INTELLIGENCE REPORT", y);

      if (scope.projectReport.executiveSummary) {
        const sumText = scope.projectReport.executiveSummary;
        const sumH = textHeight(sumText, 8.5, PW - 32, 3);
        const boxH = sumH + 24;
        y = ensureSpace(boxH + 4, y);
        doc.rect(L, y, 3, boxH).fill(GOLD);
        doc.rect(L + 3, y, PW - 3, boxH).fill(CREAM);
        doc.fontSize(6.5).fillColor(GOLD).text("EXECUTIVE SUMMARY", L + 16, y + 8, { characterSpacing: 1.2 });
        doc.fontSize(8.5).fillColor(MID).text(sumText, L + 16, y + 22, { width: PW - 32, lineGap: 3 });
        y += boxH + 8;
      }

      if (scope.projectReport.complexityRating) {
        y = ensureSpace(28, y);
        const crBg = scope.projectReport.complexityRating === "Very High" || scope.projectReport.complexityRating === "High" ? "#FDF3EF" : LGRAY;
        const crColor = scope.projectReport.complexityRating === "Very High" ? "#B8302A" : scope.projectReport.complexityRating === "High" ? "#C96B2A" : NAVY;
        doc.rect(L, y, PW, 26).fill(crBg);
        doc.fontSize(8.5).fillColor(NAVY).text("Complexity Rating: ", L + 14, y + 7, { continued: true });
        doc.fontSize(9).fillColor(crColor).text(scope.projectReport.complexityRating);
        y += 30;
      }

      if (scope.projectReport.complexityFactors && scope.projectReport.complexityFactors.length > 0) {
        y = ensureSpace(20, y);
        doc.fontSize(6.5).fillColor(GOLD).text("COMPLEXITY FACTORS", L + 14, y, { characterSpacing: 1.2 });
        y += 14;
        for (const factor of scope.projectReport.complexityFactors) {
          y = ensureSpace(16, y);
          doc.fontSize(7.5).fillColor(MID).text(`•  ${factor}`, L + 14, y, { width: PW - 28 });
          const fH = textHeight(`•  ${factor}`, 7.5, PW - 28);
          y += Math.max(fH, 12) + 2;
        }
        y += 4;
      }

      if (scope.projectReport.drawingCoverage && Object.keys(scope.projectReport.drawingCoverage).length > 0) {
        y = ensureSpace(40, y);
        doc.fontSize(6.5).fillColor(GOLD).text("DRAWING COVERAGE", L + 14, y, { characterSpacing: 1.2 });
        y += 14;

        doc.rect(L, y, PW, 18).fill(ACCENT_BLUE);
        doc.fontSize(6.5).fillColor("rgba(255,255,255,0.7)");
        doc.text("Drawing Type", L + 14, y + 5, { width: 260 });
        doc.text("Coverage", L + 300, y + 5, { width: PW - 300 + L - 14, align: "right" });
        y += 18;

        let dci = 0;
        for (const [dtype, coverage] of Object.entries(scope.projectReport.drawingCoverage)) {
          y = ensureSpace(20, y);
          const covColor = coverage === "Complete" ? "#2D7A3F" : coverage === "Partial" ? "#B87D2A" : "#B8302A";
          doc.rect(L, y, PW, 20).fill(dci % 2 === 0 ? LGRAY : WHITE);
          doc.fontSize(8).fillColor(DARK).text(dtype, L + 14, y + 5, { width: 260 });
          doc.fontSize(8).fillColor(covColor).text(coverage, L + 300, y + 5, { width: PW - 300 + L - 14, align: "right" });
          y += 20;
          dci++;
        }
        y += 8;
      }

      if (scope.projectReport.recommendations && scope.projectReport.recommendations.length > 0) {
        y = ensureSpace(30, y);
        doc.fontSize(6.5).fillColor(GOLD).text("RECOMMENDATIONS", L + 14, y, { characterSpacing: 1.2 });
        y += 14;
        for (const rec of scope.projectReport.recommendations) {
          const recH = textHeight(`▸  ${rec}`, 8, PW - 32);
          y = ensureSpace(recH + 6, y);
          doc.rect(L, y, PW, recH + 6).fill(LGRAY);
          doc.fontSize(8).fillColor(MID).text(`▸  ${rec}`, L + 14, y + 3, { width: PW - 32, lineGap: 2 });
          y += recH + 8;
        }
        y += 4;
      }
    }

    // ─── FLAGS & COORDINATION NOTES ──────────────────────────────────
    if (scope.keyRisks && scope.keyRisks.length > 0) {
      y = ensureSpace(60, y);
      y = sectionTitle("FLAGS & COORDINATION NOTES", y);
      for (const risk of scope.keyRisks) {
        const riskH = textHeight(`⚑  ${risk}`, 8, PW - 32);
        const boxH = Math.max(riskH + 12, 28);
        y = ensureSpace(boxH + 4, y);
        doc.rect(L, y, 3, boxH).fill("#B8302A");
        doc.rect(L + 3, y, PW - 3, boxH).fill("#FDF0EF");
        doc.fontSize(8).fillColor(MID).text(`⚑  ${risk}`, L + 16, y + 6, { width: PW - 32, lineGap: 2 });
        y += boxH + 4;
      }
      y += 4;
    }

    // ─── DISCLAIMER ──────────────────────────────────────────────────
    y = ensureSpace(60, y);
    const discText = `This is a ballpark estimate generated from AI analysis of uploaded architectural drawings. Actual pricing may vary after ${COMPANY_NAME}'s manual file review. A binding revised proposal will be emailed within 24 business hours. Estimate valid for 30 days from date of issue.`;
    const discH = textHeight(discText, 7, PW - 32, 2.5);
    const discBoxH = discH + 22;
    doc.rect(L, y, 3, discBoxH).fill(GOLD);
    doc.rect(L + 3, y, PW - 3, discBoxH).fill(CREAM);
    doc.fontSize(6.5).fillColor(GOLD).text("DISCLAIMER", L + 16, y + 6, { characterSpacing: 1.2 });
    doc.fontSize(7).fillColor(LIGHT_TEXT).text(discText, L + 16, y + 18, { width: PW - 32, lineGap: 2.5 });
    y += discBoxH + 8;

    // ─── FINAL FOOTER BAR ────────────────────────────────────────────
    y = ensureSpace(34, y);
    doc.rect(L, y, PW, 30).fill(NAVY);
    doc.fontSize(7).fillColor("rgba(255,255,255,0.45)").text(
      `${COMPANY_NAME}  ·  ${COMPANY_TAGLINE}  ·  ${CONTACT_EMAIL}  ·  ${CONTACT_PHONE}  ·  Ref: ${refNum}`,
      L + 14, y + 10, { width: PW - 28 }
    );

    // ─── ADD PAGE FOOTERS ────────────────────────────────────────────
    const totalPages = doc.bufferedPageRange();
    for (let i = 0; i < totalPages.count; i++) {
      doc.switchToPage(i);
      pageNum = i + 1;
      drawPageFooter();
    }

    if (!opts?.tier || opts.tier === "community") {
      stampBidallyBadge(doc);
    }

    doc.end();
  });
}
