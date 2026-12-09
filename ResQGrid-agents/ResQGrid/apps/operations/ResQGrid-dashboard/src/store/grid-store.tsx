import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  INITIAL_CAPACITY,
  INITIAL_DEPARTMENTS,
  applySimulation as applySim,
  fitToCapacity,
  round1,
  runNegotiation,
  setAllocation as setAlloc,
  setDemand as setDem,
  setPriority as setPrio,
  type Department,
  type DepartmentId,
  type Priority,
  type SimulationResult,
} from "@/lib/grid";

export type Severity = "Severe" | "Moderate" | "Low" | "None";

export interface DisasterState {
  scenario: string;
  severity: Severity;
  affectedZones: number;
}

export interface ActivityEntry {
  id: string;
  at: string;
  text: string;
}

interface GridState {
  capacity: number;
  disaster: DisasterState;
  departments: Department[];
  simulations: SimulationResult[];
  activity: ActivityEntry[];
  feedStep: number;
}

export const DISASTER_SCENARIOS = [
  "Cyclone landfall",
  "Urban flooding",
  "Heatwave grid stress",
  "Earthquake aftermath",
  "No active disaster",
] as const;

const INITIAL_STATE: GridState = {
  capacity: INITIAL_CAPACITY,
  disaster: { scenario: "Cyclone landfall", severity: "Severe", affectedZones: 4 },
  departments: INITIAL_DEPARTMENTS,
  simulations: [],
  activity: [],
  feedStep: 0,
};

const STORAGE_KEY = "resqgrid-prototype-v1";

interface GridStore extends GridState {
  latestSimulation: SimulationResult | null;
  setAllocation: (id: DepartmentId, value: number) => void;
  setDemand: (id: DepartmentId, value: number) => void;
  setPriority: (id: DepartmentId, value: Priority) => void;
  setCapacity: (value: number, record?: boolean) => void;
  setDisaster: (value: Partial<DisasterState>) => void;
  log: (text: string) => void;
  runSimulation: () => SimulationResult;
  applySimulation: (id: string) => void;
  reset: () => void;
  applyEvent: (event: { capacity?: number; demand?: Partial<Record<DepartmentId, number>> }) => void;
  applyPlan: (plan: Record<DepartmentId, number>, note: string) => void;
}

const GridContext = createContext<GridStore | null>(null);

const entry = (text: string): ActivityEntry => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  at: new Date().toISOString(),
  text,
});

export function GridProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GridState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setState({ ...INITIAL_STATE, ...(JSON.parse(raw) as Partial<GridState>) });
    } catch {
      // ignore corrupt prototype data
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated]);

  const withLog = (s: GridState, text: string): GridState => ({
    ...s,
    activity: [entry(text), ...s.activity].slice(0, 60),
  });

  const log = useCallback((text: string) => setState((s) => withLog(s, text)), []);

  const setAllocation = useCallback(
    (id: DepartmentId, value: number) =>
      setState((s) => ({ ...s, departments: setAlloc(s.departments, id, value, s.capacity) })),
    [],
  );

  const setDemand = useCallback(
    (id: DepartmentId, value: number) =>
      setState((s) => {
        const name = s.departments.find((d) => d.id === id)?.name;
        return withLog(
          { ...s, departments: setDem(s.departments, id, value) },
          `${name} demand updated to ${round1(Math.max(0, value))} MW`,
        );
      }),
    [],
  );

  const setPriority = useCallback(
    (id: DepartmentId, value: Priority) =>
      setState((s) => {
        const name = s.departments.find((d) => d.id === id)?.name;
        return withLog(
          { ...s, departments: setPrio(s.departments, id, value) },
          `${name} priority changed to ${value}`,
        );
      }),
    [],
  );

  const setCapacity = useCallback(
    (value: number, record = true) =>
      setState((s) => {
        const capacity = round1(Math.max(0, value));
        const next = { ...s, capacity, departments: fitToCapacity(s.departments, capacity) };
        return record ? withLog(next, `Total available electricity set to ${capacity} MW`) : next;
      }),
    [],
  );

  const setDisaster = useCallback(
    (value: Partial<DisasterState>) =>
      setState((s) => {
        const disaster = { ...s.disaster, ...value };
        return withLog({ ...s, disaster }, `Disaster status: ${disaster.scenario} (${disaster.severity})`);
      }),
    [],
  );

  const runSimulation = useCallback(() => {
    const result = runNegotiation(state.departments, state.capacity);
    setState((s) =>
      withLog(
        { ...s, simulations: [result, ...s.simulations].slice(0, 20) },
        `AI negotiation run: ${result.totalAllocated} MW allocated, ${result.unmetDemand} MW unmet`,
      ),
    );
    return result;
  }, [state.departments, state.capacity]);

  const applySimulation = useCallback(
    (id: string) =>
      setState((s) => {
        const result = s.simulations.find((r) => r.id === id);
        if (!result) return s;
        return withLog(
          { ...s, departments: applySim(s.departments, result, s.capacity) },
          "AI-recommended allocation applied to all departments",
        );
      }),
    [],
  );

  const reset = useCallback(() => setState(withLog(INITIAL_STATE, "Prototype data reset to defaults")), []);

  const applyEvent = useCallback<GridStore["applyEvent"]>(
    (event) =>
      setState((s) => {
        const capacity = round1(Math.max(0, s.capacity + (event.capacity ?? 0)));
        const departments = s.departments.reduce(
          (list, d) => setDem(list, d.id, d.demand + (event.demand?.[d.id] ?? 0)),
          s.departments,
        );
        return { ...s, capacity, departments: fitToCapacity(departments, capacity), feedStep: s.feedStep + 1 };
      }),
    [],
  );

  const applyPlan = useCallback<GridStore["applyPlan"]>(
    (plan, note) =>
      setState((s) => {
        const departments = s.departments.map((d) => ({ ...d, allocated: Math.min(d.demand, plan[d.id]) }));
        return withLog({ ...s, departments: fitToCapacity(departments, s.capacity) }, note);
      }),
    [],
  );

  const value = useMemo<GridStore>(
    () => ({
      ...state,
      latestSimulation: state.simulations[0] ?? null,
      setAllocation,
      setDemand,
      setPriority,
      setCapacity,
      setDisaster,
      log,
      runSimulation,
      applySimulation,
      reset,
      applyEvent,
      applyPlan,
    }),
    [state, setAllocation, setDemand, setPriority, setCapacity, setDisaster, log, runSimulation, applySimulation, reset, applyEvent, applyPlan],
  );

  return <GridContext.Provider value={value}>{children}</GridContext.Provider>;
}

export function useGrid() {
  const ctx = useContext(GridContext);
  if (!ctx) throw new Error("useGrid must be used inside GridProvider");
  return ctx;
}
