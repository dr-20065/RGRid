import { createFileRoute } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { formatMW } from "@/components/dashboard/meta";
import { DISASTER_SCENARIOS, useGrid, type Severity } from "@/store/grid-store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Admin Settings · ResQGrid" },
      { name: "description", content: "Configure simulated grid supply and disaster scenario for the prototype." },
      { property: "og:title", content: "Admin Settings · ResQGrid" },
      { property: "og:description", content: "Configure simulated supply and disaster scenario." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Settings,
});

const SEVERITIES: Severity[] = ["Severe", "Moderate", "Low", "None"];

function Settings() {
  const { capacity, disaster, setCapacity, setDisaster, reset } = useGrid();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Admin Settings"
        description="Control the simulated scenario that drives the dashboard and AI negotiation."
      />

      <div className="panel space-y-5 p-5">
        <SectionTitle title="Grid supply" hint="Lowering supply trims the lowest-priority departments first." />
        <div className="flex items-center justify-between">
          <Label htmlFor="capacity">Total available electricity</Label>
          <span className="tabular text-lg font-semibold text-primary">{formatMW(capacity)}</span>
        </div>
        <Slider
          id="capacity"
          aria-label="Total available electricity"
          min={20}
          max={160}
          step={1}
          value={[capacity]}
          onValueChange={([v]) => setCapacity(v ?? capacity, false)}
          onValueCommit={([v]) => setCapacity(v ?? capacity)}
        />
      </div>

      <div className="panel space-y-5 p-5">
        <SectionTitle title="Disaster status" hint="Shown on the dashboard and City Monitoring." />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2 sm:col-span-3">
            <Label>Scenario</Label>
            <Select value={disaster.scenario} onValueChange={(v) => setDisaster({ scenario: v, ...(v === "No active disaster" ? { severity: "None" as Severity } : {}) })}>
              <SelectTrigger aria-label="Disaster scenario">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DISASTER_SCENARIOS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Severity</Label>
            <Select value={disaster.severity} onValueChange={(v) => setDisaster({ severity: v as Severity })}>
              <SelectTrigger aria-label="Disaster severity">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SEVERITIES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="zones">Affected zones</Label>
            <Input
              id="zones"
              type="number"
              min={0}
              max={6}
              value={disaster.affectedZones}
              onChange={(e) => setDisaster({ affectedZones: Math.min(6, Math.max(0, Number(e.target.value))) })}
            />
          </div>
        </div>
      </div>

      <div className="panel flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Reset prototype data</h2>
          <p className="text-sm text-muted-foreground">Restore default departments, supply and clear history.</p>
        </div>
        <Button
          variant="destructive"
          onClick={() => {
            reset();
            toast.success("Prototype data reset");
          }}
        >
          <RotateCcw /> Reset
        </Button>
      </div>
    </div>
  );
}
