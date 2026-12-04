import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/guards";
import { listAuditLogsAction } from "@/actions/audit.actions";
import { AuditLogsView } from "@/components/audit-logs-view";

export default async function AuditLogsPage() {
  try {
    await requireAdmin();
  } catch {
    redirect("/dashboard");
  }

  const logs = await listAuditLogsAction(100);
  return <AuditLogsView logs={logs} />;
}
