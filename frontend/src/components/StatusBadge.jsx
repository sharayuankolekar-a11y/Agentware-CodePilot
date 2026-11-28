import React from "react";
import {
  CheckCircle2,
  Loader2,
  ShieldAlert,
  OctagonAlert,
  XCircle,
  Clock,
} from "lucide-react";
import { getStatusMeta } from "../utils/taskHelpers";

const ICONS = {
  completed: CheckCircle2,
  running: Loader2,
  testing: Loader2,
  security: ShieldAlert,
  killed: OctagonAlert,
  failed: XCircle,
  pending: Clock,
};

export default function StatusBadge({ status, size = "sm" }) {
  const meta = getStatusMeta(status);
  const Icon = ICONS[meta.key] || Clock;
  const isSpinning = meta.key === "running" || meta.key === "testing";
  const sizeClass =
    size === "xs"
      ? "text-[11px] px-2 py-0.5 gap-1"
      : "text-xs px-2.5 py-1 gap-1.5";

  return (
    <span
      className={`inline-flex items-center font-mono font-medium rounded-md border whitespace-nowrap ${sizeClass} ${meta.badgeClass}`}
    >
      <Icon
        className={`w-3.5 h-3.5 shrink-0 ${isSpinning ? "animate-spin" : ""}`}
        aria-hidden="true"
      />
      <span>{meta.label}</span>
    </span>
  );
}
