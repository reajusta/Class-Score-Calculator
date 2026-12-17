"use client";

import * as React from "react";
import { useCourse } from "@/hooks/use-course";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, Scale } from "lucide-react";
import { cn } from "@/lib/utils";

export function WeightStatusBar() {
  const { calculations } = useCourse();
  const { totalWeight } = calculations;

  const difference = 100 - totalWeight;
  const isUnder = difference > 0.01;

  return (
    <div
      className={cn(
        "p-2 rounded-lg border",
        !isUnder && "bg-green-500/10 border-green-500/30",
        isUnder && "bg-amber-500/10 border-amber-500/30"
      )}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-1.5">
          {!isUnder ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
          ) : (
            <Scale className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          )}
          <span className="text-xs font-medium">
            Category Weights: {totalWeight.toFixed(1)}%
          </span>
        </div>
      </div>

      <Progress
        value={Math.min(totalWeight, 100)}
        className={cn(
          "h-1.5",
          !isUnder && "[&>div]:bg-green-500",
          isUnder && "[&>div]:bg-amber-500"
        )}
      />

      {isUnder && (
        <p className="text-[11px] mt-1 text-muted-foreground">
          {difference.toFixed(1)}% unallocated.
        </p>
      )}
    </div>
  );
}
