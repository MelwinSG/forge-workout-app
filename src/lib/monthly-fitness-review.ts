export type MonthlyReviewSession = {
  started_at: string;
  completed_at: string | null;
  set_logs: {
    completed: boolean;
  }[];
};

export type MonthlyReviewPeriod = {
  workouts: number;
  activeDays: number;
  completedSets: number;
  trainingSeconds: number;
};

export type MonthlyFitnessReview = {
  monthLabel: string;
  current: MonthlyReviewPeriod;
  previous: MonthlyReviewPeriod;
  change: {
    workouts: number;
    activeDays: number;
    completedSets: number;
    trainingSeconds: number;
  };
};

function getPeriodBounds(year: number, month: number) {
  return {
    start: new Date(year, month, 1).getTime(),
    end: new Date(year, month + 1, 1).getTime(),
  };
}

function calculatePeriod(
  sessions: MonthlyReviewSession[],
  start: number,
  end: number
): MonthlyReviewPeriod {
  const activeDays = new Set<string>();
  let workouts = 0;
  let completedSets = 0;
  let trainingSeconds = 0;

  for (const session of sessions) {
    const startedAt = new Date(session.started_at);
    const startTime = startedAt.getTime();

    if (
      !Number.isFinite(startTime) ||
      startTime < start ||
      startTime >= end
    ) {
      continue;
    }

    workouts += 1;
    activeDays.add(
      `${startedAt.getFullYear()}-${startedAt.getMonth()}-${startedAt.getDate()}`
    );

    completedSets += (session.set_logs ?? []).filter(
      (set) => set.completed
    ).length;

    if (!session.completed_at) continue;

    const completedTime = new Date(session.completed_at).getTime();

    if (Number.isFinite(completedTime)) {
      trainingSeconds += Math.max(
        0,
        Math.floor((completedTime - startTime) / 1000)
      );
    }
  }

  return {
    workouts,
    activeDays: activeDays.size,
    completedSets,
    trainingSeconds,
  };
}

export function calculateMonthlyFitnessReview(
  sessions: MonthlyReviewSession[],
  month: Date
): MonthlyFitnessReview {
  const validMonth = Number.isFinite(month.getTime())
    ? month
    : new Date();

  const year = validMonth.getFullYear();
  const monthIndex = validMonth.getMonth();
  const currentBounds = getPeriodBounds(year, monthIndex);
  const previousBounds = getPeriodBounds(year, monthIndex - 1);

  const current = calculatePeriod(
    sessions,
    currentBounds.start,
    currentBounds.end
  );

  const previous = calculatePeriod(
    sessions,
    previousBounds.start,
    previousBounds.end
  );

  return {
    monthLabel: validMonth.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    }),
    current,
    previous,
    change: {
      workouts: current.workouts - previous.workouts,
      activeDays: current.activeDays - previous.activeDays,
      completedSets: current.completedSets - previous.completedSets,
      trainingSeconds:
        current.trainingSeconds - previous.trainingSeconds,
    },
  };
}
