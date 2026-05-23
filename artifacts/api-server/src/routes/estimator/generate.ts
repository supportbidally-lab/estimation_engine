import { Router, type IRouter } from "express";
import { calcEstimate } from "../../lib/estimate";
import { buildExcel } from "../../lib/excel-builder";
import { buildPdf } from "../../lib/pdf-builder";
import { storeFile } from "../../lib/file-store";
import { storage } from "../../lib/storage";
import { sendEstimateEmailInternal } from "./email";
import { getCompanyProfileSnapshot } from "../../lib/companyContext";
import {
  validateEstimateDeliverableInput,
  DeliverableValidationError,
} from "../../lib/deliverableValidation";

const router: IRouter = Router();

router.post("/generate", async (req, res): Promise<void> => {
  try {
    const { scope, projectInfo, params, uploadedFilesMeta } = req.body;

    const detailMult = Number(params.detailMult || 1.35);
    const awiMult = Number(params.awiMult || 1.0);
    const schedMult = Number(params.schedMult || 1.0);

    const workbookFactors = {
      unionProject: !!params.unionProject,
      prevailingWage: !!params.prevailingWage,
      regionMultiplier: params.regionMultiplier != null ? Number(params.regionMultiplier) : 1,
      complexityMultiplier: params.complexityMultiplier != null ? Number(params.complexityMultiplier) : 1,
      rushCharge: !!params.rushCharge,
      rushSurchargePct: params.rushSurchargePct != null ? Number(params.rushSurchargePct) : 0.2,
      distanceToSiteMi: params.distanceToSiteMi != null ? Number(params.distanceToSiteMi) : 0,
    };

    const userId = req.isAuthenticated() ? req.user.id : undefined;
    const profileSnapshot = await getCompanyProfileSnapshot(userId);

    const estimate = calcEstimate(
      scope,
      detailMult,
      awiMult,
      schedMult,
      projectInfo,
      profileSnapshot.pricing,
      workbookFactors,
    );
    validateEstimateDeliverableInput({ scope, projectInfo, params, estimate });

    const excelB64 = await buildExcel(scope, projectInfo, params, estimate, profileSnapshot.branding);
    const pdfB64 = await buildPdf(scope, projectInfo, params, estimate, profileSnapshot.branding);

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

    let projectId: number | undefined;
    try {
      const userId = req.isAuthenticated() ? req.user.id : undefined;
      const project = await storage.createProject({
        userId: userId || null,
        projectName: projectInfo.projectName || "Untitled Project",
        clientEmail: projectInfo.email || null,
        clientCompany: projectInfo.company || null,
        uploadedFiles: uploadedFilesMeta || [],
        totalItems: scope.totalItems || 0,
        totalBaseHours: scope.totalBaseHours || 0,
        priceLow: estimate.priceLow || 0,
        priceHigh: estimate.priceHigh || 0,
        status: "completed",
        scopeData: scope,
        estimateParams: params,
        projectInfoData: projectInfo,
      });
      projectId = project.id;
      req.log.info({ projectId: project.id }, "Project record saved to database");
    } catch (dbErr) {
      req.log.error({ err: dbErr }, "Failed to save project record (non-fatal)");
    }

    let emailResult: { ok: boolean; emailId?: string; refNum?: string; error?: string } | null = null;
    if (projectInfo.email) {
      try {
        emailResult = await sendEstimateEmailInternal({
          scope,
          projectInfo,
          params,
          estimate,
          excel: excelB64,
          pdf: pdfB64,
        });

        if (emailResult.ok && projectId && emailResult.emailId && emailResult.refNum) {
          await storage.updateProjectEmail(projectId, emailResult.emailId, emailResult.refNum);
        }

        req.log.info(
          { emailOk: emailResult.ok, emailId: emailResult.emailId, refNum: emailResult.refNum },
          "Auto-email result"
        );
      } catch (emailErr) {
        req.log.error({ err: emailErr }, "Auto-email failed (non-fatal)");
      }
    }

    res.json({
      ok: true,
      estimate,
      excel: excelB64,
      pdf: pdfB64,
      pdfDownloadUrl: `/api/download/${pdfId}`,
      excelDownloadUrl: `/api/download/${excelId}`,
      emailSent: emailResult?.ok || false,
      emailRefNum: emailResult?.refNum || null,
      projectId: (req.isAuthenticated() && projectId) ? projectId : null,
    });
  } catch (e: unknown) {
    const errorMessage = e instanceof Error ? e.message : String(e);
    if (e instanceof DeliverableValidationError) {
      req.log.warn({ details: e.details }, "Report generation rejected (invalid input)");
      res.status(400).json({ ok: false, error: errorMessage, details: e.details });
      return;
    }
    req.log.error({ err: e }, "Report generation failed");
    res.json({ ok: false, error: errorMessage });
  }
});

export default router;
