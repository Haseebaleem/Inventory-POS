import { api } from "@/services/api-client";
import type { StaffMember } from "@/types/api";

export const staffApi = {
  list: () => api.get<{ staff: StaffMember[] }>("/admin/staff"),
  create: (body: { name: string; email: string; password: string }) => api.post<{ staff: StaffMember }>("/admin/staff", body),
  suspend: (id: string) => api.post<{ staff: StaffMember }>(`/admin/staff/${id}/suspend`),
  unsuspend: (id: string) => api.post<{ staff: StaffMember }>(`/admin/staff/${id}/unsuspend`),
  resetPassword: (id: string, password: string) => api.post<{ ok: true }>(`/admin/staff/${id}/password`, { password }),
  remove: (id: string) => api.delete<{ deleted: boolean; suspended: boolean }>(`/admin/staff/${id}`),
};
