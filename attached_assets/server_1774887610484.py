"""
A2Z Millwork Design LLC - Smart Estimator Backend
Handles: AI PDF analysis, Excel generation, PDF report generation, email dispatch
"""

import os, json, base64, io, tempfile, traceback
from datetime import datetime
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import anthropic

# ── Excel
from openpyxl import Workbook
from openpyxl.styles import (Font, PatternFill, Alignment, Border, Side,
                              GradientFill)
from openpyxl.utils import get_column_letter
from openpyxl.chart import BarChart, Reference

# ── PDF
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib import colors
from reportlab.lib.units import mm, inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table,
                                 TableStyle, HRFlowable, PageBreak, KeepTogether)
from reportlab.pdfgen import canvas as rl_canvas

app = Flask(__name__)
CORS(app)

NAVY   = "#0D2B45"
GOLD   = "#C9A84C"
CREAM  = "#FAF8F3"
RATE_LOW  = 38
RATE_HIGH = 65

NAVY_RL  = colors.HexColor("#0D2B45")
GOLD_RL  = colors.HexColor("#C9A84C")
LGRAY_RL = colors.HexColor("#F4F3EF")
MGRAY_RL = colors.HexColor("#E8E6E0")
WHITE_RL = colors.white

# ══════════════════════════════════════════════════════════════════════════════
#  ROUTE: /analyse  — Claude API reads PDFs, returns structured scope JSON
# ══════════════════════════════════════════════════════════════════════════════
@app.route("/analyse", methods=["POST"])
def analyse():
    try:
        data     = request.get_json()
        arch_files   = data.get("archFiles",   [])   # [{name, type, data(b64)}]
        sample_files = data.get("sampleFiles", [])
        project_info = data.get("projectInfo", {})

        client = anthropic.Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY",""))

        SYSTEM = """You are a senior millwork estimator at A2Z Millwork Design LLC (AWI Gold Partner).
You are reviewing architectural PDF drawings uploaded by a client.

TASK: Analyze every uploaded drawing and extract ALL millwork-related scope.

STRUCTURE your extraction exactly as:
Level → Room/Area → Millwork Item

For each item extract:
- item name (specific, e.g. "Base Cabinets BOH", not just "cabinets")
- category: casework | millwork | trim | countertop | doors | specialty
- unit: LF | SF | EA | LS
- qty: numeric estimate from drawings
- baseHours: realistic drafting hours at Standard AWI Custom grade
- drawingRefs: which sheets reference this item
- notes: dimensions, hardware, finish, coordination notes if visible

Also:
- Identify detailing level from sample work: Basic | Standard | Premium
- Note project type, building type, number of levels

RESPOND WITH VALID JSON ONLY — no markdown, no preamble. Format:
{
  "projectType": "Commercial — K-12 School",
  "buildingLevels": 2,
  "drawingTypesFound": ["Floor Plan","RCP","Elevations","Millwork Schedule"],
  "detailingLevel": "Standard",
  "detailingReason": "Standard hardware callouts, section cuts per room elevation sheets",
  "totalItems": 24,
  "totalBaseHours": 148.5,
  "scopeSummary": {
    "casework": {"count": 12, "hours": 84},
    "millwork": {"count": 5, "hours": 42},
    "trim": {"count": 4, "hours": 12},
    "countertop": {"count": 2, "hours": 6},
    "doors": {"count": 0, "hours": 0},
    "specialty": {"count": 1, "hours": 4.5}
  },
  "projectCrux": "Three-sentence executive summary of the millwork scope — project type, key items, complexity level, anything the estimator must flag.",
  "keyRisks": ["Risk 1", "Risk 2"],
  "levels": [
    {
      "level": "Level 1",
      "rooms": [
        {
          "room": "Kitchen — Room 101",
          "roomType": "kitchen",
          "items": [
            {
              "item": "Base Cabinets BOH",
              "category": "casework",
              "unit": "LF",
              "qty": 14,
              "baseHours": 3.5,
              "drawingRefs": ["A-101 Floor Plan", "A-401 Elevation"],
              "notes": "34.5 H x 24 D. Soft-close Blum hinges specified."
            }
          ]
        }
      ]
    }
  ]
}"""

        content = []

        for f in arch_files:
            mt = f.get("type","application/pdf")
            if mt == "application/pdf":
                content.append({"type":"document","source":{"type":"base64","media_type":"application/pdf","data":f["data"]}})
            elif mt.startswith("image/"):
                content.append({"type":"image","source":{"type":"base64","media_type":mt,"data":f["data"]}})

        for f in sample_files:
            mt = f.get("type","application/pdf")
            if mt == "application/pdf":
                content.append({"type":"document","source":{"type":"base64","media_type":"application/pdf","data":f["data"]}})
            elif mt.startswith("image/"):
                content.append({"type":"image","source":{"type":"base64","media_type":mt,"data":f["data"]}})

        content.append({"type":"text","text":"Analyze these architectural drawings. Extract the complete millwork scope of work as JSON. Be thorough — check every floor plan, RCP, elevation, and schedule sheet."})

        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=4096,
            system=SYSTEM,
            messages=[{"role":"user","content":content}]
        )

        raw = response.content[0].text.strip()
        raw = raw.replace("```json","").replace("```","").strip()
        scope = json.loads(raw)
        return jsonify({"ok": True, "scope": scope})

    except Exception as e:
        traceback.print_exc()
        return jsonify({"ok": False, "error": str(e), "scope": _fallback_scope()})


# ══════════════════════════════════════════════════════════════════════════════
#  ROUTE: /generate  — Build Excel + PDF, return base64 payloads
# ══════════════════════════════════════════════════════════════════════════════
@app.route("/generate", methods=["POST"])
def generate():
    try:
        data         = request.get_json()
        scope        = data["scope"]
        project_info = data["projectInfo"]
        params       = data["params"]

        detail_mult = float(params.get("detailMult", 1.35))
        awi_mult    = float(params.get("awiMult",    1.0))
        sched_mult  = float(params.get("schedMult",  1.0))
        awi_grade   = params.get("awiGrade",  "Custom")
        software    = params.get("software",  "AutoCAD")

        estimate    = _calc_estimate(scope, detail_mult, awi_mult, sched_mult)

        excel_b64   = _build_excel(scope, project_info, params, estimate)
        pdf_b64     = _build_pdf(scope, project_info, params, estimate)

        return jsonify({
            "ok":       True,
            "estimate": estimate,
            "excel":    excel_b64,
            "pdf":      pdf_b64
        })

    except Exception as e:
        traceback.print_exc()
        return jsonify({"ok": False, "error": str(e)})


