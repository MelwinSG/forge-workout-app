
import type { MuscleGroup } from "../types";

export const MUSCLE_GROUPS: MuscleGroup[] = [
  "chest",
  "back",
  "shoulders",
  "biceps",
  "triceps",
  "forearms",
  "abs",
  "quads",
  "hamstrings",
  "glutes",
  "calves",
];

export const MUSCLE_RANKS = [
  { name: "E", minXP: 0 },
  { name: "D", minXP: 500 },
  { name: "C", minXP: 1000 },
  { name: "B", minXP: 2000 },
  { name: "A", minXP: 3500 },
  { name: "S", minXP: 5500 },
  { name: "SS", minXP: 8000 },
  { name: "SSS", minXP: 11000 },
] as const;

export type MuscleProgress = {
  muscle: MuscleGroup;
  xp: number;
  rank: string;
  nextRank: string | null;
  progress: number;
  xpToNextRank: number;
};

export type MuscleSetLog = {
  completed: boolean;
  exercises: {
    primary_muscle: MuscleGroup;
    secondary_muscles: MuscleGroup[] | null;
  } | null;
};

export function calculateMuscleProgress(
  logs: MuscleSetLog[],
): MuscleProgress[] {
  const xpMap = Object.fromEntries(
    MUSCLE_GROUPS.map((muscle) => [muscle, 0]),
  ) as Record<MuscleGroup, number>;

  for (const log of logs) {
    if (!log.completed || !log.exercises) continue;

    const primary = log.exercises.primary_muscle;

    if (MUSCLE_GROUPS.includes(primary)) {
      xpMap[primary] += 10;
    }

    const secondaryMuscles = new Set(
      log.exercises.secondary_muscles ?? [],
    );

    secondaryMuscles.delete(primary);

    for (const muscle of secondaryMuscles) {
      if (MUSCLE_GROUPS.includes(muscle)) {
        xpMap[muscle] += 5;
      }
    }
  }

  return MUSCLE_GROUPS.map((muscle) => {
    const xp = xpMap[muscle];

    let rankIndex = 0;

    for (let i = 0; i < MUSCLE_RANKS.length; i++) {
      if (xp >= MUSCLE_RANKS[i].minXP) {
        rankIndex = i;
      }
    }

    const currentRank = MUSCLE_RANKS[rankIndex];
    const nextRank = MUSCLE_RANKS[rankIndex + 1];

    const progress = nextRank
      ? Math.min(
          100,
          Math.round(
            ((xp - currentRank.minXP) /
              (nextRank.minXP - currentRank.minXP)) *
              100,
          ),
        )
      : 100;

    return {
      muscle,
      xp,
      rank: currentRank.name,
      nextRank: nextRank?.name ?? null,
      progress,
      xpToNextRank: nextRank ? nextRank.minXP - xp : 0,
    };
  });
}
