"use client";

import * as React from "react";
import { Providers } from "./providers";
import { CourseHeader } from "@/components/calculator/course-header";
import { CategoryEditor } from "@/components/calculator/category-editor";
import { ResultsSummary } from "@/components/calculator/results-summary";
import { ProgressDonut, CategoryBarChart } from "@/components/charts/grade-charts";
import { ScenarioPlanner } from "@/components/calculator/scenario-planner";
import { CourseSelector } from "@/components/calculator/course-selector";
import { WeightStatusBar } from "@/components/calculator/weight-status-bar";
import { CourseSettingsButton } from "@/components/calculator/course-settings-button";
import { useCourse } from "@/hooks/use-course";

function Calculator() {
  const { course, courseList, folders } = useCourse();
  const activeCourseFolderId = courseList.find((entry) => entry.id === course.id)?.folderId;
  const activeCourseFolder = folders.find((folder) => folder.id === activeCourseFolderId);
  const showCategoryContributions =
    course.gradingMode === "categoryWeighted" && course.categories.length > 0;

  // Initialize theme from system preference (runs only on client)
  const [theme, setTheme] = React.useState<"light" | "dark" | null>(null);
  const [mounted, setMounted] = React.useState(false);

  // Set initial theme on mount
  React.useEffect(() => {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(prefersDark ? "dark" : "light");
    setMounted(true);
  }, []);

  // Apply theme to document when it changes
  React.useEffect(() => {
    if (theme === null) return;
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  // Don't render until mounted to avoid hydration mismatch
  if (!mounted || theme === null) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground md:flex-row">
      <CourseSelector />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <CourseHeader theme={theme} setTheme={setTheme} />

        <main className="container mx-auto w-full flex-1 px-4 py-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="min-w-0">
              {activeCourseFolder && (
                <p className="mb-1 text-sm font-medium text-muted-foreground">{activeCourseFolder.name}</p>
              )}
              <h1 className="break-words text-3xl font-semibold tracking-tight sm:text-4xl">{course.name}</h1>
              <p className="mt-1 text-sm text-muted-foreground">Course grade and assignments</p>
            </div>
            <div className="shrink-0">
              <CourseSettingsButton />
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Left Column - Settings and Categories */}
            <div className="lg:col-span-2 space-y-6">
              {course.gradingMode === "categoryWeighted" && <WeightStatusBar />}
              <CategoryEditor />
            </div>

            {/* Right Column - Results and Charts */}
            <div className="lg:col-span-3 space-y-6">
              <ResultsSummary />
              <div className={showCategoryContributions ? "grid grid-cols-1 xl:grid-cols-2 gap-6" : "space-y-6"}>
                <ProgressDonut />
                {showCategoryContributions && <CategoryBarChart />}
              </div>
              <ScenarioPlanner />
            </div>
          </div>
        </main>

        <footer className="border-t mt-12 py-6">
          <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
            <p>
              Class Score Calculator — Calculate and track your course grades.
            </p>
            <p className="mt-1">
              Data is stored locally in your browser. No account required.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Providers>
      <Calculator />
    </Providers>
  );
}