# ══════════════════════════════════════════════════════════════════════════════
#  ROUTE: /email  — Send formal estimate email via Resend
# ══════════════════════════════════════════════════════════════════════════════
@app.route("/email", methods=["POST"])
def email_estimate():
    try:
        data         = request.get_json()
        scope        = data["scope"]
        project_info = data["projectInfo"]
        params       = data["params"]
        estimate     = data["estimate"]
        excel_b64    = data.get("excel","")
        pdf_b64      = data.get("pdf","")

        import resend
        resend.api_key = os.environ.get("RESEND_API_KEY","")

        to_email   = project_info.get("email","")
        first_name = project_info.get("firstName","")
        proj_name  = project_info.get("projectName","Your Project")
        company    = project_info.get("company","")
        today      = datetime.now().strftime("%B %d, %Y")
        ref_num    = f"A2Z-EST-{datetime.now().strftime('%Y%m%d')}-{str(datetime.now().microsecond)[:4]}"

        low  = f"${estimate['priceLow']:,.0f}"
        high = f"${estimate['priceHigh']:,.0f}"
        hrs_low  = estimate["totalHoursLow"]
        hrs_high = estimate["totalHoursHigh"]

        crux = scope.get("projectCrux","")
        risks = scope.get("keyRisks",[])
        risk_html = "".join(f"<li>{r}</li>" for r in risks[:4]) if risks else ""

        # scope rows for email table
        all_items = []
        for lv in scope.get("levels",[]):
            for rm in lv.get("rooms",[]):
                for it in rm.get("items",[]):
                    adj = round(it["baseHours"] * float(params.get("detailMult",1.35)) * float(params.get("awiMult",1.0)), 1)
                    all_items.append({**it, "room": rm["room"], "level": lv["level"], "adjHours": adj})

        scope_rows = ""
        for it in all_items[:20]:
            scope_rows += f"""
            <tr>
              <td style="padding:7px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;">{it['item']}</td>
              <td style="padding:7px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;color:#8a8880;">{it['room']}</td>
              <td style="padding:7px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;text-align:center;">{it['unit']}</td>
              <td style="padding:7px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;text-align:center;">{it['qty']}</td>
              <td style="padding:7px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;text-align:center;font-weight:500;color:#0D2B45;">{it['adjHours']}</td>
            </tr>"""
        if len(all_items) > 20:
            scope_rows += f'<tr><td colspan="5" style="padding:8px 10px;font-size:12px;color:#8a8880;font-style:italic;">... and {len(all_items)-20} more items. See attached Excel for full scope.</td></tr>'

        scope_summary = scope.get("scopeSummary",{})
        summary_rows = ""
        cat_labels = {"casework":"Casework & Cabinetry","millwork":"Architectural Millwork","trim":"Trim & Moulding","countertop":"Countertops","doors":"Doors & Frames","specialty":"Specialty Items"}
        for cat, label in cat_labels.items():
            if cat in scope_summary and scope_summary[cat].get("count",0) > 0:
                summary_rows += f"""
                <tr>
                  <td style="padding:6px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;">{label}</td>
                  <td style="padding:6px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;text-align:center;">{scope_summary[cat]['count']}</td>
                  <td style="padding:6px 10px;border-bottom:1px solid #e8e6e0;font-size:12px;text-align:right;font-family:monospace;">{scope_summary[cat]['hours']} hrs</td>
                </tr>"""

        html_body = f"""
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f4f3ef;font-family:'DM Sans',Arial,sans-serif;">
<div style="max-width:680px;margin:0 auto;background:white;">

  <!-- HEADER -->
  <div style="background:#0D2B45;padding:28px 36px;display:flex;align-items:flex-start;justify-content:space-between;">
    <div>
      <div style="font-size:20px;font-weight:700;color:white;letter-spacing:-0.3px;">A2Z <span style="color:#C9A84C;">Millwork</span> Design LLC</div>
      <div style="font-size:10px;color:rgba(255,255,255,0.4);letter-spacing:.1em;margin-top:3px;text-transform:uppercase;font-family:monospace;">AWI Gold Partner · Est. 2020</div>
      <div style="margin-top:10px;font-size:11px;color:rgba(255,255,255,0.5);line-height:1.8;">
        3800 N Lamar Blvd #200, Austin, TX 78756<br>
        info@a2zmillwork.com · +1 (716) 309-2180
      </div>
    </div>
    <div style="text-align:right;">
      <div style="font-size:10px;color:rgba(255,255,255,0.4);font-family:monospace;text-transform:uppercase;margin-bottom:3px;">Estimate Reference</div>
      <div style="font-size:14px;color:#C9A84C;font-family:monospace;font-weight:500;">{ref_num}</div>
      <div style="font-size:11px;color:rgba(255,255,255,0.5);margin-top:4px;">{today}</div>
    </div>
  </div>
  <div style="height:4px;background:#C9A84C;"></div>

  <!-- GREETING -->
  <div style="padding:28px 36px 0;">
    <p style="font-size:15px;color:#1a1a18;margin-bottom:12px;">Dear {first_name or company or 'Valued Client'},</p>
    <p style="font-size:14px;color:#4a4a46;line-height:1.7;margin-bottom:12px;">
      Thank you for submitting your project drawings through our online estimation portal. Our AI-powered scope extractor has reviewed your uploaded files and prepared this preliminary estimate for <strong style="color:#0D2B45;">{proj_name}</strong>.
    </p>
    <p style="font-size:14px;color:#4a4a46;line-height:1.7;margin-bottom:0;">
      Please find your <strong>Scope of Work PDF</strong> and <strong>Estimation Workbook (Excel)</strong> attached to this email. A revised, binding proposal will follow within <strong>24 business hours</strong> after our estimating team completes their manual review.
    </p>
  </div>

  <!-- ESTIMATE HERO BOX -->
  <div style="margin:24px 36px;background:#0D2B45;border-radius:10px;padding:24px;text-align:center;">
    <div style="font-size:10px;color:rgba(255,255,255,0.4);font-family:monospace;text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px;">Ballpark Estimate Range</div>
    <div style="font-size:36px;font-weight:700;color:#C9A84C;letter-spacing:-0.5px;">{low} – {high}</div>
    <div style="font-size:13px;color:rgba(255,255,255,0.5);margin-top:4px;">{hrs_low} – {hrs_high} estimated project hours</div>
    <div style="font-size:11px;color:rgba(255,255,255,0.35);margin-top:10px;font-style:italic;">Indicative only. Revised binding quote within 24 business hours.</div>
  </div>

  <!-- PROJECT CRUX -->
  {"<div style='margin:0 36px 20px;background:#faf3e0;border-left:3px solid #C9A84C;border-radius:0 8px 8px 0;padding:14px 16px;'><div style='font-size:10px;font-family:monospace;text-transform:uppercase;letter-spacing:.08em;color:#b8720a;margin-bottom:5px;'>Project Summary</div><div style='font-size:13px;color:#4a4a46;line-height:1.7;'>"+crux+"</div></div>" if crux else ""}

  <!-- SCOPE SUMMARY TABLE -->
  <div style="padding:0 36px 20px;">
    <div style="font-size:13px;font-weight:600;color:#0D2B45;text-transform:uppercase;letter-spacing:.06em;border-bottom:2px solid #C9A84C;padding-bottom:6px;margin-bottom:12px;">Scope Category Summary</div>
    <table style="width:100%;border-collapse:collapse;">
      <thead><tr style="background:#0D2B45;">
        <th style="padding:8px 10px;text-align:left;font-size:11px;color:rgba(255,255,255,.7);font-weight:400;font-family:monospace;letter-spacing:.04em;">Category</th>
        <th style="padding:8px 10px;text-align:center;font-size:11px;color:rgba(255,255,255,.7);font-weight:400;font-family:monospace;letter-spacing:.04em;">Items</th>
        <th style="padding:8px 10px;text-align:right;font-size:11px;color:rgba(255,255,255,.7);font-weight:400;font-family:monospace;letter-spacing:.04em;">Base Hours</th>
      </tr></thead>
      <tbody>{summary_rows}</tbody>
      <tr style="background:#0D2B45;">
        <td style="padding:8px 10px;font-size:12px;font-weight:500;color:white;">TOTAL</td>
        <td style="padding:8px 10px;font-size:12px;font-weight:500;color:white;text-align:center;">{scope.get('totalItems',0)}</td>
        <td style="padding:8px 10px;font-size:13px;font-weight:600;color:#C9A84C;text-align:right;font-family:monospace;">{scope.get('totalBaseHours',0)} hrs</td>
      </tr>
    </table>
  </div>

  <!-- DETAILED SCOPE TABLE -->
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
      <tbody>{scope_rows}</tbody>
    </table>
  </div>

  <!-- RISKS -->
  {"<div style='margin:0 36px 20px;background:#fdf0ef;border-left:3px solid #b8302a;border-radius:0 8px 8px 0;padding:14px 16px;'><div style='font-size:10px;font-family:monospace;text-transform:uppercase;letter-spacing:.08em;color:#b8302a;margin-bottom:5px;'>Flags &amp; Coordination Notes</div><ul style='font-size:13px;color:#4a4a46;line-height:1.8;padding-left:18px;margin:0;'>"+risk_html+"</ul></div>" if risk_html else ""}

  <!-- NEXT STEPS -->
  <div style="margin:0 36px 24px;padding:18px 20px;background:#f4f3ef;border-radius:8px;">
    <div style="font-size:13px;font-weight:600;color:#0D2B45;margin-bottom:12px;">What Happens Next</div>
    <div style="display:flex;flex-direction:column;gap:8px;">
      {"".join([f'<div style="font-size:12px;color:#4a4a46;padding:6px 0;border-bottom:1px solid #e8e6e0;"><strong style="color:#0D2B45;margin-right:6px;">{i+1}.</strong>{step}</div>' for i,step in enumerate(["Our estimating team reviews your uploaded drawings manually — Level → Room → Millwork Item.", "Sample work is assessed to calibrate hours per item to your exact detailing expectations.", "A binding, line-item revised proposal is emailed within 24 business hours. Includes coordination allowance (15–20%) for kickoff, meetings, redlines, and R&R."])])}
    </div>
  </div>

  <!-- ATTACHMENTS NOTE -->
  <div style="margin:0 36px 24px;padding:14px 16px;background:#e8f1fb;border-left:3px solid #1a5c9e;border-radius:0 8px 8px 0;">
    <div style="font-size:12px;color:#1a4a7a;"><strong>📎 Attachments included in this email:</strong><br>
    1. <strong>{proj_name} — Scope of Work Report.pdf</strong> — Full scope breakdown, level-by-level<br>
    2. <strong>{proj_name} — Estimation Workbook.xlsx</strong> — Editable hours &amp; cost workbook with 3 sheets</div>
  </div>

  <!-- FOOTER -->
  <div style="background:#0D2B45;padding:18px 36px;display:flex;justify-content:space-between;align-items:center;">
    <div style="font-size:11px;color:rgba(255,255,255,0.5);">
      A2Z Millwork Design LLC · AWI Gold Partner<br>
      www.a2zmillwork.com · info@a2zmillwork.com
    </div>
    <div style="font-size:10px;color:rgba(255,255,255,0.3);font-family:monospace;text-align:right;">
      Ref: {ref_num}<br>
      Valid 30 days from {today}
    </div>
  </div>
</div>
</body>
</html>"""

        # Build attachments
        attachments = []
        if pdf_b64:
            safe = proj_name.replace(" ","_")[:40]
            attachments.append({
                "filename": f"{safe}_Scope_of_Work.pdf",
                "content": pdf_b64
            })
        if excel_b64:
            safe = proj_name.replace(" ","_")[:40]
            attachments.append({
                "filename": f"{safe}_Estimation_Workbook.xlsx",
                "content": excel_b64
            })

        params_email = {
            "from": "A2Z Millwork Design LLC <estimates@a2zmillwork.com>",
            "to": [to_email],
            "bcc": ["amanpratap002@gmail.com"],
            "reply_to": "info@a2zmillwork.com",
            "subject": f"Your Millwork Estimate — {proj_name} [{ref_num}]",
            "html": html_body,
        }
        if attachments:
            params_email["attachments"] = attachments

        result = resend.Emails.send(params_email)
        return jsonify({"ok": True, "emailId": str(result), "refNum": ref_num})

    except Exception as e:
        traceback.print_exc()
        return jsonify({"ok": False, "error": str(e)})


