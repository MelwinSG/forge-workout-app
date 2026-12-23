
import type { MuscleGroup } from "../types";

export type PersonalRecord = {
  exerciseId: string;
  exerciseName: string;
  currentBest: number;
  previousBest: number | null;
  achievedAt: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
};

type RecordSession = {
  started_at: string;
  completed_at: string | null;
  set_logs: {
    exercise_id: string;
    weight_kg: number | null;
    completed: boolean;
    exercises: {
      name: string;
      primary_muscle: MuscleGroup;
      secondary_muscles: MuscleGroup[] | null;
    } | null;
  }[];
};

export function calculatePersonalRecords(
  sessions: RecordSession[]
): PersonalRecord[] {
  const records = new Map<string, PersonalRecord>();

  const orderedSessions = [...sessions].sort(
    (a, b) =>
      new Date(a.started_at).getTime() -
      new Date(b.started_at).getTime()
  );

  for (const session of orderedSessions) {
    const achievedAt =
      session.completed_at ?? session.started_at;

    for (const set of session.set_logs ?? []) {
      if (
        !set.completed ||
        !set.exercise_id ||
        !set.exercises?.name ||
        set.weight_kg === null
      ) {
        continue;
      }

      const weight = Number(set.weight_kg);

      if (!Number.isFinite(weight) || weight <= 0) {
        continue;
      }

      const previousRecord = records.get(set.exercise_id);

      if (!previousRecord || weight > previousRecord.currentBest) {
        records.set(set.exercise_id, {
          exerciseId: set.exercise_id,
          exerciseName: set.exercises.name,
          currentBest: weight,
          previousBest: previousRecord?.currentBest ?? null,
          achievedAt,
          primaryMuscle: set.exercises.primary_muscle,
          secondaryMuscles: set.exercises.secondary_muscles ?? [],
        });
      }
    }
  }

  return Array.from(records.values()).sort(
    (a, b) => b.achievedAt.localeCompare(a.achievedAt)
  );
}
