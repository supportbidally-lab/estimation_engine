import { Router, type IRouter } from "express";
import { Resend } from "resend";

const router: IRouter = Router();

const RATE_LOW = 38;
const RATE_HIGH = 65;

router.post("/email", async (req, res): Promise<void> => {
  try {
    const { scope, projectInfo, params, estimate, excel, pdf } = req.body;

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      res.json({ ok: false, error: "RESEND_API_KEY not configured" });
      return;
    }

    const resend = new Resend(apiKey);

    const toEmail = projectInfo.email || "";
    const firstName = projectInfo.firstName || "";
    const projName = projectInfo.projectName || "Your Project";
    const company = projectInfo.company || "";
    const now = new Date();
    const today = now.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const refNum = `A2Z-EST-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${String(now.getMilliseconds()).padStart(4, "0")}`;

    const low = `$${estimate.priceLow.toLocaleString("en-US")}`;
    const high = `$${estimate.priceHigh.toLocaleString("en-US")}`;
    const hrsLow = estimate.totalHoursLow;
    const hrsHigh = estimate.totalHoursHigh;

    const crux = scope.projectCrux || "";
    const risks = scope.keyRisks || [];
    const riskHtml = risks
      .slice(0, 4)
      .map((r: string) => `<li>${r}</li>`)
      .join("");

    const allItems: Array<{
      item: string;
      room: string;
      unit: string;
      qty: number;
      adjHours: number;
    }> = [];
    for (const lv of scope.levels || []) {
      for (const rm of lv.rooms || []) {
        for (const it of rm.items || []) {
          const adj =
            Math.round(
              it.baseHours *
                Number(params.detailMult || 1.35) *
                Number(params.awiMult || 1.0) *
                10
            ) / 10;
          allItems.push({
            ...it,
            room: rm.room,
            adjHours: adj,
          });
        }
      }
    }

    let scopeRows = "";
    for (const it of allItems.slice(0, 20)) {
      scopeRows += `<tr>
        <td style="padding:7px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;">${it.item}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;color:#8a8880;">${it.room}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;text-align:center;">${it.unit}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;text-align:center;">${it.qty}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;text-align:center;font-weight:500;color:#0D2B45;">${it.adjHours}</td>
      </tr>`;
    }
    if (allItems.length > 20) {
      scopeRows += `<tr><td colspan="5" style="padding:8px 10px;font-size:12px;color:#8a8880;font-style:italic;">... and ${allItems.length - 20} more items. See attached Excel for full scope.</td></tr>`;
    }

    const scopeSummary = scope.scopeSummary || {};
    const catLabels: Record<string, string> = {
      casework: "Casework & Cabinetry",
      millwork: "Architectural Millwork",
      trim: "Trim & Moulding",
      countertop: "Countertops",
      doors: "Doors & Frames",
      specialty: "Specialty Items",
    };
    let summaryRows = "";
    for (const [cat, label] of Object.entries(catLabels)) {
      const catData = scopeSummary[cat];
      if (catData && catData.count > 0) {
        summaryRows += `<tr>
          <td style="padding:6px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;">${label}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;text-align:center;">${catData.count}</td>
          <td style="padding:6px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;text-align:right;font-family:monospace;">${catData.hours} hrs</td>
        </tr>`;
      }
    }

    const nextSteps = [
      "Our estimating team reviews your uploaded drawings manually — Level → Room → Millwork Item.",
      "Sample work is assessed to calibrate hours per item to your exact detailing expectations.",
      "A binding, line-item revised proposal is emailed within 24 business hours. Includes coordination allowance (15–20%) for kickoff, meetings, redlines, and R&R.",
    ];
    const stepsHtml = nextSteps
      .map(
        (step, i) =>
          `<div style="font-size:12px;color:#4a4a46;padding:6px 0;border-bottom:1px solid #e8e6e0;"><strong style="color:#0D2B45;margin-right:6px;">${i + 1}.</strong>${step}</div>`
      )
      .join("");

    const htmlBody = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4f3ef;font-family:'DM Sans',Arial,sans-serif;">
<div style="max-width:680px;margin:0 auto;background:white;">
  <div style="background:#0D2B45;padding:28px 36px;">
    <div style="font-size:20px;font-weight:700;color:white;">A2Z <span style="color:#C9A84C;">Millwork</span> Design LLC</div>
    <div style="font-size:10px;color:rgba(255,255,255,0.4);letter-spacing:.1em;margin-top:3px;text-transform:uppercase;font-family:monospace;">AWI Gold Partner · Est. 2020</div>
    <div style="margin-top:10px;font-size:11px;color:rgba(255,255,255,0.5);line-height:1.8;">3800 N Lamar Blvd #200, Austin, TX 78756<br>info@a2zmillwork.com · +1 (716) 309-2180</div>
    <div style="margin-top:8px;font-size:10px;color:rgba(255,255,255,0.4);font-family:monospace;">Ref: ${refNum} · ${today}</div>
  </div>
  <div style="height:4px;background:#C9A84C;"></div>
  <div style="padding:28px 36px 0;">
    <p style="font-size:15px;color:#1a1a18;margin-bottom:12px;">Dear ${firstName || company || "Valued Client"},</p>
    <p style="font-size:14px;color:#4a4a46;line-height:1.7;margin-bottom:12px;">Thank you for submitting your project drawings through our online estimation portal. Our AI-powered scope extractor has reviewed your uploaded files and prepared this preliminary estimate for <strong style="color:#0D2B45;">${projName}</strong>.</p>
    <p style="font-size:14px;color:#4a4a46;line-height:1.7;margin-bottom:0;">Please find your <strong>Scope of Work PDF</strong> and <strong>Estimation Workbook (Excel)</strong> attached to this email. A revised, binding proposal will follow within <strong>24 business hours</strong> after our estimating team completes their manual review.</p>
  </div>
  <div style="margin:24px 36px;background:#0D2B45;border-radius:10px;padding:24px;text-align:center;">
    <div style="font-size:10px;color:rgba(255,255,255,0.4);font-family:monospace;text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px;">Ballpark Estimate Range</div>
    <div style="font-size:36px;font-weight:700;color:#C9A84C;letter-spacing:-0.5px;">${low} – ${high}</div>
    <div style="font-size:13px;color:rgba(255,255,255,0.5);margin-top:4px;">${hrsLow} – ${hrsHigh} estimated project hours</div>
    <div style="font-size:11px;color:rgba(255,255,255,0.35);margin-top:10px;font-style:italic;">Indicative only. Revised binding quote within 24 business hours.</div>
  </div>
  ${crux ? `<div style="margin:0 36px 20px;background:#faf3e0;border-left:3px solid #C9A84C;border-radius:0 8px 8px 0;padding:14px 16px;"><div style="font-size:10px;font-family:monospace;text-transform:uppercase;letter-spacing:.08em;color:#b8720a;margin-bottom:5px;">Project Summary</div><div style="font-size:13px;color:#4a4a46;line-height:1.7;">${crux}</div></div>` : ""}
  <div style="padding:0 36px 20px;">
    <div style="font-size:13px;font-weight:600;color:#0D2B45;text-transform:uppercase;letter-spacing:.06em;border-bottom:2px solid #C9A84C;padding-bottom:6px;margin-bottom:12px;">Scope Category Summary</div>
    <table style="width:100%;border-collapse:collapse;">
      <thead><tr style="background:#0D2B45;">
        <th style="padding:8px 10px;text-align:left;font-size:11px;color:rgba(255,255,255,.7);font-weight:400;font-family:monospace;">Category</th>
        <th style="padding:8px 10px;text-align:center;font-size:11px;color:rgba(255,255,255,.7);font-weight:400;font-family:monospace;">Items</th>
        <th style="padding:8px 10px;text-align:right;font-size:11px;color:rgba(255,255,255,.7);font-weight:400;font-family:monospace;">Base Hours</th>
      </tr></thead>
      <tbody>${summaryRows}</tbody>
      <tr style="background:#0D2B45;">
        <td style="padding:8px 10px;font-size:12px;font-weight:500;color:white;">TOTAL</td>
        <td style="padding:8px 10px;font-size:12px;font-weight:500;color:white;text-align:center;">${scope.totalItems || 0}</td>
        <td style="padding:8px 10px;font-size:13px;font-weight:600;color:#C9A84C;text-align:right;font-family:monospace;">${scope.totalBaseHours || 0} hrs</td>
      </tr>
    </table>
  </div>
  <div style="padding:0 36px 20px;">
    <div style="font-size:13px;font-weight:600;color:#0D2B45;text-transform:uppercase;letter-spacing:.06em;border-bottom:2px solid #C9A84C;padding-bottom:6px;margin-bottom:12px;">Detailed Scope of Work</div>
    <table style="width:100%;border-collapse:collapse;">
      <thead><tr style="background:#0D2B45;">
        <th style="padding:8px 10px;text-align:left;font-size:11px;color:rgba(255,255,255,.7);font-weight:400;font-family:monospace;">Item</th>
        <th style="padding:8px 10px;text-align:left;font-size:11px;color:rgba(255,255,255,.7);font-weight:400;font-family:monospace;">Location</th>
        <th style="padding:8px 10px;text-align:center;font-size:11px;color:rgba(255,255,255,.7);font-weight:400;font-family:monospace;">Unit</th>
        <th style="padding:8px 10px;text-align:center;font-size:11px;color:rgba(255,255,255,.7);font-weight:400;font-family:monospace;">Qty</th>
        <th style="padding:8px 10px;text-align:center;font-size:11px;color:rgba(255,255,255,.7);font-weight:400;font-family:monospace;">Hrs</th>
      </tr></thead>
      <tbody>${scopeRows}</tbody>
    </table>
  </div>
  ${riskHtml ? `<div style="margin:0 36px 20px;background:#fdf0ef;border-left:3px solid #b8302a;border-radius:0 8px 8px 0;padding:14px 16px;"><div style="font-size:10px;font-family:monospace;text-transform:uppercase;letter-spacing:.08em;color:#b8302a;margin-bottom:5px;">Flags &amp; Coordination Notes</div><ul style="font-size:13px;color:#4a4a46;line-height:1.8;padding-left:18px;margin:0;">${riskHtml}</ul></div>` : ""}
  <div style="margin:0 36px 24px;padding:18px 20px;background:#f4f3ef;border-radius:8px;">
    <div style="font-size:13px;font-weight:600;color:#0D2B45;margin-bottom:12px;">What Happens Next</div>
    <div style="display:flex;flex-direction:column;gap:8px;">${stepsHtml}</div>
  </div>
  <div style="margin:0 36px 24px;padding:14px 16px;background:#e8f1fb;border-left:3px solid #1a5c9e;border-radius:0 8px 8px 0;">
    <div style="font-size:12px;color:#1a4a7a;"><strong>Attachments included in this email:</strong><br>
    1. <strong>${projName} — Scope of Work Report.pdf</strong><br>
    2. <strong>${projName} — Estimation Workbook.xlsx</strong></div>
  </div>
  <div style="background:#0D2B45;padding:18px 36px;">
    <div style="font-size:11px;color:rgba(255,255,255,0.5);">A2Z Millwork Design LLC · AWI Gold Partner<br>www.a2zmillwork.com · info@a2zmillwork.com</div>
    <div style="font-size:10px;color:rgba(255,255,255,0.3);font-family:monospace;margin-top:6px;">Ref: ${refNum} · Valid 30 days from ${today}</div>
  </div>
</div></body></html>`;

    const attachments: Array<{
      filename: string;
      content: Buffer;
    }> = [];
    const safeName = projName.replace(/\s+/g, "_").slice(0, 40);
    if (pdf) {
      attachments.push({
        filename: `${safeName}_Scope_of_Work.pdf`,
        content: Buffer.from(pdf, "base64"),
      });
    }
    if (excel) {
      attachments.push({
        filename: `${safeName}_Estimation_Workbook.xlsx`,
        content: Buffer.from(excel, "base64"),
      });
    }

    const emailParams: Parameters<typeof resend.emails.send>[0] = {
      from: "A2Z Millwork Design LLC <estimates@a2zmillwork.com>",
      to: [toEmail],
      bcc: ["amanpratap002@gmail.com"],
      replyTo: "info@a2zmillwork.com",
      subject: `Your Millwork Estimate — ${projName} [${refNum}]`,
      html: htmlBody,
      attachments: attachments.map((a) => ({
        filename: a.filename,
        content: a.content,
      })),
    };

    req.log.info({ to: toEmail, attachmentCount: attachments.length, attachmentNames: attachments.map(a => a.filename) }, "Sending email via Resend");

    const result = await resend.emails.send(emailParams);

    req.log.info({ resendResult: JSON.stringify(result) }, "Resend response received");

    const resendData = result as { data?: { id?: string } | null; error?: { message?: string; name?: string; statusCode?: number } | null };

    if (resendData.error) {
      req.log.error({ resendError: resendData.error }, "Resend returned an error");
      res.json({
        ok: false,
        error: `Resend error: ${resendData.error.message || resendData.error.name || "Unknown error"}. Make sure the sending domain (a2zmillwork.com) is verified in your Resend dashboard, or use onboarding@resend.dev as the from address for testing.`,
      });
      return;
    }

    const emailId = resendData.data?.id || "";
    req.log.info({ emailId, refNum }, "Email sent successfully");

    res.json({
      ok: true,
      emailId,
      refNum,
    });
  } catch (e: unknown) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    req.log.error({ err: e, stack: e instanceof Error ? e.stack : undefined }, "Email sending failed with exception");
    res.json({ ok: false, error: errorMessage });
  }
});

export default router;