# ══════════════════════════════════════════════════════════════════════════════
#  HELPERS
# ══════════════════════════════════════════════════════════════════════════════
def _calc_estimate(scope, detail_mult, awi_mult, sched_mult):
    base   = float(scope.get("totalBaseHours", 0))
    adj    = base * detail_mult * awi_mult * sched_mult
    cLow   = adj * 0.15
    cHigh  = adj * 0.20
    tLow   = (adj + cLow) * 0.90
    tHigh  = (adj + cHigh) * 1.12
    return {
        "baseHours":       round(base, 1),
        "adjustedHours":   round(adj, 1),
        "coordHoursLow":   round(cLow, 1),
        "coordHoursHigh":  round(cHigh, 1),
        "totalHoursLow":   round(tLow),
        "totalHoursHigh":  round(tHigh),
        "priceLow":        round(tLow  * RATE_LOW  / 50) * 50,
        "priceHigh":       round(tHigh * RATE_HIGH / 50) * 50,
        "rateLow":         RATE_LOW,
        "rateHigh":        RATE_HIGH
    }


# ─────────────────────────────────────────────────────────────────────────────
#  EXCEL BUILDER
# ─────────────────────────────────────────────────────────────────────────────
def _build_excel(scope, pi, params, est):
    wb = Workbook()

    NAVY_HEX  = "0D2B45"
    GOLD_HEX  = "C9A84C"
    LGRAY_HEX = "F4F3EF"
    MGRAY_HEX = "E8E6E0"
    WHITE_HEX = "FFFFFF"
    GREEN_HEX = "2D6E4E"

    def navy_fill():   return PatternFill("solid", fgColor=NAVY_HEX)
    def gold_fill():   return PatternFill("solid", fgColor=GOLD_HEX)
    def lgray_fill():  return PatternFill("solid", fgColor=LGRAY_HEX)
    def mgray_fill():  return PatternFill("solid", fgColor=MGRAY_HEX)
    def white_fill():  return PatternFill("solid", fgColor=WHITE_HEX)
    def thin_border(sides="all"):
        s = Side(style="thin", color="D0CEC6")
        b = Side(style=None)
        return Border(
            left=s if sides in ("all","left") else b,
            right=s if sides in ("all","right") else b,
            top=s if sides in ("all","top") else b,
            bottom=s if sides in ("all","bottom") else b,
        )

    proj_name  = pi.get("projectName","Project")
    company    = pi.get("company","")
    email      = pi.get("email","")
    today      = datetime.now().strftime("%B %d, %Y")
    detail_mult = float(params.get("detailMult",1.35))
    awi_mult    = float(params.get("awiMult",1.0))
    sched_mult  = float(params.get("schedMult",1.0))
    awi_grade   = params.get("awiGrade","Custom")
    software    = params.get("software","AutoCAD")

    # Collect all items
    all_items = []
    for lv in scope.get("levels",[]):
        for rm in lv.get("rooms",[]):
            for it in rm.get("items",[]):
                adj = round(it["baseHours"] * detail_mult * awi_mult, 2)
                all_items.append({**it,"level":lv["level"],"room":rm["room"],"adjHours":adj,
                                   "costLow":round(adj*RATE_LOW),"costHigh":round(adj*RATE_HIGH)})

    # ── SHEET 1: SCOPE OF WORK ──────────────────────────────────────────────
    ws = wb.active
    ws.title = "Scope of Work"
    ws.sheet_view.showGridLines = False

    # Title block
    ws.merge_cells("A1:J1")
    ws["A1"] = "A2Z MILLWORK DESIGN LLC — SCOPE OF WORK REPORT"
    ws["A1"].font = Font(name="Arial",size=13,bold=True,color=WHITE_HEX)
    ws["A1"].fill = navy_fill()
    ws["A1"].alignment = Alignment(horizontal="left",vertical="center",indent=1)
    ws.row_dimensions[1].height = 28

    ws.merge_cells("A2:J2")
    ws["A2"] = f"Project: {proj_name}   |   Client: {company}   |   Date: {today}   |   AWI: {awi_grade}   |   Software: {software}"
    ws["A2"].font = Font(name="Arial",size=10,color=NAVY_HEX)
    ws["A2"].fill = PatternFill("solid",fgColor="FAF3E0")
    ws["A2"].alignment = Alignment(horizontal="left",vertical="center",indent=1)
    ws.row_dimensions[2].height = 20

    ws.append([])

    # Header row
    headers = ["Level","Room / Area","Millwork Item","Category","Unit","Qty","Base Hrs","Adj Hrs","Cost Low","Cost High","Drawing Refs","Notes"]
    ws.append(headers)
    hr = ws.max_row
    for c, h in enumerate(headers, 1):
        cell = ws.cell(hr, c)
        cell.value = h
        cell.font = Font(name="Arial",size=10,bold=False,color=WHITE_HEX)
        cell.fill = navy_fill()
        cell.alignment = Alignment(horizontal="center",vertical="center",wrap_text=True)
        cell.border = thin_border()
    ws.row_dimensions[hr].height = 22

    cur_level = None
    cur_room  = None
    row_idx   = 0
    for it in all_items:
        row_idx += 1
        alt = lgray_fill() if row_idx % 2 == 0 else white_fill()

        if it["level"] != cur_level:
            cur_level = it["level"]
            ws.append([])
            ws.merge_cells(f"A{ws.max_row}:L{ws.max_row}")
            lv_cell = ws.cell(ws.max_row, 1)
            lv_cell.value = f"  ▸  {cur_level}"
            lv_cell.font  = Font(name="Arial",size=10,bold=True,color=WHITE_HEX)
            lv_cell.fill  = PatternFill("solid",fgColor="163855")
            lv_cell.alignment = Alignment(horizontal="left",vertical="center",indent=1)
            ws.row_dimensions[ws.max_row].height = 20
            cur_room = None

        if it["room"] != cur_room:
            cur_room = it["room"]
            ws.append([])
            ws.merge_cells(f"A{ws.max_row}:L{ws.max_row}")
            rm_cell = ws.cell(ws.max_row, 1)
            rm_cell.value = f"      {cur_room}"
            rm_cell.font  = Font(name="Arial",size=10,italic=True,color=NAVY_HEX)
            rm_cell.fill  = PatternFill("solid",fgColor="FAF3E0")
            rm_cell.alignment = Alignment(horizontal="left",vertical="center",indent=2)
            ws.row_dimensions[ws.max_row].height = 18

        rn = ws.max_row + 1
        row_data = [it["level"],it["room"],it["item"],it.get("category",""),
                    it["unit"],it["qty"],it["baseHours"],it["adjHours"],
                    it["costLow"],it["costHigh"],
                    ", ".join(it.get("drawingRefs",[])), it.get("notes","")]
        ws.append(row_data)
        for c in range(1,13):
            cell = ws.cell(rn,c)
            cell.fill   = alt
            cell.font   = Font(name="Arial",size=10)
            cell.border = thin_border()
            cell.alignment = Alignment(vertical="center",wrap_text=(c in (12,11)))
            if c in (6,7,8):
                cell.alignment = Alignment(horizontal="center",vertical="center")
            if c in (9,10):
                cell.number_format = '$#,##0'
                cell.alignment = Alignment(horizontal="right",vertical="center")
        ws.row_dimensions[rn].height = 18

    # Total row
    ws.append([])
    tr = ws.max_row + 1
    sum_row = ["","","TOTAL","","","",
               f"=SUM(G5:G{tr-2})",f"=SUM(H5:H{tr-2})",
               f"=SUM(I5:I{tr-2})",f"=SUM(J5:J{tr-2})","",""]
    ws.append(sum_row)
    tr = ws.max_row
    for c in range(1,13):
        cell = ws.cell(tr,c)
        cell.fill   = navy_fill()
        cell.font   = Font(name="Arial",size=10,bold=True,color=WHITE_HEX)
        cell.border = thin_border()
        cell.alignment = Alignment(horizontal="center",vertical="center")
        if c in (9,10):
            cell.number_format = '$#,##0'
    ws.cell(tr,3).font = Font(name="Arial",size=11,bold=True,color=GOLD_HEX)
    ws.row_dimensions[tr].height = 22

    # Column widths
    col_widths = [14,28,30,13,6,6,9,9,11,11,30,36]
    for i,w in enumerate(col_widths,1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = "A5"


    # ── SHEET 2: COST ESTIMATION ────────────────────────────────────────────
    ws2 = wb.create_sheet("Cost Estimation")
    ws2.sheet_view.showGridLines = False

    ws2.merge_cells("A1:G1")
    ws2["A1"] = "A2Z MILLWORK DESIGN LLC — COST ESTIMATION WORKBOOK"
    ws2["A1"].font = Font(name="Arial",size=13,bold=True,color=WHITE_HEX)
    ws2["A1"].fill = navy_fill()
    ws2["A1"].alignment = Alignment(horizontal="left",vertical="center",indent=1)
    ws2.row_dimensions[1].height = 28

    ws2.merge_cells("A2:G2")
    ws2["A2"] = f"Project: {proj_name}   |   {today}   |   Rate: ${RATE_LOW}–${RATE_HIGH}/hr"
    ws2["A2"].font = Font(name="Arial",size=10,color=NAVY_HEX)
    ws2["A2"].fill = PatternFill("solid",fgColor="FAF3E0")
    ws2["A2"].alignment = Alignment(horizontal="left",vertical="center",indent=1)
    ws2.row_dimensions[2].height = 18

    ws2.append([])

    # Parameters block
    params_header = ["PARAMETER","VALUE","","FORMULA KEY","","",""]
    ws2.append(params_header)
    ph_row = ws2.max_row
    for c in range(1,8):
        cell = ws2.cell(ph_row,c)
        cell.font = Font(name="Arial",size=10,bold=True,color=WHITE_HEX)
        cell.fill = PatternFill("solid",fgColor="163855")
        cell.alignment = Alignment(horizontal="center",vertical="center")
        cell.border = thin_border()

    param_rows = [
        ("Detailing Level Factor",   detail_mult),
        ("AWI Grade Factor",         awi_mult),
        ("Schedule / Urgency Factor",sched_mult),
        ("Rate — India Team ($/hr)", RATE_LOW),
        ("Rate — Senior Lead ($/hr)",RATE_HIGH),
        ("Coordination Overhead Low","15%"),
        ("Coordination Overhead High","20%"),
    ]
    p_start = ws2.max_row + 1
    for pr in param_rows:
        ws2.append([pr[0], pr[1],"","","","",""])
        rr = ws2.max_row
        ws2.cell(rr,1).font   = Font(name="Arial",size=10,color=NAVY_HEX)
        ws2.cell(rr,2).font   = Font(name="Arial",size=10,bold=True,color="0000FF")  # Blue = input
        ws2.cell(rr,1).fill   = lgray_fill()
        ws2.cell(rr,2).fill   = PatternFill("solid",fgColor="EBF0FF")
        ws2.cell(rr,1).border = thin_border()
        ws2.cell(rr,2).border = thin_border()

    ws2.append([])

    # Line items
    h2 = ["Millwork Item","Location","Unit","Qty","Base Hrs","Adj Hrs","Cost Low ($)","Cost High ($)"]
    ws2.append(h2)
    h2r = ws2.max_row
    for c,h in enumerate(h2,1):
        cell = ws2.cell(h2r,c)
        cell.font  = Font(name="Arial",size=10,bold=False,color=WHITE_HEX)
        cell.fill  = navy_fill()
        cell.alignment = Alignment(horizontal="center",vertical="center")
        cell.border = thin_border()
    ws2.row_dimensions[h2r].height = 20

    data_start = ws2.max_row + 1
    ri = 0
    for it in all_items:
        ri += 1
        alt = lgray_fill() if ri%2==0 else white_fill()
        row_n = ws2.max_row + 1
        ws2.append([it["item"],it["room"],it["unit"],it["qty"],
                    it["baseHours"],it["adjHours"],it["costLow"],it["costHigh"]])
        for c in range(1,9):
            cell = ws2.cell(row_n,c)
            cell.fill   = alt
            cell.font   = Font(name="Arial",size=10)
            cell.border = thin_border()
            cell.alignment = Alignment(vertical="center")
            if c in (4,5,6): cell.alignment = Alignment(horizontal="center",vertical="center")
            if c in (7,8):
                cell.number_format = '$#,##0'
                cell.alignment = Alignment(horizontal="right",vertical="center")

    data_end = ws2.max_row

    ws2.append([])
    # Summary rows
    summary_items = [
        ("Drawing Hours Subtotal",  f"=SUM(F{data_start}:F{data_end})", f"=SUM(G{data_start}:G{data_end})", f"=SUM(H{data_start}:H{data_end})"),
        ("+ Coordination (15%)",    f"=F{data_end+2}*0.15", f"=G{data_end+2}*0.15", f"=H{data_end+2}*0.15"),
        ("+ Coordination (20%)",    f"=F{data_end+2}*0.20", f"=G{data_end+2}*0.20", f"=H{data_end+2}*0.20"),
    ]
    for si in summary_items:
        r = ws2.max_row + 1
        ws2.append([si[0],"","","","",si[1],si[2],si[3]])
        for c in range(1,9):
            cell = ws2.cell(r,c)
            cell.font   = Font(name="Arial",size=10,italic=True,color="555550")
            cell.fill   = mgray_fill()
            cell.border = thin_border()
            if c in (7,8): cell.number_format = '$#,##0'

    # Grand total
    gt_r = ws2.max_row + 1
    ws2.append(["BALLPARK ESTIMATE RANGE","","","","",
                f"=F{gt_r-3}+F{gt_r-2}",
                f"=G{gt_r-3}+G{gt_r-2}",
                f"=H{gt_r-3}+H{gt_r-1}"])
    for c in range(1,9):
        cell = ws2.cell(gt_r,c)
        cell.fill   = navy_fill()
        cell.font   = Font(name="Arial",size=11,bold=True,color=WHITE_HEX)
        cell.border = thin_border()
        cell.alignment = Alignment(horizontal="center",vertical="center")
        if c == 1:
            cell.font = Font(name="Arial",size=11,bold=True,color=GOLD_HEX)
            cell.alignment = Alignment(horizontal="left",vertical="center",indent=1)
        if c in (7,8): cell.number_format = '$#,##0'
    ws2.row_dimensions[gt_r].height = 24

    ws2.append([])
    disc_r = ws2.max_row + 1
    ws2.merge_cells(f"A{disc_r}:H{disc_r}")
    ws2.cell(disc_r,1).value = "⚠ Indicative estimate only. Revised binding quote within 24 business hours after manual file review."
    ws2.cell(disc_r,1).font  = Font(name="Arial",size=10,italic=True,color="8a8880")
    ws2.cell(disc_r,1).fill  = PatternFill("solid",fgColor="FAF3E0")

    col_w2 = [30,26,7,7,10,10,14,14]
    for i,w in enumerate(col_w2,1):
        ws2.column_dimensions[get_column_letter(i)].width = w
    ws2.freeze_panes = "A5"


    # ── SHEET 3: PROJECT SUMMARY ────────────────────────────────────────────
    ws3 = wb.create_sheet("Project Summary")
    ws3.sheet_view.showGridLines = False

    ws3.merge_cells("A1:D1")
    ws3["A1"] = "A2Z MILLWORK DESIGN LLC — PROJECT CRUX REPORT"
    ws3["A1"].font = Font(name="Arial",size=13,bold=True,color=WHITE_HEX)
    ws3["A1"].fill = navy_fill()
    ws3["A1"].alignment = Alignment(horizontal="left",vertical="center",indent=1)
    ws3.row_dimensions[1].height = 28

    def add_section(ws, title, color=NAVY_HEX):
        ws.append([])
        r = ws.max_row + 1
        ws.merge_cells(f"A{r}:D{r}")
        ws.cell(r,1).value = title
        ws.cell(r,1).font  = Font(name="Arial",size=11,bold=True,color=WHITE_HEX)
        ws.cell(r,1).fill  = PatternFill("solid",fgColor=color)
        ws.cell(r,1).alignment = Alignment(horizontal="left",vertical="center",indent=1)
        ws.row_dimensions[r].height = 22

    def add_kv(ws, key, val, alternate=False):
        r = ws.max_row + 1
        ws.append([key, str(val),"",""])
        fill = lgray_fill() if alternate else white_fill()
        ws.cell(r,1).font  = Font(name="Arial",size=10,color="4a4a46")
        ws.cell(r,2).font  = Font(name="Arial",size=10,bold=True,color=NAVY_HEX)
        ws.cell(r,1).fill = ws.cell(r,2).fill = fill
        ws.cell(r,1).border = ws.cell(r,2).border = thin_border()
        ws.row_dimensions[r].height = 18

    add_section(ws3,"PROJECT INFORMATION")
    add_kv(ws3,"Project Name",        pi.get("projectName",""),True)
    add_kv(ws3,"Client / Company",    pi.get("company",""))
    add_kv(ws3,"Contact Email",       pi.get("email",""),True)
    add_kv(ws3,"Project Type",        scope.get("projectType",""),False)
    add_kv(ws3,"Building Levels",     scope.get("buildingLevels",""),True)
    add_kv(ws3,"Drawing Types Found", ", ".join(scope.get("drawingTypesFound",[])))
    add_kv(ws3,"Report Date",         today,True)

    add_section(ws3,"SCOPE OVERVIEW","163855")
    add_kv(ws3,"Total Items Extracted", scope.get("totalItems",0),True)
    add_kv(ws3,"Total Base Hours",       scope.get("totalBaseHours",0))
    add_kv(ws3,"Detailing Level",        scope.get("detailingLevel","Standard"),True)
    add_kv(ws3,"AWI Grade",              params.get("awiGrade","Custom"))
    add_kv(ws3,"Preferred Software",     params.get("software","AutoCAD"),True)

    ss = scope.get("scopeSummary",{})
    cat_lbl = {"casework":"Casework & Cabinetry","millwork":"Architectural Millwork",
               "trim":"Trim & Moulding","countertop":"Countertops",
               "doors":"Doors & Frames","specialty":"Specialty Items"}
    add_section(ws3,"SCOPE BY CATEGORY")
    for cat,lbl in cat_lbl.items():
        if cat in ss:
            add_kv(ws3,lbl,f"{ss[cat].get('count',0)} items · {ss[cat].get('hours',0)} hrs",
                   list(cat_lbl.keys()).index(cat)%2==0)

    add_section(ws3,"ESTIMATE SUMMARY","163855")
    add_kv(ws3,"Drawing Hours (adjusted)",   f"{est['adjustedHours']} hrs",True)
    add_kv(ws3,"Coordination Overhead",      f"+{est['coordHoursLow']}–{est['coordHoursHigh']} hrs (15–20%)")
    add_kv(ws3,"Total Hours Range",          f"{est['totalHoursLow']}–{est['totalHoursHigh']} hrs",True)
    add_kv(ws3,"Rate Range",                 f"${RATE_LOW}–${RATE_HIGH}/hr")
    add_kv(ws3,"BALLPARK ESTIMATE (LOW)",    f"${est['priceLow']:,.0f}",True)
    add_kv(ws3,"BALLPARK ESTIMATE (HIGH)",   f"${est['priceHigh']:,.0f}")

    if scope.get("projectCrux"):
        add_section(ws3,"PROJECT CRUX / EXECUTIVE SUMMARY")
        r = ws3.max_row + 1
        ws3.merge_cells(f"A{r}:D{r}")
        ws3.cell(r,1).value = scope["projectCrux"]
        ws3.cell(r,1).font  = Font(name="Arial",size=11,italic=True,color="4a4a46")
        ws3.cell(r,1).fill  = PatternFill("solid",fgColor="FAF3E0")
        ws3.cell(r,1).alignment = Alignment(horizontal="left",vertical="center",wrap_text=True,indent=1)
        ws3.row_dimensions[r].height = 60

    if scope.get("keyRisks"):
        add_section(ws3,"FLAGS & RISKS","b8302a")
        for i,risk in enumerate(scope["keyRisks"]):
            add_kv(ws3,f"Risk {i+1}", risk, i%2==0)

    # Disclaimer
    ws3.append([])
    dr = ws3.max_row+1
    ws3.merge_cells(f"A{dr}:D{dr}")
    ws3.cell(dr,1).value = "⚠ This is an AI-generated ballpark estimate. Actual quote may vary after A2Z's manual file review within 24 business hours."
    ws3.cell(dr,1).font  = Font(name="Arial",size=10,italic=True,color="8a8880")
    ws3.cell(dr,1).fill  = PatternFill("solid",fgColor="FAF3E0")
    ws3.cell(dr,1).alignment = Alignment(wrap_text=True,indent=1)
    ws3.row_dimensions[dr].height = 32

    ws3.column_dimensions["A"].width = 32
    ws3.column_dimensions["B"].width = 40
    ws3.column_dimensions["C"].width = 10
    ws3.column_dimensions["D"].width = 10


    # ── SAVE & ENCODE ────────────────────────────────────────────────────────
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return base64.b64encode(buf.read()).decode()


# ─────────────────────────────────────────────────────────────────────────────
#  PDF BUILDER (ReportLab)
# ─────────────────────────────────────────────────────────────────────────────
def _build_pdf(scope, pi, params, est):
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4,
          leftMargin=18*mm, rightMargin=18*mm,
          topMargin=14*mm, bottomMargin=14*mm)

    styles = getSampleStyleSheet()
    story  = []

    # ── Style definitions ──
    sNormal = ParagraphStyle("sNormal", fontName="Helvetica", fontSize=10, leading=14, textColor=colors.HexColor("#1a1a18"))
    sSmall  = ParagraphStyle("sSmall",  fontName="Helvetica", fontSize=9,  leading=13, textColor=colors.HexColor("#4a4a46"))
    sSmallW = ParagraphStyle("sSmallW", fontName="Helvetica", fontSize=9,  leading=13, textColor=colors.white)
    sBold   = ParagraphStyle("sBold",   fontName="Helvetica-Bold", fontSize=10, leading=14, textColor=NAVY_RL)
    sGold   = ParagraphStyle("sGold",   fontName="Helvetica-Bold", fontSize=11, leading=15, textColor=GOLD_RL)
    sTitle  = ParagraphStyle("sTitle",  fontName="Helvetica-Bold", fontSize=13, leading=17, textColor=colors.white)
    sSection= ParagraphStyle("sSection",fontName="Helvetica-Bold", fontSize=10, leading=14, textColor=colors.white)
    sItalic = ParagraphStyle("sItalic", fontName="Helvetica-Oblique", fontSize=10, leading=14, textColor=colors.HexColor("#4a4a46"))

    proj_name = pi.get("projectName","Project")
    company   = pi.get("company","")
    email     = pi.get("email","")
    today     = datetime.now().strftime("%B %d, %Y")
    ref_num   = f"A2Z-SOW-{datetime.now().strftime('%Y%m%d')}"

    def header_table():
        # Left side
        left = [
            Paragraph("<b><font color='#FFFFFF' size='16'>A2Z</font> <font color='#C9A84C' size='16'>Millwork</font> <font color='#FFFFFF' size='16'>Design LLC</font></b>", sNormal),
            Paragraph("<font color='#888880' size='8'>AWI GOLD PARTNER · EST. 2020</font>", sSmall),
            Spacer(1,6),
            Paragraph("<font color='#888880' size='8'>3800 N Lamar Blvd #200, Austin TX 78756</font>", sSmall),
            Paragraph("<font color='#888880' size='8'>info@a2zmillwork.com · +1 (716) 309-2180</font>", sSmall),
        ]
        # Right side
        right = [
            Paragraph(f"<font color='#888880' size='8'>SCOPE OF WORK REPORT</font>", sSmall),
            Paragraph(f"<font color='#C9A84C' size='12'><b>{ref_num}</b></font>", sGold),
            Paragraph(f"<font color='#888880' size='8'>{today}</font>", sSmall),
            Spacer(1,8),
            Paragraph(f"<font color='#888880' size='8'>ESTIMATE RANGE</font>", sSmall),
            Paragraph(f"<font color='#C9A84C' size='14'><b>${est['priceLow']:,.0f} – ${est['priceHigh']:,.0f}</b></font>", sGold),
        ]
        tbl = Table([[left, right]], colWidths=[110*mm, 60*mm])
        tbl.setStyle(TableStyle([
            ("BACKGROUND",(0,0),(-1,-1),NAVY_RL),
            ("VALIGN",(0,0),(-1,-1),"TOP"),
            ("LEFTPADDING",(0,0),(0,0),10),
            ("RIGHTPADDING",(1,0),(1,0),10),
            ("TOPPADDING",(0,0),(-1,-1),12),
            ("BOTTOMPADDING",(0,0),(-1,-1),12),
        ]))
        return tbl

    story.append(header_table())
    story.append(Table([[""]], colWidths=[174*mm], rowHeights=[3]))
    story[-1].setStyle(TableStyle([("BACKGROUND",(0,0),(-1,-1),GOLD_RL)]))
    story.append(Spacer(1,8))

    # ── Project Info strip ──
    info_data = [[
        Paragraph(f"<b>Project:</b> {proj_name}", sNormal),
        Paragraph(f"<b>Client:</b> {company}", sNormal),
        Paragraph(f"<b>AWI Grade:</b> {params.get('awiGrade','Custom')}", sNormal),
        Paragraph(f"<b>Software:</b> {params.get('software','AutoCAD')}", sNormal),
    ]]
    info_tbl = Table(info_data, colWidths=[50*mm,48*mm,38*mm,38*mm])
    info_tbl.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(-1,-1),LGRAY_RL),
        ("TOPPADDING",(0,0),(-1,-1),7),
        ("BOTTOMPADDING",(0,0),(-1,-1),7),
        ("LEFTPADDING",(0,0),(-1,-1),8),
        ("FONTNAME",(0,0),(-1,-1),"Helvetica"),
        ("FONTSIZE",(0,0),(-1,-1),9),
        ("ROUNDEDCORNERS",[4]),
    ]))
    story.append(info_tbl)
    story.append(Spacer(1,10))

    # ── Project Crux ──
    if scope.get("projectCrux"):
        crux_data = [[
            Paragraph("<font color='#C9A84C' size='8'><b>PROJECT CRUX</b></font>", sSmall),
            Paragraph(scope["projectCrux"], sItalic)
        ]]
        crux_tbl = Table(crux_data, colWidths=[22*mm, 152*mm])
        crux_tbl.setStyle(TableStyle([
            ("BACKGROUND",(0,0),(-1,-1),colors.HexColor("#FAF3E0")),
            ("LEFTPADDING",(0,0),(-1,-1),8),
            ("TOPPADDING",(0,0),(-1,-1),8),
            ("BOTTOMPADDING",(0,0),(-1,-1),8),
            ("LINEBEFORE",(0,0),(0,-1),3,GOLD_RL),
            ("VALIGN",(0,0),(-1,-1),"TOP"),
        ]))
        story.append(crux_tbl)
        story.append(Spacer(1,8))

    # ── Scope Summary ──
    def section_title(text):
        t = Table([[Paragraph(text, sSection)]], colWidths=[174*mm], rowHeights=[20])
        t.setStyle(TableStyle([
            ("BACKGROUND",(0,0),(-1,-1),NAVY_RL),
            ("LEFTPADDING",(0,0),(-1,-1),8),
            ("TOPPADDING",(0,0),(-1,-1),4),
            ("BOTTOMPADDING",(0,0),(-1,-1),4),
        ]))
        return t

    story.append(section_title("SCOPE OVERVIEW"))
    story.append(Spacer(1,4))

    ss = scope.get("scopeSummary",{})
    cat_lbl = [("casework","Casework & Cabinetry"),("millwork","Architectural Millwork"),
               ("trim","Trim & Moulding"),("countertop","Countertops"),
               ("doors","Doors & Frames"),("specialty","Specialty Items")]
    summary_rows = [["Category","Items","Base Hours"]]
    for cat,lbl in cat_lbl:
        if cat in ss and ss[cat].get("count",0)>0:
            summary_rows.append([lbl, ss[cat]["count"], f"{ss[cat]['hours']} hrs"])
    summary_rows.append(["TOTAL", scope.get("totalItems",0), f"{scope.get('totalBaseHours',0)} hrs"])

    sum_tbl = Table(summary_rows, colWidths=[100*mm,37*mm,37*mm])
    sum_style = [
        ("BACKGROUND",(0,0),(-1,0),NAVY_RL),
        ("TEXTCOLOR",(0,0),(-1,0),colors.white),
        ("FONTNAME",(0,0),(-1,0),"Helvetica"),
        ("FONTSIZE",(0,0),(-1,-1),9),
        ("ALIGN",(1,0),(-1,-1),"CENTER"),
        ("GRID",(0,0),(-1,-1),0.3,MGRAY_RL),
        ("TOPPADDING",(0,0),(-1,-1),5),
        ("BOTTOMPADDING",(0,0),(-1,-1),5),
        ("LEFTPADDING",(0,0),(-1,-1),8),
        ("BACKGROUND",(0,-1),(-1,-1),NAVY_RL),
        ("TEXTCOLOR",(0,-1),(-1,-1),GOLD_RL),
        ("FONTNAME",(0,-1),(-1,-1),"Helvetica-Bold"),
    ]
    for i in range(1, len(summary_rows)-1):
        if i%2==0: sum_style.append(("BACKGROUND",(0,i),(-1,i),LGRAY_RL))
    sum_tbl.setStyle(TableStyle(sum_style))
    story.append(sum_tbl)
    story.append(Spacer(1,10))

    # ── Detailed Scope ──
    story.append(section_title("DETAILED SCOPE OF WORK — BY LEVEL → ROOM → ITEM"))
    story.append(Spacer(1,4))

    detail_mult = float(params.get("detailMult",1.35))
    awi_mult    = float(params.get("awiMult",1.0))

    scope_header = [
        Paragraph("<b>Millwork Item</b>",      sSmallW),
        Paragraph("<b>Unit</b>",               sSmallW),
        Paragraph("<b>Qty</b>",                sSmallW),
        Paragraph("<b>Base Hrs</b>",           sSmallW),
        Paragraph("<b>Adj Hrs</b>",            sSmallW),
        Paragraph("<b>Drawing Refs</b>",       sSmallW),
    ]
    scope_data  = [scope_header]
    scope_style = [
        ("BACKGROUND",(0,0),(-1,0),NAVY_RL),
        ("FONTNAME",(0,0),(-1,0),"Helvetica-Bold"),
        ("FONTSIZE",(0,0),(-1,-1),8.5),
        ("GRID",(0,0),(-1,-1),0.3,MGRAY_RL),
        ("TOPPADDING",(0,0),(-1,-1),4),
        ("BOTTOMPADDING",(0,0),(-1,-1),4),
        ("LEFTPADDING",(0,0),(-1,-1),5),
        ("VALIGN",(0,0),(-1,-1),"TOP"),
    ]
    row_i = 1
    for lv in scope.get("levels",[]):
        scope_data.append([
            Paragraph(f"<b>{lv['level']}</b>",""),
            "","","","",""
        ])
        scope_data[-1][0] = Paragraph(f"<font color='#FFFFFF'><b>  ▸  {lv['level']}</b></font>", sSmallW)
        scope_style.append(("BACKGROUND",(0,row_i),(-1,row_i),colors.HexColor("#163855")))
        scope_style.append(("SPAN",(0,row_i),(-1,row_i)))
        row_i += 1

        for rm in lv.get("rooms",[]):
            scope_data.append([Paragraph(f"  {rm['room']}",""),"","","","",""])
            scope_data[-1][0] = Paragraph(f"    <i><font color='#0D2B45'>{rm['room']}</font></i>", sSmall)
            scope_style.append(("BACKGROUND",(0,row_i),(-1,row_i),colors.HexColor("#FAF3E0")))
            scope_style.append(("SPAN",(0,row_i),(-1,row_i)))
            row_i += 1

            for it in rm.get("items",[]):
                adj = round(it["baseHours"] * detail_mult * awi_mult, 1)
                refs = ", ".join(it.get("drawingRefs",[]))
                scope_data.append([
                    Paragraph(f"{it['item']}{chr(10)+it.get('notes','') if it.get('notes') else ''}", sSmall),
                    Paragraph(it["unit"],sSmall),
                    Paragraph(str(it["qty"]),sSmall),
                    Paragraph(str(it["baseHours"]),sSmall),
                    Paragraph(f"<b>{adj}</b>",sBold),
                    Paragraph(refs[:60],sSmall),
                ])
                if row_i%2==0:
                    scope_style.append(("BACKGROUND",(0,row_i),(-1,row_i),LGRAY_RL))
                row_i += 1

    scope_tbl = Table(scope_data, colWidths=[55*mm,12*mm,12*mm,16*mm,16*mm,63*mm])
    scope_tbl.setStyle(TableStyle(scope_style))
    story.append(scope_tbl)
    story.append(Spacer(1,10))

    # ── Estimation Summary ──
    story.append(section_title("ESTIMATION SUMMARY"))
    story.append(Spacer(1,4))

    sum2_data = [
        ["","Value"],
        ["Drawing hours (adjusted)",    f"{est['adjustedHours']} hrs"],
        ["Coordination overhead (15–20%)", f"+{est['coordHoursLow']}–{est['coordHoursHigh']} hrs"],
        ["Total hours range",           f"{est['totalHoursLow']}–{est['totalHoursHigh']} hrs"],
        ["Rate range",                  f"${RATE_LOW}–${RATE_HIGH}/hr"],
        ["BALLPARK ESTIMATE",           f"${est['priceLow']:,.0f} – ${est['priceHigh']:,.0f}"],
    ]
    sum2_tbl = Table(sum2_data, colWidths=[120*mm, 54*mm])
    s2_style = [
        ("BACKGROUND",(0,0),(-1,0),NAVY_RL),
        ("TEXTCOLOR",(0,0),(-1,0),colors.white),
        ("FONTSIZE",(0,0),(-1,-1),9),
        ("GRID",(0,0),(-1,-1),0.3,MGRAY_RL),
        ("TOPPADDING",(0,0),(-1,-1),5),
        ("BOTTOMPADDING",(0,0),(-1,-1),5),
        ("LEFTPADDING",(0,0),(-1,-1),8),
        ("ALIGN",(1,0),(1,-1),"RIGHT"),
        ("RIGHTPADDING",(1,0),(1,-1),8),
        ("BACKGROUND",(0,-1),(-1,-1),NAVY_RL),
        ("TEXTCOLOR",(0,-1),(-1,-1),GOLD_RL),
        ("FONTNAME",(0,-1),(-1,-1),"Helvetica-Bold"),
        ("FONTSIZE",(0,-1),(-1,-1),11),
    ]
    for i in range(1,len(sum2_data)-1):
        if i%2==0: s2_style.append(("BACKGROUND",(0,i),(-1,i),LGRAY_RL))
    sum2_tbl.setStyle(TableStyle(s2_style))
    story.append(sum2_tbl)
    story.append(Spacer(1,8))

    # ── Risks ──
    if scope.get("keyRisks"):
        story.append(section_title("FLAGS & COORDINATION NOTES"))
        story.append(Spacer(1,4))
        for r in scope["keyRisks"]:
            rdata = [[Paragraph("⚑",sSmall), Paragraph(r, sNormal)]]
            rtbl = Table(rdata, colWidths=[8*mm, 166*mm])
            rtbl.setStyle(TableStyle([
                ("BACKGROUND",(0,0),(-1,-1),colors.HexColor("#FDF0EF")),
                ("LEFTPADDING",(0,0),(-1,-1),6),
                ("TOPPADDING",(0,0),(-1,-1),5),
                ("BOTTOMPADDING",(0,0),(-1,-1),5),
                ("LINEBEFORE",(0,0),(0,-1),3,colors.HexColor("#B8302A")),
                ("FONTSIZE",(0,0),(-1,-1),9),
            ]))
            story.append(rtbl)
            story.append(Spacer(1,3))

    story.append(Spacer(1,8))

    # ── Disclaimer ──
    disc_data = [[Paragraph(
        "<b>⚠ Disclaimer:</b> This is a ballpark estimate generated from AI analysis of uploaded drawings. "
        "Actual pricing may vary after A2Z's manual file review. A binding revised proposal will be emailed "
        "within 24 business hours. Estimate valid for 30 days from date of issue.",
        ParagraphStyle("disc",fontName="Helvetica-Oblique",fontSize=9,leading=13,
                       textColor=colors.HexColor("#4a4a46")))]]
    disc_tbl = Table(disc_data, colWidths=[174*mm])
    disc_tbl.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(-1,-1),colors.HexColor("#FAF3E0")),
        ("LEFTPADDING",(0,0),(-1,-1),10),
        ("TOPPADDING",(0,0),(-1,-1),8),
        ("BOTTOMPADDING",(0,0),(-1,-1),8),
        ("LINEBEFORE",(0,0),(0,-1),3,GOLD_RL),
    ]))
    story.append(disc_tbl)

    # ── Footer via onFirstPage/onLaterPages ──
    def add_footer(canvas, doc):
        canvas.saveState()
        canvas.setFillColor(NAVY_RL)
        canvas.rect(0, 0, A4[0], 18*mm, fill=1, stroke=0)
        canvas.setFillColor(GOLD_RL)
        canvas.rect(0, 18*mm, A4[0], 1, fill=1, stroke=0)
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#888880"))
        canvas.drawString(18*mm, 10*mm, "A2Z Millwork Design LLC · AWI Gold Partner · www.a2zmillwork.com")
        canvas.drawRightString(A4[0]-18*mm, 10*mm, f"Confidential · {ref_num} · Page {doc.page}")
        canvas.restoreState()

    doc.build(story, onFirstPage=add_footer, onLaterPages=add_footer)
    buf.seek(0)
    return base64.b64encode(buf.read()).decode()


