import { Link } from "@tanstack/react-router";
import { BrainCircuit, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useGrid } from "@/store/grid-store";
import { SectionTitle } from "@/components/page-header";
import { DEPARTMENT_META, formatMW, formatTime } from "./meta";

export function LatestSimulation() {
  const { latestSimulation: sim, departments, applySimulation } = useGrid();

  if (!sim) {
    return (
      <div className="panel flex flex-col items-center gap-3 p-8 text-center">
        <BrainCircuit className="h-8 w-8 text-primary" />
        <h2 className="text-base font-semibold">No simulation results yet</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Run the AI negotiation to see how department agents would share the available electricity.
        </p>
        <Button asChild variant="signal">
          <Link to="/ai-negotiation">Run AI Negotiation Simulation</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="panel p-5">
      <SectionTitle
        title="Latest AI simulation results"
        hint={`Run ${formatTime(sim.runAt)} · ${formatMW(sim.capacity)} supply · ${sim.utilization}% utilised`}
        right={
          <div className="flex gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/ai-negotiation">View negotiation</Link>
            </Button>
            <Button
              size="sm"
              variant="signal"
              onClick={() => {
                applySimulation(sim.id);
                toast.success("AI-recommended allocation applied");
              }}
            >
              <CheckCircle2 /> Apply
            </Button>
          </div>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {departments.map((d) => {
          const rec = sim.allocations[d.id] ?? 0;
          const diff = Math.round((rec - d.allocated) * 10) / 10;
          return (
            <div key={d.id} className="rounded-lg border bg-surface p-3">
              <p className="text-xs text-muted-foreground">{d.name}</p>
              <p className="tabular text-lg font-semibold" style={{ color: DEPARTMENT_META[d.id].color }}>
                {formatMW(rec)}
              </p>
              <p className="tabular text-[11px] text-muted-foreground">
                {diff === 0 ? "matches current" : `${diff > 0 ? "+" : ""}${diff} MW vs current`}
              </p>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Unmet demand in this run: <span className="tabular text-foreground">{formatMW(sim.unmetDemand)}</span>
      </p>
    </div>
  );
}
