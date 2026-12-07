import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { qk } from "@/constants/query-keys";
import { errorMessage } from "@/services/api-client";
import { settingsApi } from "../services/settings.api";

export const useBusiness = () => useQuery({ queryKey: qk.business, queryFn: () => settingsApi.get().then((r) => r.business) });

export function useBusinessMutations() {
  const qc = useQueryClient();
  const refresh = (msg: string) => {
    void qc.invalidateQueries({ queryKey: qk.business });
    void qc.invalidateQueries({ queryKey: qk.bootstrap });
    void qc.invalidateQueries({ queryKey: qk.reportsAll });
    toast.success(msg);
  };
  const onError = (e: unknown) => toast.error(errorMessage(e));
  return {
    update: useMutation({ mutationFn: settingsApi.update, onSuccess: () => refresh("Shop details saved") }),
    uploadLogo: useMutation({ mutationFn: settingsApi.uploadLogo, onSuccess: () => refresh("Logo updated"), onError }),
    removeLogo: useMutation({ mutationFn: settingsApi.removeLogo, onSuccess: () => refresh("Logo removed"), onError }),
  };
}
