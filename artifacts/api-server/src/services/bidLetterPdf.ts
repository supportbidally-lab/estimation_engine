import PDFDocument from "pdfkit";
import type { BidResult, BidMeta, BidProjectInfo, BidSettings } from "./bidTypes";

const NAVY = "#0D2B45";
const GOLD = "#C9A84C";

export async function generateBidLetterPdf(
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
  projectInfo = { project_name: "", project_address: "", project_type: "", building_type: "", gc_name: "", gc_contact: "", architect_name: "", architect_contact: "", bid_date: "", bid_number: "", bid_validity_days: 30, bond_required: false, bond_rate: 0, prevailing_wage: false, union_labor: false, project_location_city: "", project_location_state: "", construction_start_date: "", installation_date: "", liquidated_damages: false, dbe_mbe_wbe: "", client_name: "", client_email: "", ...projectInfo };
  settings = { ...({ awi_grade: "Premium", primary_material: "Maple Plywood", primary_finish: "Paint", hardware_tier: "Mid-Grade", labor_rate_shop: 48, labor_rate_field: 55, labor_rate_finish: 42, overhead_pct: 15, profit_pct: 10, escalation_pct: 0, waste_factor_pct: 10, contingency_pct: 5, delivery_pct: 3, insurance_pct: 4 } as BidSettings), ...settings };

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "LETTER", margin: 60, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const m = 60, cw = 612 - 2 * m, ph = 792;

    doc.rect(m, m, cw, 4).fill(GOLD);
    doc.moveDown(0.5);

    doc.fontSize(16).fillColor(NAVY).text("BIDALLY AI", m, m + 20);
    doc.fontSize(9).fillColor("#888888").text("by A2Z Millwork Design LLC", m, doc.y);
    doc.fontSize(8).text("Precision Millwork Estimation", m, doc.y + 2);

    doc.moveDown(2);
    doc.moveTo(m, doc.y).lineTo(m + cw, doc.y).strokeColor("#E5E5E5").lineWidth(0.5).stroke();
    doc.moveDown(1);

    doc.fontSize(9).fillColor("#555555").text(meta.date_prepared, m, doc.y);
    doc.moveDown(1.5);

    if (projectInfo.gc_name) {
      doc.fontSize(10).fillColor(NAVY).text(projectInfo.gc_name, m);
      if (projectInfo.gc_contact) doc.fontSize(9).fillColor("#555555").text(`Attn: ${projectInfo.gc_contact}`);
    }
    doc.moveDown(1);

    doc.fontSize(10).fillColor(NAVY).text("RE: BID PROPOSAL", m);
    doc.fontSize(10).fillColor(NAVY).text(projectInfo.project_name || meta.project_name, m);
    if (projectInfo.project_address) doc.fontSize(9).fillColor("#555555").text(projectInfo.project_address);
    if (meta.bid_number) doc.fontSize(9).fillColor("#555555").text(`Bid Reference: ${meta.bid_number}`);
    doc.moveDown(1.5);

    doc.moveTo(m, doc.y).lineTo(m + cw, doc.y).strokeColor("#E5E5E5").lineWidth(0.5).stroke();
    doc.moveDown(1);

    doc.fontSize(9).fillColor("#333333");
    doc.text(`Dear ${projectInfo.gc_name || "General Contractor"},`, m, doc.y, { width: cw });
    doc.moveDown(0.8);
    doc.text(`Thank you for the opportunity to provide our millwork bid for the above-referenced project. After thorough review of the construction documents, we are pleased to submit the following proposal for your consideration.`, m, doc.y, { width: cw });
    doc.moveDown(1.2);

    doc.rect(m, doc.y, cw, 60).fill("#F8F8F5");
    const boxY = doc.y;
    doc.fontSize(10).fillColor("#888888").text("LUMP SUM BID AMOUNT", m + 20, boxY + 10, { width: cw - 40, align: "center" });
    doc.fontSize(28).fillColor(NAVY).text(meta.bid_amount || "$0", m + 20, boxY + 26, { width: cw - 40, align: "center" });
    doc.y = boxY + 70;
    doc.moveDown(0.5);

    const validity = projectInfo.bid_validity_days || 30;
    doc.fontSize(9).fillColor("#555555").text(`This bid is valid for ${validity} days from the date above.`, m, doc.y, { width: cw, align: "center" });
    doc.moveDown(1);

    doc.fontSize(9).fillColor("#333333");
    doc.text(`AWI Grade: ${settings.awi_grade}`, m);
    doc.text(`Primary Material System: ${settings.primary_material}`);
    doc.text(`Primary Finish System: ${settings.primary_finish}`);
    doc.text(`Hardware Tier: ${settings.hardware_tier}`);
    doc.moveDown(1);

    if (result.alternates.length > 0) {
      doc.fontSize(10).fillColor(NAVY).text("ALTERNATES", m);
      doc.moveTo(m, doc.y + 2).lineTo(m + 100, doc.y + 2).strokeColor(GOLD).lineWidth(1).stroke();
      doc.moveDown(0.5);
      for (const alt of result.alternates) {
        doc.fontSize(9).fillColor("#333333").text(`${alt.id} — ${alt.type === "add" ? "Add" : "Deduct"}: ${alt.description} — $${Math.abs(alt.amount).toLocaleString()}`, m + 10, doc.y, { width: cw - 20 });
        doc.moveDown(0.2);
      }
      doc.moveDown(0.8);
    }

    if (result.allowances.length > 0) {
      doc.fontSize(10).fillColor(NAVY).text("ALLOWANCES", m);
      doc.moveTo(m, doc.y + 2).lineTo(m + 100, doc.y + 2).strokeColor(GOLD).lineWidth(1).stroke();
      doc.moveDown(0.5);
      for (const alw of result.allowances) {
        doc.fontSize(9).fillColor("#333333").text(`${alw.id} — ${alw.description}${alw.amount ? ` — $${alw.amount.toLocaleString()}` : ""}`, m + 10, doc.y, { width: cw - 20 });
        doc.moveDown(0.2);
      }
      doc.moveDown(0.8);
    }

    if (result.exclusions.length > 0) {
      if (doc.y > ph - 250) doc.addPage();
      doc.fontSize(10).fillColor(NAVY).text("EXCLUSIONS", m);
      doc.moveTo(m, doc.y + 2).lineTo(m + 100, doc.y + 2).strokeColor(GOLD).lineWidth(1).stroke();
      doc.moveDown(0.5);
      for (const exc of result.exclusions) {
        if (doc.y > ph - 60) doc.addPage();
        doc.fontSize(9).fillColor("#333333").text(`• ${exc.description}`, m + 10, doc.y, { width: cw - 20 });
        doc.moveDown(0.2);
      }
      doc.moveDown(0.8);
    }

    if (result.clarifications.length > 0) {
      if (doc.y > ph - 200) doc.addPage();
      doc.fontSize(10).fillColor(NAVY).text("CLARIFICATIONS & ASSUMPTIONS", m);
      doc.moveTo(m, doc.y + 2).lineTo(m + 100, doc.y + 2).strokeColor(GOLD).lineWidth(1).stroke();
      doc.moveDown(0.5);
      for (const clr of result.clarifications) {
        if (doc.y > ph - 60) doc.addPage();
        doc.fontSize(9).fillColor("#333333").text(`• ${clr.description}`, m + 10, doc.y, { width: cw - 20 });
        if (clr.assumption) doc.fontSize(8).fillColor("#888888").text(`  Assumption: ${clr.assumption}`, m + 20, doc.y, { width: cw - 30 });
        doc.moveDown(0.2);
      }
      doc.moveDown(0.8);
    }

    if (doc.y > ph - 200) doc.addPage();
    doc.fontSize(10).fillColor(NAVY).text("SCHEDULE", m);
    doc.moveTo(m, doc.y + 2).lineTo(m + 100, doc.y + 2).strokeColor(GOLD).lineWidth(1).stroke();
    doc.moveDown(0.5);
    doc.fontSize(9).fillColor("#333333");
    if (projectInfo.construction_start_date) doc.text(`Construction Start: ${projectInfo.construction_start_date}`, m + 10);
    if (projectInfo.installation_date) doc.text(`Millwork Installation: ${projectInfo.installation_date}`, m + 10);
    doc.text(`Shop drawings to be submitted within 3 weeks of contract award.`, m + 10);
    doc.text(`Fabrication to commence upon shop drawing approval.`, m + 10);
    doc.moveDown(1);

    doc.fontSize(10).fillColor(NAVY).text("DRAWING REFERENCES", m);
    doc.moveTo(m, doc.y + 2).lineTo(m + 100, doc.y + 2).strokeColor(GOLD).lineWidth(1).stroke();
    doc.moveDown(0.5);
    doc.fontSize(9).fillColor("#555555");
    if (result.drawing_refs.length > 0) {
      doc.text(result.drawing_refs.join(", "), m + 10, doc.y, { width: cw - 20 });
    } else {
      doc.text("As per construction document set provided.", m + 10);
    }
    if (result.spec_sections.length > 0) {
      doc.moveDown(0.3);
      doc.text(`Specification sections: ${result.spec_sections.join(", ")}`, m + 10, doc.y, { width: cw - 20 });
    }
    doc.moveDown(1.5);

    if (doc.y > ph - 150) doc.addPage();
    doc.fontSize(9).fillColor("#333333").text("We appreciate the opportunity to bid on this project and look forward to working with you. Should you have any questions regarding this proposal, please do not hesitate to contact us.", m, doc.y, { width: cw });
    doc.moveDown(2);

    doc.text("Respectfully submitted,", m);
    doc.moveDown(2);
    doc.moveTo(m, doc.y).lineTo(m + 200, doc.y).strokeColor("#333333").lineWidth(0.5).stroke();
    doc.moveDown(0.3);
    doc.fontSize(9).fillColor(NAVY).text("A2Z Millwork Design LLC", m);
    doc.fontSize(8).fillColor("#888888").text("Authorized Representative", m);

    const range = (doc as any).bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      (doc as any).switchToPage(i);
      doc.fontSize(7).fillColor("#BBBBBB")
        .text(`Bidally AI — Bid Proposal — ${meta.project_name}`, m, ph - 30, { width: cw * 0.7, align: "left" })
        .text(`Page ${i + 1} of ${range.count}`, m, ph - 30, { width: cw, align: "right" });
    }

    doc.end();
  });
}
