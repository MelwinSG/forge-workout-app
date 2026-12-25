
export type OverloadSet = {
  exercise_id: string;
  weight_kg: number | null;
  reps: number | null;
  completed: boolean;
  exercises: {
    name: string;
  } | null;
};

export type OverloadSession = {
  started_at: string;
  set_logs: OverloadSet[];
};

export type ExercisePerformance = {
  exerciseId: string;
  exerciseName: string;
  previousWeight: number;
  previousReps: number;
  currentWeight: number;
  currentReps: number;
  previousDate: string;
  currentDate: string;
  status: "load_increased" | "reps_increased" | "maintained";
};

export function calculateProgressiveOverload(
  sessions: OverloadSession[]
): ExercisePerformance[] {
  const exerciseSessions = new Map<
    string,
    {
      exerciseName: string;
      sessions: {
        date: string;
        weight: number;
        reps: number;
      }[];
    }
  >();

  const orderedSessions = [...sessions].sort(
    (a, b) =>
      new Date(a.started_at).getTime() -
      new Date(b.started_at).getTime()
  );

  for (const session of orderedSessions) {
    const sessionBest = new Map<
      string,
      { name: string; weight: number; reps: number }
    >();

    for (const set of session.set_logs ?? []) {
      if (
        !set.completed ||
        !set.exercise_id ||
        !set.exercises?.name
      ) {
        continue;
      }

      const weight = Number(set.weight_kg);
      const reps = Number(set.reps);

      if (
        !Number.isFinite(weight) ||
        !Number.isFinite(reps) ||
        weight <= 0 ||
        reps <= 0
      ) {
        continue;
      }

      const existing = sessionBest.get(set.exercise_id);

      if (
        !existing ||
        weight > existing.weight ||
        (weight === existing.weight && reps > existing.reps)
      ) {
        sessionBest.set(set.exercise_id, {
          name: set.exercises.name,
          weight,
          reps,
        });
      }
    }

    for (const [exerciseId, best] of sessionBest) {
      const existing = exerciseSessions.get(exerciseId) ?? {
        exerciseName: best.name,
        sessions: [],
      };

      existing.exerciseName = best.name;
      existing.sessions.push({
        date: session.started_at,
        weight: best.weight,
        reps: best.reps,
      });

      exerciseSessions.set(exerciseId, existing);
    }
  }

  const results: ExercisePerformance[] = [];

  for (const [exerciseId, data] of exerciseSessions) {
    if (data.sessions.length < 2) continue;

    const previous = data.sessions[data.sessions.length - 2];
    const current = data.sessions[data.sessions.length - 1];

    let status: ExercisePerformance["status"] = "maintained";

    if (current.weight > previous.weight) {
      status = "load_increased";
    } else if (
      current.weight === previous.weight &&
      current.reps > previous.reps
    ) {
      status = "reps_increased";
    }

    results.push({
      exerciseId,
      exerciseName: data.exerciseName,
      previousWeight: previous.weight,
      previousReps: previous.reps,
      currentWeight: current.weight,
      currentReps: current.reps,
      previousDate: previous.date,
      currentDate: current.date,
      status,
    });
  }

  return results.sort(
    (a, b) =>
      new Date(b.currentDate).getTime() -
      new Date(a.currentDate).getTime()
  );
}
