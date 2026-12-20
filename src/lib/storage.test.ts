import { describe, expect, it } from "vitest";
import { rankNewRecord, recordStatusHeadline, type CpmRecord } from "./storage";

const record = (cpm: number, date = "2026-12-20T00:00:00.000Z"): CpmRecord => ({ cpm, date });

describe("rankNewRecord (CpmRecordService port)", () => {
  it("sets a baseline on the first run", () => {
    const result = rankNewRecord([], 150, "2026-12-20T00:00:00.000Z");
    expect(result.status).toBe("first");
    expect(result.records).toEqual([record(150)]);
    expect(recordStatusHeadline(result.status)).toBe("First sprint complete");
  });

  it("reports a new top record when beating the current best", () => {
    const existing = [record(120), record(110), record(100)];
    const result = rankNewRecord(existing, 130, "2026-12-21T00:00:00.000Z");
    expect(result.status).toBe("new-top");
    expect(result.records.map((r) => r.cpm)).toEqual([130, 120, 110]);
  });

  it("only celebrates top three when displacing a previous entry", () => {
    const first = rankNewRecord([], 100, "2026-12-20T00:00:00.000Z");
    const second = rankNewRecord(first.records, 110, "2026-12-20T00:00:00.000Z");
    expect(second.status).toBe("new-top");
    const third = rankNewRecord(second.records, 105, "2026-12-20T00:00:00.000Z");
    expect(third.status).toBe("keep-trying");
    expect(rankNewRecord(third.records, 108, "today").status).toBe("made-board");
    expect(rankNewRecord(first.records, 90, "today").status).toBe("keep-trying");
    expect(third.records.map((r) => r.cpm)).toEqual([110, 105, 100]);
  });

  it("reports keep-trying when the score misses the top three", () => {
    const existing = [record(90), record(80), record(70)];
    const result = rankNewRecord(existing, 65, "2026-12-20T00:00:00.000Z");
    expect(result.status).toBe("keep-trying");
    expect(result.records.map((r) => r.cpm)).toEqual([90, 80, 70]);
  });

  it("ties do not count as a new top record but can still make the board", () => {
    const existing = [record(100), record(90)];
    const result = rankNewRecord(existing, 100, "2026-12-20T00:00:00.000Z");
    expect(result.status).toBe("keep-trying");
    expect(result.records.map((r) => r.cpm)).toEqual([100, 100, 90]);

    // A tie can push a lower score off the board…
    const withLower = [record(100), record(95), record(90)];
    expect(rankNewRecord(withLower, 100, "2026-12-20T00:00:00.000Z").status).toBe("made-board");
    // …but if every stored score is already at least as high, it misses the board.
    const full = [record(100), record(100), record(100)];
    expect(rankNewRecord(full, 100, "2026-12-20T00:00:00.000Z").status).toBe("keep-trying");
  });

  it("never mutates the input array", () => {
    const existing = [record(100), record(90), record(80)];
    const snapshot = existing.slice();
    rankNewRecord(existing, 120, "2026-12-20T00:00:00.000Z");
    expect(existing).toEqual(snapshot);
  });
});
