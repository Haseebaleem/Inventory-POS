import { Router } from "express";
import * as c from "../controllers/pos.controller.js";
import { authenticate } from "../middleware/auth.js";
import { validateBody, validateId, validateQuery } from "../middleware/validate.js";
import { cached } from "../utils/cache.js";
import { salesListQuery } from "../validators/admin.js";
import { createSaleSchema, productSearchQuery, refundSchema } from "../validators/sales.js";

/** Owner and cashiers. */
const r = Router();
r.use(authenticate);
r.param("id", (req, res, next) => validateId(req, res, next));

r.get("/bootstrap", cached(300), c.bootstrap);
r.get("/products/search", validateQuery(productSearchQuery), cached(60), c.search);
r.get("/my-day", c.myDay);
r.post("/sales", validateBody(createSaleSchema), c.createSale);
r.get("/sales", validateQuery(salesListQuery), c.listSales);
r.get("/sales/export", validateQuery(salesListQuery.omit({ page: true, pageSize: true })), c.exportSales);
r.get("/sales/:id", c.getSale);
r.post("/sales/:id/refund", validateBody(refundSchema), c.refundSale);
export default r;
