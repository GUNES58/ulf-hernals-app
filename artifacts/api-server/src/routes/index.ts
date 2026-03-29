import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import meldungenRouter from "./meldungen";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(meldungenRouter);

export default router;
