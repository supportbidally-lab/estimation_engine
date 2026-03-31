import ExcelJS from "exceljs";
import {
  TakeoffItem,
  TakeoffMeta,
  ProjectInfo,
  groupByCategory,
  dimStr,
  totalQty,
} from "./takeoffTypes";

const NAVY = "0D2B45";
const GOLD = "C9A84C";
const WHITE = "FFFFFF";
const LGRAY = "F5F5F5";

const CAT_COLORS = [
  "EAF0FB", "FFF8E7", "EAFAF1", "FDF2F8",
  "EBF5FB", "FEF9E7", "F9EBEA", "F4F6F7",
  "FEF5E7", "E9F7EF", "EBF5FB", "FDEDEC",
  "F9F9F9", "FDFEFE",
];

function hdrFill(hex: string): ExcelJS.Fill {
  return { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + hex } };
}
function thinBorder(): Partial<ExcelJS.Borders> {
  const s: Partial<ExcelJS.Border> = { style: "thin", color: { argb: "FFCCCCCC" } };
  return { top: s, bottom: s, left: s, right: s };
}
function centerAlign(wrap = true): Partial<ExcelJS.Alignment> {
  return { horizontal: "center", vertical: "middle", wrapText: wrap };
}
function leftAlign(wrap = true): Partial<ExcelJS.Alignment> {
  return { horizontal: "left", vertical: "middle", wrapText: wrap };
}
function navyBold(size = 9): Partial<ExcelJS.Font> {
  return { name: "Arial", size, bold: true, color: { argb: "FF" + NAVY } };
}
function whiteBold(size = 9): Partial<ExcelJS.Font> {
  return { name: "Arial", size, bold: true, color: { argb: "FF" + WHITE } };
}
function normalFont(size = 8): Partial<ExcelJS.Font> {
  return { name: "Arial", size };
}

function buildSummarySheet(
  wb: ExcelJS.Workbook,
  items: TakeoffItem[],
  meta: TakeoffMeta,
  projectInfo: ProjectInfo
) {
  const ws = wb.addWorksheet("Summary");
  ws.views = [{ showGridLines: false }];

  ws.mergeCells("A1:K2");
  const title = ws.getCell("A1");
  title.value = "A2Z MILLWORK DESIGN LLC — QUANTITY TAKEOFF";
  title.font = { name: "Arial", size: 16, bold: true, color: { argb: "FF" + GOLD } };
  title.fill = hdrFill(NAVY);
  title.alignment = centerAlign();
  ws.getRow(1).height = 26;
  ws.getRow(2).height = 6;

  const info = [
    ["Project Name", projectInfo.project_name || meta.project_name || "—"],
    ["Client", projectInfo.client_name || "—"],
    ["Drawing Type", meta.drawing_type],
    ["Scale", meta.scale],
    ["AWI Grade", projectInfo.awi_grade || "Premium"],
    ["Date", new Date().toISOString().slice(0, 10)],
    ["Prepared By", "A2Z Millwork Estimating Dept."],
    ["AI Confidence", meta.drawing_confidence],
    ["Total Line Items", String(items.length)],
  ];
  info.forEach(([lbl, val], i) => {
    const row = ws.getRow(4 + i);
    const lc = row.getCell(1);
    lc.value = lbl;
    lc.font = { name: "Arial", size: 9, bold: true, color: { argb: "FF" + NAVY } };
    lc.fill = hdrFill("F0F0F0");
    lc.border = thinBorder();
    const vc = row.getCell(2);
    vc.value = val;
    vc.font = normalFont(9);
    vc.border = thinBorder();
    row.height = 15;
  });
  ws.getColumn(1).width = 22;
  ws.getColumn(2).width = 32;

  const grouped = groupByCategory(items);
  const totalQ = totalQty(items);
  const startRow = 14;

  const sumHeaders = ["Category", "Line Items", "Total Qty", "% of Scope"];
  const sumRow = ws.getRow(startRow);
  sumHeaders.forEach((h, i) => {
    const c = sumRow.getCell(1 + i);
    c.value = h;
    c.font = whiteBold();
    c.fill = hdrFill(NAVY);
    c.alignment = centerAlign();
    c.border = thinBorder();
  });
  sumRow.height = 18;

  let r = startRow + 1;
  let ci = 0;
  for (const [cat, citems] of Object.entries(grouped)) {
    const catQty = totalQty(citems);
    const pct = totalQ ? ((catQty / totalQ) * 100).toFixed(1) + "%" : "0%";
    const row = ws.getRow(r);
    const bg = ci % 2 === 0 ? WHITE : LGRAY;
    [cat, citems.length, catQty, pct].forEach((v, i) => {
      const c = row.getCell(1 + i);
      c.value = v;
      c.font = normalFont(9);
      c.fill = hdrFill(bg);
      c.alignment = i === 0 ? leftAlign(false) : centerAlign(false);
      c.border = thinBorder();
    });
    row.height = 15;
    r++;
    ci++;
  }

  const totalRow = ws.getRow(r);
  [["TOTAL", true], [items.length, true], [totalQ, true], ["100%", true]].forEach(([v, _], i) => {
    const c = totalRow.getCell(1 + i);
    c.value = v as any;
    c.font = navyBold(9);
    c.fill = hdrFill(GOLD);
    c.alignment = i === 0 ? leftAlign(false) : centerAlign(false);
    c.border = thinBorder();
  });
  totalRow.height = 16;

  [3, 4, 5, 6].forEach((col, i) => {
    ws.getColumn(col).width = [30, 12, 12, 12][i];
  });
}

