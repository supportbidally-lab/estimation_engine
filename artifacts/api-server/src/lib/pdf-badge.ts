import PDFDocument from "pdfkit";

const BADGE_BG = "#0D2B45";
const BADGE_GOLD = "#C9A84C";
const BADGE_WHITE = "#FFFFFF";

export function stampBidallyBadge(doc: InstanceType<typeof PDFDocument>, opts?: { landscape?: boolean }) {
  const range = (doc as any).bufferedPageRange();
  const isLandscape = opts?.landscape === true;
  const pw = isLandscape ? 792 : 612;
  const ph = isLandscape ? 612 : 792;

  const badgeW = 140;
  const badgeH = 32;
  const padRight = 14;
  const padBottom = 14;
  const bx = pw - badgeW - padRight;
  const by = ph - badgeH - padBottom;

  for (let i = range.start; i < range.start + range.count; i++) {
    (doc as any).switchToPage(i);

    doc.save();
    doc.roundedRect(bx, by, badgeW, badgeH, 4).fill(BADGE_BG);
    doc.roundedRect(bx, by, badgeW, badgeH, 4).lineWidth(0.5).strokeColor(BADGE_GOLD).stroke();

    doc.fontSize(10).fillColor(BADGE_WHITE);
    doc.text("Bid", bx + 10, by + 6, { continued: true });
    doc.fillColor(BADGE_GOLD).text("ally", { continued: true });
    doc.fillColor(BADGE_WHITE).text(" AI", { continued: false });

    doc.fontSize(5.5).fillColor("rgba(255,255,255,0.55)");
    doc.text("Your Ally in Bidding", bx + 10, by + 20, { width: badgeW - 20 });
    doc.restore();
  }
}
