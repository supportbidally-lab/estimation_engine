import PDFDocument from "pdfkit";
import type { BidResult, BidMeta, BidProjectInfo, BidSettings, BidLineItem } from "./bidTypes";
import { SCOPE_CATEGORY_GROUP, SCOPE_CATEGORY_COLORS } from "./bidTypes";

const NAVY = "#0D2B45";
const GOLD = "#C9A84C";
const WHITE = "#FFFFFF";

function hex(h: string): [number, number, number] {
  const c = h.replace("#", "");
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}

function fmt(n: number): string { return `$${n.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`; }
function fmt2(n: number): string { return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; }

export async function generateBidEstimatePdf(
  result: BidResult,
  meta: BidMeta,
  projectInfo: BidProjectInfo,
  settings: BidSettings,
): Promise<Buffer> {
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
      doc.rect(m, doc.y, cw, 16).fill("#F0F0F0");
      const hdrY = doc.y + 3;
      doc.fontSize(6).fillColor(NAVY);
      const headers = ["#", "Item Description", "Location", "Qty", "Unit", "Material", "Shop Labor", "Finish", "Install", "Hardware", "Line Total"];
      headers.forEach((h, i) => {
        doc.text(h, colX[i] + 2, hdrY, { width: colW[i] - 4, align: i >= 5 ? "right" : "left" });
      });
      doc.y = hdrY + 15;
    }

    for (const [group, items] of groups) {
      if (doc.y > ph - 100) { doc.addPage({ layout: "landscape" }); doc.y = m; }

      const groupColor = SCOPE_CATEGORY_COLORS[group] || NAVY;
      doc.rect(m, doc.y, cw, 18).fill(hex(groupColor));
      doc.fontSize(9).fillColor(WHITE).text(group.toUpperCase(), m + 8, doc.y - 14, { width: cw - 16 });
      doc.moveDown(0.3);

      const subCats = new Map<string, BidLineItem[]>();
      for (const item of items) {
        const arr = subCats.get(item.category) || [];
        arr.push(item);
        subCats.set(item.category, arr);
      }

      for (const [cat, catItems] of subCats) {
        if (doc.y > ph - 80) { doc.addPage({ layout: "landscape" }); doc.y = m; }

        doc.rect(m, doc.y, cw, 14).fill("#FAFAF8");
        doc.fontSize(7).fillColor(NAVY).text(cat, m + 6, doc.y - 10, { width: cw - 12 });
        doc.moveDown(0.2);

        drawTableHeader();

        let catTotal = 0;
        catItems.forEach((item, idx) => {
          if (doc.y > ph - 50) { doc.addPage({ layout: "landscape" }); doc.y = m; drawTableHeader(); }

          const rowY = doc.y;
          const bg = idx % 2 === 0 ? "#FFFFFF" : "#FAFAF8";
          doc.rect(m, rowY, cw, 14).fill(bg);

          doc.fontSize(6).fillColor("#333333");
          const shopLabor = item.shop_hours_total * settings.labor_rate_shop;
          const finLabor = item.finish_hours_total * settings.labor_rate_finish;
          const instLabor = item.install_hours_total * settings.labor_rate_field;

          const vals = [
            String(idx + 1),
            item.item_name.slice(0, 40),
            (item.location_room || "").slice(0, 15),
            String(item.quantity),
            item.unit,
            fmt2(item.material_extended),
            fmt2(shopLabor),
            fmt2(finLabor),
            fmt2(instLabor),
            fmt2(item.hardware_cost),
            fmt2(item.line_total),
          ];
          vals.forEach((v, i) => {
            doc.text(v, colX[i] + 2, rowY + 3, { width: colW[i] - 4, align: i >= 5 ? "right" : "left" });
          });

          catTotal += item.line_total;
          doc.y = rowY + 14;
        });

        doc.rect(m, doc.y, cw, 14).fill("#F0F0F0");
        doc.fontSize(7).fillColor(NAVY).text(`${cat} Subtotal`, m + 8, doc.y - 10, { width: 300 });
        doc.fontSize(7).fillColor(NAVY).text(fmt(catTotal), colX[10] + 2, doc.y - 10, { width: colW[10] - 4, align: "right" });
        doc.moveDown(0.5);
      }

      const groupTotal = items.reduce((s, i) => s + i.line_total, 0);
      doc.rect(m, doc.y, cw, 16).fill(hex(groupColor));
      doc.fontSize(8).fillColor(WHITE).text(`${group} Total`, m + 8, doc.y - 12, { width: 300 });
      doc.fontSize(8).fillColor(WHITE).text(fmt(groupTotal), colX[10] + 2, doc.y - 12, { width: colW[10] - 4, align: "right" });
      doc.moveDown(0.8);
    }

    doc.addPage({ layout: "landscape" });
    doc.y = m;

    doc.rect(m, doc.y, cw, 24).fill(NAVY);
    doc.fontSize(12).fillColor(WHITE).text("COST BUILDUP SUMMARY", m + 10, doc.y - 18, { width: cw - 20 });
    doc.moveDown(0.5);

    const cb = result.cost_buildup;
    function costRow(label: string, value: number, bold = false, indent = 0) {
      if (doc.y > ph - 40) { doc.addPage({ layout: "landscape" }); doc.y = m; }
      const fs = bold ? 9 : 8;
      const fc = bold ? NAVY : "#333333";
      if (bold) {
        doc.rect(m, doc.y, cw, 16).fill("#F0F0F0");
        doc.fontSize(fs).fillColor(fc).text(label, m + 10 + indent, doc.y - 12, { width: 400 });
        doc.fontSize(fs).fillColor(fc).text(fmt(value), m + cw - 120, doc.y - 12, { width: 100, align: "right" });
        doc.moveDown(0.3);
      } else {
        doc.fontSize(fs).fillColor(fc).text(label, m + 10 + indent, doc.y, { width: 400 });
        doc.moveUp();
        doc.fontSize(fs).fillColor(fc).text(fmt2(value), m + cw - 120, doc.y, { width: 100, align: "right" });
        doc.moveDown(0.3);
      }
    }

    doc.fontSize(9).fillColor(NAVY).text("DIRECT COSTS", m + 10);
    doc.moveDown(0.3);
    costRow("Material Cost (with waste)", cb.direct_material, false, 20);
    costRow("Hardware Cost", cb.direct_hardware, false, 20);
    costRow("Subcontract Costs", cb.direct_subcontract, false, 20);
    costRow("Shop Labor (fabrication)", cb.direct_shop_labor, false, 20);
    costRow("Finish Labor (sanding/paint/stain)", cb.direct_finish_labor, false, 20);
    costRow("Field Labor (installation)", cb.direct_field_labor, false, 20);
    costRow("Delivery & Freight", cb.direct_delivery, false, 20);
    costRow("TOTAL DIRECT COSTS", cb.total_direct, true);
    doc.moveDown(0.5);

    doc.fontSize(9).fillColor(NAVY).text("INDIRECT COSTS", m + 10);
    doc.moveDown(0.3);
    costRow(`Shop Overhead (${settings.overhead_pct}%)`, cb.indirect_overhead, false, 20);
    costRow(`Insurance (${settings.insurance_pct}%)`, cb.indirect_insurance, false, 20);
    if (cb.indirect_bond > 0) costRow("Bond", cb.indirect_bond, false, 20);
    costRow("TOTAL INDIRECT COSTS", cb.total_indirect, true);
    doc.moveDown(0.5);

    costRow("SUBTOTAL BEFORE MARKUP", cb.subtotal_before_markup, true);
    doc.moveDown(0.5);

    doc.fontSize(9).fillColor(NAVY).text("MARKUP", m + 10);
    doc.moveDown(0.3);
    costRow(`Profit (${settings.profit_pct}%)`, cb.markup_profit, false, 20);
    if (cb.markup_escalation > 0) costRow(`Escalation (${settings.escalation_pct}%)`, cb.markup_escalation, false, 20);
    if (cb.markup_contingency > 0) costRow(`Contingency (${settings.contingency_pct}%)`, cb.markup_contingency, false, 20);
    costRow("TOTAL MARKUP", cb.total_markup, true);
    doc.moveDown(0.8);

    doc.rect(m, doc.y, cw, 30).fill(NAVY);
    doc.fontSize(14).fillColor(WHITE).text("BASE BID AMOUNT", m + 10, doc.y - 22, { width: 300 });
    doc.fontSize(14).fillColor(GOLD).text(fmt(cb.base_bid), m + cw - 170, doc.y - 22, { width: 150, align: "right" });
    doc.moveDown(0.5);

    if (result.alternates.length > 0) {
      doc.moveDown(0.3);
      for (const alt of result.alternates) {
        costRow(`${alt.id} — ${alt.type === "add" ? "ADD" : "DEDUCT"}: ${alt.description}`, alt.type === "add" ? alt.amount : -alt.amount, false, 20);
      }
    }

    const range = (doc as any).bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      (doc as any).switchToPage(i);
      doc.fontSize(6).fillColor("#BBBBBB")
        .text(`Bidally AI — Detailed Estimate — ${meta.project_name} — CONFIDENTIAL`, m, ph - 22, { width: cw * 0.7, align: "left" })
        .text(`Page ${i + 1} of ${range.count}`, m, ph - 22, { width: cw, align: "right" });
    }

    doc.end();
  });
}
