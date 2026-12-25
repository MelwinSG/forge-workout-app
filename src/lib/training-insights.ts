
export type TrainingInsightSession = {
  id: string;
  started_at: string;
  set_logs: {
    exercise_id: string;
    weight_kg: number | null;
    reps: number | null;
    completed: boolean;
    exercises: {
      name: string;
      primary_muscle: string;
      secondary_muscles: string[] | null;
    } | null;
  }[];
};

export type TrainingInsight = {
  id: string;
  category: "consistency" | "strength" | "volume" | "muscles";
  title: string;
  description: string;
  sentiment: "positive" | "neutral" | "attention";
  icon:
    | "calendar-outline"
    | "trending-up-outline"
    | "bar-chart-outline"
    | "fitness-outline";
};

const DAY_MS = 24 * 60 * 60 * 1000;
const PERIOD_DAYS = 28;

function getValidDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function getCompletedSessions(
  sessions: TrainingInsightSession[]
) {
  return sessions.filter(
    (session) => getValidDate(session.started_at) !== null
  );
}

function getPeriodSessions(
  sessions: TrainingInsightSession[],
  start: number,
  end: number
) {
  return sessions.filter((session) => {
    const date = getValidDate(session.started_at);

    return (
      date !== null &&
      date.getTime() >= start &&
      date.getTime() < end
    );
  });
}

function getCompletedSets(
  sessions: TrainingInsightSession[]
) {
  return sessions.flatMap((session) =>
    (session.set_logs ?? []).filter(
      (set) => set.completed
    )
  );
}

function calculateVolume(
  sessions: TrainingInsightSession[]
) {
  return getCompletedSets(sessions).reduce(
    (total, set) => {
      const weight = Number(set.weight_kg);
      const reps = Number(set.reps);

      if (
        !Number.isFinite(weight) ||
        !Number.isFinite(reps) ||
        weight <= 0 ||
        reps <= 0
      ) {
        return total;
      }

      return total + weight * reps;
    },
    0
  );
}

function getConsistencyInsight(
  current: TrainingInsightSession[],
  previous: TrainingInsightSession[]
): TrainingInsight {
  const difference = current.length - previous.length;

  if (current.length === 0 && previous.length === 0) {
    return {
      id: "consistency",
      category: "consistency",
      title: "Build your training rhythm",
      description:
        "Complete your first workout to start tracking your training consistency.",
      sentiment: "neutral",
      icon: "calendar-outline",
    };
  }

  if (difference > 0) {
    return {
      id: "consistency",
      category: "consistency",
      title: "Consistency is improving",
      description:
        `You completed ${difference} more ${
          difference === 1 ? "workout" : "workouts"
        } in the latest 28 days than in the previous 28 days.`,
      sentiment: "positive",
      icon: "calendar-outline",
    };
  }

  if (difference < 0) {
    return {
      id: "consistency",
      category: "consistency",
      title: "Your routine has changed",
      description:
        `You completed ${Math.abs(difference)} fewer ${
          Math.abs(difference) === 1 ? "workout" : "workouts"
        } in the latest 28 days. Your schedule may have changed.`,
      sentiment: "attention",
      icon: "calendar-outline",
    };
  }

  return {
    id: "consistency",
    category: "consistency",
    title: "Steady training frequency",
    description:
      `You completed ${current.length} workouts in each 28-day period.`,
    sentiment: "neutral",
    icon: "calendar-outline",
  };
}

function getVolumeInsight(
  current: TrainingInsightSession[],
  previous: TrainingInsightSession[]
): TrainingInsight {
  const currentVolume = calculateVolume(current);
  const previousVolume = calculateVolume(previous);

  if (currentVolume === 0 && previousVolume === 0) {
    return {
      id: "volume",
      category: "volume",
      title: "Volume data building",
      description:
        "Record completed sets with weights and reps to track your training volume.",
      sentiment: "neutral",
      icon: "bar-chart-outline",
    };
  }

  if (previousVolume === 0) {
    return {
      id: "volume",
      category: "volume",
      title: "Volume tracking started",
      description:
        "Your latest period contains recorded weighted-set volume. More history will make comparisons possible.",
      sentiment: "neutral",
      icon: "bar-chart-outline",
    };
  }

  const change =
    ((currentVolume - previousVolume) / previousVolume) * 100;

  const percentage = Math.round(Math.abs(change));

  if (change > 5) {
    return {
      id: "volume",
      category: "volume",
      title: "Training volume increased",
      description:
        `Your recorded weighted-set volume increased by ${percentage}% compared with the previous 28 days.`,
      sentiment: "positive",
      icon: "bar-chart-outline",
    };
  }

  if (change < -5) {
    return {
      id: "volume",
      category: "volume",
      title: "Training volume decreased",
      description:
        `Your recorded weighted-set volume decreased by ${percentage}% compared with the previous 28 days.`,
      sentiment: "attention",
      icon: "bar-chart-outline",
    };
  }

  return {
    id: "volume",
    category: "volume",
    title: "Training volume is steady",
    description:
      "Your recorded weighted-set volume is relatively similar across both periods.",
    sentiment: "neutral",
    icon: "bar-chart-outline",
  };
}

