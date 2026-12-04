import * as React from "react";
import {
  CheckCircle2,
  XCircle,
  Clock,
  FileQuestion,
  Send,
  CheckCheck,
  AlertCircle,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type UnifiedStatus =
  | "PRESENT"
  | "ABSENT"
  | "LATE"
  | "LEAVE"
  | "QUEUED"
  | "PENDING"
  | "ACCEPTED"
  | "SENT"
  | "DELIVERED"
  | "FAILED"
  | "NEEDS_REVIEW"
  | "RETRYING";

const STATUS_CONFIG: Record<
  UnifiedStatus,
  {
    label: string;
    classes: string;
    Icon: React.ComponentType<{ className?: string }>;
    spin?: boolean;
  }
> = {
  PRESENT: {
    label: "Present",
    classes:
      "bg-status-present-bg text-status-present border-status-present-border",
    Icon: CheckCircle2,
  },
  ABSENT: {
    label: "Absent",
    classes:
      "bg-status-absent-bg text-status-absent border-status-absent-border",
    Icon: XCircle,
  },
  LATE: {
    label: "Late",
    classes: "bg-status-late-bg text-status-late border-status-late-border",
    Icon: Clock,
  },
  LEAVE: {
    label: "Leave",
    classes: "bg-status-leave-bg text-status-leave border-status-leave-border",
    Icon: FileQuestion,
  },
  QUEUED: {
    label: "Queued",
    classes: "bg-muted text-muted-foreground border-border",
    Icon: Clock,
  },
  PENDING: {
    label: "Queued",
    classes: "bg-muted text-muted-foreground border-border",
    Icon: Clock,
  },
  ACCEPTED: {
    label: "Sent",
    classes: "bg-status-info-bg text-status-info border-status-info-border",
    Icon: Send,
  },
  SENT: {
    label: "Sent",
    classes: "bg-status-info-bg text-status-info border-status-info-border",
    Icon: Send,
  },
  DELIVERED: {
    label: "Delivered",
    classes:
      "bg-status-present-bg text-status-present border-status-present-border",
    Icon: CheckCheck,
  },
  FAILED: {
    label: "Failed",
    classes:
      "bg-status-absent-bg text-status-absent border-status-absent-border",
    Icon: AlertCircle,
  },
  NEEDS_REVIEW: {
    label: "Needs Review",
    classes: "bg-status-leave-bg text-status-leave border-status-leave-border",
    Icon: AlertTriangle,
  },
  RETRYING: {
    label: "Retrying",
    classes: "bg-status-info-bg text-status-info border-status-info-border",
    Icon: Loader2,
    spin: true,
  },
};

interface StatusBadgeProps {
  status: string;
  labelOverride?: string;
  className?: string;
}

/**
 * Accessible status badge that always pairs semantic color with an icon and text label.
 */
export function StatusBadge({
  status,
  labelOverride,
  className,
}: StatusBadgeProps) {
  const key = status.toUpperCase() as UnifiedStatus;
  const config = STATUS_CONFIG[key] ?? {
    label: status,
    classes: "bg-muted text-muted-foreground border-border",
    Icon: Clock,
  };
  const { Icon, classes, label, spin } = config;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        classes,
        className
      )}
    >
      <Icon className={cn("size-3.5 shrink-0", spin && "animate-spin")} />
      <span>{labelOverride ?? label}</span>
    </span>
  );
}
