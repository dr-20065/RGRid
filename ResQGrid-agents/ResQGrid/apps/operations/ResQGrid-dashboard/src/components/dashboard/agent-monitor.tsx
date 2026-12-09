import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowRight, Bot, GitBranch, MapPin, Pause, Play, Radar, RefreshCw, ShieldAlert, Siren, Zap } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionTitle } from "@/components/page-header";
import {
  AGENTS,
  AGENT_META,
  BACKUP_FULL,
  EVENTS,
  RANK,
  describeAgentInspection,
  detectFlags,
  nextBackups,
  recommendPlan,
  type Backups,
  type Flag,
  type FlagCategory,
  type Severity,
} from "@/lib/agents";
import { round1, totalAllocated, totalDemand, type DepartmentId, type Priority } from "@/lib/grid";
import { useGrid } from "@/store/grid-store";

const SYNC_URL = "http://127.0.0.1:5177";

export interface CityZoneAlert {
  id: string;
  areaId: string;
  areaName: string;
  hazard: string;
  severity: Severity;
  pct: number;
  shortage: number;
  affectedCount: number;
  affectedFacilities: string[];
  problem: string;
  recommendedAction: string;
  updatedAt: string;
}

const TICK_MS = 4000;
const BADGE = { critical: "critical", warning: "high", watch: "medium" } as const;
const CATEGORY_LABEL: Record<FlagCategory, string> = {
  grid: "Grid",
  power: "Power Shortage",
  resource: "Resource Reserve",
  cascade: "Cascade Risk",
  triage: "Priority Triage",
};

export const FLAG_ROW: Record<Severity, string> = {
  critical: "bg-destructive/10 border-l-2 border-l-destructive",
  warning: "bg-warning/10 border-l-2 border-l-warning",
  watch: "bg-info/10 border-l-2 border-l-info",
};

export const FLAG_RING: Record<Severity, string> = {
  critical: "ring-2 ring-destructive/75 shadow-[0_0_24px_-6px_hsl(var(--destructive)/0.45)]",
  warning: "ring-1 ring-warning/65",
  watch: "ring-1 ring-info/50",
};

type FeedTone = "critical" | "warning" | "info" | "resolved";
interface FeedItem {
  key: number;
  at: string;
  text: string;
  tone: FeedTone;
}

