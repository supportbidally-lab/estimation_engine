import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import estimatorRouter from "./estimator";
import stripeRouter from "./stripe";
import { takeoffRouter } from "./takeoff";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(estimatorRouter);
router.use(stripeRouter);
router.use("/takeoff", takeoffRouter);

export default router;
