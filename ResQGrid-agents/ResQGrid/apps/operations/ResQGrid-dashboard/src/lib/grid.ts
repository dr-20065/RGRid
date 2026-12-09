// Pure electricity-allocation logic for the ResQGrid prototype. All data is simulated.

export type Priority = "Critical" | "High" | "Medium" | "Low";
export const PRIORITIES: Priority[] = ["Critical", "High", "Medium", "Low"];

export type DepartmentId = "hospital" | "water" | "emergency" | "telecom";

export interface Department {
  id: DepartmentId;
  name: string;
  demand: number; // MW required
  allocated: number; // MW allocated
  priority: Priority;
}

export type PowerStatus = "Stable" | "Constrained" | "Critical";

export const INITIAL_CAPACITY = 96;

export const INITIAL_DEPARTMENTS: Department[] = [
  { id: "hospital", name: "Hospital", demand: 38, allocated: 34, priority: "Critical" },
  { id: "water", name: "Water Supply", demand: 26, allocated: 20, priority: "High" },
  { id: "emergency", name: "Emergency Services", demand: 22, allocated: 20, priority: "Critical" },
  { id: "telecom", name: "Telecom", demand: 16, allocated: 10, priority: "Medium" },
];

/** Share of demand each priority is guaranteed in the first negotiation round. */
export const PRIORITY_FLOOR: Record<Priority, number> = {
  Critical: 0.85,
  High: 0.65,
  Medium: 0.45,
  Low: 0.25,
};

export const priorityRank = (p: Priority) => PRIORITIES.indexOf(p);

export const round1 = (n: number) => Math.round(n * 10) / 10;

export const totalAllocated = (depts: Department[]) =>
  round1(depts.reduce((s, d) => s + d.allocated, 0));

export const totalDemand = (depts: Department[]) => round1(depts.reduce((s, d) => s + d.demand, 0));

export const remainingCapacity = (capacity: number, depts: Department[]) =>
  round1(capacity - totalAllocated(depts));

export const utilizationPercent = (capacity: number, depts: Department[]) =>
  capacity <= 0 ? 0 : Math.round((totalAllocated(depts) / capacity) * 100);

export const allocationPercent = (d: Pick<Department, "demand" | "allocated">) =>
  d.demand <= 0 ? 100 : Math.round((d.allocated / d.demand) * 100);

export function powerStatus(d: Pick<Department, "demand" | "allocated">): PowerStatus {
  const pct = allocationPercent(d);
  if (pct >= 95) return "Stable";
  if (pct >= 70) return "Constrained";
  return "Critical";
}

/** Highest allocation a department may receive without exceeding its demand or the grid capacity. */
export function maxAllocationFor(id: DepartmentId, capacity: number, depts: Department[]) {
  const dept = depts.find((d) => d.id === id);
  if (!dept) return 0;
  const others = depts.filter((d) => d.id !== id).reduce((s, d) => s + d.allocated, 0);
  return Math.max(0, round1(Math.min(dept.demand, capacity - others)));
}

export function setAllocation(
  depts: Department[],
  id: DepartmentId,
  value: number,
  capacity: number,
): Department[] {
  const max = maxAllocationFor(id, capacity, depts);
  const next = round1(Math.min(Math.max(0, value), max));
  return depts.map((d) => (d.id === id ? { ...d, allocated: next } : d));
}

export function setDemand(depts: Department[], id: DepartmentId, demand: number): Department[] {
  const next = round1(Math.max(0, demand));
  return depts.map((d) =>
    d.id === id ? { ...d, demand: next, allocated: Math.min(d.allocated, next) } : d,
  );
}

export function setPriority(depts: Department[], id: DepartmentId, priority: Priority) {
  return depts.map((d) => (d.id === id ? { ...d, priority } : d));
}

/** When capacity drops below what is allocated, trim the lowest-priority departments first. */
export function fitToCapacity(depts: Department[], capacity: number): Department[] {
  let excess = round1(totalAllocated(depts) - capacity);
  if (excess <= 0) return depts;
  const order = [...depts].sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority));
  const trimmed = new Map<DepartmentId, number>();
  for (const d of order) {
    if (excess <= 0) break;
    const cut = Math.min(d.allocated, excess);
    trimmed.set(d.id, round1(d.allocated - cut));
    excess = round1(excess - cut);
  }
  return depts.map((d) => (trimmed.has(d.id) ? { ...d, allocated: trimmed.get(d.id)! } : d));
}

export interface NegotiationMessage {
  deptId: DepartmentId | "coordinator";
  text: string;
}

export interface NegotiationRound {
  round: number;
  title: string;
  messages: NegotiationMessage[];
}

