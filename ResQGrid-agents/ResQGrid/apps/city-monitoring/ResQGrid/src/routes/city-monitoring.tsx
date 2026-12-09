import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { Suspense, lazy, useState } from "react";
import { Info, Loader2, Pause, Play, RefreshCw, Zap } from "lucide-react";
import { AppShell } from "@/components/resqgrid/AppShell";
import { StatCards } from "@/components/resqgrid/StatCards";
import { FilterPanel } from "@/components/resqgrid/FilterPanel";
import { CityTotals, ElectricityTable } from "@/components/resqgrid/ElectricityPanel";
import { AreaDetail } from "@/components/resqgrid/AreaDetail";
import { useCityGrid, useMapFilters, type AreaView } from "@/hooks/use-city-grid";
import { Button } from "@/components/ui/button";
import type { FocusTarget } from "@/components/resqgrid/CityMap";

const CityMap = lazy(() => import("@/components/resqgrid/CityMap"));

export const Route = createFileRoute("/city-monitoring")({
  head: () => ({
    meta: [
      { title: "City Monitoring · ResQGrid Visakhapatnam" },
      {
        name: "description",
        content: "Real-time city infrastructure, disaster zones and electricity availability across Visakhapatnam.",
      },
      { property: "og:title", content: "City Monitoring · ResQGrid Visakhapatnam" },
      {
        property: "og:description",
        content: "Live map of disaster-affected areas, critical services and power supply in Visakhapatnam.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CityMonitoringPage,
});

function MapFallback() {
  return (
    <div className="grid h-full w-full place-items-center rounded-xl bg-muted">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" /> Loading Visakhapatnam map…
      </div>
    </div>
  );
}

function CityMonitoringPage() {
  const grid = useCityGrid();
  const mf = useMapFilters();
  const [selectedId, setSelectedId] = useState<string | null>("gajuwaka");
  const [focus, setFocus] = useState<FocusTarget | null>(null);

  const selected = grid.areas.find((a) => a.id === selectedId) ?? null;
  const locate = (a: AreaView) => {
    setSelectedId(a.id);
    setFocus({ lat: a.lat, lng: a.lng, nonce: Date.now() });
  };

  return (
    <AppShell>
      <div className="mx-auto flex max-w-[1600px] flex-col gap-5 p-4 md:p-6 lg:p-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              <span className="live-dot size-2 rounded-full bg-status-critical" /> Page 3 · Live operations
            </div>
            <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight md:text-4xl">City Monitoring</h1>
            <p className="mt-1 text-sm text-muted-foreground md:text-base">
              Real-time City Infrastructure &amp; Emergency Monitoring
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-xs text-muted-foreground tabular">
              Updated {grid.updatedAt ? grid.updatedAt.toLocaleTimeString("en-IN") : "—"}
            </span>
            <Button variant="outline" size="sm" onClick={() => grid.setLive(!grid.live)}>
              {grid.live ? <Pause /> : <Play />} {grid.live ? "Pause feed" : "Resume feed"}
            </Button>
            <Button size="sm" onClick={grid.refresh}>
              <RefreshCw /> Refresh
            </Button>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-status-warning/50 bg-status-warning/15 px-4 py-2.5 text-xs text-status-warning-foreground">
          <Info className="mt-0.5 size-4 shrink-0" />
          <p>
            <strong>Demo data:</strong> disaster zones, electricity figures and facilities marked “simulated” are
            illustrative. Verified facilities use real names with approximate map positions.
          </p>
        </div>

        <StatCards summary={grid.summary} />

        {/* Map + filters */}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="h-[460px] rounded-xl border bg-card p-1.5 shadow-panel md:h-[600px] lg:h-auto lg:min-h-[680px]">
            <ClientOnly fallback={<MapFallback />}>
              <Suspense fallback={<MapFallback />}>
                <CityMap
                  areas={grid.areas}
                  facilities={grid.facilities}
                  filters={mf.filters}
                  selectedAreaId={selectedId}
                  onSelectArea={setSelectedId}
                  focus={focus}
                />
              </Suspense>
            </ClientOnly>
          </div>
          <FilterPanel
            filters={mf.filters}
            allSelected={mf.allSelected}
            facilities={grid.facilities}
            zoneCount={grid.areas.length}
            onToggleCategory={mf.toggleCategory}
            onToggleZones={mf.toggleZones}
            onToggleLandmarks={mf.toggleLandmarks}
            onSetAll={mf.setAll}
          />
        </div>

        {/* Electricity */}
        <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_340px]">
          <section className="rounded-xl border bg-card p-4 shadow-panel md:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold">
                  <Zap className="size-4 text-primary" /> Electricity availability by area
                </h2>
                <p className="text-xs text-muted-foreground">Click a row to view the area and locate it on the map.</p>
              </div>
              <span className="rounded-full bg-status-warning/25 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-status-warning-foreground">
                Simulated
              </span>
            </div>
            <CityTotals areas={grid.areas} />
            <div className="mt-4">
              <ElectricityTable areas={grid.areas} selectedId={selectedId} onSelect={(id) => locate(grid.areas.find((a) => a.id === id)!)} />
            </div>
          </section>
          <AreaDetail area={selected} facilities={grid.facilities} onLocate={locate} />
        </div>
      </div>
    </AppShell>
  );
}
