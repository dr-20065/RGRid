import { Crosshair, MousePointerClick } from "lucide-react";
import type { AreaView, FacilityView } from "@/hooks/use-city-grid";
import { CATEGORY_META } from "@/lib/city-data";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PriorityBadge, StatusBadge, STATUS_TEXT } from "./badges";
import { SupplyBar } from "./ElectricityPanel";
import { CATEGORY_BG, CATEGORY_ICON } from "./FilterPanel";

const OP_CLS = {
  Operational: "text-status-normal",
  "Reduced capacity": "text-status-high",
  "On backup power": "text-status-critical",
} as const;

export function AreaDetail({
  area,
  facilities,
  onLocate,
}: {
  area: AreaView | null;
  facilities: FacilityView[];
  onLocate: (a: AreaView) => void;
}) {
  if (!area) {
    return (
      <div className="grid h-full min-h-64 place-items-center rounded-xl border border-dashed bg-card p-6 text-center">
        <div>
          <MousePointerClick className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-3 text-sm font-semibold">Select an area</p>
          <p className="mt-1 text-xs text-muted-foreground">Click a zone on the map or a row in the table to see its details.</p>
        </div>
      </div>
    );
  }

  const list = facilities.filter((f) => f.areaId === area.id);

  return (
    <div className="flex h-full flex-col rounded-xl border bg-card shadow-panel">
      <div className="border-b p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Area information</div>
            <h3 className="mt-0.5 text-lg font-bold">{area.name}</h3>
          </div>
          <Button variant="outline" size="sm" onClick={() => onLocate(area)}>
            <Crosshair /> Locate
          </Button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <StatusBadge status={area.status} />
          <PriorityBadge priority={area.priority} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{area.hazard}</p>
      </div>

      <div className="grid grid-cols-3 gap-px border-b bg-border">
        {[
          ["Available", `${area.available.toFixed(1)}`, "MW"],
          ["Demand", `${area.demand.toFixed(1)}`, "MW"],
          ["Affected", `${area.affected}`, "services"],
        ].map(([l, v, u]) => (
          <div key={l} className="bg-card px-3 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{l}</div>
            <div className="font-mono text-lg font-bold tabular">
              {v} <span className="text-[10px] font-medium text-muted-foreground">{u}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="px-4 py-3">
        <div className="mb-1.5 flex justify-between text-xs">
          <span className="text-muted-foreground">Electricity availability</span>
          <span className={cn("font-mono font-bold tabular", STATUS_TEXT[area.status])}>{area.pct.toFixed(1)}%</span>
        </div>
        <SupplyBar area={area} className="h-2.5" />
      </div>

      <div className="flex-1 border-t px-4 py-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Critical services in zone ({list.length})
        </div>
        <ul className="mt-2 grid max-h-56 gap-1 overflow-y-auto pr-1">
          {list.map((f) => {
            const Icon = CATEGORY_ICON[f.category];
            return (
              <li key={f.id} className="flex items-center gap-2.5 rounded-md py-1.5 text-xs">
                <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-primary-foreground", CATEGORY_BG[f.category])}>
                  <Icon className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{f.name}</div>
                  <div className="text-[10.5px] text-muted-foreground">
                    {CATEGORY_META[f.category].label} · {f.supplied.toFixed(2)}/{f.required.toFixed(2)} MW
                    {f.source === "simulated" && " · simulated"}
                  </div>
                </div>
                <span className={cn("shrink-0 text-[10.5px] font-semibold", OP_CLS[f.opStatus])}>{f.opStatus}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
