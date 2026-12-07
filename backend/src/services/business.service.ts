import { prisma } from "../config/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
import { removeImage, storeImage } from "../utils/images.js";
import { audit, type Actor } from "./audit.service.js";

/** The shop has one profile; it is created on first use. */
export async function getBusiness() {
  return (await prisma.businessProfile.findFirst()) ?? prisma.businessProfile.create({ data: { name: "My Store" } });
}

export async function updateBusiness(actor: Actor, data: Prisma.BusinessProfileUpdateInput) {
  const profile = await getBusiness();
  const updated = await prisma.businessProfile.update({ where: { id: profile.id }, data });
  await audit(actor, "BUSINESS_UPDATE", "BusinessProfile", updated.id, JSON.parse(JSON.stringify(data)));
  return updated;
}

export async function setLogo(actor: Actor, file: Buffer | null) {
  const profile = await getBusiness();
  const logoUrl = file ? await storeImage(file, "logos", 400) : null;
  const updated = await prisma.businessProfile.update({ where: { id: profile.id }, data: { logoUrl } });
  if (profile.logoUrl && profile.logoUrl !== logoUrl) await removeImage(profile.logoUrl);
  await audit(actor, file ? "BUSINESS_LOGO_UPLOAD" : "BUSINESS_LOGO_REMOVE", "BusinessProfile", updated.id);
  return updated;
}
