"use client";

import * as React from "react";
import type { Course, Category, Assignment, GradingMode } from "@/types/course";
import type { CalculationResult } from "@/types/calculations";
import { calculateCourseGrade } from "@/lib/calculations";
import { createDefaultCourse } from "@/constants/defaults";
import { generateId } from "@/lib/utils";
import { defaultAssignmentName } from "@/lib/assignment-names";
import type { CourseIndex } from "@/lib/persistence";
import {
  loadCourseFolderState,
  saveCourseFolderState,
  type CourseFolder,
  type CourseFolderState,
} from "@/lib/course-folders";
import {
  createRemoteStore,
  fetchAccount,
  localStore,
  signOutAndReload,
  type Account,
  type CourseStore,
  type RemoteCourseStore,
  type SyncStatus,
} from "@/lib/course-store";

// ============================================================================
// ACTIONS
// ============================================================================

type CourseAction =
  | { type: "SET_COURSE"; course: Course }
  | { type: "UPDATE_COURSE"; updates: Partial<Course> }
  | { type: "ADD_CATEGORY"; name: string; weight: number }
  | { type: "UPDATE_CATEGORY"; categoryId: string; updates: Partial<Category> }
  | { type: "DELETE_CATEGORY"; categoryId: string }
  | { type: "REORDER_CATEGORIES"; categoryIds: string[] }
  | { type: "ADD_ASSIGNMENT"; categoryId: string; assignment?: Partial<Assignment> }
  | { type: "UPDATE_ASSIGNMENT"; categoryId: string; assignmentId: string; updates: Partial<Assignment> }
  | { type: "DELETE_ASSIGNMENT"; categoryId: string; assignmentId: string }
  | { type: "DUPLICATE_ASSIGNMENT"; categoryId: string; assignmentId: string }
  | { type: "RESET_COURSE" };

// ============================================================================
// REDUCER
// ============================================================================

function courseReducer(state: Course, action: CourseAction): Course {
  const now = new Date().toISOString();

  switch (action.type) {
    case "SET_COURSE":
      return action.course;

    case "UPDATE_COURSE":
      return { ...state, ...action.updates, updatedAt: now };

    case "ADD_CATEGORY": {
      const newCategory: Category = {
        id: generateId(),
        name: action.name,
        weight: action.weight,
        assignments: [],
        order: state.categories.length,
      };
      return {
        ...state,
        categories: [...state.categories, newCategory],
        updatedAt: now,
      };
    }

    case "UPDATE_CATEGORY":
      return {
        ...state,
        categories: state.categories.map((cat) =>
          cat.id === action.categoryId ? { ...cat, ...action.updates } : cat
        ),
        updatedAt: now,
      };

    case "DELETE_CATEGORY":
      return {
        ...state,
        categories: state.categories
          .filter((cat) => cat.id !== action.categoryId)
          .map((cat, idx) => ({ ...cat, order: idx })),
        updatedAt: now,
      };

    case "REORDER_CATEGORIES": {
      const categoryMap = new Map(state.categories.map((c) => [c.id, c]));
      const listed = action.categoryIds
        .map((id) => categoryMap.get(id))
        .filter((c): c is Category => c !== undefined);
      // Categories missing from the list (stale or partial input) keep their
      // relative order at the end instead of being deleted.
      const listedIds = new Set(listed.map((c) => c.id));
      const unlisted = [...state.categories]
        .sort((a, b) => a.order - b.order)
        .filter((c) => !listedIds.has(c.id));
      const reordered = [...listed, ...unlisted].map((cat, idx) => ({ ...cat, order: idx }));
      return { ...state, categories: reordered, updatedAt: now };
    }

    case "ADD_ASSIGNMENT": {
      const category = state.categories.find((c) => c.id === action.categoryId);
      const newAssignment: Assignment = {
        id: generateId(),
        name:
          action.assignment?.name ||
          (category ? defaultAssignmentName(category) : "Assignment"),
        scoreEarned: action.assignment?.scoreEarned ?? null,
        pointsPossible: action.assignment?.pointsPossible ?? 100,
        status: action.assignment?.status ?? "graded",
        ...action.assignment,
      };
      return {
        ...state,
        categories: state.categories.map((cat) =>
          cat.id === action.categoryId
            ? { ...cat, assignments: [...cat.assignments, newAssignment] }
            : cat
        ),
        updatedAt: now,
      };
    }

    case "UPDATE_ASSIGNMENT":
      return {
        ...state,
        categories: state.categories.map((cat) =>
          cat.id === action.categoryId
            ? {
                ...cat,
                assignments: cat.assignments.map((a) =>
                  a.id === action.assignmentId ? { ...a, ...action.updates } : a
                ),
              }
            : cat
        ),
        updatedAt: now,
      };

    case "DELETE_ASSIGNMENT":
      return {
        ...state,
        categories: state.categories.map((cat) =>
          cat.id === action.categoryId
            ? { ...cat, assignments: cat.assignments.filter((a) => a.id !== action.assignmentId) }
            : cat
        ),
        updatedAt: now,
      };

    case "DUPLICATE_ASSIGNMENT": {
      return {
        ...state,
        categories: state.categories.map((cat) => {
          if (cat.id !== action.categoryId) return cat;
          const original = cat.assignments.find((a) => a.id === action.assignmentId);
          if (!original) return cat;
          const duplicate: Assignment = {
            ...original,
            id: generateId(),
            name: `${original.name} (copy)`,
          };
          return { ...cat, assignments: [...cat.assignments, duplicate] };
        }),
        updatedAt: now,
      };
    }

    case "RESET_COURSE":
      return {
        ...state,
        categories: [],
        updatedAt: now,
      };

    default:
      return state;
  }
}

