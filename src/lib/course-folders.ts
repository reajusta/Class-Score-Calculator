export interface CourseFolder {
  id: string;
  name: string;
}

export interface CourseFolderState {
  folders: CourseFolder[];
  courseFolderIds: Record<string, string>;
}

const STORAGE_PREFIX = "class-score-calculator-folders";

export function loadCourseFolderState(ownerId: string | null): CourseFolderState {
  if (typeof window === "undefined") return { folders: [], courseFolderIds: {} };

  try {
    const scope = ownerId ?? "local";
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}:${scope}`);
    if (!raw) return { folders: [], courseFolderIds: {} };

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { folders: [], courseFolderIds: {} };

    const value = parsed as Partial<CourseFolderState>;
    const folders = Array.isArray(value.folders)
      ? value.folders.filter(
          (folder): folder is CourseFolder =>
            !!folder &&
            typeof folder.id === "string" &&
            typeof folder.name === "string" &&
            !!folder.name.trim()
        )
      : [];
    const courseFolderIds =
      value.courseFolderIds && typeof value.courseFolderIds === "object"
        ? Object.fromEntries(
            Object.entries(value.courseFolderIds).filter(
              ([courseId, folderId]) => typeof courseId === "string" && typeof folderId === "string"
            )
          )
        : {};

    return { folders, courseFolderIds };
  } catch {
    return { folders: [], courseFolderIds: {} };
  }
}

export function saveCourseFolderState(ownerId: string | null, state: CourseFolderState): void {
  if (typeof window === "undefined") return;

  try {
    const scope = ownerId ?? "local";
    window.localStorage.setItem(`${STORAGE_PREFIX}:${scope}`, JSON.stringify(state));
  } catch (error) {
    console.error("Failed to save course folders:", error);
  }
}
