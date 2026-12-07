import { Router } from "express";
import * as c from "../controllers/admin.controller.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { validateBody, validateId, validateQuery } from "../middleware/validate.js";
import { cached } from "../utils/cache.js";
import { upload } from "../utils/images.js";
import * as v from "../validators/admin.js";

/** Owner only. */
const r = Router();
r.use(authenticate, requireRole("OWNER"));
r.param("id", (req, res, next) => validateId(req, res, next));

r.get("/business", c.getBusiness);
r.patch("/business", validateBody(v.updateBusinessSchema), c.updateBusiness);
r.post("/business/logo", upload.single("logo"), c.uploadLogo);
r.delete("/business/logo", c.removeLogo);

r.get("/staff", c.listStaff);
r.post("/staff", validateBody(v.createStaffSchema), c.createStaff);
r.post("/staff/:id/suspend", c.suspendStaff);
r.post("/staff/:id/unsuspend", c.unsuspendStaff);
r.post("/staff/:id/password", validateBody(v.resetStaffPasswordSchema), c.resetStaffPassword);
r.delete("/staff/:id", c.deleteStaff);

r.get("/categories", cached(300, "owner"), c.listCategories);
r.post("/categories", validateBody(v.categorySchema), c.createCategory);
r.patch("/categories/:id", validateBody(v.categorySchema), c.updateCategory);
r.delete("/categories/:id", c.deleteCategory);

r.get("/products", validateQuery(v.productListQuery), cached(120, "owner"), c.listProducts);
r.get("/products/counts", cached(120, "owner"), c.productCounts);
r.get("/products/export", c.exportProducts);
r.get("/products/:id", c.getProduct);
r.post("/products", upload.single("image"), validateBody(v.productCreateSchema), c.createProduct);
r.patch("/products/:id", upload.single("image"), validateBody(v.productUpdateSchema), c.updateProduct);
r.delete("/products/:id", c.deleteProduct);
r.post("/products/:id/stock", validateBody(v.stockAdjustSchema), c.adjustStock);
r.get("/stock-movements", validateQuery(v.movementsQuery), c.listMovements);

r.get("/reports/dashboard", cached(60, "owner"), c.dashboard);
r.get("/reports/sales", validateQuery(v.reportQuery), cached(120, "owner"), c.salesReport);

r.get("/audit-logs", validateQuery(v.auditListQuery), c.listAuditLogs);

r.get("/inquiries", validateQuery(v.inquiryListQuery), c.listInquiries);
r.patch("/inquiries/:id", validateBody(v.inquiryUpdateSchema), c.updateInquiry);
r.delete("/inquiries/:id", c.deleteInquiry);
export default r;
