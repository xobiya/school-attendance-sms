"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  School,
  Plus,
  Search,
  Users,
  GraduationCap,
  CalendarCheck,
  CalendarDays,
  Edit2,
  Trash2,
  Loader2,
  Shield,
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
import { formatClassName } from "@/lib/validations/class";
import {
  createClassAction,
  updateClassAction,
  deleteClassAction,
  type ClassItemWithDetails,
} from "@/actions/class.actions";

interface ClassesManagerProps {
  initialClasses: ClassItemWithDetails[];
  availableTeachers: Array<{ id: string; name: string; email: string }>;
  isAdmin: boolean;
}

const COMMON_GRADES = [
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
  "KG 1",
  "KG 2",
  "Nursery",
];

export function ClassesManager({
  initialClasses,
  availableTeachers,
  isAdmin,
}: ClassesManagerProps) {
  const router = useRouter();
  const [classes, setClasses] = React.useState<ClassItemWithDetails[]>(initialClasses);

  const [prevInitialClasses, setPrevInitialClasses] = React.useState(initialClasses);
  if (initialClasses !== prevInitialClasses) {
    setPrevInitialClasses(initialClasses);
    setClasses(initialClasses);
  }

  const [search, setSearch] = React.useState("");
  const [gradeFilter, setGradeFilter] = React.useState<string>("ALL");
  const [teacherFilter, setTeacherFilter] = React.useState<string>("ALL");

  // Create Sheet State
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [createGrade, setCreateGrade] = React.useState("Grade 8");
  const [createSection, setCreateSection] = React.useState("A");
  const [createCustomName, setCreateCustomName] = React.useState("");
  const [createUseCustom, setCreateUseCustom] = React.useState(false);
  const [createTeacherIds, setCreateTeacherIds] = React.useState<string[]>([]);
  const [isCreating, setIsCreating] = React.useState(false);

  // Edit Sheet State
  const [editingClass, setEditingClass] = React.useState<ClassItemWithDetails | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editTeacherIds, setEditTeacherIds] = React.useState<string[]>([]);
  const [isUpdating, setIsUpdating] = React.useState(false);

  // Delete Confirm State
  const [deletingClass, setDeletingClass] = React.useState<ClassItemWithDetails | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const uniqueGrades = React.useMemo(() => {
    const set = new Set<string>();
    classes.forEach((c) => set.add(c.grade));
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [classes]);

  const filteredClasses = React.useMemo(() => {
    return classes.filter((c) => {
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const matchesName = c.name.toLowerCase().includes(q);
        const matchesGrade = c.grade.toLowerCase().includes(q);
        const matchesSection = c.section.toLowerCase().includes(q);
        const matchesTeacher = c.teachers.some(
          (t) => t.name.toLowerCase().includes(q) || t.email.toLowerCase().includes(q)
        );
        if (!matchesName && !matchesGrade && !matchesSection && !matchesTeacher) {
          return false;
        }
      }
      if (gradeFilter !== "ALL" && c.grade !== gradeFilter) return false;
      if (teacherFilter === "ASSIGNED" && c.teachers.length === 0) return false;
      if (teacherFilter === "UNASSIGNED" && c.teachers.length > 0) return false;
      return true;
    });
  }, [classes, search, gradeFilter, teacherFilter]);

  const stats = React.useMemo(() => {
    const totalClasses = classes.length;
    const totalStudents = classes.reduce((sum, c) => sum + c.totalStudentCount, 0);
    const activeStudents = classes.reduce((sum, c) => sum + c.activeStudentCount, 0);
    const uniqueTeachers = new Set<string>();
    let unassignedClasses = 0;

    classes.forEach((c) => {
      if (c.teachers.length === 0) unassignedClasses++;
      c.teachers.forEach((t) => uniqueTeachers.add(t.id));
    });

    return {
      totalClasses,
      totalStudents,
      activeStudents,
      assignedTeachersCount: uniqueTeachers.size,
      unassignedClasses,
    };
  }, [classes]);

  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;

    try {
      setIsCreating(true);
      const res = await createClassAction({
        grade: createGrade,
        section: createSection,
        customName: createUseCustom ? createCustomName : undefined,
        teacherIds: createTeacherIds,
      });

      if (!res.ok) {
        toast.error(res.error || "Failed to create class");
        return;
      }

      toast.success(`Class "${res.data?.name}" created`);
      setIsCreateOpen(false);
      setCreateGrade("Grade 8");
      setCreateSection("A");
      setCreateCustomName("");
      setCreateUseCustom(false);
      setCreateTeacherIds([]);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsCreating(false);
    }
  }

  function openEditSheet(c: ClassItemWithDetails) {
    setEditingClass(c);
    setEditName(c.name);
    setEditTeacherIds(c.teachers.map((t) => t.id));
  }

  async function handleUpdateClass(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin || !editingClass) return;

    try {
      setIsUpdating(true);
      const res = await updateClassAction({
        id: editingClass.id,
        name: editName,
        teacherIds: editTeacherIds,
      });

      if (!res.ok) {
        toast.error(res.error || "Failed to update class");
        return;
      }

      toast.success("Class updated");
      setEditingClass(null);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleDeleteClass() {
    if (!isAdmin || !deletingClass) return;

    if (deletingClass.totalStudentCount > 0) {
      toast.error(
        `Cannot delete "${deletingClass.name}": ${deletingClass.totalStudentCount} student(s) are still enrolled.`
      );
      setDeletingClass(null);
      return;
    }

    try {
      setIsDeleting(true);
      const res = await deleteClassAction(deletingClass.id);

      if (!res.ok) {
        toast.error(res.error || "Failed to delete class");
        return;
      }

      toast.success(`Class "${deletingClass.name}" deleted`);
      setDeletingClass(null);
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsDeleting(false);
    }
  }

  function toggleTeacherSelection(
    teacherId: string,
    currentList: string[],
    setter: (v: string[]) => void
  ) {
    if (currentList.includes(teacherId)) {
      setter(currentList.filter((id) => id !== teacherId));
    } else {
      setter([...currentList, teacherId]);
    }
  }

  const columns: DataTableColumn<ClassItemWithDetails>[] = [
    {
      key: "name",
      header: "Class",
      sortable: true,
      sortValue: (c) => c.name,
      cell: (c) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-foreground">{c.name}</p>
          <p className="text-xs text-muted-foreground">
            {c.grade} • Section {c.section}
          </p>
        </div>
      ),
    },
    {
      key: "students",
      header: "Students",
      sortable: true,
      sortValue: (c) => c.activeStudentCount,
      cell: (c) => (
        <div className="text-sm">
          <span className="font-semibold text-foreground">{c.activeStudentCount}</span>
          <span className="text-xs text-muted-foreground ml-1">
            active ({c.totalStudentCount} total)
          </span>
        </div>
      ),
    },
    {
      key: "teachers",
      header: "Assigned Teachers",
      sortable: true,
      sortValue: (c) => c.teachers.length,
      cell: (c) =>
        c.teachers.length === 0 ? (
          <Badge variant="outline" className="text-xs text-status-leave border-status-leave-border bg-status-leave-bg">
            Unassigned
          </Badge>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {c.teachers.map((t) => (
              <Badge key={t.id} variant="secondary" className="text-xs">
                {t.name}
              </Badge>
            ))}
          </div>
        ),
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      cellClassName: "text-right",
      cell: (c) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link href={`/attendance?classId=${c.id}`}>
            <Button variant="outline" size="sm" className="min-h-9 gap-1 text-xs">
              <CalendarCheck className="size-3.5" />
              <span>Attend</span>
            </Button>
          </Link>
          <Link href={`/attendance/overview?classId=${c.id}`}>
            <Button variant="ghost" size="sm" className="min-h-9 gap-1 text-xs">
              <CalendarDays className="size-3.5" />
              <span>Grid</span>
            </Button>
          </Link>
          {isAdmin && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => openEditSheet(c)}
                aria-label={`Edit ${c.name}`}
              >
                <Edit2 className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setDeletingClass(c)}
                aria-label={`Delete ${c.name}`}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-4" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        title="Classes"
        description="Manage grade sections, homeroom teachers, and quick access to daily roll call."
        badge={
          <Badge variant="outline" className="gap-1 text-xs">
            {isAdmin ? <Shield className="size-3" /> : <GraduationCap className="size-3" />}
            {isAdmin ? "Admin" : "Teacher View"}
          </Badge>
        }
        actions={
          isAdmin && (
            <Button
              id="add-class-btn"
              onClick={() => setIsCreateOpen(true)}
              className="min-h-11 sm:min-h-9 gap-1.5 text-xs font-semibold"
            >
              <Plus className="size-4" />
              <span>Add Class</span>
            </Button>
          )
        }
      />

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="Total Classes"
          value={stats.totalClasses}
          icon={<School className="size-4" />}
        />
        <StatCard
          label="Active Students"
          value={stats.activeStudents}
          helper={`${stats.totalStudents} total enrolled`}
          icon={<Users className="size-4" />}
          tone="present"
        />
        <StatCard
          label="Assigned Teachers"
          value={stats.assignedTeachersCount}
          icon={<GraduationCap className="size-4" />}
          tone="info"
        />
        <StatCard
          label="Unassigned"
          value={stats.unassignedClasses}
          icon={<AlertCircle className="size-4" />}
          tone={stats.unassignedClasses > 0 ? "leave" : "neutral"}
        />
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search classes or teachers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 min-h-11 sm:min-h-9 text-sm"
          />
        </div>

        <select
          aria-label="Filter by grade"
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          className="min-h-11 sm:min-h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">All Grades</option>
          {uniqueGrades.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by teacher assignment"
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
          className="min-h-11 sm:min-h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">All Assignments</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="UNASSIGNED">Unassigned</option>
        </select>
      </div>

      {/* Responsive Data Table */}
      <DataTable
        data={filteredClasses}
        columns={columns}
        getRowKey={(c) => c.id}
        initialSortKey="name"
        emptyState={
          <EmptyState
            icon={<School className="size-5" />}
            title="No classes found"
            description="Adjust your filters or add a new class section."
            action={
              (search || gradeFilter !== "ALL" || teacherFilter !== "ALL") && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setGradeFilter("ALL");
                    setTeacherFilter("ALL");
                  }}
                  className="min-h-11 sm:min-h-9"
                >
                  Clear Filters
                </Button>
              )
            }
          />
        }
        renderMobileCard={(c) => (
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-foreground">{c.name}</h3>
                <p className="text-xs text-muted-foreground">
                  {c.activeStudentCount} active students
                </p>
              </div>
              {c.teachers.length === 0 ? (
                <Badge variant="outline" className="text-xs bg-status-leave-bg text-status-leave border-status-leave-border">
                  Unassigned
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-xs">
                  {c.teachers.length} teacher{c.teachers.length > 1 ? "s" : ""}
                </Badge>
              )}
            </div>

            {c.teachers.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {c.teachers.map((t) => (
                  <Badge key={t.id} variant="outline" className="text-xs">
                    {t.name}
                  </Badge>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
              <Link href={`/attendance?classId=${c.id}`} className="flex-1">
                <Button variant="outline" className="w-full min-h-11 gap-1.5 text-xs">
                  <CalendarCheck className="size-4" />
                  <span>Take Attendance</span>
                </Button>
              </Link>
              {isAdmin && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => openEditSheet(c)}
                    aria-label={`Edit ${c.name}`}
                    className="min-h-11 px-3"
                  >
                    <Edit2 className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDeletingClass(c)}
                    aria-label={`Delete ${c.name}`}
                    className="min-h-11 px-3 text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      />

      {/* Create Class Slide-Over Sheet */}
      <Sheet open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader className="border-b border-border">
            <SheetTitle>Add New Class</SheetTitle>
            <SheetDescription>
              Create a grade section and assign homeroom teachers.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleCreateClass} className="space-y-4 p-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="create-grade">Grade</Label>
                <select
                  id="create-grade"
                  value={createGrade}
                  onChange={(e) => setCreateGrade(e.target.value)}
                  className="w-full min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  {COMMON_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="create-section">Section</Label>
                <Input
                  id="create-section"
                  value={createSection}
                  onChange={(e) => setCreateSection(e.target.value)}
                  placeholder="A"
                  className="min-h-11"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={createUseCustom}
                  onChange={(e) => setCreateUseCustom(e.target.checked)}
                  className="rounded border-input"
                />
                <span>Use custom class name</span>
              </label>

              {createUseCustom ? (
                <Input
                  value={createCustomName}
                  onChange={(e) => setCreateCustomName(e.target.value)}
                  placeholder="e.g., Grade 8 Science"
                  className="min-h-11"
                  required
                />
              ) : (
                <p className="text-xs text-muted-foreground">
                  Display name:{" "}
                  <strong className="text-foreground">
                    {formatClassName(createGrade, createSection)}
                  </strong>
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Assign Teachers</Label>
              <div className="max-h-48 overflow-y-auto rounded-lg border border-border divide-y divide-border">
                {availableTeachers.length === 0 ? (
                  <p className="p-3 text-xs text-muted-foreground">No teachers available.</p>
                ) : (
                  availableTeachers.map((t) => (
                    <label
                      key={t.id}
                      className="flex items-center gap-3 p-3 text-sm hover:bg-muted/40 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={createTeacherIds.includes(t.id)}
                        onChange={() =>
                          toggleTeacherSelection(t.id, createTeacherIds, setCreateTeacherIds)
                        }
                      />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{t.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{t.email}</p>
                      </div>
                    </label>
                  ))
                )}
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
                <span>Create Class</span>
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Edit Class Slide-Over Sheet */}
      <Sheet
        open={editingClass !== null}
        onOpenChange={(open) => {
          if (!open) setEditingClass(null);
        }}
      >
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader className="border-b border-border">
            <SheetTitle>Edit Class</SheetTitle>
            <SheetDescription>Update class name and assigned teachers.</SheetDescription>
          </SheetHeader>

          <form onSubmit={handleUpdateClass} className="space-y-4 p-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-class-name">Class Name</Label>
              <Input
                id="edit-class-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="min-h-11"
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Assigned Teachers</Label>
              <div className="max-h-56 overflow-y-auto rounded-lg border border-border divide-y divide-border">
                {availableTeachers.map((t) => (
                  <label
                    key={t.id}
                    className="flex items-center gap-3 p-3 text-sm hover:bg-muted/40 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={editTeacherIds.includes(t.id)}
                      onChange={() =>
                        toggleTeacherSelection(t.id, editTeacherIds, setEditTeacherIds)
                      }
                    />
                    <div className="min-w-0">
                      <p className="font-medium truncate">{t.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{t.email}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <SheetFooter className="px-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingClass(null)}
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

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deletingClass !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingClass(null);
        }}
        variant="destructive"
        title={`Delete "${deletingClass?.name ?? ""}"?`}
        description={
          deletingClass && deletingClass.totalStudentCount > 0
            ? `This class currently has ${deletingClass.totalStudentCount} enrolled student(s). Reassign or remove them before deleting.`
            : "This action permanently removes the class section and cannot be undone."
        }
        confirmLabel="Delete Class"
        loading={isDeleting}
        onConfirm={handleDeleteClass}
      />
    </div>
  );
}
