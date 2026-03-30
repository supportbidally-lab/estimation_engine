import PDFDocument from "pdfkit";
import type { EstimateResult } from "./estimate";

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
  items: ScopeItem[];
}

interface ScopeLevel {
  level: string;
  rooms: ScopeRoom[];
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
  est: EstimateResult
): Promise<string> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 40, bottom: 50, left: 48, right: 48 },
      bufferPages: true,
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => {
      const buf = Buffer.concat(chunks);
      resolve(buf.toString("base64"));
    });
    doc.on("error", reject);

    const projName = pi.projectName || "Project";
    const company = pi.company || "";
    const clientName = [pi.firstName, pi.lastName].filter(Boolean).join(" ") || company || "Valued Client";
    const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const refNum = `A2Z-SOW-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}${String(new Date().getDate()).padStart(2, "0")}`;
    const awiGrade = params.awiGrade || "Custom";
    const software = params.software || "AutoCAD";
    const detailMult = Number(params.detailMult || 1.35);
    const awiMult = Number(params.awiMult || 1.0);
    const L = doc.page.margins.left;
    const PW = doc.page.width - L - doc.page.margins.right;
    const R = L + PW;

    function checkPage(needed: number, y: number): number {
      if (y + needed > 760) {
        doc.addPage();
        return 50;
      }
      return y;
    }

    function sectionHeader(title: string, y: number): number {
      y = checkPage(30, y);
      doc.rect(L, y, PW, 24).fill(NAVY);
      doc.fontSize(9).fillColor(WHITE).text(title, L + 12, y + 7, { characterSpacing: 1.5 });
      return y + 28;
    }

    function tableHeader(cols: { label: string; x: number; w: number; align?: string }[], y: number): number {
      doc.rect(L, y, PW, 20).fill(NAVY);
      doc.fontSize(7).fillColor("rgba(255,255,255,0.7)");
      for (const col of cols) {
        const opts: any = { width: col.w };
        if (col.align) opts.align = col.align;
        doc.text(col.label, col.x, y + 6, opts);
      }
      return y + 20;
    }

    function tableRow(cols: { text: string; x: number; w: number; align?: string; color?: string; bold?: boolean }[], y: number, bg: string): number {
      doc.rect(L, y, PW, 20).fill(bg);
      for (const col of cols) {
        doc.fontSize(8).fillColor(col.color || DARK);
        const opts: any = { width: col.w };
        if (col.align) opts.align = col.align;
        doc.text(col.text, col.x, y + 6, opts);
      }
      return y + 20;
    }

    doc.rect(0, 0, doc.page.width, 110).fill(NAVY);
    doc.rect(0, 110, doc.page.width, 3).fill(GOLD);

    doc.fontSize(18).fillColor(WHITE).text("A2Z ", L, 28, { continued: true });
    doc.fillColor(GOLD).text("Millwork ", { continued: true });
    doc.fillColor(WHITE).text("Design LLC");

    doc.fontSize(7).fillColor("rgba(255,255,255,0.45)").text("AWI GOLD PARTNER  ·  EST. 2020", L, 52, { characterSpacing: 0.8 });
    doc.fontSize(7).fillColor("rgba(255,255,255,0.35)").text("3800 N Lamar Blvd #200, Austin TX 78756  ·  estimate@a2zmillwork.com  ·  +1 (512) 547-6984", L, 66);

    const rightX = 380;
    doc.fontSize(7).fillColor("rgba(255,255,255,0.45)").text("SCOPE OF WORK REPORT", rightX, 28, { align: "right", width: R - rightX });
    doc.fontSize(12).fillColor(GOLD).text(refNum, rightX, 42, { align: "right", width: R - rightX });
    doc.fontSize(8).fillColor("rgba(255,255,255,0.5)").text(today, rightX, 60, { align: "right", width: R - rightX });
    doc.fontSize(9).fillColor(GOLD).text(
      `$${est.priceLow.toLocaleString("en-US")} – $${est.priceHigh.toLocaleString("en-US")}`,
      rightX, 78, { align: "right", width: R - rightX }
    );
    doc.fontSize(7).fillColor("rgba(255,255,255,0.35)").text("BALLPARK ESTIMATE", rightX, 94, { align: "right", width: R - rightX });

    let y = 122;

    doc.rect(L, y, PW, 32).fill(LGRAY);
    doc.fontSize(8).fillColor(NAVY);
    doc.text(`Project:  `, L + 12, y + 5, { continued: true });
    doc.fillColor(DARK).text(projName);
    doc.fontSize(8).fillColor(NAVY).text(`Client:  `, L + 12, y + 18, { continued: true });
    doc.fillColor(DARK).text(`${clientName}${company ? ` — ${company}` : ""}`, { continued: true });
    doc.fillColor(LIGHT_TEXT).text(`     AWI: ${awiGrade}  ·  Software: ${software}`);
    y += 40;

    if (scope.projectCrux) {
      y = checkPage(60, y);
      doc.rect(L, y, 3, 48).fill(GOLD);
      doc.rect(L + 3, y, PW - 3, 48).fill(CREAM);
      doc.fontSize(7).fillColor(GOLD).text("PROJECT SUMMARY", L + 14, y + 8, { characterSpacing: 1 });
      doc.fontSize(8.5).fillColor(MID).text(scope.projectCrux, L + 14, y + 22, { width: PW - 28, lineGap: 3 });
      y += 56;
    }

    const ss = scope.scopeSummary || {};
    const catLabels: [string, string][] = [
      ["casework", "Casework & Cabinetry"],
      ["millwork", "Architectural Millwork"],
      ["trim", "Trim & Moulding"],
      ["countertop", "Countertops"],
      ["doors", "Doors & Frames"],
      ["specialty", "Specialty Items"],
    ];

    y = sectionHeader("SCOPE OVERVIEW", y);
    y = tableHeader([
      { label: "Category", x: L + 12, w: 250 },
      { label: "Items", x: L + 280, w: 60, align: "center" },
      { label: "Base Hours", x: L + 360, w: 100, align: "right" },
    ], y);

    let ri = 0;
    for (const [cat, lbl] of catLabels) {
      if (ss[cat] && ss[cat].count > 0) {
        y = checkPage(20, y);
        y = tableRow([
          { text: lbl, x: L + 12, w: 250 },
          { text: String(ss[cat].count), x: L + 280, w: 60, align: "center" },
          { text: `${ss[cat].hours} hrs`, x: L + 360, w: 100, align: "right" },
        ], y, ri % 2 === 0 ? LGRAY : WHITE);
        ri++;
      }
    }

    doc.rect(L, y, PW, 22).fill(NAVY);
    doc.fontSize(9).fillColor(GOLD).text("TOTAL", L + 12, y + 6);
    doc.fontSize(9).fillColor(WHITE).text(String(scope.totalItems || 0), L + 280, y + 6, { width: 60, align: "center" } as any);
    doc.fontSize(9).fillColor(GOLD).text(`${scope.totalBaseHours || 0} hrs`, L + 360, y + 6, { width: 100, align: "right" } as any);
    y += 30;

    y = sectionHeader("DETAILED SCOPE OF WORK", y);

    const C = {
      item: { x: L + 12, w: 180 },
      unit: { x: L + 200, w: 40 },
      qty: { x: L + 245, w: 35 },
      base: { x: L + 290, w: 50 },
      adj: { x: L + 345, w: 50 },
      refs: { x: L + 400, w: 95 },
    };

    y = tableHeader([
      { label: "Millwork Item", ...C.item },
      { label: "Unit", ...C.unit, align: "center" },
      { label: "Qty", ...C.qty, align: "center" },
      { label: "Base Hrs", ...C.base, align: "center" },
      { label: "Adj Hrs", ...C.adj, align: "center" },
      { label: "Drawing Refs", ...C.refs },
    ], y);

    let dri = 0;
    for (const lv of scope.levels || []) {
      y = checkPage(24, y);
      doc.rect(L, y, PW, 22).fill("#163855");
      doc.fontSize(8.5).fillColor(WHITE).text(`▸  ${lv.level}`, L + 12, y + 6);
      y += 22;

      for (const rm of lv.rooms || []) {
        y = checkPage(20, y);
        doc.rect(L, y, PW, 18).fill(CREAM);
        doc.fontSize(7.5).fillColor(NAVY).text(`    ${rm.room}`, L + 12, y + 5);
        y += 18;

        for (const it of rm.items || []) {
          y = checkPage(20, y);
          const adj = Math.round(it.baseHours * detailMult * awiMult * 10) / 10;
          const bg = dri % 2 === 0 ? LGRAY : WHITE;
          const refs = (it.drawingRefs || []).join(", ").slice(0, 30);

          y = tableRow([
            { text: it.item.slice(0, 40), ...C.item },
            { text: it.unit, ...C.unit, align: "center", color: LIGHT_TEXT },
            { text: String(it.qty), ...C.qty, align: "center" },
            { text: String(it.baseHours), ...C.base, align: "center", color: LIGHT_TEXT },
            { text: String(adj), ...C.adj, align: "center", color: NAVY },
            { text: refs, ...C.refs, color: LIGHT_TEXT },
          ], y, bg);
          dri++;
        }
      }
    }

    y += 10;
    y = sectionHeader("ESTIMATION SUMMARY", y);

    const summRows = [
      ["Drawing hours (adjusted)", `${est.adjustedHours} hrs`],
      ["Coordination overhead (15–20%)", `+${est.coordHoursLow}–${est.coordHoursHigh} hrs`],
      ["Total hours range", `${est.totalHoursLow}–${est.totalHoursHigh} hrs`],
      ["Hourly rate range", `$${RATE_LOW}–$${RATE_HIGH}/hr`],
    ];

    y = tableHeader([
      { label: "Description", x: L + 12, w: 300 },
      { label: "Value", x: L + 340, w: 120, align: "right" },
    ], y);

    for (let i = 0; i < summRows.length; i++) {
      y = checkPage(20, y);
      y = tableRow([
        { text: summRows[i][0], x: L + 12, w: 300 },
        { text: summRows[i][1], x: L + 340, w: 120, align: "right" },
      ], y, i % 2 === 0 ? LGRAY : WHITE);
    }

    doc.rect(L, y, PW, 26).fill(NAVY);
    doc.fontSize(10).fillColor(GOLD).text("BALLPARK ESTIMATE", L + 12, y + 7);
    doc.fontSize(11).fillColor(GOLD).text(
      `$${est.priceLow.toLocaleString("en-US")} – $${est.priceHigh.toLocaleString("en-US")}`,
      L + 340, y + 7, { width: 120, align: "right" } as any
    );
    y += 34;

    if (scope.keyRisks && scope.keyRisks.length > 0) {
      y = sectionHeader("FLAGS & COORDINATION NOTES", y);
      for (const risk of scope.keyRisks) {
        y = checkPage(28, y);
        doc.rect(L, y, 3, 24).fill("#B8302A");
        doc.rect(L + 3, y, PW - 3, 24).fill("#FDF0EF");
        doc.fontSize(8).fillColor(MID).text(`⚑  ${risk}`, L + 14, y + 7, { width: PW - 28 });
        y += 28;
      }
      y += 4;
    }

    y = checkPage(50, y);
    doc.rect(L, y, 3, 44).fill(GOLD);
    doc.rect(L + 3, y, PW - 3, 44).fill(CREAM);
    doc.fontSize(7).fillColor(GOLD).text("DISCLAIMER", L + 14, y + 6, { characterSpacing: 1 });
    doc.fontSize(7.5).fillColor(LIGHT_TEXT).text(
      "This is a ballpark estimate generated from AI analysis of uploaded drawings. Actual pricing may vary after A2Z's manual file review. A binding revised proposal will be emailed within 24 business hours. Estimate valid for 30 days from date of issue.",
      L + 14, y + 18, { width: PW - 28, lineGap: 2.5 }
    );
    y += 52;

    y = checkPage(40, y);
    doc.rect(L, y, PW, 28).fill(NAVY);
    doc.fontSize(7).fillColor("rgba(255,255,255,0.4)").text(
      `A2Z Millwork Design LLC  ·  AWI Gold Partner  ·  estimate@a2zmillwork.com  ·  +1 (512) 547-6984  ·  Ref: ${refNum}`,
      L + 12, y + 10, { width: PW - 24 }
    );

    doc.end();
  });
}
