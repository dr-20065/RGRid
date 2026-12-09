import { Activity, Gauge, ShieldAlert, Zap, type LucideIcon } from "lucide-react";
import { remainingCapacity, totalAllocated, totalDemand, utilizationPercent } from "@/lib/grid";
import { useGrid } from "@/store/grid-store";
import { formatMW } from "./meta";

function SummaryCard({
  icon: Icon,
  label,
  value,
  foot,
  tone = "text-primary",
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  foot: string;
  tone?: string;
}) {
  return (
    <div className="panel animate-rise p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        <span className={`rounded-lg border bg-surface p-2 ${tone}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className={`tabular mt-3 text-3xl font-semibold ${tone}`}>{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{foot}</p>
    </div>
  );
}

export function SummaryCards() {
  const { capacity, departments, disaster } = useGrid();
  const demand = totalDemand(departments);
  const allocated = totalAllocated(departments);
  const remaining = remainingCapacity(capacity, departments);
  const shortfall = Math.max(0, Math.round((demand - capacity) * 10) / 10);
  const active = disaster.severity !== "None";

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <SummaryCard icon={Zap} label="Total available" value={formatMW(capacity)} foot="Simulated grid supply" />
      <SummaryCard
        icon={Activity}
        label="Current demand"
        value={formatMW(demand)}
        foot={shortfall > 0 ? `${formatMW(shortfall)} above supply` : "Within supply"}
        tone={shortfall > 0 ? "text-warning" : "text-primary"}
      />
      <SummaryCard
        icon={Gauge}
        label="Remaining capacity"
        value={formatMW(remaining)}
        foot={`${formatMW(allocated)} allocated · ${utilizationPercent(capacity, departments)}% utilised`}
        tone={remaining <= 2 ? "text-destructive" : "text-success"}
      />
      <SummaryCard
        icon={ShieldAlert}
        label="Disaster status"
        value={active ? disaster.severity : "Clear"}
        foot={active ? `${disaster.scenario} · ${disaster.affectedZones} zones affected` : "No active disaster"}
        tone={active ? "text-destructive" : "text-success"}
      />
    </div>
  );
}
