import { db, trainingSamplesTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import type { Request } from "express";
import { getSessionId, getSession } from "../lib/auth";

export async function tryGetUserId(req: Request): Promise<string | undefined> {
  try {
    const sid = getSessionId(req);
    if (!sid) return undefined;
    const session = await getSession(sid);
    return session?.user?.id;
  } catch {
    return undefined;
  }
}

const MAX_SAMPLES = 3;
const MAX_SAMPLE_LENGTH = 4000;

function truncateJson(obj: any, maxLen: number): string {
  const str = JSON.stringify(obj, null, 0);
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen) + "...}";
}

export async function buildTrainingContext(
  userId: string | undefined,
  serviceType: string,
): Promise<string> {
  if (!userId) return "";

  try {
    const samples = await db
      .select({
        projectName: trainingSamplesTable.projectName,
        originalResult: trainingSamplesTable.originalResult,
        refinedResult: trainingSamplesTable.refinedResult,
        notes: trainingSamplesTable.notes,
      })
      .from(trainingSamplesTable)
      .where(
        and(
          eq(trainingSamplesTable.userId, userId),
          eq(trainingSamplesTable.serviceType, serviceType),
        ),
      )
      .orderBy(desc(trainingSamplesTable.createdAt))
      .limit(MAX_SAMPLES);

    if (samples.length === 0) return "";

    const parts: string[] = [
      `=== LEARNING FROM PREVIOUS USER CORRECTIONS (${samples.length} sample${samples.length > 1 ? "s" : ""}) ===`,
      `The user has provided corrected/refined versions of previous AI outputs. Study these corrections carefully and apply the same patterns, preferences, naming conventions, and quality standards to this new analysis.`,
    ];

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      parts.push(`\n--- Correction Sample ${i + 1}${s.projectName ? ` (${s.projectName})` : ""} ---`);

      if (s.originalResult && s.refinedResult) {
        parts.push(`ORIGINAL AI OUTPUT:\n${truncateJson(s.originalResult, MAX_SAMPLE_LENGTH)}`);
        parts.push(`USER-CORRECTED VERSION:\n${truncateJson(s.refinedResult, MAX_SAMPLE_LENGTH)}`);
        parts.push(`Apply the differences you see: the user's corrections represent their preferred format, naming, categorization, and level of detail.`);
      } else if (s.refinedResult) {
        parts.push(`USER'S PREFERRED OUTPUT STYLE:\n${truncateJson(s.refinedResult, MAX_SAMPLE_LENGTH)}`);
        parts.push(`Match this style, format, naming, and level of detail in your output.`);
      } else if (s.originalResult) {
        parts.push(`REFERENCE OUTPUT:\n${truncateJson(s.originalResult, MAX_SAMPLE_LENGTH)}`);
      }

      if (s.notes) {
        parts.push(`USER NOTES: ${s.notes}`);
      }
    }

    parts.push(`\n=== END OF LEARNING SAMPLES — apply these patterns to the current analysis ===`);

    return parts.join("\n");
  } catch {
    return "";
  }
}
