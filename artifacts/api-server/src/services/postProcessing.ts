import {
  decodeCabinetCode,
  classifyZone,
  scoreComplexity,
  generateFlags,
  calculateHardwareEstimate,
  runSanityChecks,
  DRAWING_NOTATIONS,
  type ScopeItem,
  type ItemFlag,
} from "../data/domainKnowledge.js";

export interface PostProcessingResult {
  scope: any;
  domainIntelligence: {
    totalItemsProcessed: number;
    deduplicatedCount: number;
    flagsGenerated: number;
    criticalFlags: number;
    warningFlags: number;
    hardwareEstimate: {
      hinges: number;
      drawerSlides: number;
      pulls: number;
      softClose: number;
      summary: string;
    };
    sanityWarnings: string[];
    zoneAnalysis: {
      wetAreaRooms: string[];
      publicAreaRooms: string[];
      highTrafficRooms: string[];
    };
    confidenceDistribution: {
      high: number;
      medium: number;
      low: number;
      flagged: number;
    };
    complexityDistribution: {
      simple: number;
      medium: number;
      complex: number;
      highCustom: number;
    };
  };
}

export function applyPostProcessing(scope: any): PostProcessingResult {
  if (!scope || !scope.levels || scope.levels.length === 0) {
    return {
      scope,
      domainIntelligence: {
        totalItemsProcessed: 0,
        deduplicatedCount: 0,
        flagsGenerated: 0,
        criticalFlags: 0,
        warningFlags: 0,
        hardwareEstimate: { hinges: 0, drawerSlides: 0, pulls: 0, softClose: 0, summary: "No items to analyze" },
        sanityWarnings: ["No scope items found for post-processing"],
        zoneAnalysis: { wetAreaRooms: [], publicAreaRooms: [], highTrafficRooms: [] },
        confidenceDistribution: { high: 0, medium: 0, low: 0, flagged: 0 },
        complexityDistribution: { simple: 0, medium: 0, complex: 0, highCustom: 0 },
      },
    };
  }

  let totalItemsProcessed = 0;
  let deduplicatedCount = 0;
  let flagsGenerated = 0;
  let criticalFlags = 0;
  let warningFlags = 0;

  const wetAreaRooms = new Set<string>();
  const publicAreaRooms = new Set<string>();
  const highTrafficRooms = new Set<string>();

  const confidenceDist = { high: 0, medium: 0, low: 0, flagged: 0 };
  const complexityDist = { simple: 0, medium: 0, complex: 0, highCustom: 0 };

  const allItems: ScopeItem[] = [];
  const globalItemSeen = new Map<string, { itemRef: any }>();

  for (let li = 0; li < scope.levels.length; li++) {
    const level = scope.levels[li];
    if (!level.rooms) continue;

    for (let ri = 0; ri < level.rooms.length; ri++) {
      const room = level.rooms[ri];
      if (!room.items) continue;
      const roomName = room.room || "Unknown";
      const zone = classifyZone(roomName);

      if (zone.isWetArea) wetAreaRooms.add(roomName);
      if (zone.isPublic) publicAreaRooms.add(roomName);
      if (zone.isHighTraffic) highTrafficRooms.add(roomName);

      const dedupedItems: any[] = [];

      for (let ii = 0; ii < room.items.length; ii++) {
        const item = room.items[ii];
        totalItemsProcessed++;

        const levelName = level.level || "Unknown";
        const dedupeKey = `${levelName}__${roomName}__${item.item}__${item.category}__${item.unit}`.toLowerCase();
        const existing = globalItemSeen.get(dedupeKey);
        if (existing) {
          const origItem = existing.itemRef;
          if (origItem) {
            if (item.drawingRefs) {
              origItem.drawingRefs = [...new Set([...(origItem.drawingRefs || []), ...item.drawingRefs])];
            }
            origItem.notes = origItem.notes
              ? `${origItem.notes}; [Merged duplicate from additional sheet]`
              : "[Merged duplicate from additional sheet]";
          }
          deduplicatedCount++;
          continue;
        }

        globalItemSeen.set(dedupeKey, { itemRef: item });

        const scopeItem: ScopeItem = {
          item: item.item || "",
          category: item.category || "",
          unit: item.unit || "EA",
          qty: item.qty || 0,
          baseHours: item.baseHours || 0,
          drawingRefs: item.drawingRefs || [],
          notes: item.notes || "",
          zone,
        };

        const cabinetCodeMatch = (item.item || "").match(/\b([BWTVS][BV]?\d{2,4})\b/i);
        if (cabinetCodeMatch) {
          const decoded = decodeCabinetCode(cabinetCodeMatch[1]);
          if (decoded) {
            scopeItem.decodedCabinet = decoded;
            item.decodedCabinet = decoded;
          }
        }

        const complexity = scoreComplexity(scopeItem);
        item.complexityRating = complexity.rating;
        item.complexityScore = complexity.score;
        item.complexityReasons = complexity.reasons;

        switch (complexity.rating) {
          case "Simple": complexityDist.simple++; break;
          case "Medium": complexityDist.medium++; break;
          case "Complex": complexityDist.complex++; break;
          case "High_Custom": complexityDist.highCustom++; break;
        }

        let confidence = 75;
        const confReasons: string[] = [];
        if (item.drawingRefs && item.drawingRefs.length > 0) { confidence += 5; confReasons.push("Has drawing reference"); }
        if (item.drawingRefs && item.drawingRefs.length > 1) { confidence += 5; confReasons.push("Multiple drawing references"); }
        if (item.qty > 0) { confidence += 5; confReasons.push("Quantity specified"); }
        if (item.notes && item.notes.length > 10) { confidence += 3; confReasons.push("Detailed notes"); }
        if (item.item && item.item.length > 30) { confidence += 5; confReasons.push("Specific item description"); }
        if (item.item && (item.item.match(/\d/) || item.notes?.match(/\d/))) { confidence += 3; confReasons.push("Dimensions present in description"); }

        if (!item.drawingRefs || item.drawingRefs.length === 0) { confidence -= 10; confReasons.push("No drawing reference"); }
        if (item.item && item.item.length < 15) { confidence -= 10; confReasons.push("Generic item description"); }
        if (item.qty === 0) { confidence -= 15; confReasons.push("Zero quantity"); }
        if (complexity.rating === "High_Custom") { confidence -= 5; confReasons.push("High complexity — verify scope"); }

        confidence = Math.max(10, Math.min(98, confidence));
        item.confidenceScore = confidence;
        item.confidenceLevel = confidence >= 85 ? "High" : confidence >= 65 ? "Medium" : confidence >= 40 ? "Low" : "Flagged";

        if (confidence >= 85) confidenceDist.high++;
        else if (confidence >= 65) confidenceDist.medium++;
        else if (confidence >= 40) confidenceDist.low++;
        else confidenceDist.flagged++;

        const itemFlags = generateFlags(scopeItem, roomName);
        if (itemFlags.length > 0) {
          item.flags = itemFlags;
          flagsGenerated += itemFlags.length;
          criticalFlags += itemFlags.filter((f: ItemFlag) => f.severity === "critical").length;
          warningFlags += itemFlags.filter((f: ItemFlag) => f.severity === "warning").length;
        }

        item.zone = zone;
        allItems.push(scopeItem);
        dedupedItems.push(item);
      }

      room.items = dedupedItems;
    }
  }

  const hardwareEstimate = calculateHardwareEstimate(allItems);
  const sanityWarnings = runSanityChecks(scope.levels);

  if (!scope.domainIntelligence) {
    scope.domainIntelligence = {};
  }
  scope.domainIntelligence.hardwareEstimate = hardwareEstimate;
  scope.domainIntelligence.sanityWarnings = sanityWarnings;
  scope.domainIntelligence.zoneAnalysis = {
    wetAreaRooms: [...wetAreaRooms],
    publicAreaRooms: [...publicAreaRooms],
    highTrafficRooms: [...highTrafficRooms],
  };

  if (sanityWarnings.length > 0 && scope.projectReport) {
    scope.projectReport.recommendations = [
      ...(scope.projectReport.recommendations || []),
      ...sanityWarnings.filter((w: string) => !(scope.projectReport.recommendations || []).includes(w)),
    ];
  }

  return {
    scope,
    domainIntelligence: {
      totalItemsProcessed,
      deduplicatedCount,
      flagsGenerated,
      criticalFlags,
      warningFlags,
      hardwareEstimate,
      sanityWarnings,
      zoneAnalysis: {
        wetAreaRooms: [...wetAreaRooms],
        publicAreaRooms: [...publicAreaRooms],
        highTrafficRooms: [...highTrafficRooms],
      },
      confidenceDistribution: confidenceDist,
      complexityDistribution: complexityDist,
    },
  };
}
