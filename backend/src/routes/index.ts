import { Router } from "express";
import admin from "./admin.routes.js";
import auth from "./auth.routes.js";
import health from "./health.routes.js";
import internal from "./internal.routes.js";
import pos from "./pos.routes.js";
import publicRoutes from "./public.routes.js";

export const api = Router();
api.use("/health", health);
api.use("/auth", auth);
api.use("/public", publicRoutes);
api.use("/admin", admin);
api.use("/pos", pos);
api.use("/internal", internal);
