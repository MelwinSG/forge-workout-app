
export type ExerciseHistorySet = {
  id: string;
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  completed: boolean;
};

export type ExerciseHistorySessionInput = {
  id: string;
  started_at: string;
  completed_at: string | null;
  set_logs: ExerciseHistorySet[];
};

export type ExerciseHistoryEntry = {
  sessionId: string;
  date: string;
  sets: ExerciseHistorySet[];
  totalSets: number;
  bestWeight: number;
  totalVolume: number;
};

export type ExerciseHistorySummary = {
  sessions: ExerciseHistoryEntry[];
  totalSessions: number;
  totalSets: number;
  bestWeight: number;
  totalVolume: number;
  latestWeight: number;
};

export function calculateExerciseHistory(
  sessions: ExerciseHistorySessionInput[]
): ExerciseHistorySummary {
  const history: ExerciseHistoryEntry[] = [];

  const orderedSessions = [...sessions].sort(
    (a, b) =>
      new Date(b.started_at).getTime() -
      new Date(a.started_at).getTime()
  );

  for (const session of orderedSessions) {
    const completedSets = (session.set_logs ?? []).filter(
      (set) => set.completed
    );

    if (completedSets.length === 0) continue;

    const sets = [...completedSets].sort(
      (a, b) => a.set_number - b.set_number
    );

    const validWeights = sets
      .map((set) => Number(set.weight_kg ?? 0))
      .filter(
        (weight) =>
          Number.isFinite(weight) && weight >= 0
      );

    const bestWeight =
      validWeights.length > 0
        ? Math.max(...validWeights)
        : 0;

    const totalVolume = sets.reduce((total, set) => {
      const weight = Number(set.weight_kg ?? 0);
      const reps = Number(set.reps ?? 0);

      if (
        !Number.isFinite(weight) ||
        !Number.isFinite(reps) ||
        weight < 0 ||
        reps <= 0
      ) {
        return total;
      }

      return total + weight * reps;
    }, 0);

    history.push({
      sessionId: session.id,
      date: session.completed_at ?? session.started_at,
      sets,
      totalSets: sets.length,
      bestWeight,
      totalVolume,
    });
  }

  const totalSets = history.reduce(
    (total, session) => total + session.totalSets,
    0
  );

  const totalVolume = history.reduce(
    (total, session) => total + session.totalVolume,
    0
  );

  const bestWeight = history.reduce(
    (best, session) =>
      Math.max(best, session.bestWeight),
    0
  );

  return {
    sessions: history,
    totalSessions: history.length,
    totalSets,
    bestWeight,
    totalVolume,
    latestWeight: history[0]?.bestWeight ?? 0,
  };
}
