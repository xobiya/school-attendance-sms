"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  History,
  CheckCircle2,
  AlertCircle,
  Clock,
  Search,
  Copy,
  Check,
  RotateCcw,
  Send,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  retryNotification,
  batchRetryFailedNotificationsAction,
} from "@/actions/notification.actions";
import { formatDualDate } from "@/lib/ethiopian-calendar";
import { useI18n } from "@/lib/i18n/context";
import type {
  NotificationHistoryItem,
  NotificationHistoryResult,
} from "@/lib/services/notification.service";

type Props = {
  initialData: NotificationHistoryResult;
  selectedStatus?: string;
  selectedClassId?: string;
};

export function NotificationsManager({
  initialData,
  selectedStatus,
  selectedClassId,
}: Props) {
  const router = useRouter();
  const { locale } = useI18n();

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>(selectedStatus || "ALL");
  const [classFilter, setClassFilter] = React.useState<string>(selectedClassId || "ALL");
  const [page, setPage] = React.useState(1);
  const pageSize = 15;

  const [selectedNotif, setSelectedNotif] = React.useState<NotificationHistoryItem | null>(null);
  const [retryingId, setRetryingId] = React.useState<string | null>(null);
  const [isBatchRetrying, setIsBatchRetrying] = React.useState(false);
  const [copiedRefId, setCopiedRefId] = React.useState<string | null>(null);

  const filteredItems = React.useMemo(() => {
    return initialData.items.filter((item) => {
      if (statusFilter !== "ALL") {
        if (statusFilter === "NEEDS_REVIEW") {
          if (!item.needsReview) return false;
        } else if (item.status !== statusFilter) {
          return false;
        }
      }

      if (classFilter !== "ALL" && item.student.classId !== classFilter) {
        return false;
      }

      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const matchName = item.student.fullName.toLowerCase().includes(q);
        const matchAdm = item.student.admissionNo.toLowerCase().includes(q);
        const matchPhone = item.guardianPhone.toLowerCase().includes(q);
        const matchRef = item.providerRef?.toLowerCase().includes(q) ?? false;
        const matchBody = item.body.toLowerCase().includes(q);
        if (!matchName && !matchAdm && !matchPhone && !matchRef && !matchBody) {
          return false;
        }
      }

      return true;
    });
  }, [initialData.items, statusFilter, classFilter, search]);

  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginatedItems = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, page, pageSize]);

  async function handleRetry(notif: NotificationHistoryItem) {
    if (!initialData.isAdmin) {
      toast.error("Only administrators can retry SMS dispatch.");
      return;
    }

    setRetryingId(notif.id);
    try {
      const res = await retryNotification(notif.id);
      if (res.ok) {
        toast.success(`SMS retry accepted for ${notif.student.fullName}`);
        router.refresh();
      } else {
        toast.error(`Retry failed: ${res.error || "SMS provider error"}`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to retry SMS");
    } finally {
      setRetryingId(null);
    }
  }

  async function handleBatchRetry() {
    if (!initialData.isAdmin) {
      toast.error("Only administrators can retry SMS dispatch.");
      return;
    }

    setIsBatchRetrying(true);
    try {
      const res = await batchRetryFailedNotificationsAction();
      if (res.ok) {
        toast.success(`Batch retry completed: ${res.sent} sent, ${res.failed} failed`);
        router.refresh();
      } else {
        toast.error(res.error || `Batch retry completed with ${res.failed} errors`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to execute batch retry");
    } finally {
      setIsBatchRetrying(false);
    }
  }

  function copyToClipboard(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedRefId(id);
    setTimeout(() => setCopiedRefId(null), 2000);
  }

  const columns: DataTableColumn<NotificationHistoryItem>[] = [
    {
      key: "student",
      header: "Student",
      sortable: true,
      sortValue: (i) => i.student.fullName,
      cell: (i) => (
        <div className="space-y-0.5">
          <p className="font-medium text-foreground text-sm">{i.student.fullName}</p>
          <p className="text-xs text-muted-foreground">
            {i.student.className} • <span className="font-mono">{i.student.admissionNo}</span>
          </p>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Guardian Phone",
      sortable: true,
      sortValue: (i) => i.guardianPhone,
      cell: (i) => (
        <span className="font-mono text-xs text-muted-foreground">{i.guardianPhone}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (i) => i.status,
      cell: (i) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={i.status} />
          {i.needsReview && <StatusBadge status="NEEDS_REVIEW" />}
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Sent At",
      sortable: true,
      sortValue: (i) => i.createdAt,
      cell: (i) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {new Date(i.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      cellClassName: "text-right",
      cell: (i) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedNotif(i);
            }}
            className="min-h-9 gap-1 text-xs"
          >
            <Info className="size-3.5" />
            <span>Details</span>
          </Button>
          {initialData.isAdmin && i.status === "FAILED" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={retryingId === i.id}
              onClick={(e) => {
                e.stopPropagation();
                void handleRetry(i);
              }}
              className="min-h-9 gap-1 text-xs"
            >
              {retryingId === i.id ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <RotateCcw className="size-3.5" />
              )}
              <span>Retry</span>
            </Button>
          )}
        </div>
      ),
    },
  ];

  const { summary } = initialData;

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        title="SMS Notifications"
        description="Track guardian SMS delivery status, inspect attempts, and retry failed dispatches."
        actions={
          initialData.isAdmin &&
          summary.failed > 0 && (
            <Button
              type="button"
              variant="outline"
              disabled={isBatchRetrying}
              onClick={handleBatchRetry}
              className="min-h-11 sm:min-h-9 gap-1.5 text-xs border-status-absent-border text-status-absent hover:bg-status-absent-bg"
            >
              {isBatchRetrying ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <RotateCcw className="size-4" />
              )}
              <span>Retry All Failed ({summary.failed})</span>
            </Button>
          )
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Total Messages"
          value={summary.total}
          icon={<History className="size-4" />}
          active={statusFilter === "ALL"}
          onClick={() => {
            setStatusFilter("ALL");
            setPage(1);
          }}
        />
        <StatCard
          label="Delivered"
          value={summary.delivered}
          icon={<CheckCircle2 className="size-4" />}
          tone="present"
          active={statusFilter === "DELIVERED"}
          onClick={() => {
            setStatusFilter(statusFilter === "DELIVERED" ? "ALL" : "DELIVERED");
            setPage(1);
          }}
        />
        <StatCard
          label="Sent / Queued"
          value={summary.accepted + summary.pending + summary.sending}
          icon={<Send className="size-4" />}
          tone="info"
          active={statusFilter === "ACCEPTED"}
          onClick={() => {
            setStatusFilter(statusFilter === "ACCEPTED" ? "ALL" : "ACCEPTED");
            setPage(1);
          }}
        />
        <StatCard
          label="Failed"
          value={summary.failed}
          icon={<AlertCircle className="size-4" />}
          tone="absent"
          active={statusFilter === "FAILED"}
          onClick={() => {
            setStatusFilter(statusFilter === "FAILED" ? "ALL" : "FAILED");
            setPage(1);
          }}
        />
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search student, phone, message, or provider ref..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9 min-h-11 sm:min-h-9 text-sm"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="min-h-11 sm:min-h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Queued</option>
          <option value="ACCEPTED">Sent</option>
          <option value="DELIVERED">Delivered</option>
          <option value="FAILED">Failed</option>
          <option value="NEEDS_REVIEW">Needs Review</option>
        </select>

        <select
          aria-label="Filter by class"
          value={classFilter}
          onChange={(e) => {
            setClassFilter(e.target.value);
            setPage(1);
          }}
          className="min-h-11 sm:min-h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">All Classes</option>
          {initialData.accessibleClasses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Data Table / Mobile Cards */}
      <DataTable
        data={paginatedItems}
        columns={columns}
        getRowKey={(i) => i.id}
        onRowClick={(i) => setSelectedNotif(i)}
        emptyState={
          <EmptyState
            icon={<Clock className="size-5" />}
            title="No notifications match your filter"
            description="Adjust your status, class, or search filters."
            action={
              (search || statusFilter !== "ALL" || classFilter !== "ALL") && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("ALL");
                    setClassFilter("ALL");
                    setPage(1);
                  }}
                  className="min-h-11 sm:min-h-9"
                >
                  Clear Filters
                </Button>
              )
            }
          />
        }
        renderMobileCard={(i) => (
          <div
            onClick={() => setSelectedNotif(i)}
            className="rounded-xl border border-border bg-card p-4 space-y-2.5 cursor-pointer"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">
                  {i.student.fullName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {i.student.className} • <span className="font-mono">{i.guardianPhone}</span>
                </p>
              </div>
              <StatusBadge status={i.status} />
            </div>

            <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
              {i.body}
            </p>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border text-xs text-muted-foreground">
              <span>{new Date(i.createdAt).toLocaleString()}</span>
              <div className="flex items-center gap-1.5">
                {initialData.isAdmin && i.status === "FAILED" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={retryingId === i.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleRetry(i);
                    }}
                    className="min-h-9 gap-1 text-xs"
                  >
                    {retryingId === i.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="size-3.5" />
                    )}
                    <span>Retry</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      />

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-2 pt-2">
          <p className="text-xs text-muted-foreground">
            Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalItems} items)
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="min-h-11 sm:min-h-9 gap-1"
            >
              <ChevronLeft className="size-4" />
              <span>Prev</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-11 sm:min-h-9 gap-1"
            >
              <span>Next</span>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Delivery Details Slide-Over Drawer */}
      <Sheet
        open={selectedNotif !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedNotif(null);
        }}
      >
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          {selectedNotif && (
            <>
              <SheetHeader className="border-b border-border">
                <div className="flex items-center justify-between gap-2 pr-8">
                  <SheetTitle>Delivery Details</SheetTitle>
                  <StatusBadge status={selectedNotif.status} />
                </div>
                <SheetDescription>
                  {selectedNotif.student.fullName} ({selectedNotif.student.className})
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-4 p-4 text-sm">
                <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/30 p-3 text-xs">
                  <div>
                    <p className="text-muted-foreground">Guardian Phone</p>
                    <p className="font-mono font-semibold text-foreground mt-0.5">
                      {selectedNotif.guardianPhone}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Attendance Date</p>
                    <p className="font-mono font-semibold text-foreground mt-0.5">
                      {formatDualDate(selectedNotif.attendance.date, locale)}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Provider Reference</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-mono text-foreground truncate">
                        {selectedNotif.providerRef || "—"}
                      </span>
                      {selectedNotif.providerRef && (
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(selectedNotif.providerRef!, selectedNotif.id)
                          }
                          className="text-muted-foreground hover:text-foreground"
                          aria-label="Copy provider reference"
                        >
                          {copiedRefId === selectedNotif.id ? (
                            <Check className="size-3.5 text-status-present" />
                          ) : (
                            <Copy className="size-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    SMS Message Body
                  </p>
                  <div className="rounded-xl border border-border bg-card p-3 text-xs leading-relaxed text-foreground">
                    {selectedNotif.body}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Dispatch Attempts ({selectedNotif.attempts.length})
                  </p>
                  {selectedNotif.attempts.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No dispatch attempts recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedNotif.attempts.map((attempt) => (
                        <div
                          key={attempt.id}
                          className="rounded-lg border border-border p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant={attempt.success ? "secondary" : "destructive"}>
                              {attempt.success ? "Accepted" : "Failed"}
                              {attempt.httpStatus ? ` (${attempt.httpStatus})` : ""}
                            </Badge>
                            <span className="text-muted-foreground">
                              {new Date(attempt.attemptedAt).toLocaleString()}
                            </span>
                          </div>
                          {attempt.error && (
                            <p className="text-status-absent font-medium">{attempt.error}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <SheetFooter className="border-t border-border">
                {initialData.isAdmin && selectedNotif.status === "FAILED" && (
                  <Button
                    type="button"
                    disabled={retryingId === selectedNotif.id}
                    onClick={() => void handleRetry(selectedNotif)}
                    className="min-h-11 w-full gap-2"
                  >
                    {retryingId === selectedNotif.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <RotateCcw className="size-4" />
                    )}
                    <span>Retry SMS Dispatch</span>
                  </Button>
                )}
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
