"use client";

import * as React from "react";
import { ShieldCheck, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import type { AuditLogItem } from "@/actions/audit.actions";

export function AuditLogsView({ logs }: { logs: AuditLogItem[] }) {
  const [search, setSearch] = React.useState("");

  const filtered = React.useMemo(() => {
    if (!search.trim()) return logs;
    const q = search.toLowerCase().trim();
    return logs.filter(
      (l) =>
        l.userName.toLowerCase().includes(q) ||
        (l.userEmail?.toLowerCase().includes(q) ?? false) ||
        l.action.toLowerCase().includes(q) ||
        l.entity.toLowerCase().includes(q) ||
        l.entityId.toLowerCase().includes(q)
    );
  }, [logs, search]);

  const columns: DataTableColumn<AuditLogItem>[] = [
    {
      key: "createdAt",
      header: "Timestamp",
      sortable: true,
      sortValue: (l) => l.createdAt,
      cell: (l) => (
        <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">
          {new Date(l.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      key: "actor",
      header: "Actor",
      sortable: true,
      sortValue: (l) => l.userName,
      cell: (l) => (
        <div className="space-y-0.5">
          <p className="font-medium text-foreground text-sm">{l.userName}</p>
          {l.userEmail && <p className="text-xs text-muted-foreground">{l.userEmail}</p>}
        </div>
      ),
    },
    {
      key: "action",
      header: "Action",
      sortable: true,
      sortValue: (l) => l.action,
      cell: (l) => (
        <Badge variant="outline" className="text-[11px] font-mono">
          {l.action}
        </Badge>
      ),
    },
    {
      key: "entity",
      header: "Entity",
      sortable: true,
      sortValue: (l) => l.entity,
      cell: (l) => (
        <div className="text-xs">
          <span className="font-medium text-foreground">{l.entity}</span>
          <span className="block font-mono text-[11px] text-muted-foreground">{l.entityId}</span>
        </div>
      ),
    },
    {
      key: "metadata",
      header: "Metadata",
      cell: (l) => (
        <span className="font-mono text-[11px] text-muted-foreground max-w-xs truncate block">
          {JSON.stringify(l.metadata)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        title="Audit Logs"
        description="Immutable trail of attendance edits, user changes, and manual SMS retries."
        badge={
          <Badge variant="outline" className="gap-1 text-xs">
            <ShieldCheck className="size-3" />
            {logs.length} events
          </Badge>
        }
      />

      <div className="rounded-xl border border-border bg-card p-3.5">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actor, action, or entity..."
            className="pl-9 min-h-11 sm:min-h-9 text-sm"
          />
        </div>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowKey={(l) => l.id}
        initialSortKey="createdAt"
        initialSortDir="desc"
        emptyState={
          <EmptyState
            icon={<ShieldCheck className="size-5" />}
            title="No audit events found"
            description="Administrative and attendance actions will appear here."
          />
        }
        renderMobileCard={(l) => (
          <div className="rounded-xl border border-border bg-card p-4 space-y-2 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-foreground truncate">{l.userName}</p>
                <p className="text-muted-foreground font-mono mt-0.5">
                  {new Date(l.createdAt).toLocaleString()}
                </p>
              </div>
              <Badge variant="outline" className="font-mono text-[10px] shrink-0">
                {l.action}
              </Badge>
            </div>
            <div className="pt-2 border-t border-border flex items-center justify-between gap-2 text-muted-foreground">
              <span>{l.entity}</span>
              <span className="font-mono truncate max-w-[160px]">{l.entityId}</span>
            </div>
          </div>
        )}
      />
    </div>
  );
}
