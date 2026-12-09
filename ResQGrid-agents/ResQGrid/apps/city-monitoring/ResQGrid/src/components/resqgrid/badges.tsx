import { cn } from "@/lib/utils";
import { STATUS_META, type AreaStatus, type Priority } from "@/lib/city-data";

const STATUS_CLS: Record<AreaStatus, string> = {
  normal: "bg-status-normal/15 text-status-normal",
  warning: "bg-status-warning/25 text-status-warning-foreground",
  high: "bg-status-high/15 text-status-high",
  critical: "bg-status-critical/15 text-status-critical",
};

export const STATUS_DOT: Record<AreaStatus, string> = {
  normal: "bg-status-normal",
  warning: "bg-status-warning",
  high: "bg-status-high",
  critical: "bg-status-critical",
};

export const STATUS_TEXT: Record<AreaStatus, string> = {
  normal: "text-status-normal",
  warning: "text-status-warning-foreground",
  high: "text-status-high",
  critical: "text-status-critical",
};

export function StatusBadge({ status, className }: { status: AreaStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold",
        STATUS_CLS[status],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", STATUS_DOT[status])} />
      {STATUS_META[status].label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const p1 = priority.startsWith("P1");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold",
        p1 ? "border-status-critical/30 text-status-critical" : "text-muted-foreground",
      )}
    >
      {priority}
    </span>
  );
}

export function SourceBadge({ source }: { source: "real" | "simulated" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold",
        source === "real" ? "bg-accent text-accent-foreground" : "bg-status-warning/25 text-status-warning-foreground",
      )}
    >
      {source === "real" ? "Verified facility" : "Simulated"}
    </span>
  );
}