// ============================================================================
// CONTEXT
// ============================================================================

export interface ImportResultSummary {
  imported: number;
  failed: number;
}

interface CourseContextValue {
  course: Course;
  courseList: CourseIndex[];
  folders: CourseFolder[];
  courseGrades: Record<string, number | null>;
  dispatch: React.Dispatch<CourseAction>;
  calculations: CalculationResult;
  isHydrated: boolean;
  // Accounts
  /** The signed-in account, or null when signed out. */
  account: Account | null;
  /** "remote" when courses are saved to the account. */
  storageKind: "local" | "remote";
  syncStatus: SyncStatus;
  syncError: string | null;
  /** Courses in this browser that can be copied into the account. */
  pendingImport: CourseIndex[];
  importLocalCourses: () => Promise<ImportResultSummary>;
  dismissImport: () => void;
  signOut: () => Promise<void>;
  // Course management
  createCourse: (name: string) => void;
  switchCourse: (id: string) => void;
  deleteCourse: (id: string) => void;
  createFolder: (name: string) => void;
  renameFolder: (folderId: string, name: string) => void;
  deleteFolder: (folderId: string) => void;
  moveCourseToFolder: (courseId: string, folderId: string | null) => void;
  // Convenience methods
  setCourse: (course: Course) => void;
  updateCourse: (updates: Partial<Course>) => void;
  addCategory: (name: string, weight: number) => void;
  updateCategory: (categoryId: string, updates: Partial<Category>) => void;
  deleteCategory: (categoryId: string) => void;
  /** Set display order; ids not listed keep their order at the end */
  reorderCategories: (categoryIds: string[]) => void;
  addAssignment: (categoryId: string, assignment?: Partial<Assignment>) => void;
  updateAssignment: (categoryId: string, assignmentId: string, updates: Partial<Assignment>) => void;
  deleteAssignment: (categoryId: string, assignmentId: string) => void;
  duplicateAssignment: (categoryId: string, assignmentId: string) => void;
  resetCourse: () => void;
  setGradingMode: (mode: GradingMode) => void;
  setTargetGrade: (target: number) => void;
  setAllowExtraCredit: (allow: boolean) => void;
}

const CourseContext = React.createContext<CourseContextValue | null>(null);

// ============================================================================
// HELPERS
// ============================================================================

function newDefaultCourse(name = "New Course"): Course {
  const course = createDefaultCourse(generateId(), new Date().toISOString());
  course.name = name.trim() || "New Course";
  return course;
}

/** The blank course the app makes on first visit. Not worth offering to import. */
function isUntouchedDefault(course: Course): boolean {
  return course.name === "New Course" && course.categories.length === 0;
}

function importDismissedKey(accountId: string): string {
  return `class-score-calculator-import-dismissed-${accountId}`;
}

function decorateCourseList(
  list: CourseIndex[],
  state: CourseFolderState,
  store: CourseStore,
  activeCourse?: Course
): CourseIndex[] {
  return list.map((entry) => {
    const savedCourse = entry.id === activeCourse?.id ? activeCourse : store.load(entry.id);
    return {
      ...entry,
      folderId: state.courseFolderIds[entry.id] ?? null,
      currentGrade: savedCourse ? calculateCourseGrade(savedCourse).currentGrade : null,
    };
  });
}