export interface SimulationResult {
  id: string;
  runAt: string;
  capacity: number;
  totalDemand: number;
  allocations: Record<DepartmentId, number>;
  demands: Record<DepartmentId, number>;
  priorities: Record<DepartmentId, Priority>;
  totalAllocated: number;
  unmetDemand: number;
  utilization: number;
  rounds: NegotiationRound[];
}

/**
 * Simulated multi-agent negotiation: every department first receives a priority-based essential
 * floor (Critical first), then surplus is granted in priority order until capacity runs out.
 */
export function runNegotiation(
  depts: Department[],
  capacity: number,
  now: Date = new Date(),
): SimulationResult {
  const order = [...depts].sort(
    (a, b) => priorityRank(a.priority) - priorityRank(b.priority) || b.demand - a.demand,
  );
  const given = Object.fromEntries(depts.map((d) => [d.id, 0])) as Record<DepartmentId, number>;
  let remaining = round1(capacity);
  const rounds: NegotiationRound[] = [];

  rounds.push({
    round: 1,
    title: "Demand declarations",
    messages: [
      {
        deptId: "coordinator",
        text: `Grid coordinator opens session: ${round1(capacity)} MW available against ${totalDemand(depts)} MW requested.`,
      },
      ...order.map((d) => ({
        deptId: d.id,
        text: `${d.name} agent requests ${d.demand} MW (priority ${d.priority}).`,
      })),
    ],
  });

  const floorMsgs: NegotiationMessage[] = [];
  for (const d of order) {
    const floor = round1(d.demand * PRIORITY_FLOOR[d.priority]);
    const grant = round1(Math.min(floor, remaining));
    given[d.id] = grant;
    remaining = round1(remaining - grant);
    floorMsgs.push({
      deptId: d.id,
      text:
        grant < floor
          ? `${d.name} essential floor ${floor} MW only partly met: ${grant} MW granted.`
          : `${d.name} essential floor secured: ${grant} MW (${Math.round(PRIORITY_FLOOR[d.priority] * 100)}% of demand).`,
    });
  }
  rounds.push({ round: 2, title: "Essential floor allocation", messages: floorMsgs });

  const surplusMsgs: NegotiationMessage[] = [
    { deptId: "coordinator", text: `${remaining} MW surplus offered in priority order.` },
  ];
  for (const d of order) {
    const need = round1(d.demand - given[d.id]);
    if (need <= 0) continue;
    const grant = round1(Math.min(need, remaining));
    if (grant <= 0) {
      surplusMsgs.push({ deptId: d.id, text: `${d.name} defers ${need} MW — no surplus left.` });
      continue;
    }
    given[d.id] = round1(given[d.id] + grant);
    remaining = round1(remaining - grant);
    surplusMsgs.push({
      deptId: d.id,
      text:
        grant < need
          ? `${d.name} accepts ${grant} MW of the ${need} MW still needed.`
          : `${d.name} fully supplied with an extra ${grant} MW.`,
    });
  }
  rounds.push({ round: 3, title: "Surplus negotiation", messages: surplusMsgs });

  const allocated = round1(Object.values(given).reduce((s, v) => s + v, 0));
  const demandTotal = totalDemand(depts);
  rounds.push({
    round: 4,
    title: "Consensus reached",
    messages: [
      {
        deptId: "coordinator",
        text: `Agreement signed: ${allocated} MW allocated, ${round1(Math.max(0, demandTotal - allocated))} MW unmet, ${remaining} MW held in reserve.`,
      },
    ],
  });

  return {
    id: `sim-${now.getTime()}`,
    runAt: now.toISOString(),
    capacity: round1(capacity),
    totalDemand: demandTotal,
    allocations: given,
    demands: Object.fromEntries(depts.map((d) => [d.id, d.demand])) as Record<DepartmentId, number>,
    priorities: Object.fromEntries(depts.map((d) => [d.id, d.priority])) as Record<
      DepartmentId,
      Priority
    >,
    totalAllocated: allocated,
    unmetDemand: round1(Math.max(0, demandTotal - allocated)),
    utilization: capacity <= 0 ? 0 : Math.round((allocated / capacity) * 100),
    rounds,
  };
}

/** Apply a simulation's recommended allocations, never exceeding current demand or capacity. */
export function applySimulation(
  depts: Department[],
  result: SimulationResult,
  capacity: number,
): Department[] {
  const next = depts.map((d) => ({
    ...d,
    allocated: round1(Math.min(d.demand, result.allocations[d.id] ?? d.allocated)),
  }));
  return fitToCapacity(next, capacity);
}
