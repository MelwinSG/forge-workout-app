import type { MuscleGroup } from "../types";
import { MUSCLE_GROUPS } from "./muscle-progression";

const DAY_MS = 24 * 60 * 60 * 1000;
const PERIOD_DAYS = 28;

export type MusclePerformanceSet = {
  exercise_id: string;
  weight_kg: number | null;
  reps: number | null;
  completed: boolean;
  exercises: {
    name: string;
    primary_muscle: MuscleGroup | string;
    secondary_muscles: (MuscleGroup | string)[] | null;
  } | null;
};

export type MusclePerformanceSession = {
  id: string;
  started_at: string;
  set_logs: MusclePerformanceSet[] | null;
};

export type MuscleExercisePerformance = {
  exerciseId: string;
  exerciseName: string;
  latestWeight: number;
  latestReps: number;
  previousWeight: number | null;
  previousReps: number | null;
  improved: boolean;
};

export type MusclePerformanceSummary = {
  muscle: MuscleGroup;
  currentEffectiveSets: number;
  previousEffectiveSets: number;
  changePercent: number | null;
  sessions: number;
  latestExercises: MuscleExercisePerformance[];
};

function validTime(value: string): number | null {
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : null;
}

/**
 * Summarizes logged training by muscle for the latest and previous 28-day
 * periods. Set contribution is a product convention (primary 1, secondary
 * 0.5), not a physiological measurement. Exercise comparisons use primary
 * muscle mapping and compare the latest two workout performances.
 */
export function calculateMusclePerformance(
  sessions: MusclePerformanceSession[],
  now: Date = new Date(),
): MusclePerformanceSummary[] {
  const nowMs = Number.isFinite(now.getTime()) ? now.getTime() : Date.now();
  const currentStart = nowMs - PERIOD_DAYS * DAY_MS;
  const previousStart = currentStart - PERIOD_DAYS * DAY_MS;

  const currentSets = Object.fromEntries(
    MUSCLE_GROUPS.map((muscle) => [muscle, 0]),
  ) as Record<MuscleGroup, number>;
  const previousSets = { ...currentSets };
  const currentSessions = Object.fromEntries(
    MUSCLE_GROUPS.map((muscle) => [muscle, new Set<string>()]),
  ) as Record<MuscleGroup, Set<string>>;

  const exerciseHistory = Object.fromEntries(
    MUSCLE_GROUPS.map((muscle) => [muscle, new Map<string, {
      name: string;
      performances: { date: number; weight: number; reps: number }[];
    }>()]),
  ) as Record<MuscleGroup, Map<string, {
    name: string;
    performances: { date: number; weight: number; reps: number }[];
  }>>;

  const ordered = [...sessions].sort(
    (a, b) => (validTime(a.started_at) ?? 0) - (validTime(b.started_at) ?? 0),
  );

  for (const session of ordered) {
    const timestamp = validTime(session.started_at);
    if (timestamp === null || timestamp > nowMs) continue;
    const inCurrent = timestamp >= currentStart;
    const inPrevious = timestamp >= previousStart && timestamp < currentStart;
    if (!inCurrent && !inPrevious) continue;

    const bestByExercise = new Map<string, {
      muscle: MuscleGroup;
      name: string;
      weight: number;
      reps: number;
    }>();

    for (const set of session.set_logs ?? []) {
      if (!set.completed || !set.exercises) continue;

      const primary = set.exercises.primary_muscle;
      const secondary = new Set(set.exercises.secondary_muscles ?? []);
      secondary.delete(primary);

      if (inCurrent || inPrevious) {
        if (MUSCLE_GROUPS.includes(primary as MuscleGroup)) {
          const muscle = primary as MuscleGroup;
          if (inCurrent) {
            currentSets[muscle] += 1;
            currentSessions[muscle].add(session.id);
          } else {
            previousSets[muscle] += 1;
          }
        }

        for (const value of secondary) {
          if (!MUSCLE_GROUPS.includes(value as MuscleGroup)) continue;
          if (inCurrent) currentSets[value as MuscleGroup] += 0.5;
          else previousSets[value as MuscleGroup] += 0.5;
        }
      }

      if (!inCurrent || !MUSCLE_GROUPS.includes(primary as MuscleGroup)) continue;

      const weight = Number(set.weight_kg);
      const reps = Number(set.reps);
      if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight <= 0 || reps <= 0) continue;

      const muscle = primary as MuscleGroup;
      const existing = bestByExercise.get(set.exercise_id);
      if (!existing || weight > existing.weight || (weight === existing.weight && reps > existing.reps)) {
        bestByExercise.set(set.exercise_id, {
          muscle,
          name: set.exercises.name,
          weight,
          reps,
        });
      }
    }

    for (const [exerciseId, best] of bestByExercise) {
      const history = exerciseHistory[best.muscle].get(exerciseId) ?? {
        name: best.name,
        performances: [],
      };
      history.name = best.name;
      history.performances.push({ date: timestamp, weight: best.weight, reps: best.reps });
      exerciseHistory[best.muscle].set(exerciseId, history);
    }
  }

  return MUSCLE_GROUPS.map((muscle) => {
    const latestExercises = Array.from(exerciseHistory[muscle].entries())
      .map(([exerciseId, history]) => {
        const latest = history.performances[history.performances.length - 1];
        const previous = history.performances.length > 1
          ? history.performances[history.performances.length - 2]
          : null;
        const improved = previous !== null && (
          latest.weight > previous.weight ||
          (latest.weight === previous.weight && latest.reps > previous.reps)
        );
        return {
          exerciseId,
          exerciseName: history.name,
          latestWeight: latest.weight,
          latestReps: latest.reps,
          previousWeight: previous?.weight ?? null,
          previousReps: previous?.reps ?? null,
          improved,
          sortDate: latest.date,
        };
      })
      .sort((a, b) => b.sortDate - a.sortDate)
      .slice(0, 3)
      .map(({ sortDate: _sortDate, ...item }) => item);

    const current = currentSets[muscle];
    const previous = previousSets[muscle];
    return {
      muscle,
      currentEffectiveSets: current,
      previousEffectiveSets: previous,
      changePercent: previous > 0
        ? Math.round(((current - previous) / previous) * 100)
        : null,
      sessions: currentSessions[muscle].size,
      latestExercises,
    };
  });
}
