"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Users,
  RotateCcw,
  Download,
  Printer,
  XCircle,
  Clock,
  FileQuestion,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";
import { formatDualDate, formatEthiopianDate } from "@/lib/ethiopian-calendar";
import { useI18n } from "@/lib/i18n/context";
import type { TwoWeekOverviewResult } from "@/lib/services/attendance.service";

type Props = {
  data: TwoWeekOverviewResult;
  selectedClassId: string;
};

export function TwoWeekGrid({ data, selectedClassId }: Props) {
  const router = useRouter();
  const { locale } = useI18n();

  function handleClassChange(newClassId: string) {
    const params = new URLSearchParams();
    params.set("classId", newClassId);
    if (data.startDate) params.set("startDate", data.startDate);
    router.push(`/attendance/overview?${params.toString()}`);
  }

  function handleDateNav(targetStartDate: string) {
    const params = new URLSearchParams();
    params.set("classId", selectedClassId);
    params.set("startDate", targetStartDate);
    router.push(`/attendance/overview?${params.toString()}`);
  }

  function formatDateRange(start: string, end: string) {
    if (!start || !end) return "";
    const s = new Date(start + "T00:00:00Z");
    const e = new Date(end + "T00:00:00Z");
    const sStr = s.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    const eStr = e.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
    return `${sStr} – ${eStr}`;
  }

  const highAbsenceStudents = data.students.filter((s) => s.isHighAbsence);

  function exportToCSV() {
    if (data.students.length === 0) {
      toast.error("No student data available to export");
      return;
    }

    const header = [
      "Admission No",
      "Student Name",
      "Total Absences",
      "Total Leaves",
      ...data.days.map((d) => d.date),
    ];
    const rows = data.students.map((s) => [
      s.admissionNo,
      `"${s.fullName.replace(/"/g, '""')}"`,
      s.totalAbsent,
      s.totalLeave,
      ...data.days.map((d) => s.records[d.date] || (d.isWeekend ? "WEEKEND" : "UNMARKED")),
    ]);

    const csvContent = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Attendance_${data.classInfo?.name || "Class"}_${data.startDate}_to_${data.endDate}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("CSV export downloaded");
  }

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        title="Two-Week Attendance"
        description="14-day attendance heatmap. Click any date or cell to edit that day's roster."
        actions={
          <>
            <Button
              variant="outline"
              onClick={exportToCSV}
              className="min-h-11 sm:min-h-9 gap-1.5 text-xs no-print"
            >
              <Download className="size-4" />
              <span>Export CSV</span>
            </Button>

            <Button
              variant="outline"
              onClick={() => window.print()}
              className="min-h-11 sm:min-h-9 gap-1.5 text-xs no-print"
            >
              <Printer className="size-4" />
              <span className="hidden sm:inline">Print Grid</span>
            </Button>

            <Link href={`/attendance?classId=${selectedClassId}`}>
              <Button className="min-h-11 sm:min-h-9 gap-1.5 text-xs no-print">
                <CalendarCheck className="size-4" />
                <span>Take Attendance</span>
              </Button>
            </Link>
          </>
        }
      />

      {/* Class & Date Range Controls */}
      <div className="p-3.5 rounded-xl border border-border bg-card flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2.5">
          <label
            htmlFor="grid-class-select"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground shrink-0"
          >
            Class
          </label>
          <select
            id="grid-class-select"
            value={selectedClassId}
            onChange={(e) => handleClassChange(e.target.value)}
            className="min-h-11 sm:min-h-9 min-w-52 flex-1 sm:flex-initial rounded-lg border border-input bg-background px-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {data.accessibleClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            variant="outline"
            onClick={() => handleDateNav(data.prevStartDate)}
            className="min-h-11 sm:min-h-9 px-3 text-xs font-medium gap-1"
            title="Previous 2 weeks"
          >
            <ChevronLeft className="size-4" />
            <span>Prev 2W</span>
          </Button>

          <span className="px-3 py-1.5 rounded-lg bg-muted text-foreground font-medium text-xs border border-border">
            {formatDateRange(data.startDate, data.endDate)}
            {data.startDate && data.endDate && (
              <span className="text-muted-foreground ml-1.5 hidden sm:inline">
                ({formatEthiopianDate(data.startDate, locale)} – {formatEthiopianDate(data.endDate, locale)})
              </span>
            )}
          </span>

          <Button
            variant="outline"
            onClick={() => handleDateNav(data.nextStartDate)}
            className="min-h-11 sm:min-h-9 px-3 text-xs font-medium gap-1"
            title="Next 2 weeks"
          >
            <span>Next 2W</span>
            <ChevronRight className="size-4" />
          </Button>

          {data.startDate !== data.currentStartDate && (
            <Button
              variant="ghost"
              onClick={() => handleDateNav(data.currentStartDate)}
              className="min-h-11 sm:min-h-9 px-2.5 text-xs text-primary gap-1 font-medium"
            >
              <RotateCcw className="size-3.5" />
              <span>Current</span>
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Enrolled"
          value={data.totals.totalStudents}
          helper={data.classInfo?.name}
          icon={<Users className="size-4" />}
        />
        <StatCard
          label="Attendance Rate"
          value={data.totals.overallAttendanceRate !== null ? `${data.totals.overallAttendanceRate}%` : "—"}
          helper={`${data.totals.totalPresent} presence marks`}
          icon={<CheckCircle2 className="size-4" />}
          tone="present"
        />
        <StatCard
          label="Total Absences"
          value={data.totals.totalAbsent}
          helper="14-day window"
          icon={<XCircle className="size-4" />}
          tone="absent"
        />
        <StatCard
          label="Chronic Absence"
          value={highAbsenceStudents.length}
          helper="3+ absences"
          icon={<AlertTriangle className="size-4" />}
          tone={highAbsenceStudents.length > 0 ? "leave" : "neutral"}
        />
      </div>

      {/* Chronic Absence Alert */}
      {highAbsenceStudents.length > 0 && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-status-absent-border bg-status-absent-bg flex items-start gap-2.5 text-xs text-status-absent"
        >
          <AlertTriangle className="size-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-semibold">Chronic Absence Warning</span>
            <p className="opacity-90 leading-relaxed">
              <strong>{highAbsenceStudents.length} student(s)</strong> (
              {highAbsenceStudents.map((s) => s.fullName).join(", ")}) reached 3 or more absences in this window.
            </p>
          </div>
        </div>
      )}

      {/* Legend (Unified P, A, L, E with icons) */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground bg-card p-3 rounded-xl border border-border">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-foreground">Legend:</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-5 rounded flex items-center justify-center font-bold text-[10px] bg-status-present-bg text-status-present border border-status-present-border">
              P
            </span>
            <CheckCircle2 className="size-3.5 text-status-present" />
            <span>Present</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-5 rounded flex items-center justify-center font-bold text-[10px] bg-status-absent-bg text-status-absent border border-status-absent-border">
              A
            </span>
            <XCircle className="size-3.5 text-status-absent" />
            <span>Absent</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-5 rounded flex items-center justify-center font-bold text-[10px] bg-status-late-bg text-status-late border border-status-late-border">
              L
            </span>
            <Clock className="size-3.5 text-status-late" />
            <span>Late</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-5 rounded flex items-center justify-center font-bold text-[10px] bg-status-leave-bg text-status-leave border border-status-leave-border">
              E
            </span>
            <FileQuestion className="size-3.5 text-status-leave" />
            <span>Leave</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-5 rounded flex items-center justify-center font-bold text-[10px] bg-muted text-muted-foreground border border-border">
              H
            </span>
            <span>Weekend</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="font-bold px-1">—</span>
            <span>Unmarked</span>
          </span>
        </div>
      </div>

      {/* Heatmap Matrix */}
      {data.students.length === 0 ? (
        <EmptyState
          icon={<Users className="size-5" />}
          title="No active students in this class"
          description="Enroll students in this class to track their two-week attendance."
        />
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-muted/60 border-b border-border">
                  <th className="p-3 font-semibold text-muted-foreground sticky left-0 z-20 bg-muted min-w-24 border-r border-border uppercase tracking-wider text-[11px]">
                    Adm No
                  </th>
                  <th className="p-3 font-semibold text-muted-foreground sticky left-24 z-20 bg-muted min-w-44 border-r border-border uppercase tracking-wider text-[11px]">
                    Student Name
                  </th>
                  <th
                    className="p-2 text-center font-semibold text-status-absent bg-status-absent-bg/60 w-12 border-r border-border"
                    title="Total Absences"
                  >
                    Abs
                  </th>
                  <th
                    className="p-2 text-center font-semibold text-status-leave bg-status-leave-bg/60 w-12 border-r border-border"
                    title="Total Excused Leaves"
                  >
                    Lve
                  </th>

                  {data.days.map((d) => (
                    <th
                      key={d.date}
                      className={`p-2 text-center min-w-11 border-r border-border transition-colors ${
                        d.isWeekend
                          ? "bg-muted/40 text-muted-foreground"
                          : "hover:bg-primary/10 cursor-pointer"
                      }`}
                    >
                      <Link
                        href={`/attendance?classId=${selectedClassId}&date=${d.date}`}
                        className="block group"
                        title={`Edit attendance for ${d.date}`}
                      >
                        <div className="text-[10px] uppercase font-semibold text-muted-foreground group-hover:text-primary">
                          {d.dayOfWeek}
                        </div>
                        <div className="text-xs font-bold text-foreground group-hover:text-primary">
                          {d.dayOfMonth}
                        </div>
                      </Link>
                    </th>
                  ))}
                </tr>

                <tr className="bg-status-present-bg/40 border-b border-border font-semibold text-[11px]">
                  <td
                    colSpan={2}
                    className="p-2.5 text-status-present sticky left-0 z-20 bg-status-present-bg border-r border-border font-bold"
                  >
                    Total Present
                  </td>
                  <td className="p-1 text-center font-bold text-status-present border-r border-border">
                    {data.totals.totalPresent}
                  </td>
                  <td className="p-1 text-center text-muted-foreground border-r border-border">
                    —
                  </td>
                  {data.dailySummaries.map((s) => (
                    <td
                      key={`present-${s.date}`}
                      className={`p-1 text-center border-r border-border ${
                        s.isWeekend ? "bg-muted/30 text-muted-foreground" : "text-status-present font-bold"
                      }`}
                    >
                      {s.isWeekend ? "—" : s.present}
                    </td>
                  ))}
                </tr>

                <tr className="bg-status-absent-bg/40 border-b border-border font-semibold text-[11px]">
                  <td
                    colSpan={2}
                    className="p-2.5 text-status-absent sticky left-0 z-20 bg-status-absent-bg border-r border-border font-bold"
                  >
                    Total Absent
                  </td>
                  <td className="p-1 text-center font-bold text-status-absent border-r border-border">
                    {data.totals.totalAbsent}
                  </td>
                  <td className="p-1 text-center text-muted-foreground border-r border-border">
                    —
                  </td>
                  {data.dailySummaries.map((s) => (
                    <td
                      key={`absent-${s.date}`}
                      className={`p-1 text-center border-r border-border ${
                        s.isWeekend
                          ? "bg-muted/30 text-muted-foreground"
                          : s.absent > 0
                          ? "text-status-absent font-bold"
                          : "text-muted-foreground"
                      }`}
                    >
                      {s.isWeekend ? "—" : s.absent}
                    </td>
                  ))}
                </tr>

                <tr className="bg-muted/30 border-b border-border text-[11px] font-semibold">
                  <td
                    colSpan={2}
                    className="p-2.5 text-foreground sticky left-0 z-20 bg-muted border-r border-border font-bold"
                  >
                    Daily Attendance %
                  </td>
                  <td className="p-1 text-center font-bold text-primary border-r border-border">
                    {data.totals.overallAttendanceRate !== null
                      ? `${data.totals.overallAttendanceRate}%`
                      : "—"}
                  </td>
                  <td className="p-1 text-center text-muted-foreground border-r border-border">
                    —
                  </td>
                  {data.dailySummaries.map((s) => (
                    <td
                      key={`rate-${s.date}`}
                      className={`p-1 text-center border-r border-border ${
                        s.isWeekend
                          ? "bg-muted/30 text-muted-foreground"
                          : s.attendanceRate !== null
                          ? "text-foreground font-bold"
                          : "text-muted-foreground"
                      }`}
                    >
                      {s.isWeekend ? "—" : s.attendanceRate !== null ? `${s.attendanceRate}%` : "—"}
                    </td>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-border bg-card">
                {data.students.map((student) => (
                  <tr key={student.studentId} className="hover:bg-muted/40 transition-colors">
                    <td className="p-2.5 font-mono text-muted-foreground sticky left-0 z-10 bg-card border-r border-border">
                      <span className="px-2 py-0.5 rounded bg-muted text-[11px] font-semibold">
                        {student.admissionNo}
                      </span>
                    </td>

                    <td className="p-2.5 font-semibold text-foreground sticky left-24 z-10 bg-card border-r border-border">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate">{student.fullName}</span>
                        {student.isHighAbsence && (
                          <Badge
                            variant="destructive"
                            className="text-[10px] px-1.5 py-0 h-4 font-semibold shrink-0"
                            title="Chronic Absence Alert (3+ days)"
                          >
                            3+ Abs
                          </Badge>
                        )}
                      </div>
                    </td>

                    <td
                      className={`p-1.5 text-center font-bold border-r border-border ${
                        student.totalAbsent > 0
                          ? "text-status-absent bg-status-absent-bg/50"
                          : "text-muted-foreground"
                      }`}
                    >
                      {student.totalAbsent}
                    </td>

                    <td
                      className={`p-1.5 text-center font-semibold border-r border-border ${
                        student.totalLeave > 0
                          ? "text-status-leave bg-status-leave-bg/50"
                          : "text-muted-foreground"
                      }`}
                    >
                      {student.totalLeave}
                    </td>

                    {data.days.map((d) => {
                      const status = student.records[d.date];
                      const tooltip = `${student.fullName} • ${formatDualDate(d.date, locale)}: ${
                        status || (d.isWeekend ? "Weekend" : "Unmarked")
                      } (Click to edit)`;

                      return (
                        <td
                          key={`${student.studentId}-${d.date}`}
                          className={`p-1 text-center border-r border-border ${
                            d.isWeekend ? "bg-muted/20" : ""
                          }`}
                        >
                          <Link
                            href={`/attendance?classId=${selectedClassId}&date=${d.date}`}
                            className="inline-flex items-center justify-center size-8 rounded-lg hover:ring-2 hover:ring-ring transition-all"
                            title={tooltip}
                            aria-label={tooltip}
                          >
                            {status === "PRESENT" && (
                              <span className="size-6 rounded-md flex items-center justify-center font-bold text-[11px] bg-status-present-bg text-status-present border border-status-present-border">
                                P
                              </span>
                            )}
                            {status === "ABSENT" && (
                              <span className="size-6 rounded-md flex items-center justify-center font-bold text-[11px] bg-status-absent-bg text-status-absent border border-status-absent-border">
                                A
                              </span>
                            )}
                            {status === "LATE" && (
                              <span className="size-6 rounded-md flex items-center justify-center font-bold text-[11px] bg-status-late-bg text-status-late border border-status-late-border">
                                L
                              </span>
                            )}
                            {status === "LEAVE" && (
                              <span className="size-6 rounded-md flex items-center justify-center font-bold text-[11px] bg-status-leave-bg text-status-leave border border-status-leave-border">
                                E
                              </span>
                            )}
                            {status === null && d.isWeekend && (
                              <span className="font-semibold text-xs text-muted-foreground">H</span>
                            )}
                            {status === null && !d.isWeekend && (
                              <span className="text-muted-foreground/50 font-bold">—</span>
                            )}
                          </Link>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
