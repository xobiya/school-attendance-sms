"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { markAttendance } from "@/actions/attendance.actions";
import type { AttendanceStatus } from "@/lib/validations/attendance";
import { formatEthiopianDate } from "@/lib/ethiopian-calendar";
import { useI18n } from "@/lib/i18n/context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StudentAttendanceRow } from "@/components/attendance/student-attendance-row";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
} from "@/components/ui/table";
import { toast } from "sonner";
import {
  Calendar,
  School,
  CheckCircle2,
  XCircle,
  Clock,
  FileQuestion,
  Users,
  Search,
  CheckCheck,
  Save,
  Loader2,
  History,
  Send,
  Printer,
  Keyboard,
} from "lucide-react";

export type StudentAttendanceItem = {
  studentId: string;
  admissionNo: string;
  fullName: string;
  status: AttendanceStatus | null;
  markedById: string | null;
  recordId: string | null;
};

interface AttendanceFormProps {
  initialStudents: StudentAttendanceItem[];
  classes: Array<{ id: string; name: string }>;
  selectedClassId: string;
  selectedDate: string;
  hasExistingRecords: boolean;
  todayStr: string;
}

function buildStatusMap(students: StudentAttendanceItem[]) {
  const map: Record<string, AttendanceStatus> = {};
  for (const s of students) {
    map[s.studentId] = s.status || "PRESENT";
  }
  return map;
}

