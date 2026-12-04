"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  CalendarCheck,
  CalendarDays,
  Users,
  History,
  AlertCircle,
  CheckCircle2,
  Clock,
  School,
  RotateCcw,
  Loader2,
  Coins,
  AlertTriangle,
  BarChart3,
  FileSpreadsheet,
  XCircle,
  FileQuestion,
  ArrowRight,
  X,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";
import { retryNotification } from "@/actions/notification.actions";
import { useI18n } from "@/lib/i18n/context";
import { BulkImportModal } from "@/components/bulk-import-modal";
import type { DashboardOverviewResult } from "@/lib/services/attendance.service";
import type { getReportsData } from "@/lib/services/reports.service";

type ReportsData = Awaited<ReturnType<typeof getReportsData>>;

type Props = {
  data: DashboardOverviewResult;
  reports?: ReportsData;
  user: {
    id: string;
    email?: string | null;
    name?: string | null;
    role: "ADMIN" | "TEACHER" | "PRINCIPAL";
  };
};

function maskPhoneForTeacher(phone: string, isTeacher: boolean): string {
  if (!isTeacher) return phone;
  if (phone.includes("*")) return phone;
  if (phone.length <= 4) return "****";
  return `${phone.slice(0, 4)}****${phone.slice(-2)}`;
}

