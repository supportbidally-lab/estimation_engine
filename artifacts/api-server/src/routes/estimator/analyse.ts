import { Router, type IRouter } from "express";
import Anthropic from "@anthropic-ai/sdk";
import { fallbackScope } from "../../lib/estimate";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are a senior millwork estimator at A2Z Millwork Design LLC (AWI Gold Partner).
You are reviewing architectural PDF drawings uploaded by a client.

TASK: Analyze every uploaded drawing and extract ALL millwork-related scope, generate RFIs for missing/ambiguous information, and produce a risk analysis.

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

RFI GENERATION:
- Identify ANY missing dimensions, unspecified hardware, ambiguous finishes, unclear details, missing sections/elevations, or coordination gaps
- Each RFI must have: id (RFI-001 format), subject, description, drawingRef, priority (High|Medium|Low), discipline (Millwork|Arch|MEP|GC)

RISK ANALYSIS:
- Flag coordination issues, material availability concerns, long-lead items, constructability concerns, MEP conflicts, code compliance questions
- Each risk must have: id (RISK-001 format), title, description, severity (Critical|High|Medium|Low), category (Coordination|Material|Schedule|Code|MEP|Constructability), mitigation

PROJECT REPORT:
- Provide a projectReport object with: executiveSummary (3-4 sentences), complexityRating (Low|Medium|High|Very High), complexityFactors (list), drawingCoverage (object mapping drawing types to "Complete"|"Partial"|"Missing"), recommendations (list of actionable items)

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
  "projectCrux": "Three-sentence executive summary of the millwork scope.",
  "keyRisks": ["Risk 1", "Risk 2"],
  "rfis": [
    {
      "id": "RFI-001",
      "subject": "Missing hardware spec for Base Cabinets",
      "description": "Drawings call out soft-close hinges but do not specify manufacturer or model. Confirm Blum vs Grass vs equal.",
      "drawingRef": "A-401",
      "priority": "High",
      "discipline": "Millwork"
    }
  ],
  "riskAnalysis": [
    {
      "id": "RISK-001",
      "title": "Long-lead stone countertops",
      "description": "Natural stone countertops require 8-12 week lead time. Current schedule may not accommodate.",
      "severity": "High",
      "category": "Schedule",
      "mitigation": "Confirm material selection early and place order within 2 weeks of contract."
    }
  ],
  "projectReport": {
    "executiveSummary": "Detailed 3-4 sentence summary of the full project scope, complexity, and key considerations.",
    "complexityRating": "High",
    "complexityFactors": ["Multi-level scope", "Custom hardware", "Complex geometry"],
    "drawingCoverage": {
      "Floor Plans": "Complete",
      "RCPs": "Partial",
      "Elevations": "Complete",
      "Sections": "Missing",
      "Finish Schedule": "Complete"
    },
    "recommendations": ["Request missing RCP details before bid", "Confirm stone lead times"]
  },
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
}`;

router.post("/analyse", async (req, res): Promise<void> => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  const heartbeat = setInterval(() => {
    res.write(`data: ${JSON.stringify({ type: "heartbeat" })}\n\n`);
  }, 10_000);

  try {
    const data = req.body;
    const archFiles = data.archFiles || [];
    const sampleFiles = data.sampleFiles || [];

    const client = new Anthropic({
      baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
      apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
    });

    const content: Anthropic.MessageCreateParams["messages"][0]["content"] = [];

    for (const f of archFiles) {
      const mt = f.type || "application/pdf";
      if (mt === "application/pdf") {
        content.push({
          type: "document" as const,
          source: {
            type: "base64" as const,
            media_type: "application/pdf" as const,
            data: f.data,
          },
        });
      } else if (mt.startsWith("image/")) {
        content.push({
          type: "image" as const,
          source: {
            type: "base64" as const,
            media_type: mt as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
            data: f.data,
          },
        });
      }
    }

    for (const f of sampleFiles) {
      const mt = f.type || "application/pdf";
      if (mt === "application/pdf") {
        content.push({
          type: "document" as const,
          source: {
            type: "base64" as const,
            media_type: "application/pdf" as const,
            data: f.data,
          },
        });
      } else if (mt.startsWith("image/")) {
        content.push({
          type: "image" as const,
          source: {
            type: "base64" as const,
            media_type: mt as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
            data: f.data,
          },
        });
      }
    }

    content.push({
      type: "text" as const,
      text: "Analyze these architectural drawings. Extract the complete millwork scope of work as JSON. Be thorough — check every floor plan, RCP, elevation, and schedule sheet.",
    });

    res.write(`data: ${JSON.stringify({ type: "progress", message: "AI model initialized, processing drawings..." })}\n\n`);

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content }],
    });

    let raw =
      response.content[0].type === "text" ? response.content[0].text.trim() : "";
    raw = raw.replace(/```json/g, "").replace(/```/g, "").trim();
    const scope = JSON.parse(raw);

    clearInterval(heartbeat);
    res.write(`data: ${JSON.stringify({ type: "result", ok: true, scope })}\n\n`);
    res.end();
  } catch (e: unknown) {
    clearInterval(heartbeat);
    const errorMessage = e instanceof Error ? e.message : String(e);
    req.log.error({ err: e }, "Analysis failed");
    res.write(`data: ${JSON.stringify({ type: "result", ok: false, error: errorMessage, scope: fallbackScope() })}\n\n`);
    res.end();
  }
});

export default router;