function wasImportDismissed(accountId: string): boolean {
  try {
    return localStorage.getItem(importDismissedKey(accountId)) === "1";
  } catch {
    return false;
  }
}

function markImportDismissed(accountId: string): void {
  try {
    localStorage.setItem(importDismissedKey(accountId), "1");
  } catch {
    // Not critical: the prompt shows again next time.
  }
}

/** Local courses worth offering to copy into the account. */
function importableLocalCourses(): CourseIndex[] {
  return localStore.list().filter((entry) => {
    const local = localStore.load(entry.id);
    return local !== null && !isUntouchedDefault(local);
  });
}

// ============================================================================
// PROVIDER
// ============================================================================

export function CourseProvider({ children }: { children: React.ReactNode }) {
  // Use a stable placeholder ID for SSR, will be replaced on client
  const [course, dispatch] = React.useReducer(
    courseReducer,
    null,
    () => createDefaultCourse("temp-id")
  );
  const [courseList, setCourseList] = React.useState<CourseIndex[]>([]);
  const [isHydrated, setIsHydrated] = React.useState(false);
  const [account, setAccount] = React.useState<Account | null>(null);
  const [storageKind, setStorageKind] = React.useState<"local" | "remote">("local");
  const [syncStatus, setSyncStatus] = React.useState<SyncStatus>("local");
  const [syncError, setSyncError] = React.useState<string | null>(null);
  const [pendingImport, setPendingImport] = React.useState<CourseIndex[]>([]);
  const [folderState, setFolderState] = React.useState<CourseFolderState>({ folders: [], courseFolderIds: {} });

  const storeRef = React.useRef<CourseStore>(localStore);
  const folderStateRef = React.useRef(folderState);
  const folderOwnerRef = React.useRef<string | null>(null);
  /** The latest edit that the 500 ms debounce hasn't saved yet. */
  const pendingSaveRef = React.useRef<Course | null>(null);

  // Pick a store (account or browser) and open a course.
  React.useEffect(() => {
    let cancelled = false;

    (async () => {
      const signedIn = await fetchAccount();
      let store: CourseStore = localStore;
      let loadError: string | null = null;

      if (signedIn) {
        try {
          store = await createRemoteStore((status, message) => {
            if (cancelled) return;
            setSyncStatus(status);
            setSyncError(message);
          });
        } catch {
          loadError =
            "Couldn't load your account's courses, so this browser's courses are shown. Changes are saved to this browser only. Reload to try again.";
        }
      }
      if (cancelled) return;

      storeRef.current = store;
      const folderOwner = signedIn?.id ?? null;
      const loadedFolderState = loadCourseFolderState(folderOwner);
      folderOwnerRef.current = folderOwner;
      folderStateRef.current = loadedFolderState;
      setFolderState(loadedFolderState);
      setAccount(signedIn);
      setStorageKind(store.kind);
      setSyncStatus(loadError ? "error" : store.kind === "remote" ? "saved" : "local");
      setSyncError(loadError);

      const list = store.list();
      const activeId = store.getActiveId();
      let toOpen = activeId ? store.load(activeId) : null;
      if (!toOpen && list.length > 0) {
        toOpen = store.load(list[0].id);
        if (toOpen) store.setActiveId(toOpen.id);
      }
      if (!toOpen) {
        toOpen = newDefaultCourse();
        await store.save(toOpen);
        if (cancelled) return;
        store.setActiveId(toOpen.id);
      }

      dispatch({ type: "SET_COURSE", course: toOpen });
      setCourseList(decorateCourseList(store.list(), loadedFolderState, store, toOpen));

      if (signedIn && store.kind === "remote" && !wasImportDismissed(signedIn.id)) {
        setPendingImport(importableLocalCourses());
      }
      setIsHydrated(true);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const refreshList = React.useCallback(() => {
    setCourseList(decorateCourseList(storeRef.current.list(), folderStateRef.current, storeRef.current));
  }, []);

  const updateFolderState = React.useCallback((update: (current: CourseFolderState) => CourseFolderState) => {
    const next = update(folderStateRef.current);
    folderStateRef.current = next;
    setFolderState(next);
    saveCourseFolderState(folderOwnerRef.current, next);
    setCourseList(decorateCourseList(storeRef.current.list(), next, storeRef.current));
  }, []);

  /** Save the pending edit now, e.g. before switching course or leaving. */
  const flushPending = React.useCallback(
    async (options?: { keepalive?: boolean }) => {
      const pending = pendingSaveRef.current;
      if (!pending) return;
      pendingSaveRef.current = null;
      await storeRef.current.save(pending, options);
      refreshList();
    },
    [refreshList]
  );

  // Save changes after 500 ms without edits.
  React.useEffect(() => {
    if (!isHydrated) return;
    pendingSaveRef.current = course;
    const timeoutId = setTimeout(() => {
      void flushPending();
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [course, isHydrated, flushPending]);

  // Don't lose the last edit if the tab closes inside the 500 ms window.
  React.useEffect(() => {
    const onPageHide = () => {
      void flushPending({ keepalive: true });
    };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, [flushPending]);

  // Calculate grades
  const calculations = React.useMemo(() => calculateCourseGrade(course), [course]);
  const courseGrades = React.useMemo(() => {
    const grades: Record<string, number | null> = {};
    for (const entry of courseList) {
      grades[entry.id] = entry.id === course.id
        ? calculations.currentGrade
        : entry.currentGrade ?? null;
    }
    return grades;
  }, [course, courseList, calculations]);
  // Course management functions
  const createCourse = React.useCallback(
    (name: string) => {
      void flushPending();
      const newCourse = newDefaultCourse(name);
      const store = storeRef.current;
      void store.save(newCourse);
      store.setActiveId(newCourse.id);
      dispatch({ type: "SET_COURSE", course: newCourse });
      refreshList();
    },
    [flushPending, refreshList]
  );

  const switchCourse = React.useCallback(
    (id: string) => {
      void flushPending();
      const store = storeRef.current;
      const courseToLoad = store.load(id);
      if (courseToLoad) {
        store.setActiveId(id);
        dispatch({ type: "SET_COURSE", course: courseToLoad });
      }
    },
    [flushPending]
  );

  const createFolder = React.useCallback((name: string) => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    updateFolderState((current) => ({
      ...current,
      folders: [...current.folders, { id: generateId(), name: trimmedName }],
    }));
  }, [updateFolderState]);

  const renameFolder = React.useCallback((folderId: string, name: string) => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    updateFolderState((current) => ({
      ...current,
      folders: current.folders.map((folder) =>
        folder.id === folderId ? { ...folder, name: trimmedName } : folder
      ),
    }));
  }, [updateFolderState]);

  const deleteFolder = React.useCallback((folderId: string) => {
    updateFolderState((current) => {
      const courseFolderIds = { ...current.courseFolderIds };
      for (const [courseId, assignedFolderId] of Object.entries(courseFolderIds)) {
        if (assignedFolderId === folderId) delete courseFolderIds[courseId];
      }
      return {
        folders: current.folders.filter((folder) => folder.id !== folderId),
        courseFolderIds,
      };
    });
  }, [updateFolderState]);

  const moveCourseToFolder = React.useCallback((courseId: string, folderId: string | null) => {
    if (folderId && !folderStateRef.current.folders.some((folder) => folder.id === folderId)) return;
    updateFolderState((current) => {
      const courseFolderIds = { ...current.courseFolderIds };
      if (folderId) courseFolderIds[courseId] = folderId;
      else delete courseFolderIds[courseId];
      return { ...current, courseFolderIds };
    });
  }, [updateFolderState]);

  const deleteCourseHandler = React.useCallback(
    (id: string) => {
      if (pendingSaveRef.current?.id === id) pendingSaveRef.current = null;
      void flushPending();
      const store = storeRef.current;
      void store.remove(id);
      const newList = store.list();
      updateFolderState((current) => {
        const courseFolderIds = { ...current.courseFolderIds };
        delete courseFolderIds[id];
        return { ...current, courseFolderIds };
      });
      setCourseList(decorateCourseList(newList, folderStateRef.current, storeRef.current, course.id === id ? undefined : course));

      // If we deleted the active course, switch to another or create new
      if (course.id === id) {
        const nextCourse = newList.length > 0 ? store.load(newList[0].id) : null;
        if (nextCourse) {
          store.setActiveId(nextCourse.id);
          dispatch({ type: "SET_COURSE", course: nextCourse });
        } else {
          const newCourse = newDefaultCourse();
          void store.save(newCourse);
          store.setActiveId(newCourse.id);
          dispatch({ type: "SET_COURSE", course: newCourse });
          refreshList();
        }
      }
    },
    [course, flushPending, refreshList, updateFolderState]
  );

  const importLocalCourses = React.useCallback(async (): Promise<ImportResultSummary> => {
    const store = storeRef.current;
    if (store.kind !== "remote" || !account) return { imported: 0, failed: 0 };

    const local = pendingImport
      .map((entry) => localStore.load(entry.id))
      .filter((c): c is Course => c !== null);
    const result = await (store as RemoteCourseStore).importCourses(local);

    // Moved, not copied: the browser may be a shared computer.
    for (const id of result.importedOriginalIds) localStore.remove(id);
    refreshList();

    const remaining = importableLocalCourses();
    setPendingImport(remaining);
    if (remaining.length === 0) markImportDismissed(account.id);
    return { imported: result.imported.length, failed: result.failed };
  }, [account, pendingImport, refreshList]);

  const dismissImport = React.useCallback(() => {
    if (account) markImportDismissed(account.id);
    setPendingImport([]);
  }, [account]);

  const signOut = React.useCallback(async () => {
    // Finish saving before the session ends, or the save would be refused.
    await flushPending();
    await signOutAndReload();
  }, [flushPending]);

  // Convenience methods
  const value: CourseContextValue = React.useMemo(
    () => ({
      course,
      courseList,
      folders: folderState.folders,
      courseGrades,
      dispatch,
      calculations,
      isHydrated,
      account,
      storageKind,
      syncStatus,
      syncError,
      pendingImport,
      importLocalCourses,
      dismissImport,
      signOut,
      createCourse,
      switchCourse,
      deleteCourse: deleteCourseHandler,
      createFolder,
      renameFolder,
      deleteFolder,
      moveCourseToFolder,
      setCourse: (c) => dispatch({ type: "SET_COURSE", course: c }),
      updateCourse: (updates) => dispatch({ type: "UPDATE_COURSE", updates }),
      addCategory: (name, weight) => dispatch({ type: "ADD_CATEGORY", name, weight }),
      updateCategory: (categoryId, updates) =>
        dispatch({ type: "UPDATE_CATEGORY", categoryId, updates }),
      deleteCategory: (categoryId) => dispatch({ type: "DELETE_CATEGORY", categoryId }),
      reorderCategories: (categoryIds) => dispatch({ type: "REORDER_CATEGORIES", categoryIds }),
      addAssignment: (categoryId, assignment) =>
        dispatch({ type: "ADD_ASSIGNMENT", categoryId, assignment }),
      updateAssignment: (categoryId, assignmentId, updates) =>
        dispatch({ type: "UPDATE_ASSIGNMENT", categoryId, assignmentId, updates }),
      deleteAssignment: (categoryId, assignmentId) =>
        dispatch({ type: "DELETE_ASSIGNMENT", categoryId, assignmentId }),
      duplicateAssignment: (categoryId, assignmentId) =>
        dispatch({ type: "DUPLICATE_ASSIGNMENT", categoryId, assignmentId }),
      resetCourse: () => dispatch({ type: "RESET_COURSE" }),
      setGradingMode: (mode) => dispatch({ type: "UPDATE_COURSE", updates: { gradingMode: mode } }),
      setTargetGrade: (target) =>
        dispatch({ type: "UPDATE_COURSE", updates: { targetGrade: target } }),
      setAllowExtraCredit: (allow) =>
        dispatch({ type: "UPDATE_COURSE", updates: { allowExtraCredit: allow } }),
    }),
    [
      course,
      courseList,
      folderState,
      courseGrades,
      calculations,
      isHydrated,
      account,
      storageKind,
      syncStatus,
      syncError,
      pendingImport,
      importLocalCourses,
      dismissImport,
      signOut,
      createCourse,
      switchCourse,
      deleteCourseHandler,
      createFolder,
      renameFolder,
      deleteFolder,
      moveCourseToFolder,
    ]
  );

  return <CourseContext.Provider value={value}>{children}</CourseContext.Provider>;
}

// ============================================================================
// HOOK
// ============================================================================

export function useCourse() {
  const context = React.useContext(CourseContext);
  if (!context) {
    throw new Error("useCourse must be used within a CourseProvider");
  }
  return context;
}
