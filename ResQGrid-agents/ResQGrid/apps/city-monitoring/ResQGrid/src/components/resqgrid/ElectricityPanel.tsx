import { BatteryWarning, Gauge, Zap } from "lucide-react";
import type { AreaView } from "@/hooks/use-city-grid";
import { cn } from "@/lib/utils";
import { STATUS_DOT, STATUS_TEXT, StatusBadge } from "./badges";

const SUPPLY_LABEL = {
  normal: "Stable supply",
  warning: "Load balancing",
  high: "Rotational cuts",
  critical: "Severe shortage",
} as const;

export function SupplyBar({ area, className }: { area: AreaView; className?: string }) {
  return (
    <div className={cn("relative h-2 w-full overflow-hidden rounded-full bg-muted", className)}>
      <div
        className={cn("h-full rounded-full transition-all duration-700", STATUS_DOT[area.status])}
        style={{ width: `${area.pct}%` }}
      />
    </div>
  );
}

export function CityTotals({ areas }: { areas: AreaView[] }) {
  const available = areas.reduce((s, a) => s + a.available, 0);
  const demand = areas.reduce((s, a) => s + a.demand, 0);
  const pct = Math.min(100, (available / demand) * 100);
  const items = [
    { label: "Total available", value: `${available.toFixed(1)} MW`, icon: Zap, cls: "text-primary" },
    { label: "Current demand", value: `${demand.toFixed(1)} MW`, icon: Gauge, cls: "text-foreground" },
    { label: "City supply", value: `${pct.toFixed(1)}%`, icon: Gauge, cls: "text-status-high" },
    { label: "Power shortage", value: `${Math.max(0, demand - available).toFixed(1)} MW`, icon: BatteryWarning, cls: "text-status-critical" },
  ];
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className="bg-card px-4 py-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <i.icon className="size-3.5" /> {i.label}
          </div>
          <div className={cn("mt-1 font-mono text-xl font-bold tabular", i.cls)}>{i.value}</div>
        </div>
      ))}
    </div>
  );
}

export function ElectricityTable({
  areas,
  selectedId,
  onSelect,
}: {
  areas: AreaView[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-sm [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
        <thead>
          <tr className="border-b text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <th className="py-2.5 pl-2 pr-3">Area</th>
            <th className="px-3 text-right">Available</th>
            <th className="px-3 text-right">Demand</th>
            <th className="w-[24%] px-3">Availability</th>
            <th className="px-3 text-right">Shortage</th>
            <th className="px-3">Supply status</th>
          </tr>
        </thead>
        <tbody>
          {areas.map((a) => (
            <tr
              key={a.id}
              onClick={() => onSelect(a.id)}
              className={cn(
                "cursor-pointer border-b transition-colors last:border-0 hover:bg-muted/70",
                a.id === selectedId && "bg-accent/60 hover:bg-accent/60",
              )}
            >
              <td className="py-3 pl-2 pr-3">
                <div className="flex items-center gap-2.5">
                  <span className={cn("size-2 rounded-full", STATUS_DOT[a.status])} />
                  <span className="font-semibold">{a.name}</span>
                </div>
              </td>
              <td className="px-3 text-right font-mono tabular">{a.available.toFixed(1)} MW</td>
              <td className="px-3 text-right font-mono tabular">{a.demand.toFixed(1)} MW</td>
              <td className="px-3">
                <div className="flex items-center gap-2.5">
                  <SupplyBar area={a} />
                  <span className={cn("w-11 text-right font-mono text-xs font-bold tabular", STATUS_TEXT[a.status])}>
                    {a.pct.toFixed(0)}%
                  </span>
                </div>
              </td>
              <td className={cn("px-3 text-right font-mono tabular", a.shortage > 0 ? "text-status-critical" : "text-muted-foreground")}>
                {a.shortage > 0 ? `−${a.shortage.toFixed(1)} MW` : "—"}
              </td>
              <td className="px-3">
                <div className="flex flex-col items-start gap-0.5">
                  <StatusBadge status={a.status} />
                  <span className="text-[11px] text-muted-foreground">{SUPPLY_LABEL[a.status]}</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
