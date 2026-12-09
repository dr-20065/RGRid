import { createFileRoute } from "@tanstack/react-router";
import { MapPinned } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { formatMW } from "@/components/dashboard/meta";
import { round1, totalAllocated } from "@/lib/grid";
import { useGrid } from "@/store/grid-store";

export const Route = createFileRoute("/city-monitoring")({
  head: () => ({
    meta: [
      { title: "City Monitoring · ResQGrid" },
      { name: "description", content: "Simulated zone-by-zone view of electricity load and disaster impact." },
      { property: "og:title", content: "City Monitoring · ResQGrid" },
      { property: "og:description", content: "Simulated zone-by-zone grid load and disaster impact." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CityMonitoring,
});

// Simulated city zones: share of total allocated load each zone carries.
const ZONES = [
  { name: "Zone A · Coastal", substation: "SS-01", share: 0.22, services: "Hospital, Emergency HQ" },
  { name: "Zone B · Harbour", substation: "SS-02", share: 0.18, services: "Water pumping, Telecom hub" },
  { name: "Zone C · Central", substation: "SS-03", share: 0.2, services: "Hospital, Control room" },
  { name: "Zone D · Industrial", substation: "SS-04", share: 0.14, services: "Water treatment" },
  { name: "Zone E · Northern", substation: "SS-05", share: 0.14, services: "Telecom towers, Shelters" },
  { name: "Zone F · Hillside", substation: "SS-06", share: 0.12, services: "Emergency shelters" },
];

function CityMonitoring() {
  const { departments, disaster } = useGrid();
  const allocated = totalAllocated(departments);
  const affected = disaster.severity === "None" ? 0 : disaster.affectedZones;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Monitoring"
        title="City Monitoring"
        description="Simulated distribution of allocated electricity across city zones and substations."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ZONES.map((z, i) => {
          const hit = i < affected;
          const load = round1(allocated * z.share);
          const health = hit ? (disaster.severity === "Severe" ? 58 : 76) : 97;
          return (
            <div key={z.name} className="panel animate-rise p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPinned className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold">{z.name}</h3>
                </div>
                <Badge variant={hit ? "critical" : "success"}>{hit ? "Affected" : "Normal"}</Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Substation {z.substation}</p>
              <p className="tabular mt-4 text-2xl font-semibold">{formatMW(load)}</p>
              <p className="text-xs text-muted-foreground">allocated load</p>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-muted-foreground">Feeder health</span>
                  <span className={`tabular ${hit ? "text-destructive" : "text-success"}`}>{health}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${hit ? "bg-destructive" : "bg-success"}`}
                    style={{ width: `${health}%` }}
                  />
                </div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">{z.services}</p>
            </div>
          );
        })}
      </div>
      <div className="panel p-5">
        <SectionTitle title="About this view" />
        <p className="text-sm text-muted-foreground">
          Zones, substations and feeder health are simulated. Zone loads follow the department allocations on the
          dashboard, and the number of affected zones follows the disaster status set in Admin Settings.
        </p>
      </div>
    </div>
  );
}
