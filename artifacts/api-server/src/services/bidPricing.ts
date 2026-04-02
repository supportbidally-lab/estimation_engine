import type {
  BidSettings, BidLineItem, AIExtractedItem, AIExtractedHardware,
  HardwareItem, CostBuildup, BidScopeSummary, BidResult, BidMeta,
  BidAlternate, BidAllowance, BidExclusion, BidClarification,
  AIExtractedScope, BidProjectInfo, ComplexityLevel, ScopeCategory,
} from "./bidTypes";
import { COMPLEXITY_MULTIPLIERS, SCOPE_CATEGORY_GROUP, DEFAULT_BID_SETTINGS } from "./bidTypes";

const AWI_MATERIAL_MULTIPLIERS: Record<string, number> = {
  Economy: 0.75,
  Premium: 1.0,
  Custom: 1.35,
};

const HARDWARE_TIER_MULTIPLIERS: Record<string, number> = {
  "Builder Grade": 0.6,
  "Mid-Grade": 1.0,
  "Premium": 1.6,
  "Specified": 1.3,
};

function roundTo50(val: number): number {
  return Math.round(val / 50) * 50;
}

function roundTo2(val: number): number {
  return Math.round(val * 100) / 100;
}

function buildLineItem(
  ai: AIExtractedItem,
  hw: AIExtractedHardware[],
  settings: BidSettings,
): BidLineItem {
  const complexity = (ai.complexity || "Standard") as ComplexityLevel;
  const compMult = COMPLEXITY_MULTIPLIERS[complexity] || 1.0;
  const awiMult = AWI_MATERIAL_MULTIPLIERS[settings.awi_grade] || 1.0;
  const hwMult = HARDWARE_TIER_MULTIPLIERS[settings.hardware_tier] || 1.0;
  const wasteFactor = 1 + (settings.waste_factor_pct / 100);

  const qty = Math.max(ai.quantity || 1, 1);
  const matUnit = roundTo2((ai.material_unit_cost_estimate || 0) * awiMult * compMult);
  const matWasteQty = roundTo2(qty * wasteFactor);
  const matExtended = roundTo2(matUnit * matWasteQty);

  const shopHPU = roundTo2((ai.shop_hours_per_unit || 0) * compMult);
  const shopTotal = roundTo2(shopHPU * qty);
  const finHPU = roundTo2((ai.finish_hours_per_unit || 0) * compMult);
  const finTotal = roundTo2(finHPU * qty);
  const instHPU = roundTo2((ai.install_hours_per_unit || 0) * compMult);
  const instTotal = roundTo2(instHPU * qty);

  const relatedHw = hw.filter(h => h.associated_item === ai.id || h.associated_item === ai.item_name);
  const hardwareItems: HardwareItem[] = relatedHw.map(h => ({
    name: h.name,
    manufacturer: h.manufacturer || "",
    model: h.model || "",
    finish: h.finish || "",
    quantity: h.quantity || 1,
    unit_cost: roundTo2((h.unit_cost_estimate || 0) * hwMult),
    extended_cost: roundTo2((h.unit_cost_estimate || 0) * hwMult * (h.quantity || 1)),
    lead_time: h.lead_time || "",
    notes: h.notes || "",
  }));
  let hwCost = hardwareItems.reduce((s, h) => s + h.extended_cost, 0);

  const hwOverride = (ai as any).hardware_cost_override;
  if (hwOverride && hwOverride > 0) {
    hwCost = roundTo2(hwOverride * qty);
  }

  const laborMaterial = matExtended;
  const laborShop = roundTo2(shopTotal * settings.labor_rate_shop);
  const laborFinish = roundTo2(finTotal * settings.labor_rate_finish);
  const laborInstall = roundTo2(instTotal * settings.labor_rate_field);
  const laborTotal = roundTo2(laborShop + laborFinish + laborInstall);
  const subCost = ai.subcontract_cost || 0;

  return {
    id: ai.id || `BID-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    item_name: ai.item_name || "",
    item_type: ai.item_type || "",
    category: (ai.category || "General") as ScopeCategory,
    location_room: ai.location_room || "",
    location_floor: ai.location_floor || "",
    description: ai.description || "",
    quantity: qty,
    unit: (ai.unit || "EA") as any,
    complexity,
    material_spec: ai.material_spec || settings.primary_material,
    finish_spec: ai.finish_spec || settings.primary_finish,
    hardware_notes: ai.hardware_notes || "",
    sheet_ref: ai.sheet_ref || "",
    inclusion_status: (ai.inclusion_status || "included") as any,
    alternate_group: ai.alternate_group || "",
    notes: ai.notes || "",
    dimensions: ai.dimensions || "",
    material_unit_cost: matUnit,
    material_waste_qty: matWasteQty,
    material_extended: matExtended,
    shop_hours_per_unit: shopHPU,
    shop_hours_total: shopTotal,
    finish_hours_per_unit: finHPU,
    finish_hours_total: finTotal,
    install_hours_per_unit: instHPU,
    install_hours_total: instTotal,
    hardware_items: hardwareItems,
    hardware_cost: roundTo2(hwCost),
    subcontract_cost: subCost,
    subcontract_desc: ai.subcontract_desc || "",
    line_total_material: laborMaterial,
    line_total_labor: laborTotal,
    line_total_hardware: roundTo2(hwCost),
    line_total_subcontract: subCost,
    line_total: roundTo2(laborMaterial + laborTotal + hwCost + subCost),
  };
}

function buildCostBreakdown(
  includedItems: BidLineItem[],
  settings: BidSettings,
  projectInfo: BidProjectInfo,
  alternates: BidAlternate[],
  allowances: BidAllowance[],
): CostBuildup {
  const directMaterial = includedItems.reduce((s, i) => s + i.line_total_material, 0);
  const directHardware = includedItems.reduce((s, i) => s + i.line_total_hardware, 0);
  const directSubcontract = includedItems.reduce((s, i) => s + i.line_total_subcontract, 0);

  const baseShopRate = settings.labor_rate_shop;
  const baseFinishRate = settings.labor_rate_finish;
  const baseFieldRate = settings.labor_rate_field;

  let effectiveShopRate = baseShopRate;
  let effectiveFinishRate = baseFinishRate;
  let effectiveFieldRate = baseFieldRate;

  if (projectInfo.prevailing_wage) {
    const pwMult = projectInfo.prevailing_wage_multiplier ?? 1.35;
    effectiveShopRate = roundTo2(effectiveShopRate * pwMult);
    effectiveFinishRate = roundTo2(effectiveFinishRate * pwMult);
    effectiveFieldRate = roundTo2(effectiveFieldRate * pwMult);
  }

  if (projectInfo.union_labor) {
    const ulMult = projectInfo.union_labor_multiplier ?? 1.25;
    effectiveShopRate = roundTo2(effectiveShopRate * ulMult);
    effectiveFinishRate = roundTo2(effectiveFinishRate * ulMult);
    effectiveFieldRate = roundTo2(effectiveFieldRate * ulMult);
  }

  const shopLabor = includedItems.reduce((s, i) => s + i.shop_hours_total * effectiveShopRate, 0);
  const finishLabor = includedItems.reduce((s, i) => s + i.finish_hours_total * effectiveFinishRate, 0);
  const fieldLabor = includedItems.reduce((s, i) => s + i.install_hours_total * effectiveFieldRate, 0);
  const totalLabor = shopLabor + finishLabor + fieldLabor;

  const materialSubtotal = directMaterial + directHardware + directSubcontract;
  const delivery = roundTo2(materialSubtotal * (settings.delivery_pct / 100));

  const totalDirect = roundTo2(directMaterial + directHardware + directSubcontract + shopLabor + finishLabor + fieldLabor + delivery);

  const overhead = roundTo2(totalDirect * (settings.overhead_pct / 100));
  const insurance = roundTo2(totalDirect * (settings.insurance_pct / 100));

  const bondBase = totalDirect + overhead + insurance;
  const bond = projectInfo.bond_required
    ? roundTo2(bondBase * (projectInfo.bond_rate || 1.5) / 100)
    : 0;

  const baseLaborTotal = includedItems.reduce((s, i) => s + i.shop_hours_total * baseShopRate + i.finish_hours_total * baseFinishRate + i.install_hours_total * baseFieldRate, 0);
  const prevailingWageCost = projectInfo.prevailing_wage
    ? roundTo2(totalLabor - (projectInfo.union_labor ? baseLaborTotal * (projectInfo.union_labor_multiplier ?? 1.25) : baseLaborTotal))
    : 0;

  const unionLaborCost = projectInfo.union_labor
    ? roundTo2(baseLaborTotal * ((projectInfo.union_labor_multiplier ?? 1.25) - 1))
    : 0;

  const unionBenefitsCost = projectInfo.union_labor
    ? roundTo2(totalLabor * ((projectInfo.union_benefits_pct ?? 35) / 100))
    : 0;

  const ldPerDay = projectInfo.liquidated_damages_per_day ?? 500;
  const ldDays = projectInfo.liquidated_damages_days ?? 0;
  const liquidatedDamagesCost = projectInfo.liquidated_damages
    ? roundTo2(ldPerDay * ldDays)
    : 0;

  const laborBurden = roundTo2(totalLabor * ((settings.labor_burden_pct ?? 0) / 100));
  const salesTax = roundTo2(directMaterial * ((settings.sales_tax_pct ?? 0) / 100));
  const smallTools = roundTo2(totalLabor * ((settings.small_tools_pct ?? 0) / 100));
  const supervision = roundTo2(totalLabor * ((settings.supervision_pct ?? 0) / 100));
  const permitFees = roundTo2(totalDirect * ((settings.permit_fees_pct ?? 0) / 100));
  const fuelSurcharge = roundTo2(delivery * ((settings.fuel_surcharge_pct ?? 0) / 100));

  const totalIndirect = roundTo2(
    overhead + insurance + bond + unionBenefitsCost + liquidatedDamagesCost +
    laborBurden + salesTax + smallTools + supervision + permitFees + fuelSurcharge
  );

  const subtotalBeforeMarkup = roundTo2(totalDirect + totalIndirect);

  const designFee = roundTo2(subtotalBeforeMarkup * ((settings.design_fee_pct ?? 0) / 100));
  const profit = roundTo2(subtotalBeforeMarkup * (settings.profit_pct / 100));
  const escalation = roundTo2(subtotalBeforeMarkup * (settings.escalation_pct / 100));
  const contingency = roundTo2(subtotalBeforeMarkup * (settings.contingency_pct / 100));
  const totalMarkup = roundTo2(profit + escalation + contingency + designFee);

  const baseBid = roundTo50(subtotalBeforeMarkup + totalMarkup);

  const alternatesTotal = alternates.reduce((s, a) => s + (a.type === "add" ? a.amount : -a.amount), 0);
  const allowancesTotal = allowances.reduce((s, a) => s + a.amount, 0);

  return {
    direct_material: roundTo2(directMaterial),
    direct_hardware: roundTo2(directHardware),
    direct_subcontract: roundTo2(directSubcontract),
    direct_shop_labor: roundTo2(shopLabor),
    direct_finish_labor: roundTo2(finishLabor),
    direct_field_labor: roundTo2(fieldLabor),
    direct_delivery: delivery,
    total_direct: totalDirect,
    indirect_overhead: overhead,
    indirect_insurance: insurance,
    indirect_bond: bond,
    indirect_prevailing_wage: prevailingWageCost,
    indirect_union_labor: unionLaborCost,
    indirect_union_benefits: unionBenefitsCost,
    indirect_liquidated_damages: liquidatedDamagesCost,
    indirect_labor_burden: laborBurden,
    indirect_sales_tax: salesTax,
    indirect_small_tools: smallTools,
    indirect_supervision: supervision,
    indirect_permit_fees: permitFees,
    indirect_design_fee: designFee,
    indirect_fuel_surcharge: fuelSurcharge,
    total_indirect: totalIndirect,
    subtotal_before_markup: subtotalBeforeMarkup,
    markup_profit: profit,
    markup_escalation: escalation,
    markup_contingency: contingency,
    total_markup: totalMarkup,
    base_bid: baseBid,
    alternates_total: roundTo2(alternatesTotal),
    allowances_total: roundTo2(allowancesTotal),
    grand_total: roundTo50(baseBid + allowancesTotal),
  };
}

function buildScopeSummary(items: BidLineItem[]): BidScopeSummary {
  const included = items.filter(i => i.inclusion_status === "included");
  const excluded = items.filter(i => i.inclusion_status === "excluded");
  const allowance = items.filter(i => i.inclusion_status === "allowance");
  const alternate = items.filter(i => i.inclusion_status === "alternate");
  const byOthers = items.filter(i => i.inclusion_status === "by_others");

  const catMap = new Map<string, { count: number; total: number; group: string }>();
  const roomMap = new Map<string, { count: number; total: number; floor: string }>();

  for (const item of included) {
    const cat = item.category;
    const group = SCOPE_CATEGORY_GROUP[cat] || "General";
    const ce = catMap.get(cat) || { count: 0, total: 0, group };
    ce.count++;
    ce.total += item.line_total;
    catMap.set(cat, ce);

    const roomKey = `${item.location_room}|${item.location_floor}`;
    const re = roomMap.get(roomKey) || { count: 0, total: 0, floor: item.location_floor };
    re.count++;
    re.total += item.line_total;
    roomMap.set(roomKey, re);
  }

  return {
    total_items: items.length,
    included_items: included.length,
    excluded_items: excluded.length,
    allowance_items: allowance.length,
    alternate_items: alternate.length,
    by_others_items: byOthers.length,
    total_shop_hours: roundTo2(included.reduce((s, i) => s + i.shop_hours_total, 0)),
    total_finish_hours: roundTo2(included.reduce((s, i) => s + i.finish_hours_total, 0)),
    total_install_hours: roundTo2(included.reduce((s, i) => s + i.install_hours_total, 0)),
    total_hardware_items: included.reduce((s, i) => s + i.hardware_items.length, 0),
    categories_summary: Array.from(catMap.entries()).map(([cat, v]) => ({
      category: cat, group: v.group, count: v.count, total: roundTo2(v.total),
    })).sort((a, b) => b.total - a.total),
    rooms_summary: Array.from(roomMap.entries()).map(([key, v]) => ({
      room: key.split("|")[0], floor: v.floor, count: v.count, total: roundTo2(v.total),
    })).sort((a, b) => b.total - a.total),
  };
}

export function calculateBid(
  extracted: AIExtractedScope,
  settings: BidSettings,
  projectInfo: BidProjectInfo,
): BidResult {
  const lineItems = extracted.items.map(ai =>
    buildLineItem(ai, extracted.hardware, settings)
  );

  const allHardware: HardwareItem[] = [];
  for (const item of lineItems) {
    allHardware.push(...item.hardware_items);
  }
  for (const h of extracted.hardware) {
    const exists = allHardware.some(x => x.name === h.name && x.model === h.model);
    if (!exists) {
      const hwMult = HARDWARE_TIER_MULTIPLIERS[settings.hardware_tier] || 1.0;
      allHardware.push({
        name: h.name, manufacturer: h.manufacturer || "", model: h.model || "",
        finish: h.finish || "", quantity: h.quantity || 1,
        unit_cost: roundTo2((h.unit_cost_estimate || 0) * hwMult),
        extended_cost: roundTo2((h.unit_cost_estimate || 0) * hwMult * (h.quantity || 1)),
        lead_time: h.lead_time || "", notes: h.notes || "",
      });
    }
  }

  const exclusions: BidExclusion[] = (extracted.exclusions || []).map((e, i) => ({
    id: `EXC-${String(i + 1).padStart(3, "0")}`,
    description: e.description,
    reason: e.reason,
  }));

  const clarifications: BidClarification[] = (extracted.clarifications || []).map((c, i) => ({
    id: `CLR-${String(i + 1).padStart(3, "0")}`,
    description: c.description,
    assumption: c.assumption,
    sheet_ref: c.sheet_ref || "",
  }));

  const alternates: BidAlternate[] = (extracted.alternates || []).map((a, i) => ({
    id: `ALT-${String(i + 1).padStart(3, "0")}`,
    type: a.type || "add",
    description: a.description,
    amount: 0,
    items: a.items || [],
  }));
  for (const alt of alternates) {
    const altItems = lineItems.filter(i => i.alternate_group === alt.id || alt.items.includes(i.id));
    alt.amount = roundTo50(altItems.reduce((s, i) => s + i.line_total, 0));
  }

  const allowances: BidAllowance[] = (extracted.allowances || []).map((a, i) => ({
    id: `ALW-${String(i + 1).padStart(3, "0")}`,
    description: a.description,
    amount: 0,
    notes: a.notes || "",
  }));
  for (const alw of allowances) {
    const alwItems = lineItems.filter(i => i.inclusion_status === "allowance" && i.notes.includes(alw.description));
    alw.amount = roundTo50(alwItems.reduce((s, i) => s + i.line_total, 0));
  }

  const includedItems = lineItems.filter(i => i.inclusion_status === "included");
  const costBuildup = buildCostBreakdown(includedItems, settings, projectInfo, alternates, allowances);
  const scopeSummary = buildScopeSummary(lineItems);

  return {
    line_items: lineItems,
    hardware_schedule: allHardware,
    cost_buildup: costBuildup,
    scope_summary: scopeSummary,
    alternates,
    allowances,
    exclusions,
    clarifications,
    risk_score: extracted.risk_score || "Medium",
    risk_factors: extracted.risk_factors || [],
    drawing_refs: extracted.drawing_refs || [],
    spec_sections: extracted.spec_sections || [],
  };
}

export function buildBidMeta(result: BidResult, projectInfo: BidProjectInfo, settings: BidSettings): BidMeta {
  const rooms = new Set(result.line_items.filter(i => i.inclusion_status === "included").map(i => i.location_room)).size;
  return {
    project_name: projectInfo.project_name || "",
    gc_name: projectInfo.gc_name || "",
    architect_name: projectInfo.architect_name || "",
    bid_date: projectInfo.bid_date || "",
    bid_number: projectInfo.bid_number || `BID-${Date.now().toString(36).toUpperCase()}`,
    bid_amount: `$${result.cost_buildup.base_bid.toLocaleString()}`,
    total_line_items: result.line_items.filter(i => i.inclusion_status === "included").length,
    total_rooms: rooms,
    total_shop_hours: result.scope_summary.total_shop_hours,
    total_install_hours: result.scope_summary.total_install_hours,
    awi_grade: settings.awi_grade,
    risk_score: result.risk_score,
    date_prepared: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
  };
}
