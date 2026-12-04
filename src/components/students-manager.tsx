"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Search,
  UserPlus,
  Users,
  UserCheck,
  UserX,
  Edit2,
  CheckCircle2,
  XCircle,
  Lock,
  Copy,
  Check,
  ShieldCheck,
  Smartphone,
  FileSpreadsheet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StudentForm, type StudentItem } from "@/components/student-form";
import { BulkImportModal } from "@/components/bulk-import-modal";
import { toggleStudentActive } from "@/actions/student.actions";

interface StudentsManagerProps {
  initialStudents: StudentItem[];
  classes: Array<{ id: string; name: string }>;
  isAdmin: boolean;
}

export function StudentsManager({
  initialStudents,
  classes,
  isAdmin,
}: StudentsManagerProps) {
  const router = useRouter();
  const [students, setStudents] = React.useState<StudentItem[]>(initialStudents);
  const [search, setSearch] = React.useState("");
  const [selectedClassId, setSelectedClassId] = React.useState<string>("ALL");
  const [showInactive, setShowInactive] = React.useState(false);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = React.useState(false);
  const [editingStudent, setEditingStudent] = React.useState<StudentItem | null>(null);
  const [confirmToggleStudent, setConfirmToggleStudent] = React.useState<StudentItem | null>(null);
  const [isToggling, setIsToggling] = React.useState(false);
  const [copiedPhoneId, setCopiedPhoneId] = React.useState<string | null>(null);

  const [prevInitialStudents, setPrevInitialStudents] = React.useState(initialStudents);
  if (initialStudents !== prevInitialStudents) {
    setPrevInitialStudents(initialStudents);
    setStudents(initialStudents);
  }

  const filteredStudents = React.useMemo(() => {
    return students.filter((s) => {
      if (!showInactive && !s.active) return false;
      if (selectedClassId !== "ALL" && s.classId !== selectedClassId) return false;

      if (search.trim()) {
        const q = search.toLowerCase().trim();
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.admissionNo.toLowerCase().includes(q) ||
          s.guardianName.toLowerCase().includes(q) ||
          s.guardianPhone.toLowerCase().includes(q)
        );
      }

      return true;
    });
  }, [students, search, selectedClassId, showInactive]);

  const stats = React.useMemo(() => {
    const total = students.length;
    const active = students.filter((s) => s.active).length;
    const inactive = total - active;
    const activeRate = total > 0 ? Math.round((active / total) * 100) : 0;
    return { total, active, inactive, activeRate };
  }, [students]);

  async function handleConfirmToggleActive() {
    if (!isAdmin || !confirmToggleStudent) return;
    const target = confirmToggleStudent;
    try {
      setIsToggling(true);
      const newActive = !target.active;
      const res = await toggleStudentActive(target.id, newActive);

      if (!res.ok) {
        toast.error(res.error || "Failed to update status");
        return;
      }

      setStudents((prev) =>
        prev.map((s) => (s.id === target.id ? { ...s, active: newActive } : s))
      );

      toast.success(
        `Student ${target.fullName} ${newActive ? "reactivated" : "deactivated"}`
      );
      setConfirmToggleStudent(null);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to change status");
    } finally {
      setIsToggling(false);
    }
  }

  function handleCreate() {
    setEditingStudent(null);
    setIsFormOpen(true);
  }

  function handleEdit(student: StudentItem) {
    setEditingStudent(student);
    setIsFormOpen(true);
  }

  function copyPhone(phone: string, id: string) {
    if (!isAdmin || phone.includes("*")) return;
    navigator.clipboard.writeText(phone);
    setCopiedPhoneId(id);
    toast.info(`Copied phone number ${phone}`);
    setTimeout(() => setCopiedPhoneId(null), 2000);
  }

  const columns: DataTableColumn<StudentItem>[] = [
    {
      key: "admissionNo",
      header: "Adm No",
      sortable: true,
      sortValue: (s) => s.admissionNo,
      cell: (s) => (
        <span className="font-mono text-xs text-muted-foreground">{s.admissionNo}</span>
      ),
    },
    {
      key: "fullName",
      header: "Student Name",
      sortable: true,
      sortValue: (s) => s.fullName,
      cell: (s) => (
        <span className="font-medium text-foreground text-sm">{s.fullName}</span>
      ),
    },
    {
      key: "className",
      header: "Class",
      sortable: true,
      sortValue: (s) => s.className,
      cell: (s) => (
        <Badge variant="secondary" className="text-xs font-medium">
          {s.className}
        </Badge>
      ),
    },
    {
      key: "guardian",
      header: "Primary Guardian",
      sortable: true,
      sortValue: (s) => s.guardianName,
      cell: (s) => (
        <div className="space-y-0.5">
          <p className="text-xs font-medium text-foreground">{s.guardianName}</p>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
            <Smartphone className="size-3 shrink-0" />
            <span>{s.guardianPhone}</span>
            {!isAdmin && <span className="text-[10px] font-sans">(masked)</span>}
            {isAdmin && !s.guardianPhone.includes("*") && (
              <button
                type="button"
                onClick={() => copyPhone(s.guardianPhone, s.id)}
                className="text-muted-foreground hover:text-foreground p-0.5 rounded"
                aria-label={`Copy phone for ${s.guardianName}`}
              >
                {copiedPhoneId === s.id ? (
                  <Check className="size-3 text-status-present" />
                ) : (
                  <Copy className="size-3" />
                )}
              </button>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "active",
      header: "Status",
      sortable: true,
      sortValue: (s) => (s.active ? 1 : 0),
      cell: (s) =>
        s.active ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-status-present">
            <CheckCircle2 className="size-3.5" />
            Active
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <XCircle className="size-3.5" />
            Inactive
          </span>
        ),
    },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Actions",
            headerClassName: "text-right",
            cellClassName: "text-right",
            cell: (s: StudentItem) => (
              <div className="inline-flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleEdit(s)}
                  aria-label={`Edit ${s.fullName}`}
                >
                  <Edit2 className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setConfirmToggleStudent(s)}
                  aria-label={s.active ? `Deactivate ${s.fullName}` : `Reactivate ${s.fullName}`}
                  className={
                    s.active
                      ? "text-muted-foreground hover:text-status-leave"
                      : "text-status-present hover:text-status-present"
                  }
                >
                  {s.active ? <UserX className="size-4" /> : <UserCheck className="size-4" />}
                </Button>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        title="Students"
        description="Search enrolled students, filter by class, and manage guardian contacts."
        badge={
          isAdmin ? (
            <Badge variant="outline" className="gap-1 text-xs">
              <ShieldCheck className="size-3" />
              Admin
            </Badge>
          ) : (
            <Badge variant="outline" className="gap-1 text-xs">
              <Lock className="size-3" />
              Teacher (Phones Masked)
            </Badge>
          )
        }
        actions={
          isAdmin && (
            <>
              <Button
                onClick={() => setIsBulkImportOpen(true)}
                variant="outline"
                className="min-h-11 sm:min-h-9 gap-1.5 text-xs"
              >
                <FileSpreadsheet className="size-4 text-status-present" />
                <span>Import CSV</span>
              </Button>
              <Button
                onClick={handleCreate}
                className="min-h-11 sm:min-h-9 gap-1.5 text-xs font-semibold"
              >
                <UserPlus className="size-4" />
                <span>Add Student</span>
              </Button>
            </>
          )
        }
      />

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard
          label="Total Enrolled"
          value={stats.total}
          helper={`Across ${classes.length} classrooms`}
          icon={<Users className="size-4" />}
        />
        <StatCard
          label="Active Students"
          value={stats.active}
          helper={`${stats.activeRate}% active rate`}
          icon={<CheckCircle2 className="size-4" />}
          tone="present"
        />
        <StatCard
          label="Inactive"
          value={stats.inactive}
          helper="Excluded from roll call"
          icon={<XCircle className="size-4" />}
        />
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-1 flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search student, admission no, or guardian..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 min-h-11 sm:min-h-9 text-sm"
            />
          </div>

          <select
            aria-label="Filter by class"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="min-h-11 sm:min-h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="ALL">All Classrooms ({classes.length})</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer min-h-11 sm:min-h-9 px-2">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="rounded border-input"
            />
            <span>Include Inactive</span>
          </label>
        </div>

        <p className="text-xs text-muted-foreground font-medium">
          Showing <strong className="text-foreground">{filteredStudents.length}</strong> of{" "}
          {students.length}
        </p>
      </div>

      {/* Responsive Table / Mobile Cards */}
      <DataTable
        data={filteredStudents}
        columns={columns}
        getRowKey={(s) => s.id}
        initialSortKey="fullName"
        emptyState={
          <EmptyState
            icon={<Users className="size-5" />}
            title="No students match your filter"
            description="Try clearing the search query or selecting all classrooms."
            action={
              isAdmin && (
                <Button onClick={handleCreate} variant="outline" className="min-h-11 sm:min-h-9">
                  Register Student
                </Button>
              )
            }
          />
        }
        renderMobileCard={(s) => (
          <div
            className={`rounded-xl border border-border bg-card p-4 space-y-3 ${
              !s.active ? "opacity-65" : ""
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-base font-semibold text-foreground truncate">{s.fullName}</p>
                <p className="text-xs font-mono text-muted-foreground">
                  {s.admissionNo} • {s.className}
                </p>
              </div>
              {s.active ? (
                <Badge
                  variant="outline"
                  className="bg-status-present-bg text-status-present border-status-present-border text-xs shrink-0"
                >
                  Active
                </Badge>
              ) : (
                <Badge variant="outline" className="text-xs shrink-0">
                  Inactive
                </Badge>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground pt-1 border-t border-border">
              <div className="min-w-0">
                <p className="font-medium text-foreground truncate">{s.guardianName}</p>
                <p className="font-mono mt-0.5">
                  {s.guardianPhone} {!isAdmin && "(masked)"}
                </p>
              </div>
              {isAdmin && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleEdit(s)}
                    aria-label={`Edit ${s.fullName}`}
                    className="min-h-11 px-3"
                  >
                    <Edit2 className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setConfirmToggleStudent(s)}
                    aria-label={s.active ? `Deactivate ${s.fullName}` : `Reactivate ${s.fullName}`}
                    className="min-h-11 px-3"
                  >
                    {s.active ? <UserX className="size-4" /> : <UserCheck className="size-4" />}
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      />

      {isAdmin && (
        <>
          <StudentForm
            open={isFormOpen}
            onOpenChange={setIsFormOpen}
            classes={classes}
            student={editingStudent}
            onSuccess={() => {
              router.refresh();
            }}
          />

          <BulkImportModal
            open={isBulkImportOpen}
            onOpenChange={setIsBulkImportOpen}
            classes={classes}
            onSuccess={() => {
              router.refresh();
            }}
          />

          <ConfirmDialog
            open={confirmToggleStudent !== null}
            onOpenChange={(open) => {
              if (!open) setConfirmToggleStudent(null);
            }}
            variant={confirmToggleStudent?.active ? "destructive" : "default"}
            title={
              confirmToggleStudent?.active
                ? `Deactivate ${confirmToggleStudent.fullName}?`
                : `Reactivate ${confirmToggleStudent?.fullName ?? ""}?`
            }
            description={
              confirmToggleStudent?.active
                ? "Deactivated students are excluded from daily attendance roll calls until reactivated."
                : "Reactivated students will appear in daily attendance roll calls again."
            }
            confirmLabel={confirmToggleStudent?.active ? "Deactivate" : "Reactivate"}
            loading={isToggling}
            onConfirm={handleConfirmToggleActive}
          />
        </>
      )}
    </div>
  );
}
