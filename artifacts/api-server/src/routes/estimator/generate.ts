import { Router, type IRouter } from "express";
import { calcEstimate } from "../../lib/estimate";
import { buildExcel } from "../../lib/excel-builder";
import { buildPdf } from "../../lib/pdf-builder";
import { storeFile } from "../../lib/file-store";

const router: IRouter = Router();

router.post("/generate", async (req, res): Promise<void> => {
  try {
    const { scope, projectInfo, params } = req.body;

    const detailMult = Number(params.detailMult || 1.35);
    const awiMult = Number(params.awiMult || 1.0);
    const schedMult = Number(params.schedMult || 1.0);

    const estimate = calcEstimate(scope, detailMult, awiMult, schedMult);
    const excelB64 = await buildExcel(scope, projectInfo, params, estimate);
    const pdfB64 = await buildPdf(scope, projectInfo, params, estimate);

    const safeName = (projectInfo.projectName || "Project").replace(/\s+/g, "_").slice(0, 40);
    const pdfId = storeFile(
      Buffer.from(pdfB64, "base64"),
      "application/pdf",
      `${safeName}_Scope_of_Work.pdf`
    );
    const excelId = storeFile(
      Buffer.from(excelB64, "base64"),
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      `${safeName}_Estimation_Workbook.xlsx`
    );

    res.json({
      ok: true,
      estimate,
      excel: excelB64,
      pdf: pdfB64,
      pdfDownloadUrl: `/api/download/${pdfId}`,
      excelDownloadUrl: `/api/download/${excelId}`,
    });
  } catch (e: unknown) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    req.log.error({ err: e }, "Report generation failed");
    res.json({ ok: false, error: errorMessage });
  }
});

export default router;