function getStrengthInsight(
  sessions: TrainingInsightSession[]
): TrainingInsight {
  const exerciseHistory = new Map<
    string,
    {
      name: string;
      performances: {
        date: number;
        weight: number;
        reps: number;
      }[];
    }
  >();

  const ordered = [...sessions].sort(
    (a, b) =>
      new Date(a.started_at).getTime() -
      new Date(b.started_at).getTime()
  );

  for (const session of ordered) {
    const date = getValidDate(session.started_at);

    if (!date) continue;

    const sessionBest = new Map<
      string,
      {
        name: string;
        weight: number;
        reps: number;
      }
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
      const existing = exerciseHistory.get(exerciseId) ?? {
        name: best.name,
        performances: [],
      };

      existing.name = best.name;
      existing.performances.push({
        date: date.getTime(),
        weight: best.weight,
        reps: best.reps,
      });

      exerciseHistory.set(exerciseId, existing);
    }
  }

  const improvements: string[] = [];

  for (const exercise of exerciseHistory.values()) {
    if (exercise.performances.length < 2) continue;

    const previous =
      exercise.performances[exercise.performances.length - 2];

    const current =
      exercise.performances[exercise.performances.length - 1];

    if (
      current.weight > previous.weight ||
      (
        current.weight === previous.weight &&
        current.reps > previous.reps
      )
    ) {
      improvements.push(exercise.name);
    }
  }

  if (improvements.length === 0) {
    return {
      id: "strength",
      category: "strength",
      title: "Strength progress is developing",
      description:
        "Keep recording your completed sets. Repeated exercise history will help identify performance improvements.",
      sentiment: "neutral",
      icon: "trending-up-outline",
    };
  }

  const names = improvements.slice(0, 3).join(", ");

  const extra =
    improvements.length > 3
      ? ` and ${improvements.length - 3} more`
      : "";

  return {
    id: "strength",
    category: "strength",
    title: "Strength improvements detected",
    description:
      `${improvements.length} exercise ${
        improvements.length === 1 ? "shows" : "show"
      } improved weight or reps: ${names}${extra}.`,
    sentiment: "positive",
    icon: "trending-up-outline",
  };
}

function getMuscleInsight(
  sessions: TrainingInsightSession[]
): TrainingInsight {
  const totals: Record<string, number> = {
    Chest: 0,
    Back: 0,
    Shoulders: 0,
    Arms: 0,
    Core: 0,
    Legs: 0,
  };

  const groups: Record<string, string[]> = {
    Chest: ["chest"],
    Back: ["back"],
    Shoulders: ["shoulders"],
    Arms: ["biceps", "triceps", "forearms"],
    Core: ["abs"],
    Legs: ["quads", "hamstrings", "glutes", "calves"],
  };

  for (const set of getCompletedSets(sessions)) {
    const exercise = set.exercises;

    if (!exercise) continue;

    const primary = exercise.primary_muscle;
    const secondary = new Set(
      exercise.secondary_muscles ?? []
    );

    secondary.delete(primary);

    for (const [group, muscles] of Object.entries(groups)) {
      if (muscles.includes(primary)) {
        totals[group] += 1;
      }

      for (const muscle of secondary) {
        if (muscles.includes(muscle)) {
          totals[group] += 0.5;
        }
      }
    }
  }

  const ranked = Object.entries(totals)
    .filter(([, sets]) => sets > 0)
    .sort((a, b) => b[1] - a[1]);

  if (ranked.length === 0) {
    return {
      id: "muscles",
      category: "muscles",
      title: "Muscle insights coming soon",
      description:
        "Record workouts with exercise muscle information to see your training distribution.",
      sentiment: "neutral",
      icon: "fitness-outline",
    };
  }

  if (ranked.length === 1) {
    return {
      id: "muscles",
      category: "muscles",
      title: "Training focus identified",
      description:
        `${ranked[0][0]} is currently your most recorded muscle group. More training history will reveal your overall distribution.`,
      sentiment: "neutral",
      icon: "fitness-outline",
    };
  }

  return {
    id: "muscles",
    category: "muscles",
    title: "Your training focus",
    description:
      `${ranked[0][0]} has the highest recorded set contribution, followed by ${ranked[1][0]}. This reflects logged training, not a measure of muscle balance.`,
    sentiment: "neutral",
    icon: "fitness-outline",
  };
}

export function calculateTrainingInsights(
  sessions: TrainingInsightSession[],
  now: Date = new Date()
): TrainingInsight[] {
  const validNow = Number.isFinite(now.getTime())
    ? now.getTime()
    : Date.now();

  const currentStart =
    validNow - PERIOD_DAYS * DAY_MS;

  const previousStart =
    validNow - PERIOD_DAYS * 2 * DAY_MS;

  const validSessions = getCompletedSessions(sessions);

  const currentPeriod = getPeriodSessions(
    validSessions,
    currentStart,
    validNow + 1
  );

  const previousPeriod = getPeriodSessions(
    validSessions,
    previousStart,
    currentStart
  );

  return [
    getConsistencyInsight(currentPeriod, previousPeriod),
    getStrengthInsight(validSessions),
    getVolumeInsight(currentPeriod, previousPeriod),
    getMuscleInsight(validSessions),
  ];
}
