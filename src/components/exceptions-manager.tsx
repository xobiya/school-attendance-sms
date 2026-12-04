"use client";

import * as React from "react";
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  History,
  Search,
  FileText,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDualDate } from "@/lib/ethiopian-calendar";
import { useI18n } from "@/lib/i18n/context";
import type { AttendanceExceptionItem } from "@/lib/services/exceptions.service";

interface ExceptionsManagerProps {
  initialExceptions: AttendanceExceptionItem[];
  lateCount: number;
  leaveCount: number;
  unexplainedCount: number;
  correctionsCount: number;
}

export function ExceptionsManager({
  initialExceptions,
  lateCount,
  leaveCount,
  unexplainedCount,
  correctionsCount,
}: ExceptionsManagerProps) {
  const { locale } = useI18n();
  const [filterType, setFilterType] = React.useState<string>("ALL");
  const [search, setSearch] = React.useState("");

  const filtered = React.useMemo(() => {
    return initialExceptions.filter((item) => {
      if (filterType !== "ALL" && item.type !== filterType) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.admissionNo.toLowerCase().includes(q) ||
        item.className.toLowerCase().includes(q)
      );
    });
  }, [initialExceptions, filterType, search]);

  const columns: DataTableColumn<AttendanceExceptionItem>[] = [
    {
      key: "student",
      header: "Student",
      sortable: true,
      sortValue: (i) => i.studentName,
      cell: (i) => (
        <div className="space-y-0.5">
          <p className="font-medium text-foreground text-sm">{i.studentName}</p>
          <p className="text-xs text-muted-foreground">
            {i.className} • <span className="font-mono">{i.admissionNo}</span>
          </p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      sortable: true,
      sortValue: (i) => i.type,
      cell: (i) => <StatusBadge status={i.type} />,
    },
    {
      key: "date",
      header: "Date",
      sortable: true,
      sortValue: (i) => i.date,
      cell: (i) => (
        <span className="text-xs text-muted-foreground">
          {formatDualDate(i.date, locale)}
        </span>
      ),
    },
    {
      key: "reason",
      header: "Notes / Reason",
      cell: (i) => (
        <span className="text-xs text-muted-foreground">
          {i.reason || "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        title={locale === "am" ? "የአቴንዳንስ ልዩነቶችና እርማቶች" : "Attendance Exceptions"}
        description={
          locale === "am"
            ? "የዘገዩ ተማሪዎች፣ በፈቃድ የቀሩና የተመዘገቡ የአቴንዳንስ እርማቶች።"
            : "Late arrivals, excused leave requests, and post-submission attendance corrections."
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Late Arrivals"
          value={lateCount}
          icon={<Clock className="size-4" />}
          tone="late"
          active={filterType === "LATE"}
          onClick={() => setFilterType(filterType === "LATE" ? "ALL" : "LATE")}
        />
        <StatCard
          label="Excused Leaves"
          value={leaveCount}
          icon={<FileText className="size-4" />}
          tone="leave"
          active={filterType === "LEAVE"}
          onClick={() => setFilterType(filterType === "LEAVE" ? "ALL" : "LEAVE")}
        />
        <StatCard
          label="Unexplained"
          value={unexplainedCount}
          icon={<AlertTriangle className="size-4" />}
          tone="absent"
        />
        <StatCard
          label="Corrections"
          value={correctionsCount}
          icon={<History className="size-4" />}
          tone="info"
        />
      </div>

      <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, admission no, or class..."
            className="pl-9 min-h-11 sm:min-h-9 text-sm"
          />
        </div>

        <select
          aria-label="Filter exception type"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="min-h-11 sm:min-h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">All Types</option>
          <option value="LATE">Late Arrivals</option>
          <option value="LEAVE">Excused Leaves</option>
        </select>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowKey={(i) => i.id}
        initialSortKey="date"
        initialSortDir="desc"
        emptyState={
          <EmptyState
            icon={<CheckCircle2 className="size-5 text-status-present" />}
            title="No exceptions found"
            description="No late arrivals or excused leaves match your current filter."
          />
        }
        renderMobileCard={(i) => (
          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{i.studentName}</p>
                <p className="text-xs text-muted-foreground">
                  {i.className} • {formatDualDate(i.date, locale)}
                </p>
              </div>
              <StatusBadge status={i.type} />
            </div>
            {i.reason && (
              <p className="text-xs text-muted-foreground pt-1 border-t border-border">
                {i.reason}
              </p>
            )}
          </div>
        )}
      />
    </div>
  );
}
