import * as React from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export type StatCardTone =
  | "neutral"
  | "present"
  | "absent"
  | "late"
  | "leave"
  | "info";

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon?: React.ReactNode;
  tone?: StatCardTone;
  active?: boolean;
  onClick?: () => void;
  loading?: boolean;
  className?: string;
}

const toneClasses: Record<StatCardTone, { active: string; icon: string }> = {
  neutral: {
    active: "border-primary bg-primary/5 ring-1 ring-primary",
    icon: "text-muted-foreground",
  },
  present: {
    active: "border-status-present bg-status-present-bg ring-1 ring-status-present",
    icon: "text-status-present",
  },
  absent: {
    active: "border-status-absent bg-status-absent-bg ring-1 ring-status-absent",
    icon: "text-status-absent",
  },
  late: {
    active: "border-status-late bg-status-late-bg ring-1 ring-status-late",
    icon: "text-status-late",
  },
  leave: {
    active: "border-status-leave bg-status-leave-bg ring-1 ring-status-leave",
    icon: "text-status-leave",
  },
  info: {
    active: "border-status-info bg-status-info-bg ring-1 ring-status-info",
    icon: "text-status-info",
  },
};

/**
 * KPI metric card supporting both static display and interactive filter mode.
 */
export function StatCard({
  label,
  value,
  helper,
  icon,
  tone = "neutral",
  active = false,
  onClick,
  loading = false,
  className,
}: StatCardProps) {
  if (loading) {
    return (
      <div
        className={cn(
          "rounded-xl border border-border bg-card p-4 space-y-2",
          className
        )}
      >
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-7 w-16" />
        <Skeleton className="h-3 w-28" />
      </div>
    );
  }

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground truncate">
          {label}
        </span>
        {icon && <span className={cn("shrink-0", toneClasses[tone].icon)}>{icon}</span>}
      </div>
      <div className="mt-1.5 text-2xl font-bold tracking-tight text-foreground tabular-nums">
        {value}
      </div>
      {helper && (
        <p className="mt-1 text-xs text-muted-foreground truncate">{helper}</p>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cn(
          "min-h-11 w-full rounded-xl border bg-card p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          active
            ? toneClasses[tone].active
            : "border-border hover:border-foreground/25 hover:bg-muted/40",
          className
        )}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-4 shadow-2xs",
        className
      )}
    >
      {content}
    </div>
  );
}
