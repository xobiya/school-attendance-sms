"use client";

import * as React from "react";
import { CheckCircle2, XCircle, Clock, FileQuestion, Send } from "lucide-react";
import type { AttendanceStatus } from "@/lib/validations/attendance";
import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type StudentAttendanceRowItem = {
  studentId: string;
  admissionNo: string;
  fullName: string;
};

interface StudentAttendanceRowProps {
  student: StudentAttendanceRowItem;
  status: AttendanceStatus;
  isActiveRow: boolean;
  onSelectRow: () => void;
  onStatusChange: (status: AttendanceStatus) => void;
  variant: "mobile" | "desktop";
}

const STATUS_OPTIONS: Array<{
  value: AttendanceStatus;
  short: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}> = [
  {
    value: "PRESENT",
    short: "P",
    label: "Present",
    Icon: CheckCircle2,
    activeClass: "bg-status-present text-white border-status-present shadow-2xs",
  },
  {
    value: "ABSENT",
    short: "A",
    label: "Absent",
    Icon: XCircle,
    activeClass: "bg-status-absent text-white border-status-absent shadow-2xs",
  },
  {
    value: "LATE",
    short: "L",
    label: "Late",
    Icon: Clock,
    activeClass: "bg-status-late text-white border-status-late shadow-2xs",
  },
  {
    value: "LEAVE",
    short: "E",
    label: "Leave",
    Icon: FileQuestion,
    activeClass: "bg-status-leave text-white border-status-leave shadow-2xs",
  },
];

/**
 * Single student attendance row/card with >= 44x44px touch targets
 * and icon + text status buttons (P, A, L, E).
 */
export function StudentAttendanceRow({
  student,
  status,
  isActiveRow,
  onSelectRow,
  onStatusChange,
  variant,
}: StudentAttendanceRowProps) {
  const isAbsent = status === "ABSENT";

  if (variant === "mobile") {
    return (
      <div
        onClick={onSelectRow}
        className={cn(
          "rounded-xl border p-3.5 transition-colors space-y-3",
          isAbsent
            ? "border-status-absent-border bg-status-absent-bg/50"
            : "border-border bg-card"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground leading-snug truncate">
              {student.fullName}
            </p>
            <p className="text-xs font-mono text-muted-foreground mt-0.5">
              {student.admissionNo}
            </p>
          </div>
          {isAbsent && (
            <span className="inline-flex items-center gap-1 rounded-full border border-status-absent-border bg-status-absent-bg px-2 py-0.5 text-[11px] font-medium text-status-absent shrink-0">
              <Send className="size-3" />
              SMS Alert
            </span>
          )}
        </div>

        <div
          role="group"
          aria-label={`Attendance status for ${student.fullName}`}
          className="grid grid-cols-4 gap-1.5"
        >
          {STATUS_OPTIONS.map((opt) => {
            const Icon = opt.Icon;
            const selected = status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectRow();
                  onStatusChange(opt.value);
                }}
                className={cn(
                  "min-h-11 flex flex-col items-center justify-center gap-0.5 rounded-lg border px-1 py-1.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? opt.activeClass
                    : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <TableRow
      onClick={onSelectRow}
      className={cn(
        "cursor-pointer transition-colors",
        isActiveRow && "ring-2 ring-inset ring-primary/60 bg-primary/5",
        !isActiveRow && isAbsent && "bg-status-absent-bg/40",
        !isActiveRow && !isAbsent && "hover:bg-muted/40"
      )}
    >
      <TableCell className="py-2.5 px-4">
        <div className="flex items-center gap-2">
          {isActiveRow && (
            <span className="size-2 rounded-full bg-primary shrink-0" aria-hidden="true" />
          )}
          <span className="font-mono text-xs font-medium text-muted-foreground">
            {student.admissionNo}
          </span>
        </div>
      </TableCell>

      <TableCell className="py-2.5 px-4">
        <div className="flex items-center gap-2.5">
          <span className="font-medium text-foreground text-sm">
            {student.fullName}
          </span>
          {isAbsent && (
            <span className="inline-flex items-center gap-1 rounded-full border border-status-absent-border bg-status-absent-bg px-2 py-0.5 text-[11px] font-medium text-status-absent">
              <Send className="size-2.5" />
              SMS active
            </span>
          )}
        </div>
      </TableCell>

      <TableCell className="text-right py-2 px-4">
        <div className="print-only text-center font-bold text-xs uppercase tracking-wide">
          {status === "PRESENT" && "✓ Present"}
          {status === "ABSENT" && "✗ ABSENT"}
          {status === "LATE" && "⏱ Late"}
          {status === "LEAVE" && "○ Excused"}
        </div>

        <div
          role="group"
          aria-label={`Attendance status for ${student.fullName}`}
          className="inline-flex items-center gap-1 rounded-lg bg-muted/60 p-1 border border-border no-print"
        >
          {STATUS_OPTIONS.map((opt) => {
            const Icon = opt.Icon;
            const selected = status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectRow();
                  onStatusChange(opt.value);
                }}
                title={`${opt.label} (${opt.short})`}
                className={cn(
                  "min-h-9 px-2.5 py-1.5 inline-flex items-center gap-1.5 rounded-md border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? opt.activeClass
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-background/60"
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </TableCell>
    </TableRow>
  );
}
