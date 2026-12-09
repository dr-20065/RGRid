import { describe, expect, it } from "vitest";
import {
  INITIAL_CAPACITY,
  INITIAL_DEPARTMENTS,
  fitToCapacity,
  powerStatus,
  remainingCapacity,
  runNegotiation,
  setAllocation,
  setDemand,
  totalAllocated,
} from "./grid";

describe("allocation rules", () => {
  it("recalculates remaining capacity when an allocation changes", () => {
    expect(remainingCapacity(INITIAL_CAPACITY, INITIAL_DEPARTMENTS)).toBe(12);
    const next = setAllocation(INITIAL_DEPARTMENTS, "telecom", 14, INITIAL_CAPACITY);
    expect(remainingCapacity(INITIAL_CAPACITY, next)).toBe(8);
  });

  it("never allocates more than a department's demand", () => {
    const next = setAllocation(INITIAL_DEPARTMENTS, "telecom", 50, 500);
    expect(next.find((d) => d.id === "telecom")!.allocated).toBe(16);
  });

  it("never lets total allocation exceed available capacity", () => {
    const next = setAllocation(INITIAL_DEPARTMENTS, "hospital", 38, 86);
    expect(totalAllocated(next)).toBe(86);
  });

  it("lowering demand below the allocation trims the allocation", () => {
    const next = setDemand(INITIAL_DEPARTMENTS, "hospital", 30);
    expect(next.find((d) => d.id === "hospital")!.allocated).toBe(30);
  });

  it("trims lowest-priority departments first when capacity drops", () => {
    const next = fitToCapacity(INITIAL_DEPARTMENTS, 80);
    expect(next.find((d) => d.id === "telecom")!.allocated).toBe(6);
    expect(next.find((d) => d.id === "hospital")!.allocated).toBe(34);
  });

  it("labels power status by allocation percentage", () => {
    expect(powerStatus({ demand: 20, allocated: 19 })).toBe("Stable");
    expect(powerStatus({ demand: 20, allocated: 14 })).toBe("Constrained");
    expect(powerStatus({ demand: 20, allocated: 13 })).toBe("Critical");
  });
});

describe("AI negotiation simulation", () => {
  it("uses all scarce capacity and serves critical departments in full first", () => {
    const r = runNegotiation(INITIAL_DEPARTMENTS, 96);
    expect(r.totalAllocated).toBe(96);
    expect(r.allocations.hospital).toBe(38);
    expect(r.allocations.emergency).toBe(22);
    expect(r.allocations.water).toBe(26);
    expect(r.allocations.telecom).toBe(10);
  });

  it("gives critical departments capacity before others when supply is very low", () => {
    const r = runNegotiation(INITIAL_DEPARTMENTS, 40);
    expect(r.allocations.hospital).toBe(32.3);
    expect(r.allocations.emergency).toBe(7.7);
    expect(r.allocations.water).toBe(0);
    expect(r.allocations.telecom).toBe(0);
  });

  it("supplies every department in full when capacity covers total demand", () => {
    const r = runNegotiation(INITIAL_DEPARTMENTS, 120);
    expect(r.unmetDemand).toBe(0);
    expect(r.totalAllocated).toBe(102);
  });
});
