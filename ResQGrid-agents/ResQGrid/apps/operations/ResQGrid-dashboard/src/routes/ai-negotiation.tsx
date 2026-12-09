import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Bot, BrainCircuit, CheckCircle2, Play } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { DEPARTMENT_META, PRIORITY_BADGE, formatMW, formatTime } from "@/components/dashboard/meta";
import { PRIORITY_FLOOR, totalDemand } from "@/lib/grid";
import { useGrid } from "@/store/grid-store";

export const Route = createFileRoute("/ai-negotiation")({
  head: () => ({
    meta: [
      { title: "AI Negotiation & Simulation · ResQGrid" },
      {
        name: "description",
        content: "Simulate how department agents negotiate scarce electricity during a disaster.",
      },
      { property: "og:title", content: "AI Negotiation & Simulation · ResQGrid" },
      {
        property: "og:description",
        content: "Priority-based multi-agent electricity negotiation simulation for disaster response.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NegotiationPage,
});

const chartConfig = {
  demand: { label: "Demand", color: "var(--chart-5)" },
  recommended: { label: "AI recommended", color: "var(--chart-1)" },
} satisfies ChartConfig;

function NegotiationPage() {
  const { capacity, departments, latestSimulation: sim, runSimulation, applySimulation } = useGrid();
  const [revealed, setRevealed] = useState(99);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running || !sim) return;
    if (revealed >= sim.rounds.length) {
      setRunning(false);
      return;
    }
    const t = setTimeout(() => setRevealed((r) => r + 1), 650);
    return () => clearTimeout(t);
  }, [running, revealed, sim]);

  const start = () => {
    runSimulation();
    setRevealed(0);
    setRunning(true);
  };

  const done = sim && !running;
  const chartData = sim
    ? departments.map((d) => ({
        name: DEPARTMENT_META[d.id].short,
        demand: sim.demands[d.id] ?? d.demand,
        recommended: sim.allocations[d.id] ?? 0,
      }))
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Simulation"
        title="AI Negotiation & Simulation"
        description="Department agents declare demand, secure a priority-based essential floor, then negotiate the remaining surplus."
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/">
                <ArrowLeft /> Dashboard
              </Link>
            </Button>
            <Button variant="signal" size="xl" onClick={start} disabled={running}>
              <Play /> {running ? "Negotiating…" : sim ? "Run again" : "Start negotiation"}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="panel p-5">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Supply on the table</p>
          <p className="tabular mt-2 text-3xl font-semibold text-signal">{formatMW(capacity)}</p>
          <p className="mt-1 text-xs text-muted-foreground">Against {formatMW(totalDemand(departments))} requested</p>
        </div>
        <div className="panel p-5 md:col-span-2">
          <p className="mb-3 text-xs uppercase tracking-wider text-muted-foreground">Negotiating agents</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {departments.map((d) => {
              const Icon = DEPARTMENT_META[d.id].icon;
              return (
                <div key={d.id} className="flex items-center justify-between rounded-lg border bg-surface px-3 py-2">
                  <span className="flex items-center gap-2 text-sm">
                    <Icon className="h-4 w-4" style={{ color: DEPARTMENT_META[d.id].color }} />
                    {d.name}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="tabular text-xs text-muted-foreground">
                      floor {Math.round(PRIORITY_FLOOR[d.priority] * 100)}%
                    </span>
                    <Badge variant={PRIORITY_BADGE[d.priority]}>{d.priority}</Badge>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {!sim ? (
        <div className="panel flex flex-col items-center gap-3 p-10 text-center">
          <BrainCircuit className="h-10 w-10 text-primary" />
          <h2 className="text-lg font-semibold">Ready to simulate</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            Uses the current demand, priorities and supply from the dashboard. Results appear on the dashboard
            once the negotiation finishes.
          </p>
          <Button variant="signal" onClick={start}>
            <Play /> Start negotiation
          </Button>
        </div>
      ) : (
        <>
          <div className="panel p-5">
            <SectionTitle title="Negotiation log" hint={`Session started ${formatTime(sim.runAt)}`} />
            <ol className="space-y-4">
              {sim.rounds.slice(0, revealed).map((r) => (
                <li key={r.round} className="animate-rise rounded-lg border bg-surface p-4">
                  <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                    <span className="tabular flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-xs text-primary">
                      {r.round}
                    </span>
                    {r.title}
                  </p>
                  <ul className="space-y-1.5">
                    {r.messages.map((m, i) => {
                      const meta = m.deptId === "coordinator" ? null : DEPARTMENT_META[m.deptId];
                      const Icon = meta?.icon ?? Bot;
                      return (
                        <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <Icon
                            className="mt-0.5 h-4 w-4 shrink-0"
                            style={{ color: meta?.color ?? "var(--primary)" }}
                          />
                          {m.text}
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
              {running && (
                <li className="flex items-center gap-2 text-sm text-primary">
                  <span className="status-dot" /> Agents negotiating…
                </li>
              )}
            </ol>
          </div>

          {done && (
            <div className="grid animate-rise gap-4 lg:grid-cols-5">
              <div className="panel p-5 lg:col-span-3">
                <SectionTitle title="Recommended allocation" hint="Demand vs AI recommendation (MW)" />
                <ChartContainer config={chartConfig} className="h-[260px] w-full">
                  <BarChart data={chartData}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="name" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} width={32} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="demand" fill="var(--color-demand)" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="recommended" fill="var(--color-recommended)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </div>
              <div className="panel flex flex-col gap-3 p-5 lg:col-span-2">
                <SectionTitle title="Outcome" />
                <Stat label="Allocated" value={formatMW(sim.totalAllocated)} />
                <Stat label="Unmet demand" value={formatMW(sim.unmetDemand)} tone="text-warning" />
                <Stat label="Grid utilisation" value={`${sim.utilization}%`} />
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <Button
                    variant="signal"
                    onClick={() => {
                      applySimulation(sim.id);
                      toast.success("Recommended allocation applied to the dashboard");
                    }}
                  >
                    <CheckCircle2 /> Apply to dashboard
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/">View dashboard</Link>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ label, value, tone = "text-foreground" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border bg-surface px-3 py-2.5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`tabular font-semibold ${tone}`}>{value}</span>
    </div>
  );
}
