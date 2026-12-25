import type { MuscleGroup } from "../types";
import { MUSCLE_GROUPS } from "./muscle-progression";

const DAY_MS = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 28;

export type MuscleIntelligenceSet = {
  completed: boolean;
  exercises: {
    primary_muscle: MuscleGroup | string;
    secondary_muscles: (MuscleGroup | string)[] | null;
  } | null;
};

export type MuscleIntelligenceSession = {
  id: string;
  started_at: string;
  set_logs: MuscleIntelligenceSet[] | null;
};

export type MuscleIntelligence = {
  muscle: MuscleGroup;
  primarySets28: number;
  secondarySets28: number;
  effectiveSets28: number;
  previous28EffectiveSets: number;
  sessions28: number;
  lastTrainedAt: string | null;
  weeklyEffectiveSets: number[];
};

function validTimestamp(value: string): number | null {
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

function addContribution(
  totals: Record<MuscleGroup, number>,
  primaryTotals: Record<MuscleGroup, number>,
  secondaryTotals: Record<MuscleGroup, number>,
  set: MuscleIntelligenceSet,
): MuscleGroup[] {
  if (!set.completed || !set.exercises) return [];

  const primary = set.exercises.primary_muscle;
  const touched = new Set<MuscleGroup>();

  if (MUSCLE_GROUPS.includes(primary as MuscleGroup)) {
    const muscle = primary as MuscleGroup;
    totals[muscle] += 1;
    primaryTotals[muscle] += 1;
    touched.add(muscle);
  }

  const secondary = new Set(set.exercises.secondary_muscles ?? []);
  secondary.delete(primary);

  for (const value of secondary) {
    if (!MUSCLE_GROUPS.includes(value as MuscleGroup)) continue;

    const muscle = value as MuscleGroup;
    totals[muscle] += 0.5;
    secondaryTotals[muscle] += 1;
    touched.add(muscle);
  }

  return [...touched];
}

/**
 * Estimates muscle training contribution from completed workout sets.
 * Software convention: primary = 1.0 set credit; secondary = 0.5.
 * Stabilizers and effort/RIR adjustments are intentionally excluded because
 * the current workout logger does not store those fields.
 */
export function calculateMuscleIntelligence(
  sessions: MuscleIntelligenceSession[],
  now: Date = new Date(),
): MuscleIntelligence[] {
  const nowMs = Number.isFinite(now.getTime()) ? now.getTime() : Date.now();
  const currentStart = nowMs - WINDOW_DAYS * DAY_MS;
  const previousStart = currentStart - WINDOW_DAYS * DAY_MS;

  const currentTotals = Object.fromEntries(
    MUSCLE_GROUPS.map((muscle) => [muscle, 0]),
  ) as Record<MuscleGroup, number>;
  const currentPrimary = { ...currentTotals };
  const currentSecondary = { ...currentTotals };
  const previousTotals = { ...currentTotals };
  const previousPrimary = { ...currentTotals };
  const previousSecondary = { ...currentTotals };
  const sessionIds = Object.fromEntries(
    MUSCLE_GROUPS.map((muscle) => [muscle, new Set<string>()]),
  ) as Record<MuscleGroup, Set<string>>;
  const lastTrained = { ...Object.fromEntries(
    MUSCLE_GROUPS.map((muscle) => [muscle, null]),
  ) } as Record<MuscleGroup, string | null>;
  const weekly = Object.fromEntries(
    MUSCLE_GROUPS.map((muscle) => [muscle, [0, 0, 0, 0]]),
  ) as Record<MuscleGroup, number[]>;

  const ordered = [...sessions].sort((a, b) => {
    return (validTimestamp(a.started_at) ?? 0) -
      (validTimestamp(b.started_at) ?? 0);
  });

  for (const session of ordered) {
    const timestamp = validTimestamp(session.started_at);
    if (timestamp === null || timestamp > nowMs) continue;

    for (const set of session.set_logs ?? []) {
      if (!set.completed || !set.exercises) continue;

      if (timestamp >= currentStart) {
        const before = { ...currentTotals };
        const touched = addContribution(
          currentTotals,
          currentPrimary,
          currentSecondary,
          set,
        );

        for (const muscle of touched) {
          const contribution = currentTotals[muscle] - before[muscle];
          const weekIndex = Math.min(
            3,
            Math.floor((timestamp - currentStart) / (7 * DAY_MS)),
          );
          weekly[muscle][Math.max(0, weekIndex)] += contribution;
          sessionIds[muscle].add(session.id);

          if (
            !lastTrained[muscle] ||
            timestamp > (validTimestamp(lastTrained[muscle]) ?? 0)
          ) {
            lastTrained[muscle] = session.started_at;
          }
        }
      } else if (timestamp >= previousStart) {
        addContribution(
          previousTotals,
          previousPrimary,
          previousSecondary,
          set,
        );
      }
    }
  }

  return MUSCLE_GROUPS.map((muscle) => ({
    muscle,
    primarySets28: currentPrimary[muscle],
    secondarySets28: currentSecondary[muscle],
    effectiveSets28: currentTotals[muscle],
    previous28EffectiveSets: previousTotals[muscle],
    sessions28: sessionIds[muscle].size,
    lastTrainedAt: lastTrained[muscle],
    weeklyEffectiveSets: weekly[muscle],
  }));
}
