/**
 * Bidally cabinet library CSV importer.
 *
 * Usage:
 *   pnpm --filter @workspace/scripts run import:library -- <path/to/file.csv> [--dry-run]
 *
 * CSV must have a header row. Recognized columns (case-insensitive, snake or camel):
 *   productId, description, category, subCategory, cabinetClass, doorStyle,
 *   construction, overlay, materialClass, styleEra, doors, drawers, drawerType,
 *   widthMm, heightMm, depthMm, sheetAreaSqm, edgeLengthM, pulls, shelfPins,
 *   prodHrs, installHrs, awiGrade, notes
 *
 * Upsert key: productId. Existing rows are updated; new rows are inserted.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { db, cabinetLibraryTable } from "@workspace/db";
import { sql } from "drizzle-orm";

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n").filter((l) => l.length > 0);
  if (lines.length === 0) return [];
  const header = splitCsvLine(lines[0]!).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    const obj: Record<string, string> = {};
    header.forEach((key, i) => {
      obj[key] = (cells[i] ?? "").trim();
    });
    return obj;
  });
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

const KEY_ALIASES: Record<string, string> = {
  product_id: "productId",
  sub_category: "subCategory",
  cabinet_class: "cabinetClass",
  door_style: "doorStyle",
  material_class: "materialClass",
  style_era: "styleEra",
  drawer_type: "drawerType",
  width_mm: "widthMm",
  height_mm: "heightMm",
  depth_mm: "depthMm",
  sheet_area_sqm: "sheetAreaSqm",
  edge_length_m: "edgeLengthM",
  shelf_pins: "shelfPins",
  prod_hrs: "prodHrs",
  install_hrs: "installHrs",
  awi_grade: "awiGrade",
};

function normalizeRow(raw: Record<string, string>): typeof cabinetLibraryTable.$inferInsert | null {
  const norm: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    const key = KEY_ALIASES[k.toLowerCase()] ?? k;
    norm[key] = v;
  }
  if (!norm.productId || !norm.description) return null;

  const num = (s: string | undefined, def = 0) => {
    if (!s) return def;
    const n = Number(s);
    return Number.isFinite(n) ? n : def;
  };

  return {
    productId: norm.productId,
    description: norm.description,
    category: norm.category ?? "Specialty",
    subCategory: norm.subCategory || null,
    cabinetClass: norm.cabinetClass ?? "Base",
    doorStyle: norm.doorStyle ?? "Slab",
    construction: norm.construction || null,
    overlay: norm.overlay || null,
    materialClass: norm.materialClass ?? "Plywood Veneer",
    styleEra: norm.styleEra || null,
    doors: num(norm.doors),
    drawers: num(norm.drawers),
    drawerType: norm.drawerType || null,
    widthMm: num(norm.widthMm),
    heightMm: num(norm.heightMm),
    depthMm: num(norm.depthMm),
    sheetAreaSqm: String(num(norm.sheetAreaSqm)),
    edgeLengthM: String(num(norm.edgeLengthM)),
    pulls: num(norm.pulls),
    shelfPins: num(norm.shelfPins),
    prodHrs: String(num(norm.prodHrs)),
    installHrs: String(num(norm.installHrs)),
    awiGrade: norm.awiGrade ?? "Custom",
    notes: norm.notes || null,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const filePath = args.find((a) => !a.startsWith("--"));
  if (!filePath) {
    console.error("Usage: import:library <csv-path> [--dry-run]");
    process.exit(1);
  }
  const abs = resolve(filePath);
  const text = readFileSync(abs, "utf8");
  const rows = parseCsv(text);
  const normalized = rows
    .map(normalizeRow)
    .filter((r): r is NonNullable<typeof r> => r !== null);

  console.log(`Parsed ${rows.length} CSV rows, ${normalized.length} valid for upsert`);
  if (normalized.length === 0) {
    console.error("No valid rows. Check CSV headers.");
    process.exit(1);
  }

  if (dryRun) {
    console.log("DRY RUN — sample of first 3 rows:");
    console.log(JSON.stringify(normalized.slice(0, 3), null, 2));
    return;
  }

  let upserted = 0;
  const CHUNK = 200;
  for (let i = 0; i < normalized.length; i += CHUNK) {
    const chunk = normalized.slice(i, i + CHUNK);
    await db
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
    console.log(`Upserted ${upserted}/${normalized.length}`);
  }
  console.log(`Done. ${upserted} products upserted.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
