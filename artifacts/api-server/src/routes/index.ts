import { Router, type IRouter } from "express";
import healthRouter from "./health";
import prestamosRouter from "./prestamos";
import usuariosRouter from "./usuarios";
import tabletsRouter from "./tablets";

const router: IRouter = Router();

router.use(healthRouter);
router.use(usuariosRouter);
router.use(tabletsRouter);
router.use(prestamosRouter);

export default router;
