import { createFileRoute, Link } from "@tanstack/react-router";
import { BrainCircuit, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { DepartmentCard } from "@/components/dashboard/department-card";
import { AllocationCharts } from "@/components/dashboard/allocation-charts";
import { PriorityManager } from "@/components/dashboard/priority-manager";
import { LatestSimulation } from "@/components/dashboard/latest-simulation";
import { AgentMonitor } from "@/components/dashboard/agent-monitor";
import { useGrid } from "@/store/grid-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Unified Operations Dashboard · ResQGrid" },
      {
        name: "description",
        content:
          "Monitor electricity supply, demand and department allocations for hospitals, water, emergency services and telecom.",
      },
      { property: "og:title", content: "Unified Operations Dashboard · ResQGrid" },
      {
        property: "og:description",
        content: "Disaster electricity command centre prototype with live allocation controls.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { departments } = useGrid();
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        eyebrow="Command centre"
        title="Unified Operations Dashboard"
        description="Supply, demand and department allocations in one place. Adjust priorities or allocations and every figure recalculates instantly."
        actions={
          <Button asChild variant="signal" size="xl">
            <Link to="/ai-negotiation">
              <BrainCircuit /> Run AI Negotiation Simulation
            </Link>
          </Button>
        }
      />

      <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 px-4 py-3 text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <p className="text-muted-foreground">
          <span className="font-medium text-warning">Prototype.</span> All electricity figures, departments and
          disaster events shown here are simulated for demonstration. No real government data is displayed.
        </p>
      </div>

      <SummaryCards />

      <AgentMonitor />

      <section>
        <SectionTitle title="Department management" hint="Drag a slider to reallocate electricity to a department." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {departments.map((d) => (
            <DepartmentCard key={d.id} dept={d} />
          ))}
        </div>
      </section>

      <AllocationCharts />
      <PriorityManager />
      <LatestSimulation />
    </div>
  );
}
