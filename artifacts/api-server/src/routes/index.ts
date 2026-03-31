import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import estimatorRouter from "./estimator";
import { takeoffRouter } from "./takeoff";
import { projectsRouter } from "./projects";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(estimatorRouter);
router.use("/takeoff", takeoffRouter);
router.use(projectsRouter);

export default router;