export function DashboardView({ data, reports, user }: Props) {
  const router = useRouter();
  const { locale } = useI18n();
  const [retryingId, setRetryingId] = React.useState<string | null>(null);
  const [isBannerDismissed, setIsBannerDismissed] = React.useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = React.useState(false);

  const isTeacher = user.role === "TEACHER";
  const isPrincipal = user.role === "PRINCIPAL";
  const isAdmin = user.role === "ADMIN";

  async function handleRetry(notifId: string, studentName: string) {
    if (!isAdmin) {
      toast.error(
        locale === "am"
          ? "የኤስኤምኤስ ሙከራ ለማድረግ የአድሚን ፈቃድ ያስፈልጋል።"
          : "Only administrators can retry SMS dispatch."
      );
      return;
    }

    setRetryingId(notifId);
    try {
      const res = await retryNotification(notifId);
      if (res.ok) {
        toast.success(`SMS retry accepted for ${studentName}`);
        router.refresh();
      } else {
        toast.error(`Retry failed: ${res.error || "SMSHub rejection"}`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to retry notification");
    } finally {
      setRetryingId(null);
    }
  }

  const formattedDate = React.useMemo(() => {
    try {
      return new Date(data.todayDate + "T00:00:00Z").toLocaleDateString(
        locale === "am" ? "am-ET" : "en-US",
        {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
          timeZone: "UTC",
        }
      );
    } catch {
      return data.todayDate;
    }
  }, [data.todayDate, locale]);

  const trendData = React.useMemo(() => {
    if (!reports?.dailyTrends?.length) return [];
    return reports.dailyTrends.map((d) => ({
      name: d.dayLabel,
      rate: d.rate,
      present: d.present,
      absent: d.absent,
    }));
  }, [reports]);

  const chronicList = reports?.chronicAbsentees ?? [];

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title={locale === "am" ? "ዳሽቦርድ" : "Dashboard"}
        description={`${formattedDate} • ${data.totalActiveStudents} active students`}
        badge={
          <Badge variant="outline" className="text-xs capitalize">
            {user.role.toLowerCase()}
          </Badge>
        }
        actions={
          <>
            {!isPrincipal && data.accessibleClasses.length > 0 && (
              <Link
                href={`/attendance?classId=${data.accessibleClasses[0]!.id}&date=${data.todayDate}`}
              >
                <Button className="min-h-11 sm:min-h-9 gap-2 text-xs font-semibold">
                  <CalendarCheck className="size-4" />
                  <span>{locale === "am" ? "አቴንዳንስ መዝግብ" : "Take Attendance"}</span>
                </Button>
              </Link>
            )}

            {isAdmin && (
              <Button
                variant="outline"
                onClick={() => setIsBulkImportOpen(true)}
                className="min-h-11 sm:min-h-9 gap-1.5 text-xs"
              >
                <FileSpreadsheet className="size-4 text-status-present" />
                <span>{locale === "am" ? "ተማሪዎችን አስመጣ" : "Import CSV"}</span>
              </Button>
            )}
          </>
        }
      />

      {/* Low SMS Credit Warning (Admin only) */}
      {isAdmin && data.smsCreditStatus?.isLowBalance && !isBannerDismissed && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl border border-status-leave-border bg-status-leave-bg text-status-leave"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="size-5 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">
                {locale === "am"
                  ? "የSMSHub ክሬዲት መጠን ዝቅተኛ ነው"
                  : `Low SMS Credit Balance (${data.smsCreditStatus.remainingCredits} left)`}
              </p>
              <p className="text-xs opacity-90 leading-relaxed">
                {locale === "am"
                  ? "የወላጅ ማሳወቂያዎች እንዳይቋረጡ እባክዎ ክሬዲት ይጨምሩ።"
                  : "Absence SMS alerts may pause once credits are exhausted."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {isAdmin && (
              <Link href="/settings/smshub">
                <Button size="sm" className="min-h-9 gap-1.5 text-xs">
                  <Coins className="size-3.5" />
                  <span>Top Up</span>
                </Button>
              </Link>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setIsBannerDismissed(true)}
              aria-label="Dismiss low credit warning"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Today's Summary Cards: Present, Absent, Late, Leave */}
      <section aria-label="Today's attendance summary" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label={locale === "am" ? "የተገኙ (Present)" : "Present"}
          value={data.todayStats.present}
          helper={
            data.todayStats.attendanceRate !== null
              ? `${data.todayStats.attendanceRate}% attendance rate`
              : "No marks yet today"
          }
          icon={<CheckCircle2 className="size-4" />}
          tone="present"
        />
        <StatCard
          label={locale === "am" ? "የቀሩ (Absent)" : "Absent"}
          value={data.todayStats.absent}
          helper={`${data.todayAbsentStudents.length} logged today`}
          icon={<XCircle className="size-4" />}
          tone="absent"
        />
        <StatCard
          label={locale === "am" ? "የዘገዩ (Late)" : "Late"}
          value={data.todayStats.late}
          helper="Arrived after roll call"
          icon={<Clock className="size-4" />}
          tone="late"
        />
        <StatCard
          label={locale === "am" ? "ፈቃድ (Leave)" : "Leave"}
          value={data.todayStats.leave}
          helper="Excused absence"
          icon={<FileQuestion className="size-4" />}
          tone="leave"
        />
      </section>

      {/* Quick Links */}
      <section aria-label="Quick links" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {!isPrincipal && (
          <Link
            href="/attendance"
            className="group flex items-center justify-between rounded-xl border border-border bg-card p-4 hover:border-primary/50 hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <CalendarCheck className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Take Attendance</p>
                <p className="text-xs text-muted-foreground">
                  {data.unmarkedClasses.length > 0
                    ? `${data.unmarkedClasses.length} class(es) pending today`
                    : "All classes marked today"}
                </p>
              </div>
            </div>
            <ArrowRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </Link>
        )}

        <Link
          href="/attendance/overview"
          className="group flex items-center justify-between rounded-xl border border-border bg-card p-4 hover:border-primary/50 hover:bg-muted/30 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-status-info-bg text-status-info">
              <CalendarDays className="size-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Two-Week Grid</p>
              <p className="text-xs text-muted-foreground">14-day attendance heatmap</p>
            </div>
          </div>
          <ArrowRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
        </Link>

        {isTeacher ? (
          <Link
            href="/students"
            className="group flex items-center justify-between rounded-xl border border-border bg-card p-4 hover:border-primary/50 hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-status-present-bg text-status-present">
                <Users className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Student Directory</p>
                <p className="text-xs text-muted-foreground">View class rosters</p>
              </div>
            </div>
            <ArrowRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </Link>
        ) : (
          <Link
            href="/notifications"
            className="group flex items-center justify-between rounded-xl border border-border bg-card p-4 hover:border-primary/50 hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-status-leave-bg text-status-leave">
                <History className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">SMS Logs</p>
                <p className="text-xs text-muted-foreground">
                  {data.smsSummary.failed > 0
                    ? `${data.smsSummary.failed} failed today`
                    : `${data.smsSummary.accepted} sent today`}
                </p>
              </div>
            </div>
            <ArrowRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </Link>
        )}

        {isPrincipal && (
          <Link
            href="/reports"
            className="group flex items-center justify-between rounded-xl border border-border bg-card p-4 hover:border-primary/50 hover:bg-muted/30 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <BarChart3 className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Reports & Analytics</p>
                <p className="text-xs text-muted-foreground">Trends and class rates</p>
              </div>
            </div>
            <ArrowRight className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
          </Link>
        )}
      </section>

      {/* Main Content Grid: Unmarked Classes + Chronic Absences + Recent SMS Failures */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pending Classes Today */}
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Pending Roll Call Today</CardTitle>
                <CardDescription className="text-xs">
                  Classes without attendance records for {data.todayDate}
                </CardDescription>
              </div>
              <Badge variant="outline" className="text-xs">
                {data.unmarkedClasses.length} pending
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {data.unmarkedClasses.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="size-5 text-status-present" />}
                title="All classes marked"
                description="Every accessible class has submitted attendance for today."
                className="py-6"
              />
            ) : (
              <div className="space-y-2">
                {data.unmarkedClasses.map((cls) => (
                  <div
                    key={cls.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <School className="size-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{cls.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {cls.studentCount} active students
                        </p>
                      </div>
                    </div>
                    {!isPrincipal && (
                      <Link href={`/attendance?classId=${cls.id}&date=${data.todayDate}`}>
                        <Button size="sm" variant="outline" className="min-h-9 text-xs">
                          Mark
                        </Button>
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent SMS Failures (Admin & Principal) or Today's Absent Students (Teacher) */}
        {!isTeacher ? (
          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold">Recent SMS Failures</CardTitle>
                  <CardDescription className="text-xs">
                    Failed guardian notifications requiring review or retry
                  </CardDescription>
                </div>
                <Link href="/notifications?status=FAILED" className="text-xs font-medium text-primary hover:underline">
                  View all
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {data.recentFailedNotifications.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle2 className="size-5 text-status-present" />}
                  title="No SMS failures"
                  description="All recent guardian SMS notifications were accepted or delivered."
                  className="py-6"
                />
              ) : (
                <div className="space-y-2.5">
                  {data.recentFailedNotifications.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-status-absent-border bg-status-absent-bg/40 p-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {item.studentName}
                          </p>
                          <span className="text-xs text-muted-foreground shrink-0">
                            {item.className}
                          </span>
                        </div>
                        <p className="text-xs text-status-absent truncate">
                          {item.error || "Delivery failed"}
                        </p>
                      </div>
                      {isAdmin && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={retryingId === item.id}
                          onClick={() => handleRetry(item.id, item.studentName)}
                          className="min-h-9 gap-1.5 text-xs shrink-0"
                        >
                          {retryingId === item.id ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="size-3.5" />
                          )}
                          <span>Retry</span>
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="border-border bg-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold">Absent Today</CardTitle>
                  <CardDescription className="text-xs">
                    Students marked absent in your classes today
                  </CardDescription>
                </div>
                <Badge variant="outline" className="text-xs">
                  {data.todayAbsentStudents.length} absent
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {data.todayAbsentStudents.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle2 className="size-5 text-status-present" />}
                  title="No absences today"
                  description="No students are marked absent in your classes for today."
                  className="py-6"
                />
              ) : (
                <div className="space-y-2">
                  {data.todayAbsentStudents.slice(0, 6).map((s) => (
                    <div
                      key={s.studentId}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {s.studentName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {s.className} • {maskPhoneForTeacher(s.guardianPhone, isTeacher)}
                        </p>
                      </div>
                      <StatusBadge status={s.notificationStatus || "PENDING"} />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Chronic Absence Alerts & Attendance Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chronic Absence Alerts */}
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Chronic Absence Alerts</CardTitle>
                <CardDescription className="text-xs">
                  Students with repeated absences requiring follow-up
                </CardDescription>
              </div>
              <Badge variant="outline" className="text-xs">
                {chronicList.length} flagged
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {chronicList.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="size-5 text-status-present" />}
                title="No chronic absence alerts"
                description="No students have exceeded the chronic absence threshold."
                className="py-6"
              />
            ) : (
              <div className="space-y-2.5">
                {chronicList.slice(0, 5).map((student) => (
                  <div
                    key={student.studentId}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {student.studentName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {student.className} • {maskPhoneForTeacher(student.guardianPhone, isTeacher)}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="border-status-absent-border bg-status-absent-bg text-status-absent text-xs shrink-0"
                    >
                      {student.absenceCount} absences ({student.absenceRate}%)
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Attendance Trend Chart */}
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Recent Attendance Trend</CardTitle>
            <CardDescription className="text-xs">
              Daily attendance rate across recorded school days
            </CardDescription>
          </CardHeader>
          <CardContent>
            {trendData.length === 0 ? (
              <EmptyState
                icon={<AlertCircle className="size-5" />}
                title="Not enough trend data"
                description="Attendance trend charts will appear once multiple days are recorded."
                className="py-6"
              />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} className="text-muted-foreground" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="rate"
                      stroke="var(--primary)"
                      fill="var(--primary)"
                      fillOpacity={0.15}
                      strokeWidth={2}
                      name="Attendance %"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {isAdmin && (
        <BulkImportModal
          open={isBulkImportOpen}
          onOpenChange={setIsBulkImportOpen}
          classes={data.accessibleClasses}
          onSuccess={() => router.refresh()}
        />
      )}
    </div>
  );
}
