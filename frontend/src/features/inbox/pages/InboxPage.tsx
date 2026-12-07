import { Archive, Inbox, Mail, MailOpen, Reply, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorAlert } from "@/components/common/ErrorAlert";
import { PageHeader } from "@/components/common/PageHeader";
import { Pagination } from "@/components/common/Pagination";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import type { Inquiry, InquiryStatus } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatDateTime, timeAgo } from "@/utils/format";
import { useInbox, useInboxMutations } from "../hooks/useInbox";

const TABS: { id?: InquiryStatus; label: string }[] = [{ label: "All" }, { id: "NEW", label: "New" }, { id: "READ", label: "Read" }, { id: "ARCHIVED", label: "Archived" }];

export default function InboxPage() {
  useDocumentTitle("Inbox");
  const [status, setStatus] = useState<InquiryStatus | undefined>();
  const [page, setPage] = useState(1);
  const { data, isLoading, error, refetch } = useInbox({ status, page });
  const { setStatus: mark, remove } = useInboxMutations();
  const [open, setOpen] = useState<Inquiry | null>(null);
  const [toDelete, setToDelete] = useState<Inquiry | null>(null);

  const openMessage = (q: Inquiry) => {
    setOpen(q);
    if (q.status === "NEW") mark.mutate({ id: q.id, status: "READ" });
  };

  return (
    <>
      <div data-tour="page-header">
        <PageHeader title="Inbox" description="Messages sent from the contact form on your website." />
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5" data-tour="filters">
        {TABS.map((t) => (
          <button
            key={t.label}
            type="button"
            onClick={() => {
              setStatus(t.id);
              setPage(1);
            }}
            className={cn("flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors", status === t.id ? "border-primary bg-primary/10 text-primary" : "bg-card text-muted-foreground hover:text-foreground")}
          >
            {t.label}
            {t.id === "NEW" && data && data.unread > 0 && <span className="num rounded-full bg-primary px-1.5 text-[11px] text-primary-foreground">{data.unread}</span>}
          </button>
        ))}
      </div>
      <ErrorAlert error={error} onRetry={() => void refetch()} />
      <Card className="overflow-hidden" data-tour="list">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : !data?.items.length ? (
          <div className="p-4">
            <EmptyState icon={Inbox} title="No messages" description="When someone writes to you through the website, it lands here." />
          </div>
        ) : (
          <>
            <ul className="divide-y">
              {data.items.map((q) => (
                <li key={q.id}>
                  <button type="button" onClick={() => openMessage(q)} className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/40">
                    <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-full", q.status === "NEW" ? "bg-primary/12 text-primary" : "bg-muted text-muted-foreground")}>
                      {q.status === "NEW" ? <Mail className="size-4" /> : <MailOpen className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={cn("truncate text-sm", q.status === "NEW" ? "font-semibold" : "font-medium")}>{q.name}</span>
                        <Badge tone="neutral">{q.topic}</Badge>
                        {q.status === "ARCHIVED" && <Badge>Archived</Badge>}
                        <span className="ml-auto shrink-0 text-xs text-muted-foreground">{timeAgo(q.createdAt)}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{q.message}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Sheet
        open={!!open}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open?.name}
        description={open && `${open.email}${open.company ? ` · ${open.company}` : ""}`}
        footer={
          open && (
            <>
              <Button variant="ghost" className="mr-auto text-danger hover:bg-danger/10" onClick={() => setToDelete(open)}>
                <Trash2 /> Delete
              </Button>
              {open.status !== "ARCHIVED" ? (
                <Button variant="outline" onClick={() => mark.mutate({ id: open.id, status: "ARCHIVED" }, { onSuccess: () => setOpen(null) })}>
                  <Archive /> Archive
                </Button>
              ) : (
                <Button variant="outline" onClick={() => mark.mutate({ id: open.id, status: "READ" }, { onSuccess: () => setOpen(null) })}>
                  <Inbox /> Move to inbox
                </Button>
              )}
              <a href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.topic}`)}`} className={buttonVariants()}>
                <Reply /> Reply
              </a>
            </>
          )
        }
      >
        {open && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge tone="primary">{open.topic}</Badge> {formatDateTime(open.createdAt)}
            </div>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{open.message}</p>
          </div>
        )}
      </Sheet>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete this message?"
        description="It cannot be brought back. Archive keeps it out of the way instead."
        confirmLabel="Delete"
        danger
        loading={remove.isPending}
        onConfirm={() =>
          toDelete &&
          remove.mutate(toDelete.id, {
            onSuccess: () => {
              setToDelete(null);
              setOpen(null);
            },
          })
        }
      />
    </>
  );
}
