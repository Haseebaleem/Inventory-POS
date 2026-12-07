import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { qk } from "@/constants/query-keys";
import { errorMessage } from "@/services/api-client";
import type { InquiryStatus } from "@/types/api";
import { inboxApi } from "../services/inbox.api";

export const useInbox = (q: { status?: InquiryStatus; page?: number }, enabled = true) =>
  useQuery({ queryKey: qk.inquiries(q), queryFn: () => inboxApi.list(q), placeholderData: keepPreviousData, enabled, refetchInterval: 120_000 });

export function useInboxMutations() {
  const qc = useQueryClient();
  const refresh = () => void qc.invalidateQueries({ queryKey: qk.inquiriesAll });
  const onError = (e: unknown) => toast.error(errorMessage(e));
  return {
    setStatus: useMutation({ mutationFn: ({ id, status }: { id: string; status: InquiryStatus }) => inboxApi.setStatus(id, status), onSuccess: refresh, onError }),
    remove: useMutation({ mutationFn: inboxApi.remove, onSuccess: () => (refresh(), toast.success("Message deleted")), onError }),
  };
}
