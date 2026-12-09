import { Droplets, Flame, Hospital, Landmark, Layers, RadioTower, Shield, Siren, type LucideIcon } from "lucide-react";
import { CATEGORIES, CATEGORY_META, STATUS_META, type AreaStatus, type FacilityCategory } from "@/lib/city-data";
import type { FacilityView, MapFilters } from "@/hooks/use-city-grid";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { STATUS_DOT } from "./badges";

export const CATEGORY_ICON: Record<FacilityCategory, LucideIcon> = {
  hospital: Hospital,
  water: Droplets,
  emergency: Siren,
  fire: Flame,
  police: Shield,
  telecom: RadioTower,
};

export const CATEGORY_BG: Record<FacilityCategory, string> = {
  hospital: "bg-cat-hospital",
  water: "bg-cat-water",
  emergency: "bg-cat-emergency",
  fire: "bg-cat-fire",
  police: "bg-cat-police",
  telecom: "bg-cat-telecom",
};

interface Props {
  filters: MapFilters;
  allSelected: boolean;
  facilities: FacilityView[];
  zoneCount: number;
  onToggleCategory: (c: FacilityCategory) => void;
  onToggleZones: () => void;
  onToggleLandmarks: () => void;
  onSetAll: (on: boolean) => void;
}

function FilterRow({
  id,
  checked,
  onChange,
  icon: Icon,
  iconBg,
  label,
  count,
}: {
  id: string;
  checked: boolean;
  onChange: () => void;
  icon: LucideIcon;
  iconBg: string;
  label: string;
  count?: number;
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted",
        !checked && "opacity-60",
      )}
    >
      <Checkbox id={id} checked={checked} onCheckedChange={onChange} />
      <span className={cn("grid size-6 place-items-center rounded-full text-primary-foreground", iconBg)}>
        <Icon className="size-3.5" />
      </span>
      <span className="flex-1 text-sm font-medium">{label}</span>
      {count !== undefined && <span className="font-mono text-xs text-muted-foreground tabular">{count}</span>}
    </label>
  );
}

export function FilterPanel(p: Props) {
  const counts = Object.fromEntries(
    CATEGORIES.map((c) => [c, p.facilities.filter((f) => f.category === c).length]),
  ) as Record<FacilityCategory, number>;

  return (
    <div className="flex h-full flex-col gap-5 rounded-xl border bg-card p-4 shadow-panel">
      <div>
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Layers className="size-4 text-primary" /> Map filters
          </h2>
          <button
            type="button"
            className="text-xs font-semibold text-primary hover:underline"
            onClick={() => p.onSetAll(!p.allSelected)}
          >
            {p.allSelected ? "Clear all" : "Show all"}
          </button>
        </div>
        <div className="mt-3 flex flex-col">
          <FilterRow
            id="f-all"
            checked={p.allSelected}
            onChange={() => p.onSetAll(!p.allSelected)}
            icon={Layers}
            iconBg="bg-primary"
            label="All locations"
            count={p.facilities.length + p.zoneCount}
          />
          <div className="my-1 h-px bg-border" />
          {CATEGORIES.map((c) => (
            <FilterRow
              key={c}
              id={`f-${c}`}
              checked={p.filters.categories[c]}
              onChange={() => p.onToggleCategory(c)}
              icon={CATEGORY_ICON[c]}
              iconBg={CATEGORY_BG[c]}
              label={CATEGORY_META[c].plural}
              count={counts[c]}
            />
          ))}
          <FilterRow
            id="f-zones"
            checked={p.filters.zones}
            onChange={p.onToggleZones}
            icon={Siren}
            iconBg="bg-status-critical"
            label="Disaster-affected areas"
            count={p.zoneCount}
          />
          <div className="my-1 h-px bg-border" />
          <FilterRow
            id="f-landmarks"
            checked={p.filters.landmarks}
            onChange={p.onToggleLandmarks}
            icon={Landmark}
            iconBg="bg-secondary-foreground"
            label="Landmarks"
          />
        </div>
      </div>

      <div className="border-t pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Legend · area status</h3>
        <ul className="mt-2 grid gap-1.5">
          {(Object.keys(STATUS_META) as AreaStatus[]).map((s) => (
            <li key={s} className="flex items-center gap-2.5 text-xs">
              <span className={cn("size-3 rounded-full ring-2 ring-offset-1", STATUS_DOT[s], "ring-border")} />
              <span className="font-semibold">{STATUS_META[s].label}</span>
              <span className="ml-auto text-muted-foreground">{STATUS_META[s].range}</span>
            </li>
          ))}
        </ul>
        <h3 className="mt-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Legend · markers</h3>
        <ul className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1.5">
          {CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICON[c];
            return (
              <li key={c} className="flex items-center gap-2 text-[11px]">
                <span className={cn("grid size-5 place-items-center rounded-full text-primary-foreground", CATEGORY_BG[c])}>
                  <Icon className="size-3" />
                </span>
                {CATEGORY_META[c].label}
              </li>
            );
          })}
        </ul>
        <p className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="size-4 rounded-full border-2 border-dashed border-muted-foreground" />
          Dashed outline = simulated facility
        </p>
      </div>
    </div>
  );
}
