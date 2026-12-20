import { describe, expect, it } from "vitest";
import {
  calculateCpm,
  encourageUser,
  formatClock,
  gradeForSpeed,
  nextGradeForSpeed,
  RANK_GRADES,
  rankFraction,
  secondsForRank,
} from "./ranks";

describe("rank ladder", () => {
  // Mirrors KanaFlick.Testing/RankGradeTests.cs.
  it.each([
    [20, "F", "D"],
    [40, "D", "D+"],
    [60, "D+", "C"],
    [80, "C", "C+"],
    [95, "C+", "B"],
    [100, "B", "B+"],
    [110, "B+", "A"],
    [120, "A", "A+"],
    [130, "A+", "S"],
  ])("changes grade at the exact %i CPM threshold", (minimum, below, grade) => {
    expect(gradeForSpeed(minimum - 0.001).grade).toBe(below);
    expect(gradeForSpeed(minimum).grade).toBe(grade);
    expect(gradeForSpeed(minimum).minimumCpm).toBe(minimum);
  });

  it("uses the unrounded score for grading", () => {
    expect(gradeForSpeed(129.96).grade).toBe("A+");
    expect(gradeForSpeed(130).grade).toBe("S");
    expect(gradeForSpeed(0).grade).toBe("F");
  });

  it("has ten ranks in descending order", () => {
    expect(RANK_GRADES.map((rank) => rank.grade)).toEqual(["S", "A+", "A", "B+", "B", "C+", "C", "D+", "D", "F"]);
    for (let i = 1; i < RANK_GRADES.length; i++) {
      expect(RANK_GRADES[i].minimumCpm).toBeLessThan(RANK_GRADES[i - 1].minimumCpm);
    }
  });

  it("finds the next rank above a speed", () => {
    expect(nextGradeForSpeed(80)?.grade).toBe("B");
    expect(nextGradeForSpeed(128.4)?.grade).toBe("S");
    expect(nextGradeForSpeed(130)).toBeNull();
    expect(nextGradeForSpeed(0)?.grade).toBe("D");
  });

  it("calculates CPM and the 60-kana target times", () => {
    expect(calculateCpm(60, 28)).toBeCloseTo(128.571, 2);
    expect(calculateCpm(60, 0)).toBe(0);
    expect(secondsForRank({ grade: "S", minimumCpm: 130 })).toBeCloseTo(27.692, 2);
    expect(secondsForRank({ grade: "F", minimumCpm: 0 })).toBe(Infinity);
    expect(rankFraction({ grade: "A", minimumCpm: 110 })).toBeCloseTo(110 / 130);
    expect(rankFraction({ grade: "S", minimumCpm: 130 })).toBe(1);
  });

  it("returns the original encouragement copy", () => {
    expect(encourageUser(10)).toContain("Don't give up");
    expect(encourageUser(100)).toBe("Fantastic! You're almost at the top!");
    expect(encourageUser(96)).toBe("Excellent! Keep up the great work!");
    expect(encourageUser(130)).toBe("S rank! Your fingers are flying.");
    expect(encourageUser(125)).toContain("You are human, right?");
  });

  it("formats the in-game clock", () => {
    expect(formatClock(0)).toBe("0:00.0");
    expect(formatClock(12345)).toBe("0:12.3");
    expect(formatClock(60_000)).toBe("1:00.0");
  });
});
