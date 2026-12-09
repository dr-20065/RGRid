import { describe, expect, it } from "vitest";
import {
  FACILITIES,
  areaStatus,
  facilityStatus,
  initialAreas,
  shortage,
  statusFromPercent,
  summarize,
  supplyPercent,
} from "./city-data";

describe("city monitoring rules", () => {
  it("maps supply percentage to the four colour statuses", () => {
    expect(statusFromPercent(95)).toBe("normal");
    expect(statusFromPercent(90)).toBe("normal");
    expect(statusFromPercent(80)).toBe("warning");
    expect(statusFromPercent(65)).toBe("high");
    expect(statusFromPercent(40)).toBe("critical");
  });

  it("computes supply percentage and shortage in MW", () => {
    expect(supplyPercent(50, 100)).toBe(50);
    expect(supplyPercent(120, 100)).toBe(100);
    expect(shortage(30, 56)).toBe(26);
    expect(shortage(120, 100)).toBe(0);
  });

  it("monitors all eight requested Visakhapatnam areas", () => {
    const names = initialAreas().map((a) => a.name);
    expect(names).toEqual([
      "MVP Colony",
      "Gajuwaka",
      "Madhurawada",
      "NAD Junction",
      "Dwaraka Nagar",
      "Seethammadhara",
      "Pendurthi",
      "Bheemili",
    ]);
  });

  it("summary cards count areas by status", () => {
    const areas = initialAreas();
    const s = summarize(areas, FACILITIES);
    expect(s.total).toBe(8);
    expect(s.normal + s.warning + s.high + s.critical).toBe(8);
    expect(s.critical).toBe(areas.filter((a) => areaStatus(a) === "critical").length);
    expect(s.facilities).toBe(FACILITIES.length);
  });

  it("classifies facility operational status by supplied share", () => {
    expect(facilityStatus(1, 1)).toBe("Operational");
    expect(facilityStatus(0.8, 1)).toBe("Reduced capacity");
    expect(facilityStatus(0.5, 1)).toBe("On backup power");
  });
});
