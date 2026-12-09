// Rule-based monitoring agents. Pure functions over simulated data.
import { PRIORITY_FLOOR, allocationPercent, priorityRank, round1, totalAllocated, totalDemand, type Department, type DepartmentId } from "./grid";

export type Severity = "critical" | "warning" | "watch";
export type FlagCategory = "grid" | "power" | "resource" | "cascade" | "triage";
export type Backups = Record<DepartmentId, number>; // hours of reserve left
export interface Flag {
  id: string;
  agent: AgentName;
  category: FlagCategory;
  severity: Severity;
  target: DepartmentId | "grid";
  title: string;
  detail: string;
  action?: string | undefined;
}

export const AGENTS = ["Power Sentinel", "Resource Watch", "Cascade Analyst", "Triage Officer"] as const;
export type AgentName = (typeof AGENTS)[number];

export const AGENT_META: Record<AgentName, { role: string; scope: string }> = {
  "Power Sentinel": { role: "Grid & Supply", scope: "Monitors MW deficits & power shortages" },
  "Resource Watch": { role: "Reserves & Fuel", scope: "Tracks diesel, O2, battery & pumping hours" },
  "Cascade Analyst": { role: "Dependency Graph", scope: "Detects cross-department failure chains" },
  "Triage Officer": { role: "Priority Triage", scope: "Ranks high-priority departments for action" },
};

export const RANK: Record<Severity, number> = { critical: 0, warning: 1, watch: 2 };
export const BACKUP_FULL: Backups = { hospital: 18, water: 14, emergency: 16, telecom: 8 };
const RESOURCE: Record<DepartmentId, string> = {
  hospital: "Diesel and ICU oxygen support",
  water: "Pumping reserve",
  emergency: "Dispatch generator fuel",
  telecom: "Tower battery",
};
export const CASCADES: [DepartmentId, DepartmentId, string][] = [
  ["water", "hospital", "Loss of water pressure threatens sterilisation and cooling"],
  ["telecom", "emergency", "Network loss would delay ambulance and rescue dispatch"],
  ["hospital", "emergency", "Patient diversions would overload emergency services"],
];

/** Simulated field events. Deltas sum to zero over one cycle. */
export const EVENTS: { text: string; capacity?: number; demand?: Partial<Record<DepartmentId, number>> }[] = [
  { text: "Hospital reports ICU patient surge", demand: { hospital: 5 } },
  { text: "Transmission line fault cuts supply", capacity: -18 },
  { text: "Flooding raises pumping load", demand: { water: 5 } },
  { text: "Emergency call volume spikes", demand: { emergency: 4 } },
  { text: "Repair crew restores the line", capacity: 18 },
  { text: "Hospital surge eases", demand: { hospital: -5 } },
  { text: "Flood water recedes", demand: { water: -5 } },
  { text: "Call volume returns to normal", demand: { emergency: -4 } },
];

export const nextBackups = (depts: Department[], b: Backups): Backups =>
  Object.fromEntries(
    depts.map((d) => {
      const gap = 1 - allocationPercent(d) / 100;
      const next = gap > 0.05 ? b[d.id] - gap * 4 : b[d.id] + 1;
      return [d.id, round1(Math.max(0, Math.min(BACKUP_FULL[d.id], next)))];
    }),
  ) as Backups;

