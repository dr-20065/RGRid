import { AlertOctagon, AlertTriangle, Building2, CheckCircle2, MapPinned } from "lucide-react";
import type { Summary } from "@/lib/city-data";
import { cn } from "@/lib/utils";

export function StatCards({ summary }: { summary: Summary }) {
  const cards = [
    { label: "Monitored areas", value: summary.total, note: "Visakhapatnam zones", icon: MapPinned, tone: "text-primary bg-accent", bar: "bg-primary" },
    { label: "Normal areas", value: summary.normal, note: "Supply ≥ 90%", icon: CheckCircle2, tone: "text-status-normal bg-status-normal/12", bar: "bg-status-normal" },
    {
      label: "Warning areas",
      value: summary.warning + summary.high,
      note: `${summary.warning} warning · ${summary.high} high alert`,
      icon: AlertTriangle,
      tone: "text-status-high bg-status-high/12",
      bar: "bg-status-high",
    },
    { label: "Critical areas", value: summary.critical, note: "Supply below 60%", icon: AlertOctagon, tone: "text-status-critical bg-status-critical/12", bar: "bg-status-critical" },
    { label: "Critical service sites", value: summary.facilities, note: "Across 6 categories", icon: Building2, tone: "text-secondary-foreground bg-secondary", bar: "bg-secondary-foreground" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {cards.map((c) => (
        <div key={c.label} className="relative overflow-hidden rounded-xl border bg-card p-4 shadow-panel">
          <div className={cn("absolute inset-x-0 top-0 h-0.5", c.bar)} />
          <div className="flex items-start justify-between gap-2">
            <div className="text-xs font-semibold text-muted-foreground">{c.label}</div>
            <div className={cn("grid size-8 place-items-center rounded-lg", c.tone)}>
              <c.icon className="size-4" />
            </div>
          </div>
          <div className="mt-2 font-mono text-3xl font-bold tracking-tight tabular">{c.value}</div>
          <div className="mt-1 text-[11px] text-muted-foreground">{c.note}</div>
        </div>
      ))}
    </div>
  );
}
