/**
 * Bidally cabinet library — XLSX importer (sheet "04 Library Reference").
 *
 * Usage:
 *   pnpm --filter @workspace/scripts run import:library:xlsx -- <path/to.xlsx> [--dry-run] [--sheet "04 Library Reference"]
 *
 * The sheet layout (as of A2Z_Estimation_Workbook_latest):
 *   Row 1-3: title/description/blank
 *   Row 4:   header (Product ID, Description, ...)
 *   Row 5+:  data rows interleaved with section divider rows whose first cell starts with "━"
 *
 * Maps columns 1-24 to the cabinet_library schema. Columns 25-31 (precomputed
 * Excel costs) are ignored — the rules engine recomputes them at request time.
 *
 * Upsert key: productId.
 */
import { resolve } from "node:path";
import ExcelJS from "exceljs";
import { db, cabinetLibraryTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const DEFAULT_SHEET = "04 Library Reference";
const HEADER_ROW = 4;
const PRODUCT_ID_RE = /^[A-Z]{2,5}-[A-Za-z0-9-]+$/;

// Canonical 24-column header expected at HEADER_ROW. Order is significant — we
// map by column index. Any drift aborts the import.
const EXPECTED_HEADERS = [
  "Product ID", "Description", "Category", "Sub-Category", "Cabinet Class",
  "Door Style", "Construction", "Overlay", "Material Class", "Style/Era",
  "Doors", "Drawers", "Drawer Type", "W mm", "H mm", "D mm",
  "Sheet Area sqm", "Edge Length m", "Pulls", "Shelf Pins", "Prod Hrs",
  "Install Hrs", "AWI Grade", "Notes",
] as const;

// Canonicalise category labels: workbook uses "Specialty/Custom" but the API
// enum (and downstream findMatches) speaks "Specialty". Normalise at import
// so we have one category vocabulary across the system.
const CATEGORY_ALIASES: Record<string, string> = {
  "Specialty/Custom": "Specialty",
};

const VALID_CATEGORIES = new Set([
  "Residential", "Hospitality", "Healthcare", "Education",
  "Retail", "Commercial Office", "Specialty",
]);
const VALID_AWI_GRADES = new Set(["Economy", "Custom", "Premium", "Architectural Premium"]);

function cellText(v: ExcelJS.CellValue): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "object") {
    const o = v as unknown as Record<string, unknown>;
    if ("text" in o) return String(o.text);
    if ("result" in o) return String(o.result ?? "");
    if ("richText" in o && Array.isArray(o.richText)) {
      return (o.richText as Array<{ text: string }>).map((p) => p.text).join("");
    }
  }
  return String(v);
}