def _fallback_scope():
    return {
        "projectType":"Commercial","buildingLevels":1,
        "drawingTypesFound":["Floor Plan","Elevations"],
        "detailingLevel":"Standard","detailingReason":"Standard assumed",
        "totalItems":4,"totalBaseHours":32,
        "projectCrux":"Commercial millwork project with casework and trim scope.",
        "keyRisks":["Verify dimensions on site","Coordinate with electrical for under-cabinet lighting"],
        "scopeSummary":{"casework":{"count":2,"hours":20},"millwork":{"count":1,"hours":8},"trim":{"count":1,"hours":4}},
        "levels":[{"level":"Level 1","rooms":[
            {"room":"Kitchen","items":[
                {"item":"Base Cabinets","category":"casework","unit":"LF","qty":12,"baseHours":3.5,"drawingRefs":["A-101","A-401"],"notes":"Soft-close"},
                {"item":"Upper Cabinets","category":"casework","unit":"LF","qty":8,"baseHours":2.5,"drawingRefs":["A-101","A-401"],"notes":""},
            ]},
            {"room":"Reception","items":[
                {"item":"Reception Desk","category":"millwork","unit":"EA","qty":1,"baseHours":12,"drawingRefs":["A-102","A-402"],"notes":"Custom L-shape"},
            ]},
            {"room":"Corridors","items":[
                {"item":"Base Trim","category":"trim","unit":"LF","qty":80,"baseHours":0.8,"drawingRefs":["A-101"],"notes":"Painted"},
            ]}
        ]}]
    }


if __name__ == "__main__":
    app.run(debug=True, port=5050)
