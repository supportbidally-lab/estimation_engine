import { Router, type IRouter } from "express";
import { calcEstimate } from "../../lib/estimate";
import { buildDeliverablePdf } from "../../lib/pdf-deliverable";
import { storeFile } from "../../lib/file-store";

const VALID_TYPES = ["takeoff", "scope", "rfi", "project-report", "estimation", "risk-analysis"] as const;
type DeliverableType = (typeof VALID_TYPES)[number];

const router: IRouter = Router();

router.post("/generate-deliverable", async (req, res): Promise<void> => {
  try {
    const { type, scope, projectInfo, params } = req.body;

    if (!type || !VALID_TYPES.includes(type)) {
      res.status(400).json({ ok: false, error: `Invalid type. Must be one of: ${VALID_TYPES.join(", ")}` });
      return;
    }

    if (!scope || !projectInfo) {
      res.status(400).json({ ok: false, error: "scope and projectInfo are required" });
      return;
    }

    const detailMult = Number(params?.detailMult || 1.35);
    const awiMult = Number(params?.awiMult || 1.0);
    const schedMult = Number(params?.schedMult || 1.0);

    const estimate = calcEstimate(scope, detailMult, awiMult, schedMult);
    const pdfB64 = await buildDeliverablePdf(type as DeliverableType, scope, projectInfo, params || {}, estimate);

    const fileNames: Record<DeliverableType, string> = {
      "takeoff": "Online_Takeoff",
      "scope": "Scope_of_Work",
      "rfi": "RFI_Log",
      "project-report": "Project_Report",
      "estimation": "Cost_Estimation",
      "risk-analysis": "Risk_Analysis",
    };

    const safeName = (projectInfo.projectName || "Project").replace(/\s+/g, "_").slice(0, 40);
    const fileName = `${safeName}_${fileNames[type as DeliverableType]}.pdf`;

    const fileId = storeFile(
      Buffer.from(pdfB64, "base64"),
      "application/pdf",
      fileName
    );

    res.json({
      ok: true,
      downloadUrl: `/api/download/${fileId}`,
      fileName,
    });
  } catch (e: unknown) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    req.log.error({ err: e }, "Deliverable generation failed");
    res.json({ ok: false, error: errorMessage });
  }
});

export default router;
