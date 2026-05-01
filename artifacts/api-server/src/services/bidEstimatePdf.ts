import PDFDocument from "pdfkit";
import type { BidResult, BidMeta, BidProjectInfo, BidSettings, BidLineItem } from "./bidTypes";
import { SCOPE_CATEGORY_GROUP, SCOPE_CATEGORY_COLORS } from "./bidTypes";
import { stampBidallyBadge } from "../lib/pdf-badge";
import type { BrandingInput } from "../lib/pdf-builder";
import { getThemeForProfile, WHITE } from "../lib/brandTheme";

function hex(h: string): [number, number, number] {
  const c = h.replace("#", "");
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}

function fmt(n: number): string { return `$${(n || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`; }
function fmt2(n: number): string { return `$${(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; }

export async function generateBidEstimatePdf(
  result: BidResult,
  meta: BidMeta,
  projectInfo: BidProjectInfo,
  settings: BidSettings,
  opts?: { tier?: string },
  branding?: BrandingInput,
): Promise<Buffer> {
  const theme = getThemeForProfile(branding);
  const NAVY = theme.navy;
  const GOLD = theme.gold;
  const COMPANY_NAME = theme.companyName;
  result = {
    line_items: [], hardware_schedule: [], alternates: [], allowances: [],
    exclusions: [], clarifications: [], drawing_refs: [], spec_sections: [],
    risk_factors: [], risk_score: "Medium",
    cost_buildup: { direct_material: 0, direct_hardware: 0, direct_subcontract: 0, direct_shop_labor: 0, direct_finish_labor: 0, direct_field_labor: 0, direct_delivery: 0, total_direct: 0, indirect_overhead: 0, indirect_insurance: 0, indirect_bond: 0, total_indirect: 0, subtotal_before_markup: 0, markup_profit: 0, markup_escalation: 0, markup_contingency: 0, total_markup: 0, base_bid: 0, alternates_total: 0, allowances_total: 0, grand_total: 0 } as any,
    scope_summary: { total_items: 0, included_items: 0, excluded_items: 0, allowance_items: 0, alternate_items: 0, by_others_items: 0, total_shop_hours: 0, total_finish_hours: 0, total_install_hours: 0, total_hardware_items: 0, categories_summary: [], rooms_summary: [] } as any,
    ...result,
  };
  meta = { project_name: "", gc_name: "", architect_name: "", bid_date: "", bid_number: "", bid_amount: "$0", total_line_items: 0, total_rooms: 0, total_shop_hours: 0, total_install_hours: 0, awi_grade: "", risk_score: "", date_prepared: "", ...meta };

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "LETTER", margin: 40, bufferPages: true, layout: "landscape" });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const m = 40, pw = 792, ph = 612, cw = pw - 2 * m;

    doc.rect(0, 0, pw, 50).fill(NAVY);
    doc.fontSize(14).fillColor(WHITE).text("DETAILED ESTIMATE BREAKDOWN", m + 10, 15, { width: cw - 20 });
    doc.fontSize(8).fillColor(GOLD).text(`${meta.project_name} — ${meta.bid_number} — ${meta.date_prepared}`, m + 10, 33, { width: cw - 20 });

    doc.y = 65;

    const groups = new Map<string, BidLineItem[]>();
    const included = result.line_items.filter(i => i.inclusion_status === "included");
    for (const item of included) {
      const grp = SCOPE_CATEGORY_GROUP[item.category] || "General";
      const arr = groups.get(grp) || [];
      arr.push(item);
      groups.set(grp, arr);
    }

    const colX = [m, m + 30, m + 200, m + 260, m + 290, m + 340, m + 400, m + 470, m + 540, m + 610, m + 680];
    const colW = [30, 170, 60, 30, 50, 60, 70, 70, 70, 70, cw - 680 + m];

    function drawTableHeader() {
      const y = doc.y;
      doc.rect(m, y, cw, 16).fill("#F0F0F0");
      doc.fontSize(6).fillColor(NAVY);
      const headers = ["#", "Item Description", "Location", "Qty", "Unit", "Material", "Shop Labor", "Finish", "Install", "Hardware", "Line Total"];
      headers.forEach((h, i) => {
        doc.text(h, colX[i] + 2, y + 3, { width: colW[i] - 4, align: i >= 5 ? "right" : "left" });
      });
      doc.y = y + 18;
    }

    function newPage() {
      doc.addPage({ layout: "landscape" });
      doc.y = m;
    }

    if (included.length === 0) {
      doc.fontSize(12).fillColor("#888888").text("No included line items in this estimate.", m, doc.y + 20, { width: cw, align: "center" });
      doc.y += 60;
    }

    for (const [group, items] of groups) {
      if (doc.y > ph - 100) newPage();

      const groupColor = SCOPE_CATEGORY_COLORS[group] || NAVY;
      const gy = doc.y;
      doc.rect(m, gy, cw, 20).fill(hex(groupColor));
      doc.fontSize(9).fillColor(WHITE).text(group.toUpperCase(), m + 8, gy + 5, { width: cw - 16 });
      doc.y = gy + 22;

      const subCats = new Map<string, BidLineItem[]>();
      for (const item of items) {
        const arr = subCats.get(item.category) || [];
        arr.push(item);
        subCats.set(item.category, arr);
      }

      for (const [cat, catItems] of subCats) {
        if (doc.y > ph - 80) newPage();

        const cy = doc.y;
        doc.rect(m, cy, cw, 14).fill("#FAFAF8");
        doc.fontSize(7).fillColor(NAVY).text(cat, m + 6, cy + 3, { width: cw - 12 });
        doc.y = cy + 16;

        drawTableHeader();

        let catTotal = 0;
        catItems.forEach((item, idx) => {
          if (doc.y > ph - 50) { newPage(); drawTableHeader(); }

          const rowY = doc.y;
          const bg = idx % 2 === 0 ? "#FFFFFF" : "#FAFAF8";
          doc.rect(m, rowY, cw, 14).fill(bg);

          doc.fontSize(6).fillColor("#333333");
          const shopLabor = (item.shop_hours_total || 0) * (settings.labor_rate_shop || 48);
          const finLabor = (item.finish_hours_total || 0) * (settings.labor_rate_finish || 42);
          const instLabor = (item.install_hours_total || 0) * (settings.labor_rate_field || 55);

          const vals = [
            String(idx + 1),
            (item.item_name || "").slice(0, 40),
            (item.location_room || "").slice(0, 15),
            String(item.quantity || 0),
            item.unit || "",
            fmt2(item.material_extended || 0),
            fmt2(shopLabor),
            fmt2(finLabor),
            fmt2(instLabor),
            fmt2(item.hardware_cost || 0),
            fmt2(item.line_total || 0),
          ];
          vals.forEach((v, i) => {
            doc.text(v, colX[i] + 2, rowY + 3, { width: colW[i] - 4, align: i >= 5 ? "right" : "left" });
          });

          catTotal += (item.line_total || 0);
          doc.y = rowY + 14;
        });

        const stY = doc.y;
        doc.rect(m, stY, cw, 14).fill("#F0F0F0");
        doc.fontSize(7).fillColor(NAVY).text(`${cat} Subtotal`, m + 8, stY + 3, { width: 300 });
        doc.fontSize(7).fillColor(NAVY).text(fmt(catTotal), colX[10] + 2, stY + 3, { width: colW[10] - 4, align: "right" });
        doc.y = stY + 18;
      }

      const groupTotal = items.reduce((s, i) => s + (i.line_total || 0), 0);
      const gtY = doc.y;
      doc.rect(m, gtY, cw, 18).fill(hex(groupColor));
      doc.fontSize(8).fillColor(WHITE).text(`${group} Total`, m + 8, gtY + 4, { width: 300 });
      doc.fontSize(8).fillColor(WHITE).text(fmt(groupTotal), colX[10] + 2, gtY + 4, { width: colW[10] - 4, align: "right" });
      doc.y = gtY + 24;
    }

    newPage();

    const hdrY = doc.y;
    doc.rect(m, hdrY, cw, 24).fill(NAVY);
    doc.fontSize(12).fillColor(WHITE).text("COST BUILDUP SUMMARY", m + 10, hdrY + 5, { width: cw - 20 });
    doc.y = hdrY + 30;

    const cb = result.cost_buildup;
    function costRow(label: string, value: number, bold = false, indent = 0) {
      if (doc.y > ph - 40) newPage();
      const fs = bold ? 9 : 8;
      const fc = bold ? NAVY : "#333333";
      if (bold) {
        const by = doc.y;
        doc.rect(m, by, cw, 16).fill("#F0F0F0");
        doc.fontSize(fs).fillColor(fc).text(label, m + 10 + indent, by + 3, { width: 400 });
        doc.fontSize(fs).fillColor(fc).text(fmt(value), m + cw - 120, by + 3, { width: 100, align: "right" });
        doc.y = by + 20;
      } else {
        const by = doc.y;
        doc.fontSize(fs).fillColor(fc).text(label, m + 10 + indent, by, { width: 400 });
        doc.fontSize(fs).fillColor(fc).text(fmt2(value), m + cw - 120, by, { width: 100, align: "right" });
        doc.y = by + 14;
      }
    }

    doc.fontSize(9).fillColor(NAVY).text("DIRECT COSTS", m + 10);
    doc.moveDown(0.3);
    costRow("Material Cost (with waste)", cb.direct_material || 0, false, 20);
    costRow("Hardware Cost", cb.direct_hardware || 0, false, 20);
    costRow("Subcontract Costs", cb.direct_subcontract || 0, false, 20);
    costRow("Shop Labor (fabrication)", cb.direct_shop_labor || 0, false, 20);
    costRow("Finish Labor (sanding/paint/stain)", cb.direct_finish_labor || 0, false, 20);
    costRow("Field Labor (installation)", cb.direct_field_labor || 0, false, 20);
    costRow("Delivery & Freight", cb.direct_delivery || 0, false, 20);
    costRow("TOTAL DIRECT COSTS", cb.total_direct || 0, true);
    doc.y += 8;

    doc.fontSize(9).fillColor(NAVY).text("INDIRECT COSTS", m + 10);
    doc.moveDown(0.3);
    costRow(`Shop Overhead (${settings.overhead_pct || 0}%)`, cb.indirect_overhead || 0, false, 20);
    costRow(`Insurance (${settings.insurance_pct || 0}%)`, cb.indirect_insurance || 0, false, 20);
    if ((cb.indirect_bond || 0) > 0) costRow("Bond", cb.indirect_bond, false, 20);
    costRow("TOTAL INDIRECT COSTS", cb.total_indirect || 0, true);
    doc.y += 8;

    costRow("SUBTOTAL BEFORE MARKUP", cb.subtotal_before_markup || 0, true);
    doc.y += 8;

    doc.fontSize(9).fillColor(NAVY).text("MARKUP", m + 10);
    doc.moveDown(0.3);
    costRow(`Profit (${settings.profit_pct || 0}%)`, cb.markup_profit || 0, false, 20);
    if ((cb.markup_escalation || 0) > 0) costRow(`Escalation (${settings.escalation_pct || 0}%)`, cb.markup_escalation, false, 20);
    if ((cb.markup_contingency || 0) > 0) costRow(`Contingency (${settings.contingency_pct || 0}%)`, cb.markup_contingency, false, 20);
    costRow("TOTAL MARKUP", cb.total_markup || 0, true);
    doc.y += 14;

    const bbY = doc.y;
    doc.rect(m, bbY, cw, 30).fill(NAVY);
    doc.fontSize(14).fillColor(WHITE).text("BASE BID AMOUNT", m + 10, bbY + 7, { width: 300 });
    doc.fontSize(14).fillColor(GOLD).text(fmt(cb.base_bid || 0), m + cw - 170, bbY + 7, { width: 150, align: "right" });
    doc.y = bbY + 36;

    if (result.alternates.length > 0) {
      doc.y += 4;
      for (const alt of result.alternates) {
        costRow(`${alt.id} — ${alt.type === "add" ? "ADD" : "DEDUCT"}: ${alt.description}`, alt.type === "add" ? alt.amount : -alt.amount, false, 20);
      }
    }

    const range = (doc as any).bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      (doc as any).switchToPage(i);
      doc.fontSize(6).fillColor("#BBBBBB")
        .text(`${COMPANY_NAME} — Detailed Estimate — ${meta.project_name} — CONFIDENTIAL`, m, ph - 22, { width: cw * 0.7, align: "left" })
        .text(`Page ${i + 1} of ${range.count}`, m, ph - 22, { width: cw, align: "right" });
    }

    if (!opts?.tier || opts.tier === "community") {
      stampBidallyBadge(doc, { landscape: true });
    }

    doc.end();
  });
}
