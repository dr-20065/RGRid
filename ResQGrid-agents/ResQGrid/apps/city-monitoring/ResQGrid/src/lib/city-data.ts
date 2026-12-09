// Browser-safe data + pure helpers for the City Monitoring page.
// All electricity and disaster figures are SIMULATED DEMO DATA.

export type AreaStatus = "normal" | "warning" | "high" | "critical";
export type FacilityCategory = "hospital" | "water" | "emergency" | "fire" | "police" | "telecom";
export type Priority = "P1 – Critical" | "P2 – High" | "P3 – Standard";

export interface Area {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radius: number; // metres
  /** Which edge of the zone circle carries the name label (avoids label collisions). */
  labelSide: "n" | "s" | "e";
  hazard: string;
  baseAvailable: number; // MW
  baseDemand: number; // MW
  available: number; // MW (live, simulated)
  demand: number; // MW (live, simulated)
}

export interface Facility {
  id: string;
  name: string;
  category: FacilityCategory;
  lat: number;
  lng: number;
  areaId: string;
  required: number; // MW
  priority: Priority;
  /** "real" = verifiable facility (map position approximate); "simulated" = demo placeholder */
  source: "real" | "simulated";
}

export interface Landmark {
  name: string;
  lat: number;
  lng: number;
}

export const STATUS_META: Record<AreaStatus, { label: string; range: string }> = {
  normal: { label: "Normal", range: "≥ 90% supply" },
  warning: { label: "Warning", range: "75–89% supply" },
  high: { label: "High Alert", range: "60–74% supply" },
  critical: { label: "Critical", range: "< 60% supply" },
};

export const CATEGORY_META: Record<FacilityCategory, { label: string; plural: string }> = {
  hospital: { label: "Hospital", plural: "Hospitals" },
  water: { label: "Water pumping station", plural: "Water supply" },
  emergency: { label: "Emergency response centre", plural: "Emergency services" },
  fire: { label: "Fire station", plural: "Fire stations" },
  police: { label: "Police station", plural: "Police stations" },
  telecom: { label: "Telecom tower", plural: "Telecom towers" },
};

export const CATEGORIES: FacilityCategory[] = [
  "hospital",
  "water",
  "emergency",
  "fire",
  "police",
  "telecom",
];

/** Percentage of demand that is covered by available supply, capped at 100. */
export function supplyPercent(available: number, demand: number): number {
  if (demand <= 0) return 100;
  return Math.min(100, (available / demand) * 100);
}

export function shortage(available: number, demand: number): number {
  return Math.max(0, demand - available);
}

export function statusFromPercent(pct: number): AreaStatus {
  if (pct >= 90) return "normal";
  if (pct >= 75) return "warning";
  if (pct >= 60) return "high";
  return "critical";
}

export function areaStatus(area: Pick<Area, "available" | "demand">): AreaStatus {
  return statusFromPercent(supplyPercent(area.available, area.demand));
}

export function areaPriority(status: AreaStatus): Priority {
  if (status === "critical") return "P1 – Critical";
  if (status === "high" || status === "warning") return "P2 – High";
  return "P3 – Standard";
}

const PRIORITY_BOOST: Record<Priority, number> = {
  "P1 – Critical": 0.3,
  "P2 – High": 0.12,
  "P3 – Standard": 0,
};

/** Critical services get protected supply: higher priority = larger share of their requirement. */
export function facilitySupplied(facility: Facility, area: Area): number {
  const ratio = supplyPercent(area.available, area.demand) / 100 + PRIORITY_BOOST[facility.priority];
  return Math.round(facility.required * Math.min(1, ratio) * 100) / 100;
}

export type OperationalStatus = "Operational" | "Reduced capacity" | "On backup power";

export function facilityStatus(supplied: number, required: number): OperationalStatus {
  const r = required <= 0 ? 1 : supplied / required;
  if (r >= 0.95) return "Operational";
  if (r >= 0.7) return "Reduced capacity";
  return "On backup power";
}

export function affectedServices(area: Area, facilities: Facility[]): number {
  return facilities.filter(
    (f) => f.areaId === area.id && facilityStatus(facilitySupplied(f, area), f.required) !== "Operational",
  ).length;
}

export interface Summary {
  total: number;
  normal: number;
  warning: number;
  high: number;
  critical: number;
  facilities: number;
}

export function summarize(areas: Area[], facilities: Facility[]): Summary {
  const s: Summary = { total: areas.length, normal: 0, warning: 0, high: 0, critical: 0, facilities: facilities.length };
  for (const a of areas) s[areaStatus(a)] += 1;
  return s;
}

