import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { qk } from "@/constants/query-keys";
import { errorMessage } from "@/services/api-client";
import { staffApi } from "../services/staff.api";

export const useStaff = (enabled = true) => useQuery({ queryKey: qk.staff, queryFn: () => staffApi.list().then((r) => r.staff), enabled });

export function useStaffMutations() {
  const qc = useQueryClient();
  const done = (msg: string) => () => {
    void qc.invalidateQueries({ queryKey: qk.staff });
    toast.success(msg);
  };
  const onError = (e: unknown) => toast.error(errorMessage(e));
  return {
    create: useMutation({ mutationFn: staffApi.create, onSuccess: (r) => done(`${r.staff.name} can now sign in`)() }),
    suspend: useMutation({ mutationFn: staffApi.suspend, onSuccess: done("Cashier suspended"), onError }),
    unsuspend: useMutation({ mutationFn: staffApi.unsuspend, onSuccess: done("Cashier restored"), onError }),
    resetPassword: useMutation({ mutationFn: ({ id, password }: { id: string; password: string }) => staffApi.resetPassword(id, password), onSuccess: done("Password changed") }),
    remove: useMutation({
      mutationFn: staffApi.remove,
      onSuccess: (r) => done(r.deleted ? "Cashier removed" : "Cashier has sales, so the account was suspended instead")(),
      onError,
    }),
  };
}
