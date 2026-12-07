import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth.js";
import { queryOf } from "../middleware/validate.js";
import * as products from "../services/product.service.js";
import * as reports from "../services/report.service.js";
import * as sales from "../services/sale.service.js";
import * as categories from "../services/category.service.js";
import { getBusiness } from "../services/business.service.js";
import { actorOf, idOf } from "./helpers.js";

export const search = async (_req: Request, res: Response) => {
  const q = queryOf<{ q: string; categoryId?: string; limit: number }>(res);
  res.json({ products: await products.posSearch(q.q, q.categoryId, q.limit) });
};
/** What the till needs to start: shop details (receipt, tax) and the category tabs. */
export const bootstrap = async (_req: Request, res: Response) => {
  const [business, cats] = await Promise.all([getBusiness(), categories.listCategories()]);
  res.json({ business, categories: cats.map((c) => ({ id: c.id, name: c.name, products: c._count.products })) });
};
export const createSale = async (req: Request, res: Response) => void res.status(201).json({ sale: await sales.createSale(actorOf(req), req.body) });
export const listSales = async (req: Request, res: Response) => void res.json(await sales.listSales(currentUser(req), queryOf(res)));
export const exportSales = async (req: Request, res: Response) => {
  res.attachment(`sales-${new Date().toISOString().slice(0, 10)}.csv`).type("text/csv").send(await reports.salesCsv(currentUser(req), queryOf(res)));
};
export const getSale = async (req: Request, res: Response) => void res.json({ sale: await sales.getSale(currentUser(req), idOf(req)) });
export const refundSale = async (req: Request, res: Response) =>
  void res.json({ sale: await sales.refundSale(currentUser(req), actorOf(req), idOf(req), req.body.reason) });
export const myDay = async (req: Request, res: Response) => void res.json(await reports.myDay(currentUser(req)));
