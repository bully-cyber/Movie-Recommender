import { Router, type IRouter } from "express";
import healthRouter from "./health";
import moviesRouter from "./movies";
import recommendationsRouter from "./recommendations";
import usersRouter from "./users";

const router: IRouter = Router();

router.use(healthRouter);
router.use(moviesRouter);
router.use(recommendationsRouter);
router.use(usersRouter);

export default router;
