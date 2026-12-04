"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  GraduationCap,
  Plus,
  Search,
  School,
  Edit2,
  Trash2,
  Loader2,
  Shield,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  createTeacherAction,
  updateTeacherAction,
  deleteTeacherAction,
  type TeacherItemWithDetails,
} from "@/actions/teacher.actions";

interface TeachersManagerProps {
  initialTeachers: TeacherItemWithDetails[];
  availableClasses: Array<{ id: string; name: string }>;
  isAdmin: boolean;
}

export function TeachersManager({
  initialTeachers,
  availableClasses,
  isAdmin,
}: TeachersManagerProps) {
  const router = useRouter();
  const [teachers, setTeachers] = React.useState<TeacherItemWithDetails[]>(initialTeachers);

  const [prevInitialTeachers, setPrevInitialTeachers] = React.useState(initialTeachers);
  if (initialTeachers !== prevInitialTeachers) {
    setPrevInitialTeachers(initialTeachers);
    setTeachers(initialTeachers);
  }

  const [search, setSearch] = React.useState("");
  const [classFilter, setClassFilter] = React.useState<string>("ALL");
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL");

  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [createName, setCreateName] = React.useState("");
  const [createEmail, setCreateEmail] = React.useState("");
  const [createPassword, setCreatePassword] = React.useState("teacher@123");
  const [createClassIds, setCreateClassIds] = React.useState<string[]>([]);
  const [isCreating, setIsCreating] = React.useState(false);

  const [editingTeacher, setEditingTeacher] = React.useState<TeacherItemWithDetails | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editEmail, setEditEmail] = React.useState("");
  const [editPassword, setEditPassword] = React.useState("");
  const [editClassIds, setEditClassIds] = React.useState<string[]>([]);
  const [isUpdating, setIsUpdating] = React.useState(false);

  const [deletingTeacher, setDeletingTeacher] = React.useState<TeacherItemWithDetails | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const filteredTeachers = React.useMemo(() => {
    return teachers.filter((t) => {
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const matchesName = t.name.toLowerCase().includes(q);
        const matchesEmail = t.email.toLowerCase().includes(q);
        const matchesClass = t.assignedClasses.some((c) => c.name.toLowerCase().includes(q));
        if (!matchesName && !matchesEmail && !matchesClass) return false;
      }

      if (classFilter !== "ALL") {
        if (classFilter === "UNASSIGNED" && t.assignedClasses.length > 0) return false;
        if (classFilter !== "UNASSIGNED" && !t.assignedClasses.some((c) => c.id === classFilter)) {
          return false;
        }
      }

      if (statusFilter === "ASSIGNED" && t.assignedClasses.length === 0) return false;
      if (statusFilter === "UNASSIGNED" && t.assignedClasses.length > 0) return false;

      return true;
    });
  }, [teachers, search, classFilter, statusFilter]);

  const stats = React.useMemo(() => {
    const totalTeachers = teachers.length;
    const assignedTeachers = teachers.filter((t) => t.assignedClasses.length > 0).length;
    const unassignedTeachers = totalTeachers - assignedTeachers;
    const totalClassAssignments = teachers.reduce((sum, t) => sum + t.assignedClasses.length, 0);
    return { totalTeachers, assignedTeachers, unassignedTeachers, totalClassAssignments };
  }, [teachers]);

  async function handleCreateTeacher(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;

    try {
      setIsCreating(true);
      const res = await createTeacherAction({
        name: createName,
        email: createEmail,
        password: createPassword,
        classIds: createClassIds,
      });

      if (!res.ok) {
        toast.error(res.error || "Failed to create teacher account");
        return;
      }

      toast.success(`Teacher "${createName}" registered`);
      setIsCreateOpen(false);
      setCreateName("");
      setCreateEmail("");
      setCreatePassword("teacher@123");
      setCreateClassIds([]);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsCreating(false);
    }
  }

  function openEditSheet(t: TeacherItemWithDetails) {
    setEditingTeacher(t);
    setEditName(t.name);
    setEditEmail(t.email);
    setEditPassword("");
    setEditClassIds(t.assignedClasses.map((c) => c.id));
  }

  async function handleUpdateTeacher(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin || !editingTeacher) return;

    try {
      setIsUpdating(true);
      const res = await updateTeacherAction({
        id: editingTeacher.id,
        name: editName,
        email: editEmail,
        password: editPassword.trim() ? editPassword.trim() : undefined,
        classIds: editClassIds,
      });

      if (!res.ok) {
        toast.error(res.error || "Failed to update teacher");
        return;
      }

      toast.success("Teacher account updated");
      setEditingTeacher(null);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleDeleteTeacher() {
    if (!isAdmin || !deletingTeacher) return;

    if (deletingTeacher.assignedClasses.length > 0) {
      toast.error(
        `Cannot delete "${deletingTeacher.name}": Assigned to ${deletingTeacher.assignedClasses.length} class(es).`
      );
      setDeletingTeacher(null);
      return;
    }

    if (deletingTeacher.markedAttendanceCount > 0) {
      toast.error(
        `Cannot delete "${deletingTeacher.name}": Has ${deletingTeacher.markedAttendanceCount} marked attendance record(s).`
      );
      setDeletingTeacher(null);
      return;
    }

    try {
      setIsDeleting(true);
      const res = await deleteTeacherAction(deletingTeacher.id);

      if (!res.ok) {
        toast.error(res.error || "Failed to delete teacher");
        return;
      }

      toast.success(`Teacher "${deletingTeacher.name}" deleted`);
      setDeletingTeacher(null);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsDeleting(false);
    }
  }

  function toggleClassSelection(
    classId: string,
    currentList: string[],
    setter: (v: string[]) => void
  ) {
    if (currentList.includes(classId)) {
      setter(currentList.filter((id) => id !== classId));
    } else {
      setter([...currentList, classId]);
    }
  }

  const columns: DataTableColumn<TeacherItemWithDetails>[] = [
    {
      key: "name",
      header: "Teacher",
      sortable: true,
      sortValue: (t) => t.name,
      cell: (t) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-foreground text-sm">{t.name}</p>
          <p className="text-xs text-muted-foreground">{t.email}</p>
        </div>
      ),
    },
    {
      key: "classes",
      header: "Assigned Classes",
      sortable: true,
      sortValue: (t) => t.assignedClasses.length,
      cell: (t) =>
        t.assignedClasses.length === 0 ? (
          <Badge variant="outline" className="text-xs bg-status-leave-bg text-status-leave border-status-leave-border">
            Unassigned
          </Badge>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {t.assignedClasses.map((c) => (
              <Badge key={c.id} variant="secondary" className="text-xs">
                {c.name}
              </Badge>
            ))}
          </div>
        ),
    },
    {
      key: "records",
      header: "Records Marked",
      sortable: true,
      sortValue: (t) => t.markedAttendanceCount,
      cell: (t) => (
        <span className="font-mono text-xs text-muted-foreground">
          {t.markedAttendanceCount}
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
            cell: (t: TeacherItemWithDetails) => (
              <div className="inline-flex items-center justify-end gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => openEditSheet(t)}
                  aria-label={`Edit ${t.name}`}
                >
                  <Edit2 className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setDeletingTeacher(t)}
                  aria-label={`Delete ${t.name}`}
                  className="text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-4" />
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
        title="Teachers & Staff"
        description="Manage homeroom teacher accounts and class assignments."
        badge={
          <Badge variant="outline" className="gap-1 text-xs">
            <Shield className="size-3" />
            {isAdmin ? "Admin" : "Read-only"}
          </Badge>
        }
        actions={
          isAdmin && (
            <Button
              onClick={() => setIsCreateOpen(true)}
              className="min-h-11 sm:min-h-9 gap-1.5 text-xs font-semibold"
            >
              <Plus className="size-4" />
              <span>Add Teacher</span>
            </Button>
          )
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="Total Teachers"
          value={stats.totalTeachers}
          icon={<GraduationCap className="size-4" />}
        />
        <StatCard
          label="Assigned"
          value={stats.assignedTeachers}
          icon={<CheckCircle2 className="size-4" />}
          tone="present"
        />
        <StatCard
          label="Unassigned"
          value={stats.unassignedTeachers}
          icon={<AlertCircle className="size-4" />}
          tone={stats.unassignedTeachers > 0 ? "leave" : "neutral"}
        />
        <StatCard
          label="Class Links"
          value={stats.totalClassAssignments}
          icon={<School className="size-4" />}
          tone="info"
        />
      </div>

      <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search teacher name, email, or class..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 min-h-11 sm:min-h-9 text-sm"
          />
        </div>

        <select
          aria-label="Filter by class"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="min-h-11 sm:min-h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">All Classes</option>
          <option value="UNASSIGNED">Unassigned Only</option>
          {availableClasses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-11 sm:min-h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">All Teachers</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="UNASSIGNED">Unassigned</option>
        </select>
      </div>

      <DataTable
        data={filteredTeachers}
        columns={columns}
        getRowKey={(t) => t.id}
        initialSortKey="name"
        emptyState={
          <EmptyState
            icon={<GraduationCap className="size-5" />}
            title="No teachers found"
            description="Adjust your filters or add a new teacher account."
          />
        }
        renderMobileCard={(t) => (
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-base font-semibold text-foreground truncate">{t.name}</p>
                <p className="text-xs text-muted-foreground truncate">{t.email}</p>
              </div>
              <span className="text-xs font-mono text-muted-foreground shrink-0">
                {t.markedAttendanceCount} marks
              </span>
            </div>

            {t.assignedClasses.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {t.assignedClasses.map((c) => (
                  <Badge key={c.id} variant="secondary" className="text-xs">
                    {c.name}
                  </Badge>
                ))}
              </div>
            ) : (
              <Badge variant="outline" className="text-xs bg-status-leave-bg text-status-leave border-status-leave-border">
                Unassigned
              </Badge>
            )}

            {isAdmin && (
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => openEditSheet(t)}
                  className="min-h-11 gap-1.5 text-xs flex-1"
                >
                  <Edit2 className="size-4" />
                  <span>Edit</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDeletingTeacher(t)}
                  aria-label={`Delete ${t.name}`}
                  className="min-h-11 px-3 text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            )}
          </div>
        )}
      />

      {/* Create Teacher Sheet */}
      <Sheet open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader className="border-b border-border">
            <SheetTitle>Add Teacher</SheetTitle>
            <SheetDescription>Create a teacher account and assign classes.</SheetDescription>
          </SheetHeader>

          <form onSubmit={handleCreateTeacher} className="space-y-4 p-4">
            <div className="space-y-1.5">
              <Label htmlFor="teacher-name">Full Name</Label>
              <Input
                id="teacher-name"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                className="min-h-11"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="teacher-email">Email</Label>
              <Input
                id="teacher-email"
                type="email"
                value={createEmail}
                onChange={(e) => setCreateEmail(e.target.value)}
                className="min-h-11"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="teacher-password">Initial Password</Label>
              <Input
                id="teacher-password"
                type="text"
                value={createPassword}
                onChange={(e) => setCreatePassword(e.target.value)}
                className="min-h-11"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Assign Classes</Label>
              <div className="max-h-48 overflow-y-auto rounded-lg border border-border divide-y divide-border">
                {availableClasses.map((c) => (
                  <label
                    key={c.id}
                    className="flex items-center gap-3 p-3 text-sm hover:bg-muted/40 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={createClassIds.includes(c.id)}
                      onChange={() =>
                        toggleClassSelection(c.id, createClassIds, setCreateClassIds)
                      }
                    />
                    <span>{c.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <SheetFooter className="px-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                className="min-h-11"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating} className="min-h-11 gap-2">
                {isCreating && <Loader2 className="size-4 animate-spin" />}
                <span>Create Teacher</span>
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Edit Teacher Sheet */}
      <Sheet
        open={editingTeacher !== null}
        onOpenChange={(open) => {
          if (!open) setEditingTeacher(null);
        }}
      >
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader className="border-b border-border">
            <SheetTitle>Edit Teacher</SheetTitle>
            <SheetDescription>Update account details and class assignments.</SheetDescription>
          </SheetHeader>

          <form onSubmit={handleUpdateTeacher} className="space-y-4 p-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-teacher-name">Full Name</Label>
              <Input
                id="edit-teacher-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="min-h-11"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-teacher-email">Email</Label>
              <Input
                id="edit-teacher-email"
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="min-h-11"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-teacher-password">New Password (optional)</Label>
              <Input
                id="edit-teacher-password"
                type="password"
                value={editPassword}
                onChange={(e) => setEditPassword(e.target.value)}
                placeholder="Leave blank to keep current"
                className="min-h-11"
              />
            </div>

            <div className="space-y-2">
              <Label>Assigned Classes</Label>
              <div className="max-h-48 overflow-y-auto rounded-lg border border-border divide-y divide-border">
                {availableClasses.map((c) => (
                  <label
                    key={c.id}
                    className="flex items-center gap-3 p-3 text-sm hover:bg-muted/40 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={editClassIds.includes(c.id)}
                      onChange={() =>
                        toggleClassSelection(c.id, editClassIds, setEditClassIds)
                      }
                    />
                    <span>{c.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <SheetFooter className="px-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingTeacher(null)}
                className="min-h-11"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isUpdating} className="min-h-11 gap-2">
                {isUpdating && <Loader2 className="size-4 animate-spin" />}
                <span>Save Changes</span>
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={deletingTeacher !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingTeacher(null);
        }}
        variant="destructive"
        title={`Delete ${deletingTeacher?.name ?? ""}?`}
        description="This permanently removes the teacher account. Teachers with assigned classes or attendance history cannot be deleted."
        confirmLabel="Delete Teacher"
        loading={isDeleting}
        onConfirm={handleDeleteTeacher}
      />
    </div>
  );
}
