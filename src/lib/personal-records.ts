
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

export type PersonalRecordSummary = {
  records: PersonalRecord[];
  improvements: number;
};

export function calculatePersonalRecordSummary(
  sessions: RecordSession[]
): PersonalRecordSummary {
  const records = new Map<string, PersonalRecord>();
  let improvements = 0;

  const orderedSessions = [...sessions].sort(
    (a, b) =>
      new Date(a.started_at).getTime() -
      new Date(b.started_at).getTime()
  );

  for (const session of orderedSessions) {
    const sessionBest = new Map<
      string,
      {
        weight: number;
        exerciseName: string;
        primaryMuscle: MuscleGroup;
        secondaryMuscles: MuscleGroup[];
      }
    >();

    // Find the best completed set for each exercise in this workout.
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

      const existing = sessionBest.get(set.exercise_id);

      if (!existing || weight > existing.weight) {
        sessionBest.set(set.exercise_id, {
          weight,
          exerciseName: set.exercises.name,
          primaryMuscle: set.exercises.primary_muscle,
          secondaryMuscles: set.exercises.secondary_muscles ?? [],
        });
      }
    }

    const achievedAt = session.completed_at ?? session.started_at;

    // Compare each exercise's workout best against its previous workout best.
    for (const [exerciseId, best] of sessionBest) {
      const previousRecord = records.get(exerciseId);

      if (
        previousRecord &&
        best.weight <= previousRecord.currentBest
      ) {
        continue;
      }

      if (previousRecord) {
        improvements += 1;
      }

      records.set(exerciseId, {
        exerciseId,
        exerciseName: best.exerciseName,
        currentBest: best.weight,
        previousBest: previousRecord?.currentBest ?? null,
        achievedAt,
        primaryMuscle: best.primaryMuscle,
        secondaryMuscles: best.secondaryMuscles,
      });
    }
  }

  return {
    records: Array.from(records.values()).sort(
      (a, b) => b.achievedAt.localeCompare(a.achievedAt)
    ),
    improvements,
  };
}

export function calculatePersonalRecords(
  sessions: RecordSession[]
): PersonalRecord[] {
  return calculatePersonalRecordSummary(sessions).records;
}