function buildBOMSheet(
  wb: ExcelJS.Workbook,
  items: TakeoffItem[],
  meta: TakeoffMeta,
  projectInfo: ProjectInfo
) {
  const ws = wb.addWorksheet("Takeoff BOM");
  ws.views = [{ showGridLines: false, state: "frozen", ySplit: 1 }];

  const cols = [
    { header: "Row #",        key: "row",       width: 6  },
    { header: "Category",     key: "cat",        width: 20 },
    { header: "Item Description", key: "name",   width: 26 },
    { header: "Location",     key: "loc",        width: 16 },
    { header: 'W"',           key: "w",          width: 7  },
    { header: 'H"',           key: "h",          width: 7  },
    { header: 'D"',           key: "d",          width: 7  },
    { header: "Qty",          key: "qty",        width: 6  },
    { header: "Unit",         key: "unit",       width: 7  },
    { header: "Material",     key: "mat",        width: 16 },
    { header: "Finish",       key: "fin",        width: 14 },
    { header: "Complexity",   key: "cplx",       width: 12 },
    { header: "Sheet Ref",    key: "sheet",      width: 11 },
    { header: "Notes",        key: "notes",      width: 35 },
  ];

  ws.columns = cols.map(c => ({ width: c.width }));

  const hRow = ws.getRow(1);
  cols.forEach((col, i) => {
    const c = hRow.getCell(i + 1);
    c.value = col.header;
    c.font = whiteBold();
    c.fill = hdrFill(NAVY);
    c.alignment = centerAlign();
    c.border = thinBorder();
  });
  hRow.height = 20;

  const grouped = groupByCategory(items);
  const catColorMap: Record<string, string> = {};
  Object.keys(grouped).forEach((cat, i) => {
    catColorMap[cat] = CAT_COLORS[i % CAT_COLORS.length];
  });

  let rowNum = 2;
  let lineNum = 1;
  for (const [cat, citems] of Object.entries(grouped)) {
    const bg = catColorMap[cat];
    for (const item of citems) {
      const row = ws.getRow(rowNum);
      const vals = [
        lineNum,
        item.category,
        item.item_name,
        item.location,
        item.width_inches || "",
        item.height_inches || "",
        item.depth_inches || "",
        item.quantity,
        item.unit,
        item.material,
        item.finish,
        item.complexity,
        item.sheet_ref || "—",
        item.notes || "",
      ];
      vals.forEach((v, i) => {
        const c = row.getCell(i + 1);
        c.value = v as any;
        c.fill = hdrFill(bg);
        c.border = thinBorder();

        const centerCols = [0, 4, 5, 6, 7, 8, 11, 12];
        c.alignment = centerCols.includes(i) ? centerAlign(false) : leftAlign(i === 13);

        if (i === 11) {
          const clr = v === "Simple" ? "27AE60" : v === "Medium" ? "E67E22" : "C0392B";
          c.font = { name: "Arial", size: 8, bold: true, color: { argb: "FF" + clr } };
        } else {
          c.font = normalFont(8);
        }
      });
      row.height = 15;
      rowNum++;
      lineNum++;
    }
  }
}

