import { api } from "@/services/api-client";
import type { Inquiry, InquiryStatus, Paged } from "@/types/api";

export const inboxApi = {
  list: (q: { status?: InquiryStatus; page?: number }) => api.get<Paged<Inquiry> & { unread: number }>("/admin/inquiries", { ...q }),
  setStatus: (id: string, status: InquiryStatus) => api.patch<{ inquiry: Inquiry }>(`/admin/inquiries/${id}`, { status }),
  remove: (id: string) => api.delete<{ deleted: true }>(`/admin/inquiries/${id}`),
  send: (body: { name: string; email: string; company?: string; topic: string; message: string; website?: string }) => api.post<{ ok: true }>("/public/contact", body),
};
