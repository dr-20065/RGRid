// Browser-only: imports Leaflet. Load via React.lazy behind <ClientOnly>.
import { useEffect, useMemo, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import L from "leaflet";
import { Circle, MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import {
  Building2,
  Droplets,
  Expand,
  Flame,
  Hospital,
  Loader2,
  Minus,
  Plus,
  RadioTower,
  RotateCcw,
  Shield,
  Shrink,
  Siren,
  WifiOff,
} from "lucide-react";
import {
  CATEGORY_META,
  CITY_BOUNDS,
  LANDMARKS,
  STATUS_META,
  type Area,
  type FacilityCategory,
} from "@/lib/city-data";
import type { AreaView, FacilityView, MapFilters } from "@/hooks/use-city-grid";
import { StatusBadge, PriorityBadge, SourceBadge } from "./badges";
import { Button } from "@/components/ui/button";

const ICONS: Record<FacilityCategory, typeof Hospital> = {
  hospital: Hospital,
  water: Droplets,
  emergency: Siren,
  fire: Flame,
  police: Shield,
  telecom: RadioTower,
};

const iconCache = new Map<string, L.DivIcon>();
function facilityIcon(category: FacilityCategory, simulated: boolean) {
  const key = `${category}-${simulated}`;
  let icon = iconCache.get(key);
  if (!icon) {
    const Svg = ICONS[category];
    icon = L.divIcon({
      className: "facility-marker",
      html: `<div class="facility-pin pin-${category}${simulated ? " is-simulated" : ""}">${renderToStaticMarkup(<Svg strokeWidth={2.4} />)}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14],
    });
    iconCache.set(key, icon);
  }
  return icon;
}

function labelPosition(a: Area): [number, number] {
  const dLat = a.radius / 111320;
  const dLng = a.radius / (111320 * Math.cos((a.lat * Math.PI) / 180));
  if (a.labelSide === "s") return [a.lat - dLat, a.lng];
  if (a.labelSide === "e") return [a.lat, a.lng + dLng];
  return [a.lat + dLat, a.lng];
}

const zoneLabelIcon = (name: string, status: string, side: Area["labelSide"]) =>
  L.divIcon({
    className: `zone-label-marker label-${side}`,
    html: `<span class="zone-label"><i class="zone-label-dot zone-dot-${status}"></i>${name}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -26],
  });

const landmarkIcon = (name: string) =>
  L.divIcon({ className: "landmark-marker", html: `<span class="landmark-chip">${name}</span>`, iconSize: [0, 0] });

export interface FocusTarget {
  lat: number;
  lng: number;
  nonce: number;
}

interface Props {
  areas: AreaView[];
  facilities: FacilityView[];
  filters: MapFilters;
  selectedAreaId: string | null;
  onSelectArea: (id: string) => void;
  focus: FocusTarget | null;
}

export default function CityMap({ areas, facilities, filters, selectedAreaId, onSelectArea, focus }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  const [tilesLoading, setTilesLoading] = useState(true);
  const [tileErrors, setTileErrors] = useState(0);
  const [tileOk, setTileOk] = useState(false);
  const [tileKey, setTileKey] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoom, setZoom] = useState(11);

  useEffect(() => {
    if (!map) return;
    const onZoom = () => setZoom(map.getZoom());
    onZoom();
    map.on("zoomend", onZoom);
    return () => {
      map.off("zoomend", onZoom);
    };
  }, [map]);

  const bounds = useMemo(() => L.latLngBounds(CITY_BOUNDS), []);

  useEffect(() => {
    const onChange = () => {
      setFullscreen(document.fullscreenElement === wrapRef.current);
      setTimeout(() => map?.invalidateSize(), 120);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [map]);

  useEffect(() => {
    if (map && focus) map.flyTo([focus.lat, focus.lng], 14, { duration: 0.8 });
  }, [map, focus]);

  const reset = () => map?.flyToBounds(bounds, { padding: [24, 24], duration: 0.8 });
  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await wrapRef.current?.requestFullscreen();
    } catch {
      /* fullscreen not permitted (e.g. inside an iframe) */
    }
  };
  const retryTiles = () => {
    setTileErrors(0);
    setTileOk(false);
    setTilesLoading(true);
    setTileKey((k) => k + 1);
  };

  const tilesFailed = tileErrors >= 4 && !tileOk;
  const visibleFacilities = facilities.filter((f) => filters.categories[f.category]);

  return (
    <div
      ref={wrapRef}
      className={`relative h-full w-full overflow-hidden rounded-xl bg-muted ${zoom < 12.5 ? "zoom-low" : ""}`}
    >
      <MapContainer
        ref={setMap}
        bounds={bounds}
        boundsOptions={{ padding: [24, 24] }}
        minZoom={10}
        zoomSnap={0.5}
        maxZoom={18}
        maxBounds={L.latLngBounds([17.45, 82.95], [18.15, 83.75])}
        zoomControl={false}
        className="resq-map h-full w-full"
      >
        <TileLayer
          key={tileKey}
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
          eventHandlers={{
            loading: () => setTilesLoading(true),
            load: () => setTilesLoading(false),
            tileload: () => setTileOk(true),
            tileerror: () => setTileErrors((n) => n + 1),
          }}
        />

        {filters.zones &&
          areas.map((a) => (
            <Circle
              key={`${a.id}-${a.status}-${a.id === selectedAreaId}`}
              center={[a.lat, a.lng]}
              radius={a.radius}
              pathOptions={{ className: `zone zone-${a.status}${a.id === selectedAreaId ? " zone-selected" : ""}` }}
              eventHandlers={{ click: () => onSelectArea(a.id) }}
            >
              <Popup>
                <AreaPopup area={a} />
              </Popup>
            </Circle>
          ))}

        {filters.zones &&
          areas.map((a) => (
            <Marker
              key={`label-${a.id}`}
              position={labelPosition(a)}
              icon={zoneLabelIcon(a.name, a.status, a.labelSide)}
              zIndexOffset={1000}
              eventHandlers={{ click: () => onSelectArea(a.id) }}
            >
              <Popup>
                <AreaPopup area={a} />
              </Popup>
            </Marker>
          ))}

        {filters.landmarks &&
          LANDMARKS.map((l) => (
            <Marker key={l.name} position={[l.lat, l.lng]} icon={landmarkIcon(l.name)} interactive={false} />
          ))}

        {visibleFacilities.map((f) => (
          <Marker key={f.id} position={[f.lat, f.lng]} icon={facilityIcon(f.category, f.source === "simulated")}>
            <Popup>
              <FacilityPopup facility={f} />
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Map controls */}
      <div className="absolute right-3 top-3 z-[500] flex flex-col gap-2">
        <div className="flex flex-col overflow-hidden rounded-lg border bg-card shadow-float">
          <Button variant="ghost" size="icon" className="rounded-none" aria-label="Zoom in" onClick={() => map?.zoomIn()}>
            <Plus />
          </Button>
          <div className="h-px bg-border" />
          <Button variant="ghost" size="icon" className="rounded-none" aria-label="Zoom out" onClick={() => map?.zoomOut()}>
            <Minus />
          </Button>
        </div>
        <Button variant="outline" size="icon" className="bg-card shadow-float" aria-label="Reset map view" onClick={reset}>
          <RotateCcw />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="bg-card shadow-float"
          aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          onClick={toggleFullscreen}
        >
          {fullscreen ? <Shrink /> : <Expand />}
        </Button>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 z-[500] flex items-center gap-2 rounded-lg border bg-card/95 px-3 py-1.5 text-xs font-semibold shadow-float">
        <Building2 className="size-3.5 text-primary" />
        Visakhapatnam, Andhra Pradesh
        <span className="rounded bg-status-warning/25 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-status-warning-foreground">
          Demo data
        </span>
      </div>

      {tilesLoading && !tilesFailed && (
        <div className="pointer-events-none absolute left-3 top-3 z-[500] flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-xs text-muted-foreground shadow-float">
          <Loader2 className="size-3.5 animate-spin text-primary" /> Loading map tiles…
        </div>
      )}

      {tilesFailed && (
        <div className="absolute inset-0 z-[600] grid place-items-center bg-background/80 backdrop-blur-sm">
          <div className="max-w-sm rounded-xl border bg-card p-6 text-center shadow-float">
            <WifiOff className="mx-auto size-8 text-status-critical" />
            <p className="mt-3 font-semibold">Map tiles failed to load</p>
            <p className="mt-1 text-sm text-muted-foreground">
              The OpenStreetMap server could not be reached. Zones and facilities are still tracked below.
            </p>
            <Button className="mt-4" onClick={retryTiles}>
              <RotateCcw /> Retry
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-semibold tabular">{children}</span>
    </div>
  );
}

function AreaPopup({ area }: { area: AreaView }) {
  return (
    <div>
      <div className="border-b px-4 py-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Monitored area</div>
        <div className="mt-0.5 text-sm font-bold">{area.name}</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <StatusBadge status={area.status} />
          <PriorityBadge priority={area.priority} />
        </div>
      </div>
      <div className="px-4 py-2">
        <Row label="Disaster status">{STATUS_META[area.status].label}</Row>
        <Row label="Incident">{area.hazard}</Row>
        <Row label="Electricity available">{area.available.toFixed(1)} MW ({area.pct.toFixed(0)}%)</Row>
        <Row label="Current demand">{area.demand.toFixed(1)} MW</Row>
        <Row label="Affected critical services">{area.affected}</Row>
      </div>
      <p className="border-t bg-muted px-4 py-2 text-[10px] text-muted-foreground">Simulated demo data</p>
    </div>
  );
}

function FacilityPopup({ facility: f }: { facility: FacilityView }) {
  return (
    <div>
      <div className="border-b px-4 py-3 pr-8">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {CATEGORY_META[f.category].label}
        </div>
        <div className="mt-0.5 text-sm font-bold leading-snug">{f.name}</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <SourceBadge source={f.source} />
          <PriorityBadge priority={f.priority} />
        </div>
      </div>
      <div className="px-4 py-2">
        <Row label="Operational status">{f.opStatus}</Row>
        <Row label="Electricity required">{f.required.toFixed(2)} MW</Row>
        <Row label="Currently supplied">{f.supplied.toFixed(2)} MW</Row>
        <Row label="Grid zone">{f.areaName}</Row>
      </div>
      <p className="border-t bg-muted px-4 py-2 text-[10px] text-muted-foreground">
        {f.source === "real"
          ? "Real facility · map position approximate · power figures simulated"
          : "Simulated facility for demonstration"}
      </p>
    </div>
  );
}

export type { Area };
