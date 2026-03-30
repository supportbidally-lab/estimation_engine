import { Router, type IRouter } from "express";
import analyseRouter from "./analyse";
import generateRouter from "./generate";
import emailRouter from "./email";

const router: IRouter = Router();

router.use(analyseRouter);
router.use(generateRouter);
router.use(emailRouter);

export default router;
