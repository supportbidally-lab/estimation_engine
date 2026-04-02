import PDFDocument from "pdfkit";
import type { BidResult, BidMeta, BidProjectInfo, BidSettings } from "./bidTypes";
import { SCOPE_CATEGORY_GROUP } from "./bidTypes";
import { stampBidallyBadge } from "../lib/pdf-badge";

const NAVY = "#0D2B45";
const GOLD = "#C9A84C";
const WHITE = "#FFFFFF";

export async function generateBidScopePdf(
  result: BidResult,
  meta: BidMeta,
  projectInfo: BidProjectInfo,
  settings: BidSettings,
  opts?: { tier?: string },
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
  projectInfo = { project_name: "", project_address: "", project_type: "", building_type: "", gc_name: "", gc_contact: "", architect_name: "", architect_contact: "", bid_date: "", bid_number: "", bid_validity_days: 30, bond_required: false, bond_rate: 0, prevailing_wage: false, union_labor: false, project_location_city: "", project_location_state: "", construction_start_date: "", installation_date: "", liquidated_damages: false, dbe_mbe_wbe: "", client_name: "", client_email: "", ...projectInfo };
  settings = { ...({ awi_grade: "Premium", primary_material: "Maple Plywood", primary_finish: "Paint", hardware_tier: "Mid-Grade", labor_rate_shop: 48, labor_rate_field: 55, labor_rate_finish: 42, overhead_pct: 15, profit_pct: 10, escalation_pct: 0, waste_factor_pct: 10, contingency_pct: 5, delivery_pct: 3, insurance_pct: 4 } as BidSettings), ...settings };

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "LETTER", margin: 50, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const m = 50, pw = 612, ph = 792, cw = pw - 2 * m;

    doc.rect(0, 0, pw, 115).fill(NAVY);
    doc.rect(m, 108, cw, 4).fill(GOLD);
    doc.fontSize(10).fillColor(GOLD).text("BIDALLY AI", m, m);
    doc.fontSize(8).fillColor("#AAAAAA").text("by A2Z Millwork Design LLC");
    doc.fontSize(22).fillColor(WHITE).text("Scope of Work Document", m, m + 40, { width: cw });
    doc.fontSize(10).fillColor(GOLD).text(meta.project_name || "");

    doc.y = 130;

    doc.fontSize(9).fillColor("#555555");
    doc.text(`Date: ${meta.date_prepared}`, m);
    doc.text(`Bid Reference: ${meta.bid_number}`);
    if (projectInfo.gc_name) doc.text(`General Contractor: ${projectInfo.gc_name}`);
    if (projectInfo.architect_name) doc.text(`Architect: ${projectInfo.architect_name}`);
    doc.text(`AWI Grade: ${settings.awi_grade}`);
    doc.text(`Material System: ${settings.primary_material}`);
    doc.text(`Finish System: ${settings.primary_finish}`);
    doc.text(`Hardware Tier: ${settings.hardware_tier}`);
    doc.moveDown(0.5);

    if (result.drawing_refs.length > 0) {
      doc.fontSize(8).fillColor("#888888").text(`Drawing References: ${result.drawing_refs.join(", ")}`, m, doc.y, { width: cw });
      doc.moveDown(0.3);
    }
    if (result.spec_sections.length > 0) {
      doc.fontSize(8).fillColor("#888888").text(`Specification Sections: ${result.spec_sections.join(", ")}`, m, doc.y, { width: cw });
    }
    doc.moveDown(1);

    function sectionTitle(title: string) {
      if (doc.y > ph - 80) doc.addPage();
      const sy = doc.y;
      doc.rect(m, sy, cw, 22).fill(NAVY);
      doc.fontSize(10).fillColor(WHITE).text(title.toUpperCase(), m + 10, sy + 5, { width: cw - 20 });
      doc.y = sy + 28;
    }

    const included = result.line_items.filter(i => i.inclusion_status === "included");

    if (included.length > 0) {
      sectionTitle("SCOPE INCLUSIONS — WHAT IS INCLUDED");

      const byGroup = new Map<string, Map<string, typeof included>>();
      for (const item of included) {
        const grp = SCOPE_CATEGORY_GROUP[item.category] || "General";
        if (!byGroup.has(grp)) byGroup.set(grp, new Map());
        const catMap = byGroup.get(grp)!;
        if (!catMap.has(item.category)) catMap.set(item.category, []);
        catMap.get(item.category)!.push(item);
      }

      for (const [group, cats] of byGroup) {
        if (doc.y > ph - 60) doc.addPage();
        doc.fontSize(9).fillColor(NAVY).text(group, m);
        doc.moveTo(m, doc.y + 2).lineTo(m + 150, doc.y + 2).strokeColor(GOLD).lineWidth(1).stroke();
        doc.moveDown(0.5);

        for (const [cat, items] of cats) {
          if (doc.y > ph - 50) doc.addPage();
          doc.fontSize(8).fillColor(NAVY).text(`  ${cat}`, m);
          doc.moveDown(0.2);
          for (const item of items) {
            if (doc.y > ph - 40) doc.addPage();
            const qtyStr = `${item.quantity} ${item.unit}`;
            doc.fontSize(7).fillColor("#333333").text(`    • ${item.item_name} — ${qtyStr} — ${item.location_room || "Various"}`, m + 10, doc.y, { width: cw - 20 });
            if (item.description && item.description !== item.item_name) {
              doc.fontSize(6).fillColor("#888888").text(`      ${item.description}`, m + 20, doc.y, { width: cw - 40 });
            }
            doc.moveDown(0.1);
          }
          doc.moveDown(0.3);
        }
        doc.moveDown(0.3);
      }
    } else {
      sectionTitle("SCOPE INCLUSIONS");
      doc.fontSize(9).fillColor("#888888").text("No included items identified.", m);
      doc.moveDown(1);
    }

    if (result.exclusions.length > 0) {
      sectionTitle("SCOPE EXCLUSIONS — WHAT IS NOT INCLUDED");
      for (const exc of result.exclusions) {
        if (doc.y > ph - 40) doc.addPage();
        doc.fontSize(8).fillColor("#DC2626").text(`• ${exc.description}`, m + 10, doc.y, { width: cw - 20 });
        if (exc.reason) doc.fontSize(7).fillColor("#888888").text(`  Reason: ${exc.reason}`, m + 20, doc.y, { width: cw - 30 });
        doc.moveDown(0.2);
      }
    }

    const byOthers = result.line_items.filter(i => i.inclusion_status === "by_others");
    if (byOthers.length > 0) {
      sectionTitle("BY OTHERS — ITEMS NOT IN OUR CONTRACT");
      for (const item of byOthers) {
        if (doc.y > ph - 40) doc.addPage();
        doc.fontSize(8).fillColor("#EA580C").text(`• ${item.item_name} — ${item.location_room || "Various"}`, m + 10, doc.y, { width: cw - 20 });
        if (item.notes) doc.fontSize(7).fillColor("#888888").text(`  ${item.notes}`, m + 20, doc.y, { width: cw - 30 });
        doc.moveDown(0.2);
      }
    }

    if (result.allowances.length > 0) {
      sectionTitle("ALLOWANCES");
      for (const alw of result.allowances) {
        if (doc.y > ph - 40) doc.addPage();
        doc.fontSize(8).fillColor("#333333").text(`• ${alw.description}${alw.amount ? ` — $${alw.amount.toLocaleString()}` : ""}`, m + 10, doc.y, { width: cw - 20 });
        if (alw.notes) doc.fontSize(7).fillColor("#888888").text(`  ${alw.notes}`, m + 20, doc.y, { width: cw - 30 });
        doc.moveDown(0.2);
      }
    }

    if (result.alternates.length > 0) {
      sectionTitle("ALTERNATES");
      for (const alt of result.alternates) {
        if (doc.y > ph - 40) doc.addPage();
        const tag = alt.type === "add" ? "ADD" : "DEDUCT";
        doc.fontSize(8).fillColor("#333333").text(`• ${alt.id} [${tag}] — ${alt.description} — $${Math.abs(alt.amount).toLocaleString()}`, m + 10, doc.y, { width: cw - 20 });
        doc.moveDown(0.2);
      }
    }

    if (result.clarifications.length > 0) {
      sectionTitle("CLARIFICATIONS & ASSUMPTIONS");
      for (const clr of result.clarifications) {
        if (doc.y > ph - 40) doc.addPage();
        doc.fontSize(8).fillColor("#333333").text(`${clr.id || "—"} — ${clr.description}`, m + 10, doc.y, { width: cw - 20 });
        if (clr.assumption) doc.fontSize(7).fillColor("#2563EB").text(`  Assumption: ${clr.assumption}`, m + 20, doc.y, { width: cw - 30 });
        if (clr.sheet_ref) doc.fontSize(7).fillColor("#888888").text(`  Ref: ${clr.sheet_ref}`, m + 20, doc.y, { width: cw - 30 });
        doc.moveDown(0.2);
      }
    }

    sectionTitle("SCHEDULE REQUIREMENTS");
    doc.fontSize(8).fillColor("#333333");
    doc.text("• Shop drawings to be submitted within 3 weeks of contract award.", m + 10, doc.y, { width: cw - 20 });
    doc.text("• Fabrication to commence upon approved shop drawings.", m + 10, doc.y, { width: cw - 20 });
    if (projectInfo.construction_start_date) doc.text(`• Construction Start: ${projectInfo.construction_start_date}`, m + 10);
    if (projectInfo.installation_date) doc.text(`• Millwork Installation: ${projectInfo.installation_date}`, m + 10);
    doc.moveDown(0.5);

    sectionTitle("PAYMENT TERMS");
    doc.fontSize(8).fillColor("#333333");
    doc.text("• Progress billings per approved schedule of values.", m + 10, doc.y, { width: cw - 20 });
    doc.text("• Retention per contract terms.", m + 10);
    doc.text("• Materials stored on-site billable upon delivery.", m + 10);

    const range = (doc as any).bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      (doc as any).switchToPage(i);
      doc.fontSize(7).fillColor("#BBBBBB")
        .text(`Bidally AI — Scope of Work — ${meta.project_name}`, m, ph - 30, { width: cw * 0.7, align: "left" })
        .text(`Page ${i + 1} of ${range.count}`, m, ph - 30, { width: cw, align: "right" });
    }

    if (!opts?.tier || opts.tier === "community") {
      stampBidallyBadge(doc);
    }

    doc.end();
  });
}
