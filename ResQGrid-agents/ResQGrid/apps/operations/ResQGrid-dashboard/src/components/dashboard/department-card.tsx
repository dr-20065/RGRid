import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { allocationPercent, maxAllocationFor, powerStatus, type Department } from "@/lib/grid";
import { FLAG_RING, FlagBadge, useAgents } from "./agent-monitor";
import { useGrid } from "@/store/grid-store";
import { DEPARTMENT_META, PRIORITY_BADGE, STATUS_STYLE, formatMW } from "./meta";

export function DepartmentCard({ dept }: { dept: Department }) {
  const { capacity, departments, setAllocation, log } = useGrid();
  const meta = DEPARTMENT_META[dept.id];
  const pct = allocationPercent(dept);
  const status = STATUS_STYLE[powerStatus(dept)];
  const max = maxAllocationFor(dept.id, capacity, departments);
  const Icon = meta.icon;
  const { worst, deptFlags, backups } = useAgents();
  const flag = worst(dept.id);
  const allFlags = deptFlags(dept.id);
  const triage = allFlags.find((f) => f.category === "triage");
  const reserveHours = backups[dept.id];
  const reserveTone = reserveHours < 6 ? "text-destructive font-medium" : reserveHours < 12 ? "text-warning font-medium" : "text-muted-foreground";

  return (
    <div className={`panel animate-rise flex flex-col gap-4 p-5 ${flag ? FLAG_RING[flag.severity] : ""}`}>
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl border bg-surface"
            style={{ color: meta.color }}
          >
            <Icon className="h-5 w-5" />
          </span>
          <div className="flex items-center gap-1.5">
            {triage && (
              <Badge variant="critical" className="text-[10px] uppercase">
                Immediate
              </Badge>
            )}
            <Badge variant={PRIORITY_BADGE[dept.priority]}>{dept.priority}</Badge>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-semibold">{dept.name}</h3>
          <p className={`mt-0.5 flex items-center gap-1.5 text-xs ${status.text}`}>
            <span className="status-dot" />
            Power · {status.label}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <FlagBadge id={dept.id} />
            <span className={`tabular text-xs ${reserveTone}`}>Reserve {reserveHours} h</span>
          </div>
          {flag && (
            <p className="mt-2 truncate rounded-md border border-border/60 bg-surface/80 px-2 py-1 text-[11px] text-muted-foreground" title={`${flag.agent}: ${flag.detail}`}>
              <span className="font-medium text-foreground">{flag.agent}:</span> {flag.title}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border bg-surface p-3">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Required</p>
          <p className="tabular text-lg font-semibold">{formatMW(dept.demand)}</p>
        </div>
        <div className="rounded-lg border bg-surface p-3">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">Allocated</p>
          <p className="tabular text-lg font-semibold" style={{ color: meta.color }}>
            {formatMW(dept.allocated)}
          </p>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex justify-between text-xs">
          <span className="text-muted-foreground">Allocation</span>
          <span className={`tabular font-medium ${status.text}`}>{pct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, pct)}%`, background: meta.color }}
          />
        </div>
      </div>

      <div>
        <div className="mb-2 flex justify-between text-xs text-muted-foreground">
          <span>Adjust allocation</span>
          <span className="tabular">max {formatMW(max)}</span>
        </div>
        <Slider
          aria-label={`${dept.name} allocation`}
          min={0}
          max={dept.demand}
          step={0.5}
          value={[dept.allocated]}
          onValueChange={([v]) => setAllocation(dept.id, v ?? 0)}
          onValueCommit={([v]) =>
            log(`${dept.name} allocation set to ${formatMW(Math.min(v ?? 0, max))}`)
          }
        />
      </div>
    </div>
  );
}
