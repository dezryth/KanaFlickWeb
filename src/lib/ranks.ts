/**
 * Rank ladder and encouragement copy, ported from
 * KanaFlick.Library/Classes/CpmRecord.cs, Services/CpmCalculator.cs and
 * Classes/Helper.cs.
 */

export interface RankGrade {
  grade: string;
  minimumCpm: number;
}

/** Highest rank first, matching the mobile app's `RankGrade.All`. */
export const RANK_GRADES: readonly RankGrade[] = Object.freeze([
  { grade: "S", minimumCpm: 130 },
  { grade: "A+", minimumCpm: 120 },
  { grade: "A", minimumCpm: 110 },
  { grade: "B+", minimumCpm: 100 },
  { grade: "B", minimumCpm: 95 },
  { grade: "C+", minimumCpm: 80 },
  { grade: "C", minimumCpm: 60 },
  { grade: "D+", minimumCpm: 40 },
  { grade: "D", minimumCpm: 20 },
  { grade: "F", minimumCpm: 0 },
]);

/** Length of a ranked sprint, in kana (the last word may take you past it). */
export const RANKED_CHARACTER_LIMIT = 60;

/** CPM = correct characters × 60 ÷ active seconds. */
export function calculateCpm(totalCharactersTyped: number, elapsedSeconds: number): number {
  return elapsedSeconds > 0 ? (totalCharactersTyped / elapsedSeconds) * 60 : 0;
}

/** Grade for an unrounded CPM value. Uses the full score, never the display rounding. */
export function gradeForSpeed(cpm: number): RankGrade {
  return RANK_GRADES.find((rank) => cpm >= rank.minimumCpm || rank.minimumCpm === 0) ?? RANK_GRADES[RANK_GRADES.length - 1];
}

/** The next rank above the current speed, or null if already at S. */
export function nextGradeForSpeed(cpm: number): RankGrade | null {
  const above = RANK_GRADES.filter((rank) => rank.minimumCpm > cpm);
  return above.length > 0 ? above[above.length - 1] : null;
}

/** Progress (0–1) of a rank on the ladder, used for the ladder bars. */
export function rankFraction(rank: RankGrade): number {
  return rank.minimumCpm / RANK_GRADES[0].minimumCpm;
}

/** Fastest 60-kana time (in seconds) that still earns `rank`. */
export function secondsForRank(rank: RankGrade, characters = RANKED_CHARACTER_LIMIT): number {
  return rank.minimumCpm > 0 ? (characters * 60) / rank.minimumCpm : Infinity;
}

/** Original KanaFlick encouragement lines, keyed by rank. */
export function encourageUser(cpm: number): string {
  switch (gradeForSpeed(cpm).grade) {
    case "F":
      return "Don't give up! Keep practicing and you'll improve!";
    case "D":
      return "You're getting there! Keep working hard!";
    case "D+":
      return "Nice effort! You're making progress!";
    case "C":
      return "Good job! Keep pushing forward!\n(You can type faster than me!)";
    case "C+":
      return "Great work! You're doing well!";
    case "B":
      return "Excellent! Keep up the great work!";
    case "B+":
      return "Fantastic! You're almost at the top!";
    case "A":
      return "Amazing! You're doing incredibly well!";
    case "A+":
      return "Outstanding! You're a star!\n...You are human, right? 😉";
    case "S":
      return "S rank! Your fingers are flying.";
    default:
      return "Keep practicing!";
  }
}

/** One-decimal formatting used everywhere a CPM is displayed. */
export function formatCpm(cpm: number): string {
  return cpm.toFixed(1);
}

export function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  return `${safe.toFixed(1)}s`;
}

/** Formats a duration in ms as `m:ss.s` for the in-game timer. */
export function formatClock(elapsedMs: number): string {
  const totalTenths = Math.floor(Math.max(0, elapsedMs) / 100);
  const minutes = Math.floor(totalTenths / 600);
  const seconds = Math.floor((totalTenths % 600) / 10);
  const tenths = totalTenths % 10;
  return `${minutes}:${String(seconds).padStart(2, "0")}.${tenths}`;
}
