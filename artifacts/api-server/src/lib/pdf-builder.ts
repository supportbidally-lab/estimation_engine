import PDFDocument from "pdfkit";
import type { EstimateResult } from "./estimate";

const RATE_LOW = 38;
const RATE_HIGH = 65;

const NAVY = "#0D2B45";
const GOLD = "#C9A84C";
const CREAM = "#FAF3E0";
const LGRAY = "#F4F3EF";
const MGRAY = "#E8E6E0";
const NAVY_MID = "#163855";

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
      margins: { top: 40, bottom: 40, left: 50, right: 50 },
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
    const today = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const refNum = `A2Z-SOW-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}${String(new Date().getDate()).padStart(2, "0")}`;
    const awiGrade = params.awiGrade || "Custom";
    const software = params.software || "AutoCAD";
    const detailMult = Number(params.detailMult || 1.35);
    const awiMult = Number(params.awiMult || 1.0);
    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

    doc.rect(0, 0, doc.page.width, 100).fill(NAVY);
    doc.rect(0, 100, doc.page.width, 3).fill(GOLD);

    doc.fontSize(16).fillColor("#FFFFFF");
    doc.text("A2Z ", 50, 25, { continued: true });
    doc.fillColor(GOLD).text("Millwork ", { continued: true });
    doc.fillColor("#FFFFFF").text("Design LLC");

    doc
      .fontSize(7)
      .fillColor("#888880")
      .text("AWI GOLD PARTNER · EST. 2020", 50, 48);
    doc.fontSize(7).fillColor("#888880").text("3800 N Lamar Blvd #200, Austin TX 78756", 50, 60);
    doc
      .fontSize(7)
      .fillColor("#888880")
      .text("info@a2zmillwork.com · +1 (716) 309-2180", 50, 72);

    doc.fontSize(7).fillColor("#888880").text("SCOPE OF WORK REPORT", 370, 25);
    doc.fontSize(11).fillColor(GOLD).text(refNum, 370, 38, { bold: true } as PDFKit.Mixins.TextOptions);
    doc.fontSize(7).fillColor("#888880").text(today, 370, 55);
    doc.fontSize(7).fillColor("#888880").text("ESTIMATE RANGE", 370, 70);
    doc
      .fontSize(12)
      .fillColor(GOLD)
      .text(
        `$${est.priceLow.toLocaleString("en-US")} – $${est.priceHigh.toLocaleString("en-US")}`,
        370,
        82
      );

    let y = 115;

    doc.rect(50, y, pageWidth, 22).fill(LGRAY);
    doc.fontSize(8).fillColor(NAVY);
    doc.text(`Project: ${projName}`, 58, y + 6, { continued: true });
    doc.text(`   |   Client: ${company}`, { continued: true });
    doc.text(`   |   AWI: ${awiGrade}`, { continued: true });
    doc.text(`   |   Software: ${software}`);
    y += 30;

    if (scope.projectCrux) {
      doc.rect(50, y, 3, 40).fill(GOLD);
      doc.rect(53, y, pageWidth - 3, 40).fill(CREAM);
      doc.fontSize(7).fillColor(GOLD).text("PROJECT CRUX", 60, y + 6);
      doc
        .fontSize(8)
        .fillColor("#4a4a46")
        .text(scope.projectCrux, 60, y + 18, {
          width: pageWidth - 20,
          lineGap: 2,
        });
      y += 48;
    }

    doc.rect(50, y, pageWidth, 18).fill(NAVY);
    doc
      .fontSize(9)
      .fillColor("#FFFFFF")
      .text("SCOPE OVERVIEW", 58, y + 4, { bold: true } as PDFKit.Mixins.TextOptions);
    y += 22;

    const ss = scope.scopeSummary || {};
    const catLabels: [string, string][] = [
      ["casework", "Casework & Cabinetry"],
      ["millwork", "Architectural Millwork"],
      ["trim", "Trim & Moulding"],
      ["countertop", "Countertops"],
      ["doors", "Doors & Frames"],
      ["specialty", "Specialty Items"],
    ];

    doc.rect(50, y, pageWidth, 16).fill(NAVY);
    doc.fontSize(7).fillColor("#FFFFFF");
    doc.text("Category", 58, y + 4);
    doc.text("Items", 300, y + 4, { align: "center" } as PDFKit.Mixins.TextOptions);
    doc.text("Base Hours", 420, y + 4, { align: "right" } as PDFKit.Mixins.TextOptions);
    y += 16;

    let rowI = 0;
    for (const [cat, lbl] of catLabels) {
      if (ss[cat] && ss[cat].count > 0) {
        const bg = rowI % 2 === 0 ? LGRAY : "#FFFFFF";
        doc.rect(50, y, pageWidth, 16).fill(bg);
        doc.fontSize(8).fillColor("#1a1a18");
        doc.text(lbl, 58, y + 4);
        doc.text(String(ss[cat].count), 300, y + 4, { align: "center" } as PDFKit.Mixins.TextOptions);
        doc.text(`${ss[cat].hours} hrs`, 420, y + 4, { align: "right" } as PDFKit.Mixins.TextOptions);
        y += 16;
        rowI++;
      }
    }

    doc.rect(50, y, pageWidth, 18).fill(NAVY);
    doc.fontSize(8).fillColor(GOLD);
    doc.text("TOTAL", 58, y + 5);
    doc.text(String(scope.totalItems || 0), 300, y + 5, { align: "center" } as PDFKit.Mixins.TextOptions);
    doc.text(`${scope.totalBaseHours || 0} hrs`, 420, y + 5, { align: "right" } as PDFKit.Mixins.TextOptions);
    y += 26;

    if (y > 600) {
      doc.addPage();
      y = 50;
    }

    doc.rect(50, y, pageWidth, 18).fill(NAVY);
    doc
      .fontSize(9)
      .fillColor("#FFFFFF")
      .text("DETAILED SCOPE OF WORK", 58, y + 4);
    y += 22;

    const colW = [160, 35, 35, 45, 45, 175];

    doc.rect(50, y, pageWidth, 16).fill(NAVY);
    doc.fontSize(7).fillColor("#FFFFFF");
    let cx = 58;
    const scopeHeaders = ["Millwork Item", "Unit", "Qty", "Base Hrs", "Adj Hrs", "Drawing Refs"];
    for (let i = 0; i < scopeHeaders.length; i++) {
      doc.text(scopeHeaders[i], cx, y + 4, { width: colW[i] });
      cx += colW[i];
    }
    y += 16;

    let detailRowI = 0;
    for (const lv of scope.levels || []) {
      if (y > 740) {
        doc.addPage();
        y = 50;
      }
      doc.rect(50, y, pageWidth, 16).fill(NAVY_MID);
      doc.fontSize(8).fillColor("#FFFFFF").text(`  ▸  ${lv.level}`, 58, y + 4);
      y += 16;

      for (const rm of lv.rooms || []) {
        if (y > 740) {
          doc.addPage();
          y = 50;
        }
        doc.rect(50, y, pageWidth, 14).fill(CREAM);
        doc.fontSize(7).fillColor(NAVY).text(`    ${rm.room}`, 58, y + 3, { italic: true } as PDFKit.Mixins.TextOptions);
        y += 14;

        for (const it of rm.items || []) {
          if (y > 740) {
            doc.addPage();
            y = 50;
          }
          const adj = Math.round(it.baseHours * detailMult * awiMult * 10) / 10;
          const bg = detailRowI % 2 === 0 ? LGRAY : "#FFFFFF";
          doc.rect(50, y, pageWidth, 14).fill(bg);
          doc.fontSize(7).fillColor("#1a1a18");
          cx = 58;
          const refs = (it.drawingRefs || []).join(", ").slice(0, 50);
          const rowData = [it.item, it.unit, String(it.qty), String(it.baseHours), String(adj), refs];
          for (let i = 0; i < rowData.length; i++) {
            doc.text(rowData[i], cx, y + 3, { width: colW[i] });
            cx += colW[i];
          }
          y += 14;
          detailRowI++;
        }
      }
    }

    y += 8;
    if (y > 680) {
      doc.addPage();
      y = 50;
    }

    doc.rect(50, y, pageWidth, 18).fill(NAVY);
    doc.fontSize(9).fillColor("#FFFFFF").text("ESTIMATION SUMMARY", 58, y + 4);
    y += 22;

    const summaryData = [
      ["Drawing hours (adjusted)", `${est.adjustedHours} hrs`],
      [
        "Coordination overhead (15–20%)",
        `+${est.coordHoursLow}–${est.coordHoursHigh} hrs`,
      ],
      [
        "Total hours range",
        `${est.totalHoursLow}–${est.totalHoursHigh} hrs`,
      ],
      ["Rate range", `$${RATE_LOW}–$${RATE_HIGH}/hr`],
    ];

    doc.rect(50, y, pageWidth, 14).fill(NAVY);
    doc.fontSize(7).fillColor("#FFFFFF");
    doc.text("", 58, y + 3);
    doc.text("Value", 420, y + 3, { align: "right" } as PDFKit.Mixins.TextOptions);
    y += 14;

    for (let i = 0; i < summaryData.length; i++) {
      const bg = i % 2 === 0 ? LGRAY : "#FFFFFF";
      doc.rect(50, y, pageWidth, 14).fill(bg);
      doc.fontSize(8).fillColor("#1a1a18");
      doc.text(summaryData[i][0], 58, y + 3);
      doc.text(summaryData[i][1], 350, y + 3, { align: "right", width: 140 } as PDFKit.Mixins.TextOptions);
      y += 14;
    }

    doc.rect(50, y, pageWidth, 20).fill(NAVY);
    doc.fontSize(10).fillColor(GOLD);
    doc.text("BALLPARK ESTIMATE", 58, y + 5);
    doc.text(
      `$${est.priceLow.toLocaleString("en-US")} – $${est.priceHigh.toLocaleString("en-US")}`,
      350,
      y + 5,
      { align: "right", width: 140 } as PDFKit.Mixins.TextOptions
    );
    y += 28;

    if (scope.keyRisks && scope.keyRisks.length > 0) {
      if (y > 700) {
        doc.addPage();
        y = 50;
      }
      doc.rect(50, y, pageWidth, 18).fill(NAVY);
      doc
        .fontSize(9)
        .fillColor("#FFFFFF")
        .text("FLAGS & COORDINATION NOTES", 58, y + 4);
      y += 22;

      for (const risk of scope.keyRisks) {
        if (y > 740) {
          doc.addPage();
          y = 50;
        }
        doc.rect(50, y, 3, 18).fill("#B8302A");
        doc.rect(53, y, pageWidth - 3, 18).fill("#FDF0EF");
        doc.fontSize(7).fillColor("#4a4a46").text(`⚑  ${risk}`, 60, y + 5, { width: pageWidth - 20 });
        y += 22;
      }
    }

    y += 8;
    if (y > 700) {
      doc.addPage();
      y = 50;
    }
    doc.rect(50, y, 3, 36).fill(GOLD);
    doc.rect(53, y, pageWidth - 3, 36).fill(CREAM);
    doc
      .fontSize(7)
      .fillColor("#4a4a46")
      .text(
        "Disclaimer: This is a ballpark estimate generated from AI analysis of uploaded drawings. Actual pricing may vary after A2Z's manual file review. A binding revised proposal will be emailed within 24 business hours. Estimate valid for 30 days from date of issue.",
        60,
        y + 6,
        { width: pageWidth - 20, lineGap: 2 }
      );

    doc.end();
  });
}
