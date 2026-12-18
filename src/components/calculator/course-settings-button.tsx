"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Settings, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CourseSetupCard } from "@/components/calculator/course-setup-card";

export function CourseSettingsButton() {
  const [mounted, setMounted] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  const show = () => {
    setMounted(true);
    requestAnimationFrame(() => setOpen(true));
  };

  const close = () => setOpen(false);

  React.useEffect(() => {
    if (!mounted) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mounted]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <Button variant="ghost" onClick={show}>
        <Settings className="mr-2 h-4 w-4" />
        Course settings
      </Button>
      {mounted && typeof document !== "undefined" && createPortal(
        <div
          className={`course-settings-overlay fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-sm ${open ? "bg-foreground/20 opacity-100" : "bg-foreground/0 opacity-0"}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
          onTransitionEnd={(event) => {
            if (event.target === event.currentTarget && !open) setMounted(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-settings-dialog-title"
            className={`course-settings-panel relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-card transition-all duration-200 ease-out ${open ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-[0.98] opacity-0"}`}
          >
            <Button variant="ghost" size="icon" className="absolute right-3 top-3 z-10" onClick={close} aria-label="Close course settings">
              <X className="h-4 w-4" />
            </Button>
            <div id="course-settings-dialog-title" className="sr-only">Course Settings</div>
            <CourseSetupCard />
          </section>
        </div>,
        document.body
      )}
    </>
  );
}