export function AttendanceForm({
  initialStudents,
  classes,
  selectedClassId,
  selectedDate,
  hasExistingRecords,
  todayStr,
}: AttendanceFormProps) {
  const router = useRouter();
  const { locale } = useI18n();

  const [initialMap, setInitialMap] = React.useState<Record<string, AttendanceStatus>>(
    () => buildStatusMap(initialStudents)
  );
  const [statuses, setStatuses] = React.useState<Record<string, AttendanceStatus>>(
    () => buildStatusMap(initialStudents)
  );

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | AttendanceStatus>("ALL");
  const [isPending, setIsPending] = React.useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
  const [pendingNavUrl, setPendingNavUrl] = React.useState<string | null>(null);
  const [activeRowIndex, setActiveRowIndex] = React.useState<number>(0);

  // Sync state if initialStudents changes from server revalidation
  const [prevInitialStudents, setPrevInitialStudents] = React.useState(initialStudents);
  if (initialStudents !== prevInitialStudents) {
    setPrevInitialStudents(initialStudents);
    const nextMap = buildStatusMap(initialStudents);
    setInitialMap(nextMap);
    setStatuses(nextMap);
  }

  // Track unsaved changes
  const isDirty = React.useMemo(() => {
    for (const s of initialStudents) {
      if ((statuses[s.studentId] || "PRESENT") !== (initialMap[s.studentId] || "PRESENT")) {
        return true;
      }
    }
    return false;
  }, [initialStudents, statuses, initialMap]);

  // Warn on browser tab close / reload if unsaved changes exist
  React.useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const summary = React.useMemo(() => {
    let present = 0;
    let absent = 0;
    let leave = 0;
    let late = 0;

    for (const s of initialStudents) {
      const st = statuses[s.studentId] || "PRESENT";
      if (st === "PRESENT") present++;
      else if (st === "ABSENT") absent++;
      else if (st === "LEAVE") leave++;
      else if (st === "LATE") late++;
    }

    const total = initialStudents.length;
    const absencePercent = total > 0 ? (absent / total) * 100 : 0;
    const attendanceRate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent, leave, late, total, absencePercent, attendanceRate };
  }, [initialStudents, statuses]);

  const filteredStudents = React.useMemo(() => {
    return initialStudents.filter((s) => {
      const st = statuses[s.studentId] || "PRESENT";
      if (statusFilter !== "ALL" && st !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.admissionNo.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [initialStudents, search, statusFilter, statuses]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setStatuses((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const handleMarkAllPresent = () => {
    const updated: Record<string, AttendanceStatus> = {};
    for (const s of initialStudents) {
      updated[s.studentId] = "PRESENT";
    }
    setStatuses(updated);
    toast.info("All students marked as Present");
  };

  const navigateWithGuard = (url: string) => {
    if (isDirty) {
      setPendingNavUrl(url);
      return;
    }
    router.push(url);
  };

  const handleClassChange = (newClassId: string) => {
    navigateWithGuard(`/attendance?classId=${newClassId}&date=${selectedDate}`);
  };

  const handleDateChange = (newDate: string) => {
    if (!newDate) return;
    navigateWithGuard(`/attendance?classId=${selectedClassId}&date=${newDate}`);
  };

  const handleSaveClick = () => {
    if (initialStudents.length === 0) {
      toast.error("No active students to mark in this class");
      return;
    }
    if (summary.absencePercent >= 30) {
      setIsConfirmOpen(true);
      return;
    }
    void executeSave();
  };

  const executeSave = async () => {
    setIsConfirmOpen(false);
    setIsPending(true);

    try {
      const entries = initialStudents.map((s) => ({
        studentId: s.studentId,
        status: statuses[s.studentId] || "PRESENT",
      }));

      const res = await markAttendance({
        classId: selectedClassId,
        date: selectedDate,
        entries,
      });

      if (!res.ok) {
        toast.error(res.error || "Failed to save attendance");
        return;
      }

      setInitialMap({ ...statuses });
      const savedCount = res.data?.saved ?? entries.length;
      toast.success(
        hasExistingRecords
          ? `Updated ${savedCount} attendance records`
          : `Saved ${savedCount} attendance records for ${selectedDate}`
      );

      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred";
      toast.error(msg);
    } finally {
      setIsPending(false);
    }
  };

  // Keyboard shortcuts: P = Present, A = Absent, L = Late, E = Leave, ↑/↓, Ctrl+S
  const handleSaveRef = React.useRef(handleSaveClick);
  React.useEffect(() => {
    handleSaveRef.current = handleSaveClick;
  });

  const filteredStudentsRef = React.useRef(filteredStudents);
  React.useEffect(() => {
    filteredStudentsRef.current = filteredStudents;
  });

  const activeRowIndexRef = React.useRef(activeRowIndex);
  React.useEffect(() => {
    activeRowIndexRef.current = activeRowIndex;
  });

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "Enter")) {
        e.preventDefault();
        handleSaveRef.current();
        return;
      }

      if (isInput) return;

      const currentList = filteredStudentsRef.current;
      const curIdx = activeRowIndexRef.current;

      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        setActiveRowIndex((i) => Math.min(currentList.length - 1, i + 1));
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        setActiveRowIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        const student = currentList[curIdx];
        if (student) {
          handleStatusChange(student.studentId, "PRESENT");
          setActiveRowIndex((i) => Math.min(currentList.length - 1, i + 1));
        }
      } else if (e.key === "a" || e.key === "A") {
        e.preventDefault();
        const student = currentList[curIdx];
        if (student) {
          handleStatusChange(student.studentId, "ABSENT");
          setActiveRowIndex((i) => Math.min(currentList.length - 1, i + 1));
        }
      } else if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        const student = currentList[curIdx];
        if (student) {
          handleStatusChange(student.studentId, "LATE");
          setActiveRowIndex((i) => Math.min(currentList.length - 1, i + 1));
        }
      } else if (e.key === "e" || e.key === "E") {
        e.preventDefault();
        const student = currentList[curIdx];
        if (student) {
          handleStatusChange(student.studentId, "LEAVE");
          setActiveRowIndex((i) => Math.min(currentList.length - 1, i + 1));
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const selectedClassName =
    classes.find((c) => c.id === selectedClassId)?.name || selectedClassId;

  return (
    <div className="space-y-5 pb-28 md:pb-24">
      <PageHeader
        title="Take Attendance"
        description="Tap a student's status below. Absent students trigger automatic guardian SMS alerts on save."
        badge={
          <div className="flex items-center gap-1.5">
            {hasExistingRecords ? (
              <Badge variant="outline" className="gap-1 text-xs">
                <History className="size-3" />
                Recorded
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-xs">
                New Session
              </Badge>
            )}
            {isDirty && (
              <Badge className="bg-status-leave-bg text-status-leave border border-status-leave-border text-xs">
                Unsaved changes
              </Badge>
            )}
          </div>
        }
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => window.print()}
              className="min-h-11 sm:min-h-9 gap-1.5 text-xs no-print"
              title="Print official classroom attendance sheet (Ctrl+P)"
            >
              <Printer className="size-4" />
              <span className="hidden sm:inline">Print Sheet</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleMarkAllPresent}
              disabled={isPending || initialStudents.length === 0}
              className="min-h-11 sm:min-h-9 gap-1.5 text-xs border-status-present-border text-status-present hover:bg-status-present-bg no-print"
            >
              <CheckCheck className="size-4" />
              <span>Mark All Present</span>
            </Button>
          </>
        }
      />

      {/* Class & Date Picker */}
      <div className="rounded-xl border border-border bg-card p-3.5 sm:p-4 no-print">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-end lg:gap-4">
          <div className="space-y-1.5 lg:w-64">
            <label
              htmlFor="attendance-class-select"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"
            >
              <School className="size-3.5" />
              Class
            </label>
            <select
              id="attendance-class-select"
              value={selectedClassId}
              onChange={(e) => handleClassChange(e.target.value)}
              className="w-full min-h-11 sm:min-h-9 rounded-lg border border-input bg-background px-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 lg:w-52">
            <label
              htmlFor="attendance-date-input"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5"
            >
              <Calendar className="size-3.5" />
              Date
            </label>
            <Input
              id="attendance-date-input"
              type="date"
              value={selectedDate}
              max={todayStr}
              onChange={(e) => handleDateChange(e.target.value)}
              className="min-h-11 sm:min-h-9 text-sm"
            />
            <p className="text-[11px] text-muted-foreground font-medium">
              {formatEthiopianDate(selectedDate, locale)}
            </p>
          </div>

          <div className="sm:col-span-2 lg:flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search student name or admission no..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 min-h-11 sm:min-h-9 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Status Filter Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 no-print">
        <StatCard
          label="Present"
          value={summary.present}
          helper={`${summary.attendanceRate}% of roster`}
          icon={<CheckCircle2 className="size-4" />}
          tone="present"
          active={statusFilter === "PRESENT"}
          onClick={() => setStatusFilter(statusFilter === "PRESENT" ? "ALL" : "PRESENT")}
        />
        <StatCard
          label="Absent"
          value={summary.absent}
          helper="Triggers SMS"
          icon={<XCircle className="size-4" />}
          tone="absent"
          active={statusFilter === "ABSENT"}
          onClick={() => setStatusFilter(statusFilter === "ABSENT" ? "ALL" : "ABSENT")}
        />
        <StatCard
          label="Late"
          value={summary.late}
          helper="Arrived late"
          icon={<Clock className="size-4" />}
          tone="late"
          active={statusFilter === "LATE"}
          onClick={() => setStatusFilter(statusFilter === "LATE" ? "ALL" : "LATE")}
        />
        <StatCard
          label="Leave"
          value={summary.leave}
          helper="Excused"
          icon={<FileQuestion className="size-4" />}
          tone="leave"
          active={statusFilter === "LEAVE"}
          onClick={() => setStatusFilter(statusFilter === "LEAVE" ? "ALL" : "LEAVE")}
        />
      </div>

      {/* SMS Dispatch Notice */}
      {summary.absent > 0 && (
        <div className="rounded-xl border border-status-info-border bg-status-info-bg p-3.5 flex items-center justify-between gap-3 text-xs text-status-info no-print">
          <div className="flex items-center gap-2.5">
            <Send className="size-4 shrink-0" />
            <span>
              Saving will notify guardians of{" "}
              <strong>
                {summary.absent} absent student{summary.absent > 1 ? "s" : ""}
              </strong>{" "}
              via SMS.
            </span>
          </div>
          {statusFilter !== "ALL" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setStatusFilter("ALL")}
              className="h-7 px-2 text-xs"
            >
              Show All
            </Button>
          )}
        </div>
      )}

      {/* Desktop Keyboard Shortcuts Hint */}
      <div className="hidden md:flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-muted/60 border border-border text-xs text-muted-foreground no-print">
        <div className="flex items-center gap-2">
          <Keyboard className="size-3.5 text-primary shrink-0" />
          <span className="font-semibold text-foreground">Shortcuts:</span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-card font-mono text-[10px] font-bold">P</kbd> Present
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-card font-mono text-[10px] font-bold">A</kbd> Absent
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-card font-mono text-[10px] font-bold">L</kbd> Late
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-card font-mono text-[10px] font-bold">E</kbd> Leave
          </span>
        </div>
        <span>
          <kbd className="px-1.5 py-0.5 rounded border border-border bg-card font-mono text-[10px] font-bold">↑/↓</kbd> Move •{" "}
          <kbd className="px-1.5 py-0.5 rounded border border-border bg-card font-mono text-[10px] font-bold">Ctrl+S</kbd> Save
        </span>
      </div>

      {/* Printable Institutional Header */}
      <div className="print-only mb-6">
        <div className="text-center border-b border-border pb-4 mb-3">
          <h1 className="text-xl font-bold uppercase tracking-wider">
            School Attendance Management — Official Roster
          </h1>
          <p className="text-xs mt-1">
            Class: <strong>{selectedClassName}</strong> | Date: <strong>{selectedDate}</strong> | Total Enrolled:{" "}
            <strong>{initialStudents.length} Students</strong>
          </p>
        </div>
      </div>

      {/* Student Roster: Mobile Cards (< md) + Desktop Table (>= md) */}
      {filteredStudents.length === 0 ? (
        <EmptyState
          icon={<Users className="size-5" />}
          title="No students match your filter"
          description="Try clearing the search query or status filter."
          action={
            (search || statusFilter !== "ALL") && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("ALL");
                }}
                className="min-h-11 sm:min-h-9"
              >
                Reset Filters
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Mobile Card List */}
          <div className="space-y-2.5 md:hidden no-print">
            {filteredStudents.map((student, idx) => (
              <StudentAttendanceRow
                key={student.studentId}
                variant="mobile"
                student={student}
                status={statuses[student.studentId] || "PRESENT"}
                isActiveRow={idx === activeRowIndex}
                onSelectRow={() => setActiveRowIndex(idx)}
                onStatusChange={(next) => handleStatusChange(student.studentId, next)}
              />
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <tr className="border-b border-border bg-muted/50 text-xs font-semibold text-muted-foreground">
                  <TableHead className="w-28 py-3 px-4">Adm No</TableHead>
                  <TableHead className="py-3 px-4">Student Name</TableHead>
                  <TableHead className="py-3 px-4 text-right">Attendance Status</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((student, idx) => (
                  <StudentAttendanceRow
                    key={student.studentId}
                    variant="desktop"
                    student={student}
                    status={statuses[student.studentId] || "PRESENT"}
                    isActiveRow={idx === activeRowIndex}
                    onSelectRow={() => setActiveRowIndex(idx)}
                    onStatusChange={(next) => handleStatusChange(student.studentId, next)}
                  />
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {/* Printable Signature Block */}
      <div className="print-only mt-8 pt-6 border-t border-border">
        <div className="grid grid-cols-2 gap-8 text-sm">
          <div>
            <p className="font-semibold">Homeroom Teacher Signature:</p>
            <div className="mt-8 border-b border-foreground/40 w-56" />
            <p className="text-xs text-muted-foreground mt-1">Date: ____________________</p>
          </div>
          <div>
            <p className="font-semibold">Administrator / Principal Signature:</p>
            <div className="mt-8 border-b border-foreground/40 w-56" />
            <p className="text-xs text-muted-foreground mt-1">Date: ____________________</p>
          </div>
        </div>
      </div>

      {/* Sticky Save Bar (positioned above mobile bottom tab bar) */}
      <div className="fixed bottom-18 md:bottom-4 left-0 right-0 z-30 px-3 sm:px-6 max-w-4xl mx-auto pointer-events-none no-print">
        <div className="pointer-events-auto p-3 rounded-xl bg-card/95 backdrop-blur-md border border-border shadow-lg flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-medium text-muted-foreground mr-1">Summary:</span>
            <span className="px-2 py-0.5 rounded-md bg-status-present-bg text-status-present font-semibold border border-status-present-border">
              {summary.present} P
            </span>
            <span className="px-2 py-0.5 rounded-md bg-status-absent-bg text-status-absent font-semibold border border-status-absent-border">
              {summary.absent} A
            </span>
            <span className="px-2 py-0.5 rounded-md bg-status-late-bg text-status-late font-semibold border border-status-late-border">
              {summary.late} L
            </span>
            <span className="px-2 py-0.5 rounded-md bg-status-leave-bg text-status-leave font-semibold border border-status-leave-border">
              {summary.leave} E
            </span>
          </div>

          <Button
            type="button"
            onClick={handleSaveClick}
            disabled={isPending || initialStudents.length === 0}
            className="w-full sm:w-auto min-h-11 sm:min-h-9 px-5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm gap-2"
          >
            {isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="size-4" />
                <span>{hasExistingRecords ? "Update Attendance" : "Save Attendance"}</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* High Absence Confirmation Dialog (> 30%) */}
      <ConfirmDialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        variant="destructive"
        title="High Absence Rate Detected"
        description={`You are about to mark ${summary.absent} out of ${summary.total} students (${Math.round(summary.absencePercent)}%) as Absent for ${selectedDate}. Submitting will send SMS alerts to all ${summary.absent} guardians.`}
        confirmLabel="Confirm & Send SMS"
        cancelLabel="Review Roster"
        loading={isPending}
        onConfirm={executeSave}
      />

      {/* Unsaved Changes Warning Dialog */}
      <ConfirmDialog
        open={pendingNavUrl !== null}
        onOpenChange={(open) => {
          if (!open) setPendingNavUrl(null);
        }}
        variant="destructive"
        title="Discard unsaved attendance?"
        description="You have unsaved attendance changes for this class. Switching classes or dates now will discard them."
        confirmLabel="Discard & Switch"
        cancelLabel="Stay Here"
        onConfirm={() => {
          if (pendingNavUrl) {
            const url = pendingNavUrl;
            setPendingNavUrl(null);
            router.push(url);
          }
        }}
      />
    </div>
  );
}
