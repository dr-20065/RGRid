import { Droplets, HeartPulse, RadioTower, Siren, type LucideIcon } from "lucide-react";
import type { DepartmentId, PowerStatus, Priority } from "@/lib/grid";

export const DEPARTMENT_META: Record<DepartmentId, { icon: LucideIcon; color: string; short: string }> = {
  hospital: { icon: HeartPulse, color: "var(--chart-3)", short: "Hospital" },
  water: { icon: Droplets, color: "var(--chart-1)", short: "Water" },
  emergency: { icon: Siren, color: "var(--chart-4)", short: "Emergency" },
  telecom: { icon: RadioTower, color: "var(--chart-2)", short: "Telecom" },
};

export const PRIORITY_BADGE: Record<Priority, "critical" | "high" | "medium" | "low"> = {
  Critical: "critical",
  High: "high",
  Medium: "medium",
  Low: "low",
};

export const STATUS_STYLE: Record<PowerStatus, { text: string; label: string }> = {
  Stable: { text: "text-success", label: "Stable" },
  Constrained: { text: "text-warning", label: "Constrained" },
  Critical: { text: "text-destructive", label: "Shortage" },
};

export const formatMW = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)} MW`;

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