function area(
  id: string,
  name: string,
  lat: number,
  lng: number,
  radius: number,
  hazard: string,
  available: number,
  demand: number,
  labelSide: Area["labelSide"] = "n",
): Area {
  return { id, name, lat, lng, radius, labelSide, hazard, baseAvailable: available, baseDemand: demand, available, demand };
}

export function initialAreas(): Area[] {
  return [
    area("mvp", "MVP Colony", 17.7425, 83.3355, 1300, "Waterlogging after heavy rain", 82, 96, "e"),
    area("gajuwaka", "Gajuwaka", 17.688, 83.212, 1800, "Storm surge flooding · substation trip", 110, 198),
    area("madhurawada", "Madhurawada", 17.805, 83.362, 1800, "Heavy rainfall, minor landslips", 72, 78),
    area("nad", "NAD Junction", 17.7445, 83.233, 1100, "Underpass flooding · traffic diversion", 64, 92),
    area("dwaraka", "Dwaraka Nagar", 17.7285, 83.3085, 800, "Commercial district under watch", 88, 94, "s"),
    area("seethammadhara", "Seethammadhara", 17.7435, 83.3135, 800, "Fallen trees on feeder lines", 54, 68),
    area("pendurthi", "Pendurthi", 17.813, 83.207, 1600, "33 kV feeder line damage", 30, 56),
    area("bheemili", "Bheemili", 17.8895, 83.451, 1700, "Coastal cyclone winds", 26, 38),
  ];
}

const R = "real" as const;
const S = "simulated" as const;
const P1: Priority = "P1 – Critical";
const P2: Priority = "P2 – High";
const P3: Priority = "P3 – Standard";

