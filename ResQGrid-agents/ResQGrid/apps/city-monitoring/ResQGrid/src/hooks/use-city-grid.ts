import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CATEGORIES,
  FACILITIES,
  affectedServices,
  areaPriority,
  areaStatus,
  facilityStatus,
  facilitySupplied,
  initialAreas,
  shortage,
  summarize,
  supplyPercent,
  type Area,
  type AreaStatus,
  type Facility,
  type FacilityCategory,
  type OperationalStatus,
  type Priority,
} from "@/lib/city-data";

export interface AreaView extends Area {
  pct: number;
  shortage: number;
  status: AreaStatus;
  priority: Priority;
  affected: number;
}

export interface FacilityView extends Facility {
  supplied: number;
  opStatus: OperationalStatus;
  areaName: string;
}

export interface MapFilters {
  categories: Record<FacilityCategory, boolean>;
  zones: boolean;
  landmarks: boolean;
}

const allOn = () =>
  Object.fromEntries(CATEGORIES.map((c) => [c, true])) as Record<FacilityCategory, boolean>;

/** Simulated live grid feed: nudges supply/demand around their baseline every few seconds. */
export function useCityGrid(intervalMs = 5000) {
  const [areas, setAreas] = useState<Area[]>(() => initialAreas());
  const [live, setLive] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const tick = useCallback(() => {
    setAreas((prev) =>
      prev.map((a) => {
        const jitter = (base: number, current: number, spread: number) => {
          const target = base * (1 + (Math.random() * 2 - 1) * spread);
          return Math.round((current * 0.4 + target * 0.6) * 10) / 10;
        };
        return { ...a, available: jitter(a.baseAvailable, a.available, 0.05), demand: jitter(a.baseDemand, a.demand, 0.04) };
      }),
    );
    setUpdatedAt(new Date());
  }, []);

  useEffect(() => {
    setUpdatedAt(new Date());
  }, []);

  useEffect(() => {
    if (!live) return;
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [live, tick, intervalMs]);

  const areaViews: AreaView[] = useMemo(
    () =>
      areas.map((a) => {
        const status = areaStatus(a);
        return {
          ...a,
          pct: supplyPercent(a.available, a.demand),
          shortage: shortage(a.available, a.demand),
          status,
          priority: areaPriority(status),
          affected: affectedServices(a, FACILITIES),
        };
      }),
    [areas],
  );

  const facilityViews: FacilityView[] = useMemo(() => {
    const byId = new Map(areas.map((a) => [a.id, a]));
    return FACILITIES.map((f) => {
      const area = byId.get(f.areaId)!;
      const supplied = facilitySupplied(f, area);
      return { ...f, supplied, opStatus: facilityStatus(supplied, f.required), areaName: area.name };
    });
  }, [areas]);

  const summary = useMemo(() => summarize(areas, FACILITIES), [areas]);

  useEffect(() => {
    const cityAlerts = areaViews
      .filter((a) => a.status !== "normal" || a.affected > 0)
      .map((a) => {
        const impacted = facilityViews
          .filter((f) => f.areaId === a.id && f.opStatus !== "Operational")
          .map((f) => `${f.name} (${f.opStatus})`);
        const sev = a.status === "critical" ? "critical" : a.status === "high" ? "warning" : "watch";
        const pct = Math.round(a.pct);
        const gap = Math.round(a.shortage * 10) / 10;
        return {
          id: `city-${a.id}`,
          areaId: a.id,
          areaName: a.name,
          hazard: a.hazard,
          severity: sev,
          pct,
          shortage: gap,
          affectedCount: a.affected,
          affectedFacilities: impacted,
          problem: `${a.name} at ${pct}% supply${gap > 0 ? ` (-${gap} MW)` : ""} · ${a.affected} service(s) impacted`,
          recommendedAction:
            gap > 0
              ? `Reroute +${gap} MW or backup generation to ${a.name} (${a.hazard})`
              : `Monitor ${a.name} essential services on reduced capacity`,
          updatedAt: new Date().toISOString(),
        };
      });

    fetch("http://127.0.0.1:5177/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cityAlerts }),
    }).catch(() => {});
  }, [areaViews, facilityViews]);

  return { areas: areaViews, facilities: facilityViews, summary, live, setLive, refresh: tick, updatedAt };
}

export function useMapFilters() {
  const [filters, setFilters] = useState<MapFilters>({ categories: allOn(), zones: true, landmarks: true });

  const allSelected = CATEGORIES.every((c) => filters.categories[c]) && filters.zones;

  return {
    filters,
    allSelected,
    toggleCategory: (c: FacilityCategory) =>
      setFilters((f) => ({ ...f, categories: { ...f.categories, [c]: !f.categories[c] } })),
    toggleZones: () => setFilters((f) => ({ ...f, zones: !f.zones })),
    toggleLandmarks: () => setFilters((f) => ({ ...f, landmarks: !f.landmarks })),
    setAll: (on: boolean) =>
      setFilters((f) => ({
        ...f,
        zones: on,
        categories: Object.fromEntries(CATEGORIES.map((c) => [c, on])) as Record<FacilityCategory, boolean>,
      })),
  };
}