function buildCategorySheet(
  wb: ExcelJS.Workbook,
  cat: string,
  citems: TakeoffItem[],
  colorHex: string
) {
  const safeName = cat.slice(0, 31).replace(/[/\\?*[\]]/g, "").trim();
  const ws = wb.addWorksheet(safeName);
  ws.views = [{ showGridLines: false }];

  ws.mergeCells("A1:J1");
  const title = ws.getCell("A1");
  title.value = `${cat.toUpperCase()} — TAKEOFF DETAIL`;
  title.font = whiteBold(12);
  title.fill = hdrFill(NAVY);
  title.alignment = centerAlign();
  ws.getRow(1).height = 22;

  const cols = [
    { header: "Item Description", width: 26 },
    { header: "Location",         width: 16 },
    { header: 'W"',               width: 7  },
    { header: 'H"',               width: 7  },
    { header: 'D"',               width: 7  },
    { header: "Qty",              width: 6  },
    { header: "Unit",             width: 7  },
    { header: "Material",         width: 16 },
    { header: "Finish",           width: 14 },
    { header: "Notes",            width: 38 },
  ];
  ws.columns = cols.map(c => ({ width: c.width }));

  const hRow = ws.getRow(2);
  cols.forEach((col, i) => {
    const c = hRow.getCell(i + 1);
    c.value = col.header;
    c.font = whiteBold();
    c.fill = hdrFill(GOLD);
    c.alignment = centerAlign();
    c.border = thinBorder();
  });
  hRow.height = 18;

  citems.forEach((item, ri) => {
    const row = ws.getRow(3 + ri);
    const bg = ri % 2 === 0 ? WHITE : LGRAY;
    const vals = [
      item.item_name,
      item.location,
      item.width_inches || "",
      item.height_inches || "",
      item.depth_inches || "",
      item.quantity,
      item.unit,
      item.material,
      item.finish,
      item.notes || "",
    ];
    vals.forEach((v, i) => {
      const c = row.getCell(i + 1);
      c.value = v as any;
      c.font = normalFont(8);
      c.fill = hdrFill(bg);
      c.alignment = [2,3,4,5,6].includes(i) ? centerAlign(false) : leftAlign(i === 9);
      c.border = thinBorder();
    });
    row.height = 15;
  });

  const subRow = ws.getRow(3 + citems.length);
  const sc = subRow.getCell(1);
  sc.value = `SUBTOTAL — ${cat}`;
  sc.font = navyBold();
  sc.fill = hdrFill(GOLD);
  sc.border = thinBorder();
  const sqc = subRow.getCell(6);
  sqc.value = totalQty(citems);
  sqc.font = navyBold();
  sqc.fill = hdrFill(GOLD);
  sqc.alignment = centerAlign(false);
  sqc.border = thinBorder();
  subRow.height = 16;
}

export async function generateTakeoffExcel(
  items: TakeoffItem[],
  meta: TakeoffMeta,
  projectInfo: ProjectInfo
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "A2Z Millwork Design LLC";
  wb.created = new Date();

  const grouped = groupByCategory(items);
  const catColorMap: Record<string, string> = {};
  Object.keys(grouped).forEach((cat, i) => {
    catColorMap[cat] = CAT_COLORS[i % CAT_COLORS.length];
  });

  buildSummarySheet(wb, items, meta, projectInfo);
  buildBOMSheet(wb, items, meta, projectInfo);

  for (const [cat, citems] of Object.entries(grouped)) {
    buildCategorySheet(wb, cat, citems, catColorMap[cat]);
  }

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
