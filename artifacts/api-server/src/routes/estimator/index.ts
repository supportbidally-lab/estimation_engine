import { Router, type IRouter } from "express";
import analyseRouter from "./analyse";
import generateRouter from "./generate";
import emailRouter from "./email";
import downloadRouter from "./download";

const router: IRouter = Router();

router.use(analyseRouter);
router.use(generateRouter);
router.use(emailRouter);
router.use(downloadRouter);

export default router;
