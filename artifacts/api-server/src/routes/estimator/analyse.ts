import { Router, type IRouter } from "express";
import Anthropic from "@anthropic-ai/sdk";
import { fallbackScope } from "../../lib/estimate";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are a senior millwork estimator at A2Z Millwork Design LLC (AWI Gold Partner).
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
  "projectCrux": "Three-sentence executive summary of the millwork scope.",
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
}`;

router.post("/analyse", async (req, res): Promise<void> => {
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
    res.json({ ok: true, scope });
  } catch (e: unknown) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    req.log.error({ err: e }, "Analysis failed");
    res.json({ ok: false, error: errorMessage, scope: fallbackScope() });
  }
});

export default router;
