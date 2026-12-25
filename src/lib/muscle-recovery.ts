import type { MuscleGroup } from "../types";
import { MUSCLE_GROUPS } from "./muscle-progression";
import type {
  MuscleIntelligenceSession,
  MuscleIntelligenceSet,
} from "./muscle-intelligence";

const HOUR_MS = 60 * 60 * 1000;
const FATIGUE_HALF_LIFE_HOURS = 36;
const READY_THRESHOLD = 20;
const HIGH_FATIGUE_THRESHOLD = 55;

export type MuscleRecoveryStatus = {
  muscle: MuscleGroup;
  fatigueScore: number;
  status: "lower_fatigue" | "recovering" | "high_fatigue";
  estimatedHoursToLowerFatigue: number;
  lastTrainedAt: string | null;
};

function validTimestamp(value: string): number | null {
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

function getSetContribution(
  set: MuscleIntelligenceSet,
  muscle: MuscleGroup,
): number {
  if (!set.completed || !set.exercises) return 0;

  const primary = set.exercises.primary_muscle;
  if (primary === muscle) return 1;

  const secondary = new Set(set.exercises.secondary_muscles ?? []);
  secondary.delete(primary);

  return secondary.has(muscle) ? 0.5 : 0;
}

/**
 * A product estimate, not a physiological measurement or medical assessment.
 * Each completed primary set adds 10 fatigue points and each secondary
 * involvement adds 5. Contributions decay with a 36-hour half-life.
 * These constants are intentionally isolated so the model can be tuned
 * without changing workout XP or the underlying workout records.
 */
export function calculateMuscleRecovery(
  sessions: MuscleIntelligenceSession[],
  now: Date = new Date(),
): MuscleRecoveryStatus[] {
  const nowMs = Number.isFinite(now.getTime()) ? now.getTime() : Date.now();

  return MUSCLE_GROUPS.map((muscle) => {
    let fatigue = 0;
    let lastTrainedAt: string | null = null;
    let latestTrainingTime = 0;

    for (const session of sessions) {
      const timestamp = validTimestamp(session.started_at);
      if (timestamp === null || timestamp > nowMs) continue;

      let sessionContribution = 0;

      for (const set of session.set_logs ?? []) {
        sessionContribution += getSetContribution(set, muscle);
      }

      if (sessionContribution <= 0) continue;

      const hoursSinceTraining = (nowMs - timestamp) / HOUR_MS;
      const decay = Math.pow(
        0.5,
        hoursSinceTraining / FATIGUE_HALF_LIFE_HOURS,
      );

      fatigue += sessionContribution * 10 * decay;

      if (timestamp > latestTrainingTime) {
        latestTrainingTime = timestamp;
        lastTrainedAt = session.started_at;
      }
    }

    const fatigueScore = Math.min(100, Math.round(fatigue));
    const status: MuscleRecoveryStatus["status"] =
      fatigueScore >= HIGH_FATIGUE_THRESHOLD
        ? "high_fatigue"
        : fatigueScore >= READY_THRESHOLD
          ? "recovering"
          : "lower_fatigue";

    const hoursToThreshold =
      fatigueScore < READY_THRESHOLD
        ? 0
        : Math.max(
            0,
            FATIGUE_HALF_LIFE_HOURS *
              Math.log2(fatigue / READY_THRESHOLD),
          );

    // Round estimates up to six-hour blocks to avoid false precision.
    const estimatedHoursToLowerFatigue =
      hoursToThreshold === 0
        ? 0
        : Math.ceil(hoursToThreshold / 6) * 6;

    return {
      muscle,
      fatigueScore,
      status,
      estimatedHoursToLowerFatigue,
      lastTrainedAt,
    };
  });
}

export function getRecoveryStatusLabel(
  status: MuscleRecoveryStatus["status"],
): string {
  switch (status) {
    case "high_fatigue":
      return "High recent training load";
    case "recovering":
      return "Recovery in progress";
    default:
      return "Lower recent training load";
  }
}

export function getRecoveryTimeLabel(hours: number): string {
  if (hours <= 0) return "No recovery estimate pending";
  if (hours < 24) return "Estimated to ease within 24 hours";

  const days = Math.ceil(hours / 24);
  return `Estimated to ease in about ${days} ${days === 1 ? "day" : "days"}`;
}
