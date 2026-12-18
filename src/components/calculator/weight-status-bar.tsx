"use client";

import * as React from "react";
import { useCourse } from "@/hooks/use-course";
import { Progress } from "@/components/ui/progress";

export function WeightStatusBar() {
  const { calculations } = useCourse();
  const { totalWeight } = calculations;

  const difference = 100 - totalWeight;
  const isUnder = difference > 0.01;

  return (
    <div
      className="rounded-2xl bg-card p-3"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium">
            Category Weights: {totalWeight.toFixed(1)}%
          </span>
        </div>
      </div>

      <Progress
        value={Math.min(totalWeight, 100)}
        className="h-1.5 [&>div]:bg-primary"
      />

      {isUnder && (
        <p className="text-[11px] mt-1 text-muted-foreground">
          {difference.toFixed(1)}% unallocated.
        </p>
      )}
    </div>
  );
}
