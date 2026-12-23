"use client";

import * as React from "react";
import { AccountControls } from "@/components/auth/account-controls";
import { useCourse } from "@/hooks/use-course";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Calculator, ChevronDown, ChevronLeft, ChevronRight, Folder, FolderOpen, FolderPlus, GripVertical, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";

const UNFILED_ID = null;

export function CourseSelector() {
  const {
    course,
    courseList,
    folders,
    courseGrades,
    isHydrated,
    createCourse,
    switchCourse,
    deleteCourse,
    createFolder,
    renameFolder,
    deleteFolder,
    moveCourseToFolder,
  } = useCourse();

  const [expandedFolders, setExpandedFolders] = React.useState<Record<string, boolean>>({});
  const [isCreatingCourse, setIsCreatingCourse] = React.useState(false);
  const [newCourseName, setNewCourseName] = React.useState("");
  const [isCreatingFolder, setIsCreatingFolder] = React.useState(false);
  const [newFolderName, setNewFolderName] = React.useState("");
  const [editingFolderId, setEditingFolderId] = React.useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = React.useState("");
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const [dropFolderId, setDropFolderId] = React.useState<string | null | undefined>(undefined);
  const [announcement, setAnnouncement] = React.useState("");

  const sortedCourses = React.useMemo(
    () => [...courseList].sort((a, b) => a.name.localeCompare(b.name)),
    [courseList]
  );

  const handleCreateCourse = (event: React.FormEvent) => {
    event.preventDefault();
    const name = newCourseName.trim();
    if (!name) return;
    createCourse(name);
    setNewCourseName("");
    setIsCreatingCourse(false);
  };

  const handleCreateFolder = (event: React.FormEvent) => {
    event.preventDefault();
    const name = newFolderName.trim();
    if (!name) return;
    createFolder(name);
    setNewFolderName("");
    setIsCreatingFolder(false);
  };

  const handleRenameFolder = (event: React.FormEvent, folderId: string) => {
    event.preventDefault();
    const name = editingFolderName.trim();
    if (name) renameFolder(folderId, name);
    setEditingFolderId(null);
  };

  const onCourseDragStart = (event: React.DragEvent<HTMLDivElement>, courseId: string) => {
    event.dataTransfer.setData("text/plain", courseId);
    event.dataTransfer.effectAllowed = "move";
  };

  const onFolderDragOver = (event: React.DragEvent<HTMLDivElement>, folderId: string | null) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropFolderId(folderId);
  };

  const onFolderDrop = (event: React.DragEvent<HTMLDivElement>, folderId: string | null) => {
    event.preventDefault();
    const courseId = event.dataTransfer.getData("text/plain");
    const movedCourse = courseList.find((entry) => entry.id === courseId);
    if (movedCourse && movedCourse.folderId !== folderId) {
      moveCourseToFolder(courseId, folderId);
      const destination = folders.find((folder) => folder.id === folderId)?.name ?? "Unfiled";
      setAnnouncement(`${movedCourse.name} moved to ${destination}.`);
    }
    setDropFolderId(undefined);
  };

  const folderRows = [
    ...folders.map((folder) => ({ id: folder.id as string | null, name: folder.name, isUnfiled: false })),
    { id: UNFILED_ID, name: "Unfiled", isUnfiled: true },
  ];

  const folderAverage = (folderId: string | null) => {
    const grades = sortedCourses
      .filter((entry) => (entry.folderId ?? null) === folderId)
      .map((entry) => courseGrades[entry.id])
      .filter((grade): grade is number => grade !== null && Number.isFinite(grade));
    return grades.length
      ? `${(grades.reduce((sum, grade) => sum + grade, 0) / grades.length).toFixed(1)}%`
      : "—";
  };

  return (
    <aside className={`flex max-h-[55vh] w-full shrink-0 flex-col border-b bg-card transition-[width] duration-200 md:sticky md:top-0 md:h-screen md:max-h-none md:border-b-0 md:border-r ${isCollapsed ? "md:w-16" : "md:w-64"}`}>
      <div className={`flex items-center px-3 pb-4 pt-4 md:px-3 md:pt-5 ${isCollapsed ? "flex-col gap-2" : "justify-between gap-2"}`}>
        <div className={`flex items-center gap-3 ${isCollapsed ? "justify-center" : "min-w-0"}`}>
          <div className="rounded-lg bg-primary p-2 text-primary-foreground">
            <Calculator className="h-5 w-5" />
          </div>
          {!isCollapsed && <span className="text-sm font-semibold leading-tight">Class Score<br />Calculator</span>}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="hidden shrink-0 md:inline-flex"
          onClick={() => setIsCollapsed((collapsed) => !collapsed)}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      <div className={`flex flex-col gap-2 pb-3 ${isCollapsed ? "items-center px-2" : "px-3"}`}>
        <Button className={isCollapsed ? "h-9 w-9 px-0" : "w-full justify-start"} variant="outline" size="sm" onClick={() => {
          if (isCollapsed) setIsCollapsed(false);
          setIsCreatingCourse((open) => !open);
        }} disabled={!isHydrated} aria-label="New course" title={isCollapsed ? "New course" : undefined}>
          <Plus className={isCollapsed ? "h-4 w-4" : "mr-2 h-4 w-4"} />
          <span className={isCollapsed ? "sr-only" : ""}>New course</span>
        </Button>
        <Button className={isCollapsed ? "h-9 w-9 px-0" : "w-full justify-start"} variant="outline" size="sm" onClick={() => {
          if (isCollapsed) setIsCollapsed(false);
          setIsCreatingFolder((open) => !open);
        }} disabled={!isHydrated} aria-label="New folder" title={isCollapsed ? "New folder" : undefined}>
          <FolderPlus className={isCollapsed ? "h-4 w-4" : "mr-2 h-4 w-4 shrink-0"} />
          <span className={isCollapsed ? "sr-only" : ""}>New folder</span>
        </Button>
      </div>

      {isCreatingCourse && !isCollapsed && (
        <form className="mx-3 mb-3 space-y-2 rounded-lg border bg-card p-3" onSubmit={handleCreateCourse}>
          <label className="text-xs font-medium" htmlFor="new-course-name">Course name</label>
          <Input id="new-course-name" autoFocus value={newCourseName} onChange={(event) => setNewCourseName(event.target.value)} placeholder="e.g. Chemistry" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsCreatingCourse(false)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={!newCourseName.trim()}>Create</Button>
          </div>
        </form>
      )}

      {isCreatingFolder && !isCollapsed && (
        <form className="mx-3 mb-3 space-y-2 rounded-lg border bg-card p-3" onSubmit={handleCreateFolder}>
          <label className="text-xs font-medium" htmlFor="new-folder-name">Folder name</label>
          <Input id="new-folder-name" autoFocus value={newFolderName} onChange={(event) => setNewFolderName(event.target.value)} placeholder="e.g. Fall 2026" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsCreatingFolder(false)}>Cancel</Button>
            <Button type="submit" size="sm" disabled={!newFolderName.trim()}>Create folder</Button>
          </div>
        </form>
      )}

      {!isCollapsed && <div className="mb-2 mt-1 flex items-center justify-between px-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        <span>Folders &amp; courses</span>
      </div>}

      <div className={`min-h-0 flex-1 space-y-1 overflow-y-auto pb-3 ${isCollapsed ? "px-1" : "px-2"}`}>
        {folderRows.map((folder) => {
          const rows = sortedCourses.filter((entry) => (entry.folderId ?? null) === folder.id);
          const expanded = expandedFolders[folder.id ?? "unfiled"] ?? true;
          const isDropTarget = dropFolderId === folder.id;

          return (
            <Collapsible
              key={folder.id ?? "unfiled"}
              open={expanded}
              onOpenChange={(open) =>
                setExpandedFolders((current) => ({
                  ...current,
                  [folder.id ?? "unfiled"]: isCollapsed || open,
                }))
              }
            >
              <div
                className={`rounded-lg transition-colors ${isDropTarget ? "bg-primary/10 ring-2 ring-primary/50" : ""}`}
                onDragOver={(event) => onFolderDragOver(event, folder.id)}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node)) setDropFolderId(undefined);
                }}
                onDrop={(event) => onFolderDrop(event, folder.id)}
              >
                <div className={`flex min-w-0 items-center gap-1 rounded-lg py-1 hover:bg-accent/60 ${isCollapsed ? "justify-center px-0" : "px-1"}`}>
                  {!isCollapsed && !folder.isUnfiled && editingFolderId === folder.id ? (
                    <form className="min-w-0 flex-1" onSubmit={(event) => handleRenameFolder(event, folder.id!)}>
                      <Input
                        autoFocus
                        className="h-7 px-2 text-xs"
                        value={editingFolderName}
                        onChange={(event) => setEditingFolderName(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Escape") setEditingFolderId(null);
                        }}
                        aria-label="Folder name"
                      />
                      <div className="mt-1 flex gap-1">
                        <Button type="submit" size="sm" className="h-7" disabled={!editingFolderName.trim()}>Save</Button>
                        <Button type="button" variant="ghost" size="sm" className="h-7" onClick={() => setEditingFolderId(null)}>Cancel</Button>
                      </div>
                    </form>
                  ) : (
                    <CollapsibleTrigger asChild>
                      <Button
                        variant="ghost"
                        className={isCollapsed ? "h-9 w-9 justify-center px-0" : "h-9 min-w-0 flex-1 justify-start gap-2 px-2 text-left"}
                        onClick={() => {
                          if (isCollapsed) setIsCollapsed(false);
                        }}
                        aria-label={folder.name}
                        title={isCollapsed ? folder.name : undefined}
                      >
                        {!isCollapsed && (expanded ? <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />)}
                        {expanded ? <FolderOpen className="h-4 w-4 shrink-0 text-primary" /> : <Folder className="h-4 w-4 shrink-0 text-primary" />}
                        {!isCollapsed && <span className="truncate text-xs font-medium">{folder.name}</span>}
                      </Button>
                    </CollapsibleTrigger>
                  )}
                  {!isCollapsed && <span className="shrink-0 px-1 text-[10px] font-semibold tabular-nums text-muted-foreground" title={`Average grade across courses in ${folder.name}`}>
                    {folderAverage(folder.id)}
                  </span>}
                  {!isCollapsed && !folder.isUnfiled && (
                    <details className="relative shrink-0">
                      <summary className="flex h-7 w-7 cursor-pointer list-none items-center justify-center rounded-md text-muted-foreground hover:bg-accent" aria-label={`Folder actions for ${folder.name}`} title="Folder actions">
                        <MoreHorizontal className="h-4 w-4" />
                      </summary>
                      <div className="absolute right-0 z-20 mt-1 w-36 rounded-md border bg-popover p-1 shadow-md">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full justify-start"
                          onClick={(event) => {
                            event.currentTarget.closest("details")?.removeAttribute("open");
                            setEditingFolderId(folder.id);
                            setEditingFolderName(folder.name);
                            setExpandedFolders((current) => ({ ...current, [folder.id!]: true }));
                          }}
                        >
                          <Pencil className="mr-2 h-3.5 w-3.5" /> Rename folder
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="w-full justify-start text-destructive">
                              <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete folder
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete “{folder.name}”?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Delete this folder? Its {rows.length === 1 ? "course will" : "courses will"} be moved to Unfiled. Course data will not be deleted.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteFolder(folder.id!)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                Delete folder
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </details>
                  )}
                </div>

                {!isCollapsed && <CollapsibleContent className="space-y-0.5 pb-1 pl-5">
                  {rows.length === 0 ? (
                    <div className="px-3 py-2 text-[11px] text-muted-foreground">
                      {folder.isUnfiled ? "No unfiled courses" : "Drop a course here"}
                    </div>
                  ) : rows.map((entry) => {
                    const isCurrent = entry.id === course.id;
                    const grade = courseGrades[entry.id];
                    return (
                      <div
                        key={entry.id}
                        draggable
                        onDragStart={(event) => onCourseDragStart(event, entry.id)}
                        className={`group flex min-w-0 items-center gap-1 rounded-md ${isCurrent ? "bg-primary/10" : "hover:bg-accent/60"}`}
                        title="Drag this course onto a folder to move it"
                      >
                        <Button
                          variant="ghost"
                          className="h-8 min-w-0 flex-1 justify-start gap-2 px-2 text-left"
                          onClick={() => switchCourse(entry.id)}
                          aria-current={isCurrent ? "page" : undefined}
                        >
                          <GripVertical className="h-3 w-3 shrink-0 cursor-grab text-muted-foreground/60" aria-hidden="true" />
                          <span className="truncate text-xs">{entry.name}</span>
                          <span className="ml-auto shrink-0 text-[10px] tabular-nums text-muted-foreground">{grade === null || grade === undefined ? "—" : `${grade.toFixed(1)}%`}</span>
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-muted-foreground opacity-100 hover:text-destructive md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100" aria-label={`Delete ${entry.name}`} title={`Delete ${entry.name}`} disabled={courseList.length <= 1}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete “{entry.name}”?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete “{entry.name}”? This will permanently delete its categories and assignments.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteCourse(entry.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                Delete course
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    );
                  })}
                </CollapsibleContent>}
              </div>
            </Collapsible>
          );
        })}
      </div>

      {announcement && <p className="sr-only" role="status" aria-live="polite">{announcement}</p>}

      <div className="mt-auto border-t px-3 py-3">
        <AccountControls compact={isCollapsed} />
      </div>

    </aside>
  );
}
