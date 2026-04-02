import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import estimatorRouter from "./estimator";
import { takeoffRouter } from "./takeoff";
import { scopeRouter } from "./scope";
import { rfiRouter } from "./rfi";
import { projectReportRouter } from "./projectReport";
import { bidRouter } from "./bid";
import { projectsRouter } from "./projects";
import { companyProfileRouter } from "./companyProfile";
import { customParametersRouter } from "./customParameters";
import { pricingRouter } from "./pricing";
import stripeRouter from "./stripe";
import { pricingScenariosRouter } from "./pricingScenarios";
import { flowTemplatesRouter } from "./flowTemplates";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(estimatorRouter);
router.use("/takeoff", takeoffRouter);
router.use("/scope", scopeRouter);
router.use("/rfi", rfiRouter);
router.use("/project-report", projectReportRouter);
router.use("/bid", bidRouter);
router.use("/pricing", pricingRouter);
router.use("/stripe", stripeRouter);
router.use("/scenarios", pricingScenariosRouter);
router.use("/flows", flowTemplatesRouter);
router.use(projectsRouter);
router.use(companyProfileRouter);
router.use(customParametersRouter);

export default router;