function num(s: string, def = 0): number {
  if (!s) return def;
  const n = Number(String(s).replace(/[,$\s]/g, ""));
  return Number.isFinite(n) ? n : def;
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const sheetIdx = args.indexOf("--sheet");
  const sheetName = sheetIdx >= 0 ? args[sheetIdx + 1]! : DEFAULT_SHEET;
  const filePath = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--sheet");
  if (!filePath) {
    console.error("Usage: import:library:xlsx <xlsx-path> [--dry-run] [--sheet \"<name>\"]");
    process.exit(1);
  }
  const abs = resolve(filePath);
  console.log(`Reading ${abs} sheet="${sheetName}"…`);

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(abs);
  const sh = wb.getWorksheet(sheetName);
  if (!sh) {
    console.error(`Sheet "${sheetName}" not found. Available: ${wb.worksheets.map((s) => s.name).join(", ")}`);
    process.exit(1);
  }

  // Validate full 24-column header (exact name + position). Reject on any
  // drift so a re-ordered/renamed workbook can't silently corrupt the import.
  const headerErrors: string[] = [];
  for (let i = 0; i < EXPECTED_HEADERS.length; i++) {
    const got = cellText(sh.getRow(HEADER_ROW).getCell(i + 1).value).trim();
    if (got !== EXPECTED_HEADERS[i]) {
      headerErrors.push(`  col ${i + 1}: expected "${EXPECTED_HEADERS[i]}", got "${got}"`);
    }
  }
  if (headerErrors.length > 0) {
    console.error(`Header validation failed at row ${HEADER_ROW}:\n${headerErrors.join("\n")}`);
    process.exit(1);
  }

  const rows: (typeof cabinetLibraryTable.$inferInsert)[] = [];
  const rowErrors: string[] = [];
  let skippedDividers = 0;
  let skippedBlank = 0;
  let skippedBadId = 0;

  for (let r = HEADER_ROW + 1; r <= sh.rowCount; r++) {
    const row = sh.getRow(r);
    const pid = cellText(row.getCell(1).value).trim();
    if (!pid) { skippedBlank++; continue; }
    if (pid.startsWith("━") || pid.startsWith("==") || pid.startsWith("--")) {
      skippedDividers++; continue;
    }
    if (!PRODUCT_ID_RE.test(pid)) { skippedBadId++; continue; }

    const get = (c: number) => cellText(row.getCell(c).value).trim();
    const err = (msg: string) => rowErrors.push(`R${r} (${pid}): ${msg}`);

    // Critical fields must be present and valid — no silent defaults.
    const description = get(2);
    const rawCategory = get(3);
    const category = CATEGORY_ALIASES[rawCategory] ?? rawCategory;
    const cabinetClass = get(5);
    const doorStyle = get(6);
    const materialClass = get(9);
    const awiGrade = get(23);

    if (!description) err("missing Description");
    if (!rawCategory) err("missing Category");
    else if (!VALID_CATEGORIES.has(category)) err(`unknown Category "${rawCategory}" (after alias resolution: "${category}")`);
    if (!cabinetClass) err("missing Cabinet Class");
    if (!doorStyle) err("missing Door Style");
    if (!materialClass) err("missing Material Class");
    if (!awiGrade) err("missing AWI Grade");
    else if (!VALID_AWI_GRADES.has(awiGrade)) err(`unknown AWI Grade "${awiGrade}"`);

    const widthMm = num(get(14), NaN);
    const heightMm = num(get(15), NaN);
    const depthMm = num(get(16), NaN);
    const sheetArea = num(get(17), NaN);
    const edgeLen = num(get(18), NaN);
    const prodHrs = num(get(21), NaN);
    const installHrs = num(get(22), NaN);
    for (const [name, val] of [
      ["W mm", widthMm], ["H mm", heightMm], ["D mm", depthMm],
      ["Sheet Area sqm", sheetArea], ["Edge Length m", edgeLen],
      ["Prod Hrs", prodHrs], ["Install Hrs", installHrs],
    ] as const) {
      if (!Number.isFinite(val) || val < 0) err(`invalid ${name} "${get([14,15,16,17,18,21,22][["W mm","H mm","D mm","Sheet Area sqm","Edge Length m","Prod Hrs","Install Hrs"].indexOf(name)]!)}"`);
    }

    rows.push({
      productId: pid,
      description,
      category,
      subCategory: get(4) || null,
      cabinetClass,
      doorStyle,
      construction: get(7) || null,
      overlay: get(8) || null,
      materialClass,
      styleEra: get(10) || null,
      doors: num(get(11)),
      drawers: num(get(12)),
      drawerType: get(13) || null,
      widthMm,
      heightMm,
      depthMm,
      sheetAreaSqm: String(sheetArea),
      edgeLengthM: String(edgeLen),
      pulls: num(get(19)),
      shelfPins: num(get(20)),
      prodHrs: String(prodHrs),
      installHrs: String(installHrs),
      awiGrade,
      notes: get(24) || null,
    });
  }

  console.log(
    `Parsed ${rows.length} products. Skipped: ${skippedDividers} dividers, ${skippedBlank} blank, ${skippedBadId} non-matching IDs.`,
  );

  if (rowErrors.length > 0) {
    console.error(`\n${rowErrors.length} row(s) failed validation. Aborting (no rows written).`);
    for (const e of rowErrors.slice(0, 50)) console.error(`  ${e}`);
    if (rowErrors.length > 50) console.error(`  ... and ${rowErrors.length - 50} more`);
    process.exit(1);
  }

  if (rows.length === 0) {
    console.error("No products to import.");
    process.exit(1);
  }

  // Show category breakdown
  const byCat = rows.reduce<Record<string, number>>((m, r) => {
    m[r.category] = (m[r.category] ?? 0) + 1;
    return m;
  }, {});
  console.log("By category:", byCat);

  if (dryRun) {
    console.log("\nDRY RUN — sample of first 2 products:");
    console.log(JSON.stringify(rows.slice(0, 2), null, 2));
    return;
  }

  // Atomic upsert: wrap all chunks in a single transaction so a mid-import
  // failure leaves the library in its prior state instead of partially
  // updated.
  let upserted = 0;
  const CHUNK = 200;
  await db.transaction(async (tx) => {
    for (let i = 0; i < rows.length; i += CHUNK) {
      const chunk = rows.slice(i, i + CHUNK);
      await tx
        .insert(cabinetLibraryTable)
        .values(chunk)
        .onConflictDoUpdate({
          target: cabinetLibraryTable.productId,
          set: {
            description: sql`EXCLUDED.description`,
            category: sql`EXCLUDED.category`,
            subCategory: sql`EXCLUDED.sub_category`,
            cabinetClass: sql`EXCLUDED.cabinet_class`,
            doorStyle: sql`EXCLUDED.door_style`,
            construction: sql`EXCLUDED.construction`,
            overlay: sql`EXCLUDED.overlay`,
            materialClass: sql`EXCLUDED.material_class`,
            styleEra: sql`EXCLUDED.style_era`,
            doors: sql`EXCLUDED.doors`,
            drawers: sql`EXCLUDED.drawers`,
            drawerType: sql`EXCLUDED.drawer_type`,
            widthMm: sql`EXCLUDED.width_mm`,
            heightMm: sql`EXCLUDED.height_mm`,
            depthMm: sql`EXCLUDED.depth_mm`,
            sheetAreaSqm: sql`EXCLUDED.sheet_area_sqm`,
            edgeLengthM: sql`EXCLUDED.edge_length_m`,
            pulls: sql`EXCLUDED.pulls`,
            shelfPins: sql`EXCLUDED.shelf_pins`,
            prodHrs: sql`EXCLUDED.prod_hrs`,
            installHrs: sql`EXCLUDED.install_hrs`,
            awiGrade: sql`EXCLUDED.awi_grade`,
            notes: sql`EXCLUDED.notes`,
          },
        });
      upserted += chunk.length;
      console.log(`  Upserted ${upserted}/${rows.length}`);
    }
  });
  console.log(`\nDone. ${upserted} products upserted into cabinet_library.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