export function detectFlags(depts: Department[], capacity: number, backups: Backups): Flag[] {
  const flags: Flag[] = [];
  const add = (
    agent: AgentName,
    category: FlagCategory,
    kind: string,
    target: Flag["target"],
    severity: Severity,
    title: string,
    detail: string,
    action?: string,
  ) => flags.push({ id: `${kind}:${target}`, agent, category, severity, target, title, detail, action });

  const deficit = round1(totalDemand(depts) - capacity);
  if (deficit > 0)
    add(
      "Power Sentinel",
      "grid",
      "deficit",
      "grid",
      deficit >= 12 ? "critical" : "warning",
      "Grid supply deficit",
      `Demand exceeds supply by ${deficit} MW.`,
      "Prioritise Critical & High departments",
    );
  const reserve = round1(capacity - totalAllocated(depts));
  if (reserve <= 3)
    add(
      "Cascade Analyst",
      "grid",
      "reserve",
      "grid",
      "watch",
      "No safety margin",
      `Only ${reserve} MW in reserve; another fault would force load shedding.`,
      "Hold buffer or shed non-vital load",
    );

  for (const d of depts) {
    const pct = allocationPercent(d);
    const shortMw = round1(d.demand - d.allocated);
    const vital = d.priority === "Critical" || d.priority === "High";
    if (pct < 95) {
      const sev: Severity = pct < 70 || (vital && pct < 85) ? "critical" : "warning";
      add(
        "Power Sentinel",
        "power",
        "power",
        d.id,
        sev,
        `${d.name} power shortage`,
        `${pct}% supplied, short ${shortMw} MW.`,
        `Allocate +${shortMw} MW to ${d.name}`,
      );
    }
    const h = backups[d.id];
    if (h < 12)
      add(
        "Resource Watch",
        "resource",
        "backup",
        d.id,
        h < 6 ? "critical" : "warning",
        `${d.name} reserves low`,
        `${RESOURCE[d.id]}: about ${h} h left.`,
        `Raise ${d.name} supply ≥95% to recharge`,
      );
  }

  for (const [from, to, why] of CASCADES) {
    const src = depts.find((d) => d.id === from);
    const dst = depts.find((d) => d.id === to);
    if (src && dst && allocationPercent(src) < 80)
      add(
        "Cascade Analyst",
        "cascade",
        `cascade-${from}`,
        to,
        allocationPercent(src) < 60 ? "critical" : "warning",
        `Cascade risk: ${src.name} → ${dst.name}`,
        `${why}.`,
        `Lift ${src.name} above 80% (${Math.ceil(src.demand * 0.8)} MW)`,
      );
  }

  const top = rankDepartments(depts, flags)[0];
  if (top && top.score >= 5)
    add(
      "Triage Officer",
      "triage",
      "triage",
      top.dept.id,
      "critical",
      `Immediate attention: ${top.dept.name}`,
      `Highest combined priority (${top.dept.priority}) and open-flag score (${top.score}).`,
      `Apply coordinator plan for ${top.dept.name}`,
    );

  return flags.sort((a, b) => RANK[a.severity] - RANK[b.severity]);
}

export function describeAgentInspection(agent: AgentName, depts: Department[], capacity: number, backups: Backups): string {
  const deficit = round1(totalDemand(depts) - capacity);
  const lowestPower = [...depts].sort((a, b) => allocationPercent(a) - allocationPercent(b))[0];
  const lowestBackup = [...depts].sort((a, b) => backups[a.id] - backups[b.id])[0];
  if (agent === "Power Sentinel" && lowestPower) {
    return deficit > 0
      ? `Grid deficit ${deficit} MW · ${lowestPower.name} at ${allocationPercent(lowestPower)}%`
      : `Grid balanced · ${lowestPower.name} lowest at ${allocationPercent(lowestPower)}%`;
  }
  if (agent === "Resource Watch" && lowestBackup) {
    return `Lowest reserve: ${lowestBackup.name} (${backups[lowestBackup.id]} h)`;
  }
  if (agent === "Cascade Analyst") {
    const atRisk = CASCADES.find(([from]) => {
      const src = depts.find((d) => d.id === from);
      return src && allocationPercent(src) < 80;
    });
    if (atRisk) {
      const s = depts.find((d) => d.id === atRisk[0])?.name;
      const t = depts.find((d) => d.id === atRisk[1])?.name;
      return `Tracing ${s} → ${t} dependency`;
    }
    return `Checking ${CASCADES.length} dependency chains`;
  }
  const top = [...depts].sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority) || allocationPercent(a) - allocationPercent(b))[0];
  return top ? `Triage focus: ${top.name} (${top.priority})` : "Triage ready";
}

export function rankDepartments(depts: Department[], flags: Flag[]) {
  return depts
    .map((dept) => {
      const own = flags.filter((f) => f.target === dept.id && f.agent !== "Triage Officer");
      const risk = own.reduce((s, f) => s + 3 - RANK[f.severity], 0);
      return { dept, score: risk ? risk + 3 - priorityRank(dept.priority) : 0 };
    })
    .sort((a, b) => b.score - a.score || priorityRank(a.dept.priority) - priorityRank(b.dept.priority));
}

/** Priority floors first, then surplus to the most urgently flagged departments. */
export function recommendPlan(depts: Department[], capacity: number, flags: Flag[]) {
  const ranked = rankDepartments(depts, flags).map((r) => r.dept);
  const byPriority = [...ranked].sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority));
  const plan = {} as Record<DepartmentId, number>;
  let left = capacity;
  const give = (d: Department, want: number) => {
    const g = round1(Math.max(0, Math.min(want, left)));
    plan[d.id] = round1((plan[d.id] ?? 0) + g);
    left = round1(left - g);
  };
  byPriority.forEach((d) => give(d, round1(d.demand * PRIORITY_FLOOR[d.priority])));
  ranked.forEach((d) => give(d, round1(d.demand - plan[d.id])));
  return plan;
}
