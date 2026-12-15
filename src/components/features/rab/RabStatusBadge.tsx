import React from "react";
import { RAB_STATUS_LABELS } from "@/lib/rab-format";
import { cn } from "@/lib/utils";
import type { RabStatus } from "@/types/rab";

const STATUS_CLASSES: Record<RabStatus, string> = {
  draft: "bg-amber-50 text-amber-700 border-amber-200",
  submitted: "bg-blue-50 text-blue-700 border-blue-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

export const RabStatusBadge = ({ status }: { status: RabStatus }) => (
  <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold", STATUS_CLASSES[status])}>
    {RAB_STATUS_LABELS[status] ?? status}
  </span>
);
