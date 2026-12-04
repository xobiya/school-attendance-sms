import { requireReportAccess } from "@/lib/guards";
import { getReportsData } from "@/lib/services/reports.service";
import { ReportsManager } from "@/components/reports-manager";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams?: Promise<{ from?: string; to?: string; classId?: string; tab?: string }>;
}) {
  const user = await requireReportAccess();
  const params = (await searchParams) || {};
  const data = await getReportsData({
    from: params.from || undefined,
    to: params.to || undefined,
    classId: params.classId || undefined,
    isAdmin: user.role === "ADMIN",
  });

  const validTabs = ["daily", "grades", "students", "recurring", "sms"] as const;
  const initialTab = validTabs.includes(params.tab as any)
    ? (params.tab as (typeof validTabs)[number])
    : "daily";

  return (
    <ReportsManager
      dailyTrends={data.dailyTrends}
      gradeComparisons={data.gradeComparisons}
      chronicAbsentees={data.chronicAbsentees}
      studentReports={data.studentReports}
      classes={data.classes}
      smsAnalytics={data.smsAnalytics}
      overallAttendanceRate={data.overallAttendanceRate}
      initialTab={initialTab}
      initialFilters={{
        from: params.from || "",
        to: params.to || "",
        classId: params.classId || "",
      }}
    />
  );
}