export const FACILITIES: Facility[] = [
  // Hospitals
  { id: "h1", name: "King George Hospital (KGH)", category: "hospital", lat: 17.7106, lng: 83.3059, areaId: "dwaraka", required: 4.5, priority: P1, source: R },
  { id: "h2", name: "Visakha Institute of Medical Sciences (VIMS)", category: "hospital", lat: 17.7559, lng: 83.3436, areaId: "mvp", required: 3.2, priority: P1, source: R },
  { id: "h3", name: "Apollo Health City, Arilova", category: "hospital", lat: 17.7652, lng: 83.322, areaId: "seethammadhara", required: 2.8, priority: P1, source: R },
  { id: "h4", name: "CARE Hospitals, Ram Nagar", category: "hospital", lat: 17.7225, lng: 83.3123, areaId: "dwaraka", required: 2.1, priority: P1, source: R },
  { id: "h5", name: "Community Health Centre, Bheemunipatnam", category: "hospital", lat: 17.8905, lng: 83.452, areaId: "bheemili", required: 0.8, priority: P1, source: R },
  { id: "h6", name: "Gajuwaka Emergency Health Unit", category: "hospital", lat: 17.6858, lng: 83.2072, areaId: "gajuwaka", required: 1.4, priority: P1, source: S },
  { id: "h7", name: "Pendurthi Primary Health Centre", category: "hospital", lat: 17.8105, lng: 83.2025, areaId: "pendurthi", required: 0.6, priority: P1, source: S },
  // Water supply
  { id: "w1", name: "Mudasarlova Reservoir Pumping Station", category: "water", lat: 17.7615, lng: 83.3045, areaId: "seethammadhara", required: 2.4, priority: P1, source: R },
  { id: "w2", name: "Meghadri Gedda Reservoir Pumping Station", category: "water", lat: 17.7905, lng: 83.2045, areaId: "pendurthi", required: 3.0, priority: P1, source: R },
  { id: "w3", name: "Gajuwaka Booster Pumping Station", category: "water", lat: 17.6955, lng: 83.2235, areaId: "gajuwaka", required: 1.6, priority: P2, source: S },
  { id: "w4", name: "Madhurawada Water Treatment Plant", category: "water", lat: 17.812, lng: 83.359, areaId: "madhurawada", required: 1.8, priority: P2, source: S },
  { id: "w5", name: "Bheemili Coastal Pumping Station", category: "water", lat: 17.884, lng: 83.442, areaId: "bheemili", required: 0.9, priority: P2, source: S },
  // Emergency response centres
  { id: "e1", name: "GVMC Command & Control Centre", category: "emergency", lat: 17.724, lng: 83.306, areaId: "dwaraka", required: 1.2, priority: P1, source: R },
  { id: "e2", name: "District Collectorate – Disaster Management Cell", category: "emergency", lat: 17.7136, lng: 83.301, areaId: "dwaraka", required: 0.9, priority: P1, source: R },
  { id: "e3", name: "SDRF Staging Point, Gajuwaka", category: "emergency", lat: 17.692, lng: 83.206, areaId: "gajuwaka", required: 0.5, priority: P1, source: S },
  { id: "e4", name: "Madhurawada Relief Camp", category: "emergency", lat: 17.801, lng: 83.374, areaId: "madhurawada", required: 0.4, priority: P2, source: S },
  { id: "e5", name: "Bheemili Cyclone Shelter", category: "emergency", lat: 17.887, lng: 83.448, areaId: "bheemili", required: 0.3, priority: P1, source: S },
  // Fire stations
  { id: "f1", name: "Suryabagh Fire Station", category: "fire", lat: 17.711, lng: 83.2985, areaId: "dwaraka", required: 0.4, priority: P1, source: R },
  { id: "f2", name: "Gajuwaka Fire Station", category: "fire", lat: 17.6905, lng: 83.214, areaId: "gajuwaka", required: 0.4, priority: P1, source: R },
  { id: "f3", name: "NAD Fire Response Post", category: "fire", lat: 17.7475, lng: 83.2405, areaId: "nad", required: 0.3, priority: P1, source: S },
  { id: "f4", name: "Madhurawada Fire Station", category: "fire", lat: 17.806, lng: 83.352, areaId: "madhurawada", required: 0.3, priority: P1, source: S },
  { id: "f5", name: "Pendurthi Fire Station", category: "fire", lat: 17.815, lng: 83.211, areaId: "pendurthi", required: 0.3, priority: P1, source: S },
  // Police stations
  { id: "p1", name: "Visakhapatnam City Police Commissionerate", category: "police", lat: 17.7165, lng: 83.3165, areaId: "dwaraka", required: 0.6, priority: P2, source: R },
  { id: "p2", name: "MVP Colony Police Station", category: "police", lat: 17.744, lng: 83.335, areaId: "mvp", required: 0.2, priority: P2, source: R },
  { id: "p3", name: "Gajuwaka Police Station", category: "police", lat: 17.6875, lng: 83.2155, areaId: "gajuwaka", required: 0.2, priority: P2, source: R },
  { id: "p4", name: "Pendurthi Police Station", category: "police", lat: 17.8125, lng: 83.2075, areaId: "pendurthi", required: 0.2, priority: P2, source: R },
  { id: "p5", name: "Bheemunipatnam Police Station", category: "police", lat: 17.888, lng: 83.4545, areaId: "bheemili", required: 0.2, priority: P2, source: R },
  { id: "p6", name: "Dwaraka Police Station", category: "police", lat: 17.729, lng: 83.305, areaId: "dwaraka", required: 0.2, priority: P2, source: R },
  // Telecom towers (all simulated)
  { id: "t1", name: "Telecom Tower – Seethammadhara", category: "telecom", lat: 17.742, lng: 83.3165, areaId: "seethammadhara", required: 0.15, priority: P2, source: S },
  { id: "t2", name: "Telecom Tower – NAD Junction", category: "telecom", lat: 17.746, lng: 83.229, areaId: "nad", required: 0.15, priority: P2, source: S },
  { id: "t3", name: "Telecom Tower – Madhurawada", category: "telecom", lat: 17.8, lng: 83.364, areaId: "madhurawada", required: 0.15, priority: P2, source: S },
  { id: "t4", name: "Telecom Tower – Gajuwaka", category: "telecom", lat: 17.683, lng: 83.224, areaId: "gajuwaka", required: 0.15, priority: P2, source: S },
  { id: "t5", name: "Telecom Tower – Pendurthi", category: "telecom", lat: 17.808, lng: 83.212, areaId: "pendurthi", required: 0.12, priority: P3, source: S },
  { id: "t6", name: "Telecom Tower – Bheemili", category: "telecom", lat: 17.893, lng: 83.447, areaId: "bheemili", required: 0.12, priority: P3, source: S },
];

export const LANDMARKS: Landmark[] = [
  { name: "RK Beach", lat: 17.714, lng: 83.323 },
  { name: "Kailasagiri", lat: 17.749, lng: 83.342 },
  { name: "Visakhapatnam Railway Station", lat: 17.7215, lng: 83.2895 },
  { name: "Visakhapatnam Airport", lat: 17.7212, lng: 83.2245 },
  { name: "Visakhapatnam Port", lat: 17.695, lng: 83.285 },
  { name: "Rushikonda Beach", lat: 17.782, lng: 83.385 },
  { name: "Simhachalam Temple", lat: 17.7665, lng: 83.2502 },
];

/** Bounds that frame every monitored area, used for initial view and reset. */
export const CITY_BOUNDS: [[number, number], [number, number]] = [
  [17.672, 83.19],
  [17.905, 83.47],
];