function useMonitor() {
  const grid = useGrid();
  const [backups, setBackups] = useState<Backups>(BACKUP_FULL);
  const [running, setRunning] = useState(true);
  const [auto, setAuto] = useState(false);
  const [scans, setScans] = useState(1);
  const [activeAgentIdx, setActiveAgentIdx] = useState(0);
  const [lastScanAt, setLastScanAt] = useState(() => new Date().toLocaleTimeString());
  const [cityAlerts, setCityAlerts] = useState<CityZoneAlert[]>([]);
  const [syncConnected, setSyncConnected] = useState(false);
  const [feed, setFeed] = useState<FeedItem[]>(() => [
    { key: 1, at: new Date().toLocaleTimeString(), text: "Autonomous agent swarm initialized · scanning 4 departments", tone: "info" },
  ]);

  const flags = useMemo(() => detectFlags(grid.departments, grid.capacity, backups), [grid.departments, grid.capacity, backups]);
  const plan = useMemo(() => recommendPlan(grid.departments, grid.capacity, flags), [grid.departments, grid.capacity, flags]);
  const planDiffers = grid.departments.some((d) => Math.abs(d.allocated - plan[d.id]) > 0.1);
  const seq = useRef(2);
  const ticks = useRef(0);
  const seen = useRef(new Map<string, Flag>());
  const seenCity = useRef(new Map<string, Severity>());
  const lastAdminAt = useRef<string>("");
  const latest = useRef(grid);
  latest.current = grid;

  const report = useCallback((items: { text: string; tone: FeedTone }[]) => {
    const at = new Date().toLocaleTimeString();
    setFeed((f) => [...items.map((item) => ({ key: ++seq.current, at, ...item })), ...f].slice(0, 32));
  }, []);

  const runSweep = useCallback(
    (forceEvent = false) => {
      const g = latest.current;
      setScans((n) => n + 1);
      setLastScanAt(new Date().toLocaleTimeString());
      setBackups((b) => nextBackups(g.departments, b));
      if (forceEvent || ticks.current++ % 2 === 0) {
        const event = EVENTS[g.feedStep % EVENTS.length];
        if (event) {
          g.applyEvent(event);
          report([{ text: `Field telemetry: ${event.text}`, tone: "info" }]);
        }
      }
    },
    [report],
  );

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => runSweep(false), TICK_MS);
    const pulse = setInterval(() => setActiveAgentIdx((i) => (i + 1) % AGENTS.length), 1200);
    return () => {
      clearInterval(timer);
      clearInterval(pulse);
    };
  }, [running, runSweep]);

  useEffect(() => {
    const prev = seen.current;
    const next = new Map(flags.map((f) => [f.id, f]));
    const items: { text: string; tone: FeedTone }[] = [];
    const urgent: Flag[] = [];
    for (const f of flags) {
      const old = prev.get(f.id);
      if (old && old.severity === f.severity) continue;
      const verb = !old ? "flagged" : RANK[f.severity] < RANK[old.severity] ? "escalated" : "downgraded";
      const tone: FeedTone = f.severity === "critical" ? "critical" : f.severity === "warning" ? "warning" : "info";
      items.push({ text: `${f.agent} ${verb} ${f.severity.toUpperCase()}: ${f.title}`, tone });
      if (f.severity === "critical" && verb !== "downgraded") urgent.push(f);
    }
    for (const f of prev.values()) {
      if (!next.has(f.id)) items.push({ text: `${f.agent} cleared: ${f.title}`, tone: "resolved" });
    }
    seen.current = next;
    if (items.length) report(items);
    const firstUrgent = urgent[0];
    if (firstUrgent) {
      toast.error(firstUrgent.title, {
        id: "agent-alert",
        description: urgent.length > 1 ? `${firstUrgent.detail} (+${urgent.length - 1} more critical flags)` : firstUrgent.detail,
      });
    }
  }, [flags, report]);

  const applyPlan = useCallback(
    (by: string) => {
      latest.current.applyPlan(plan, `${by} applied the flag-based allocation plan`);
      report([{ text: `${by} reallocated grid power by flagged priority`, tone: "resolved" }]);
      toast.success("Priority allocation applied", {
        id: "agent-plan",
        description: `${by} shifted MW toward highest-risk departments.`,
      });
    },
    [plan, report],
  );

  useEffect(() => {
    if (auto && running && planDiffers) applyPlan("Allocation Coordinator");
  }, [auto, running, plan, planDiffers, applyPlan]);

  const deptFlags = (id: DepartmentId) => flags.filter((f) => f.target === id);
  const worst = (id: DepartmentId) => flags.find((f) => f.target === id);

  useEffect(() => {
    if (typeof window === "undefined" || typeof EventSource === "undefined") return;
    let closed = false;
    const handleSync = (data: {
      cityAlerts?: CityZoneAlert[];
      admin?: { updatedAt?: string; supply?: number; priorities?: Record<string, Priority> };
    }) => {
      if (closed) return;
      setSyncConnected(true);
      if (Array.isArray(data.cityAlerts)) {
        const sorted = [...data.cityAlerts].sort((a, b) => RANK[a.severity] - RANK[b.severity]);
        setCityAlerts(sorted);
        const prevCity = seenCity.current;
        const nextCity = new Map<string, Severity>();
        const newLines: { text: string; tone: FeedTone }[] = [];
        for (const c of sorted) {
          nextCity.set(c.id, c.severity);
          const old = prevCity.get(c.id);
          if (!old || RANK[c.severity] < RANK[old]) {
            newLines.push({
              text: `City Zone Sync [${c.areaName}]: ${c.problem}`,
              tone: c.severity === "critical" ? "critical" : "warning",
            });
          }
        }
        seenCity.current = nextCity;
        if (newLines.length) report(newLines);
      }
      if (data.admin?.updatedAt && data.admin.updatedAt !== lastAdminAt.current) {
        lastAdminAt.current = data.admin.updatedAt;
        const g = latest.current;
        if (typeof data.admin.supply === "number" && data.admin.supply > 0 && Math.abs(data.admin.supply - g.capacity) > 0.1) {
          g.setCapacity(data.admin.supply, false);
        }
        if (data.admin.priorities) {
          const map: Record<string, DepartmentId> = {
            Hospitals: "hospital",
            "Water Supply": "water",
            "Emergency Services": "emergency",
            Telecom: "telecom",
          };
          for (const [label, deptId] of Object.entries(map)) {
            const nextPrio = data.admin.priorities[label];
            const curDept = g.departments.find((d) => d.id === deptId);
            if (nextPrio && curDept && curDept.priority !== nextPrio) {
              g.setPriority(deptId, nextPrio);
            }
          }
        }
        report([{ text: "Admin sync: updated priorities/capacity applied", tone: "info" }]);
      }
    };

    fetch(`${SYNC_URL}/state`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) handleSync(d); })
      .catch(() => {});

    const es = new EventSource(`${SYNC_URL}/events`);
    es.onmessage = (ev) => {
      try {
        handleSync(JSON.parse(ev.data));
      } catch {
        // ignore malformed sync frame
      }
    };
    es.onerror = () => setSyncConnected(false);
    return () => {
      closed = true;
      es.close();
    };
  }, [report]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const payload = {
      capacity: grid.capacity,
      totalDemand: totalDemand(grid.departments),
      totalAllocated: totalAllocated(grid.departments),
      disaster: grid.disaster,
      departments: grid.departments,
      flags,
      recentActivity: feed.slice(0, 12),
      updatedAt: new Date().toISOString(),
    };
    fetch(`${SYNC_URL}/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operations: payload }),
    }).catch(() => {});
  }, [grid.capacity, grid.departments, grid.disaster, flags, feed]);

  return {
    flags,
    cityAlerts,
    syncConnected,
    plan,
    planDiffers,
    feed,
    scans,
    lastScanAt,
    activeAgentIdx,
    running,
    setRunning,
    auto,
    setAuto,
    runSweep,
    applyPlan,
    deptFlags,
    worst,
    backups,
  };
}

const AgentContext = createContext<ReturnType<typeof useMonitor> | null>(null);

export function AgentProvider({ children }: { children: ReactNode }) {
  return <AgentContext.Provider value={useMonitor()}>{children}</AgentContext.Provider>;
}

export function useAgents() {
  const ctx = useContext(AgentContext);
  if (!ctx) throw new Error("useAgents must be used inside AgentProvider");
  return ctx;
}

export function FlagBadge({ id }: { id: DepartmentId }) {
  const flag = useAgents().worst(id);
  if (!flag) return <Badge variant="success">Clear</Badge>;
  return (
    <Badge
      variant={BADGE[flag.severity]}
      className={`gap-1 uppercase ${flag.severity === "critical" ? "animate-pulse" : ""}`}
      title={`${flag.agent}: ${flag.title}`}
    >
      <AlertTriangle className="h-3 w-3" /> {flag.severity}
    </Badge>
  );
}

export function AlertCounter() {
  const { flags, cityAlerts } = useAgents();
  const critical = flags.filter((f) => f.severity === "critical").length + cityAlerts.filter((c) => c.severity === "critical").length;
  const warnings = flags.filter((f) => f.severity === "warning").length + cityAlerts.filter((c) => c.severity === "warning").length;
  return (
    <a href="#ai-agent-monitor" className="inline-flex">
      <Badge variant={critical ? "critical" : warnings ? "high" : "success"} className={`gap-1.5 rounded-full ${critical ? "animate-pulse" : ""}`}>
        <Siren className="h-3.5 w-3.5" />
        {critical ? `${critical} critical` : warnings ? `${warnings} warning` : "All clear"}
        {critical > 0 && warnings > 0 ? ` · ${warnings} warn` : ""}
      </Badge>
    </a>
  );
}

const FEED_TONE: Record<FeedTone, string> = {
  critical: "text-destructive",
  warning: "text-warning",
  info: "text-info",
  resolved: "text-success",
};

export function AgentMonitor() {
  const { capacity, departments } = useGrid();
  const a = useAgents();
  const cascadeFlags = a.flags.filter((f) => f.category === "cascade");
  const criticalCount = a.flags.filter((f) => f.severity === "critical").length;

  return (
    <section id="ai-agent-monitor" className="space-y-4">
      <SectionTitle
        title="AI agent monitoring"
        hint={`${a.running ? "Autonomous live sweep" : "Paused"} · ${a.scans} scans · last ${a.lastScanAt} · ${a.flags.length} open flags (${criticalCount} critical)`}
        right={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => a.runSweep(true)} title="Run an immediate agent sweep and telemetry check">
              <RefreshCw className="h-3.5 w-3.5" /> Scan now
            </Button>
            <Button variant="outline" size="sm" onClick={() => a.setRunning(!a.running)}>
              {a.running ? <Pause /> : <Play />} {a.running ? "Pause" : "Resume"}
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {AGENTS.map((name, idx) => {
          const own = a.flags.filter((f) => f.agent === name);
          const hasCritical = own.some((f) => f.severity === "critical");
          const scanningNow = a.running && a.activeAgentIdx === idx;
          const inspection = describeAgentInspection(name, departments, capacity, a.backups);
          return (
            <div
              key={name}
              className={`panel p-4 transition-all ${hasCritical ? "ring-1 ring-destructive/60" : own.length ? "ring-1 ring-warning/50" : ""} ${scanningNow ? "border-primary/60" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Bot className={`h-4 w-4 ${scanningNow ? "animate-pulse text-primary" : "text-primary"}`} /> {name}
                </p>
                <Badge variant="outline" className="text-[10px]">
                  {AGENT_META[name].role}
                </Badge>
              </div>
              <p className={`mt-1.5 flex items-center gap-1.5 text-xs ${hasCritical ? "text-destructive" : own.length ? "text-warning" : "text-success"}`}>
                <span className={`status-dot ${scanningNow ? "animate-ping" : ""}`} />
                {!a.running ? "Paused" : own.length ? `Flagged ${own.length} issue(s)` : "Scanning · all clear"}
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 truncate text-[11px] text-muted-foreground" title={inspection}>
                <Radar className="h-3 w-3 shrink-0 text-primary/80" />
                <span className="truncate">{inspection}</span>
              </p>
            </div>
          );
        })}
      </div>

      {cascadeFlags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-4 py-2.5 text-xs">
          <span className="flex items-center gap-1.5 font-semibold text-warning">
            <GitBranch className="h-4 w-4" /> Cascading failure risk detected:
          </span>
          {cascadeFlags.map((c) => (
            <Badge key={c.id} variant={BADGE[c.severity]} className="gap-1">
              {c.title.replace("Cascade risk: ", "")}
            </Badge>
          ))}
        </div>
      )}

      <div className="panel space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <MapPin className="h-4 w-4 text-primary" /> City Monitoring Zone Alerts
          </h3>
          <Badge variant={a.syncConnected ? "success" : "outline"} className="text-[11px]">
            {a.syncConnected ? `Live sync · ${a.cityAlerts.length} zone(s) flagged` : "Sync standby (open City Monitoring)"}
          </Badge>
        </div>
        {a.cityAlerts.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {a.syncConnected
              ? "All monitored city zones are currently operating within normal thresholds."
              : "Waiting for live telemetry from City Monitoring (port 5175)..."}
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {a.cityAlerts.map((c) => (
              <div key={c.id} className={`rounded-lg border p-3 ${FLAG_ROW[c.severity]}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{c.areaName}</p>
                  <Badge variant={BADGE[c.severity]} className="uppercase">
                    {c.severity}
                  </Badge>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{c.hazard}</p>
                <p className="mt-1.5 text-xs font-medium text-foreground">{c.problem}</p>
                {c.affectedFacilities.length > 0 && (
                  <p className="mt-1 truncate text-[11px] text-muted-foreground" title={c.affectedFacilities.join(", ")}>
                    Impacted: {c.affectedFacilities.slice(0, 2).join(", ")}
                    {c.affectedFacilities.length > 2 ? ` +${c.affectedFacilities.length - 2} more` : ""}
                  </p>
                )}
                <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-primary">
                  <ArrowRight className="h-3 w-3 shrink-0" /> {c.recommendedAction}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel max-h-96 space-y-2 overflow-y-auto p-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <ShieldAlert className="h-4 w-4 text-destructive" /> Active alerts
            </h3>
            <span className="text-xs text-muted-foreground">{a.flags.length} open</span>
          </div>
          {a.flags.length === 0 && <p className="text-xs text-muted-foreground">No open flags — all monitored departments are within thresholds.</p>}
          {a.flags.map((f) => (
            <div key={f.id} className={`rounded-lg border p-3 ${FLAG_ROW[f.severity]}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{f.title}</p>
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline" className="text-[10px]">
                    {CATEGORY_LABEL[f.category]}
                  </Badge>
                  <Badge variant={BADGE[f.severity]} className="uppercase">
                    {f.severity}
                  </Badge>
                </div>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {f.detail} · <span className="text-foreground/80">{f.agent}</span>
              </p>
              {f.action && (
                <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-primary">
                  <ArrowRight className="h-3 w-3" /> {f.action}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="panel max-h-96 overflow-y-auto p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Autonomous agent activity</h3>
            <span className="text-[11px] text-muted-foreground">Live stream</span>
          </div>
          <ul className="space-y-1.5 text-xs" aria-live="polite">
            {a.feed.map((e) => (
              <li key={e.key} className="animate-rise flex items-baseline gap-2 border-b border-border/40 pb-1 last:border-0">
                <span className="tabular shrink-0 text-[11px] text-muted-foreground">{e.at}</span>
                <span className={FEED_TONE[e.tone]}>{e.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Zap className="h-4 w-4 text-primary" /> Allocation Coordinator recommends
          </h3>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {departments.map((d) => {
              const target = a.plan[d.id];
              const delta = round1(target - d.allocated);
              return (
                <span key={d.id} className="tabular">
                  {d.name}: {d.allocated} → <span className="font-medium text-foreground">{target} MW</span>
                  {Math.abs(delta) > 0.1 && (
                    <span className={`ml-1 ${delta > 0 ? "text-success" : "text-warning"}`}>
                      ({delta > 0 ? `+${delta}` : delta})
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <input type="checkbox" checked={a.auto} onChange={(e) => a.setAuto(e.target.checked)} /> Auto-respond
          </label>
          <Button variant="signal" size="sm" disabled={!a.planDiffers} onClick={() => a.applyPlan("Operator")}>
            Apply plan
          </Button>
        </div>
      </div>
    </section>
  );
}
