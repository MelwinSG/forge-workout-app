
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useTheme } from "../../constants/theme";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { calculatePersonalRecordSummary } from "../../lib/personal-records";
import { calculateProgressiveOverload } from "../../lib/progressive-overload";
import { calculateTrainingInsights } from "../../lib/training-insights";
import { calculateMonthlyFitnessReview } from "../../lib/monthly-fitness-review";

type WorkoutSession = {
  id: string;
  started_at: string;
  completed_at: string | null;
  plan_days: { name: string } | null;
  custom_workouts: { name: string } | null;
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

type ProgressStats = {
  workouts: number;
  hours: string;
  streak: number;
  records: number;
};

type WeeklyStats = {
  workouts: number;
  seconds: number;
  sets: number;
  previousWorkouts: number;
  dailyWorkouts: number[];
};

type MuscleDistributionItem = {
  name: string;
  sets: number;
  percentage: number;
};

type TrendMetric = "volume" | "duration" | "frequency";
type TrendRange = 4 | 8 | 12;

type TrendPoint = {
  label: string;
  volume: number;
  duration: number;
  workouts: number;
};

const initialWeeklyStats: WeeklyStats = {
  workouts: 0,
  seconds: 0,
  sets: 0,
  previousWorkouts: 0,
  dailyWorkouts: [0, 0, 0, 0, 0, 0, 0],
};

const initialStats: ProgressStats = {
  workouts: 0,
  hours: "0h",
  streak: 0,
  records: 0,
};

function getDurationSeconds(
  startedAt: string,
  completedAt: string | null
) {
  if (!completedAt) return 0;

  const start = new Date(startedAt).getTime();
  const end = new Date(completedAt).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return 0;
  }

  return Math.max(0, Math.floor((end - start) / 1000));
}

function formatHours(totalSeconds: number) {
  const totalMinutes = Math.floor(totalSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;

  return `${hours}h ${minutes}m`;
}

function formatVolume(value: number) {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}k kg`;
  }

  return `${Math.round(value).toLocaleString()} kg`;
}

function formatWorkoutDate(dateString: string) {
  const date = new Date(dateString);

  if (!Number.isFinite(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getLocalDateKey(dateString: string) {
  const date = new Date(dateString);

  if (!Number.isFinite(date.getTime())) return null;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getMonday(date: Date) {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);

  const day = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - day);

  return monday;
}

function calculateWeeklyStats(
  sessions: WorkoutSession[]
): WeeklyStats {
  const now = new Date();
  const thisMonday = getMonday(now);

  const nextMonday = new Date(thisMonday);
  nextMonday.setDate(nextMonday.getDate() + 7);

  const previousMonday = new Date(thisMonday);
  previousMonday.setDate(previousMonday.getDate() - 7);

  const currentWeek = sessions.filter((session) => {
    const date = new Date(session.started_at).getTime();

    return (
      date >= thisMonday.getTime() &&
      date < nextMonday.getTime()
    );
  });

  const previousWeek = sessions.filter((session) => {
    const date = new Date(session.started_at).getTime();

    return (
      date >= previousMonday.getTime() &&
      date < thisMonday.getTime()
    );
  });

  const dailyWorkouts = Array(7).fill(0) as number[];

  let seconds = 0;
  let sets = 0;

  for (const workout of currentWeek) {
    const date = new Date(workout.started_at);
    const day = (date.getDay() + 6) % 7;

    dailyWorkouts[day] += 1;

    seconds += getDurationSeconds(
      workout.started_at,
      workout.completed_at
    );

    sets += (workout.set_logs ?? []).filter(
      (set) => set.completed
    ).length;
  }

  return {
    workouts: currentWeek.length,
    seconds,
    sets,
    previousWorkouts: previousWeek.length,
    dailyWorkouts,
  };
}

function calculateProgressTrends(
  sessions: WorkoutSession[],
  weeks: TrendRange
): TrendPoint[] {
  const now = new Date();
  const currentMonday = getMonday(now);

  const firstMonday = new Date(currentMonday);
  firstMonday.setDate(
    firstMonday.getDate() - (weeks - 1) * 7
  );

  const trends: TrendPoint[] = [];

  for (let i = 0; i < weeks; i++) {
    const weekStart = new Date(firstMonday);
    weekStart.setDate(weekStart.getDate() + i * 7);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const weekSessions = sessions.filter((session) => {
      const date = new Date(session.started_at);

      return (
        date >= weekStart &&
        date < weekEnd &&
        date <= now
      );
    });

    let volume = 0;
    let duration = 0;

    for (const workout of weekSessions) {
      duration += getDurationSeconds(
        workout.started_at,
        workout.completed_at
      );

      for (const set of workout.set_logs ?? []) {
        if (!set.completed) continue;

        const weight = Number(set.weight_kg);
        const reps = Number(set.reps);

        if (
          Number.isFinite(weight) &&
          Number.isFinite(reps) &&
          weight > 0 &&
          reps > 0
        ) {
          volume += weight * reps;
        }
      }
    }

    trends.push({
      label: weekStart.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
      }),
      volume,
      duration,
      workouts: weekSessions.length,
    });
  }

  return trends;
}

function getMonthWorkoutCounts(
  sessions: WorkoutSession[]
) {
  const counts: Record<string, number> = {};

  for (const session of sessions) {
    const dateKey = getLocalDateKey(session.started_at);

    if (!dateKey) continue;

    counts[dateKey] = (counts[dateKey] ?? 0) + 1;
  }

  return counts;
}

function getMonthCalendarDates(date: Date) {
  const year = date.getFullYear();
  const month = date.getMonth();

  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const startOffset = (firstDay.getDay() + 6) % 7;

  return [
    ...Array(startOffset).fill(null),
    ...Array.from(
      { length: daysInMonth },
      (_, index) => index + 1
    ),
  ];
}

function getMonthLabel(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function calculateMuscleDistribution(
  sessions: WorkoutSession[]
): MuscleDistributionItem[] {
  const groups = {
    Chest: ["chest"],
    Back: ["back"],
    Shoulders: ["shoulders"],
    Arms: ["biceps", "triceps", "forearms"],
    Core: ["abs"],
    Legs: ["quads", "hamstrings", "glutes", "calves"],
  };

  const totals: Record<string, number> = {
    Chest: 0,
    Back: 0,
    Shoulders: 0,
    Arms: 0,
    Core: 0,
    Legs: 0,
  };

  for (const workout of sessions) {
    for (const set of workout.set_logs ?? []) {
      if (!set.completed || !set.exercises) continue;

      const primary = set.exercises.primary_muscle;
      const secondary = new Set(
        set.exercises.secondary_muscles ?? []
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
  }

  const totalSets = Object.values(totals).reduce(
    (sum, value) => sum + value,
    0
  );

  return Object.entries(totals).map(([name, sets]) => ({
    name,
    sets,
    percentage:
      totalSets > 0
        ? Math.round((sets / totalSets) * 100)
        : 0,
  }));
}

function getStreak(sessions: WorkoutSession[]) {
  const workoutDays = new Set(
    sessions
      .map((session) => getLocalDateKey(session.started_at))
      .filter((day): day is string => day !== null)
  );

  if (workoutDays.size === 0) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayKey = getLocalDateKey(today.toISOString());

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const yesterdayKey = getLocalDateKey(
    yesterday.toISOString()
  );

  if (!todayKey || !yesterdayKey) return 0;

  let currentDate: Date;

  if (workoutDays.has(todayKey)) {
    currentDate = today;
  } else if (workoutDays.has(yesterdayKey)) {
    currentDate = yesterday;
  } else {
    return 0;
  }

  let streak = 0;

  while (true) {
    const key = getLocalDateKey(currentDate.toISOString());

    if (!key || !workoutDays.has(key)) break;

    streak += 1;
    currentDate.setDate(currentDate.getDate() - 1);
  }

  return streak;
}

export default function ProgressScreen() {
  const { colors } = useTheme();
  const { session } = useAuth();

  const [muscleDistribution, setMuscleDistribution] =
    useState<MuscleDistributionItem[]>([]);

  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(
    null
  );
  const [stats, setStats] = useState(initialStats);
  const [weeklyStats, setWeeklyStats] =
    useState(initialWeeklyStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trendMetric, setTrendMetric] =
    useState<TrendMetric>("volume");
  const [trendRange, setTrendRange] = useState<TrendRange>(8);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      async function loadProgress() {
        if (!session?.user.id) {
          setStats(initialStats);
          setLoading(false);
          setWorkouts([]);
          setMuscleDistribution([]);
          setWeeklyStats(initialWeeklyStats);
          return;
        }

        setLoading(true);
        setError(null);

        try {
          const { data, error: queryError } = await supabase
            .from("workout_sessions")
            .select(`
              id,
              started_at,
              completed_at,
              plan_days(name),
              custom_workouts(name),
              set_logs (
                exercise_id,
                weight_kg,
                reps,
                completed,
                exercises (
                  name,
                  primary_muscle,
                  secondary_muscles
                )
              )
            `)
            .eq("user_id", session.user.id)
            .eq("status", "completed")
            .order("started_at", { ascending: true });

          if (queryError) throw queryError;

          const loadedWorkouts =
            (data ?? []) as unknown as WorkoutSession[];

          const totalSeconds = loadedWorkouts.reduce(
            (total, workout) =>
              total +
              getDurationSeconds(
                workout.started_at,
                workout.completed_at
              ),
            0
          );

          const recordSummary =
            calculatePersonalRecordSummary(
              loadedWorkouts as unknown as Parameters<
                typeof calculatePersonalRecordSummary
              >[0]
            );

          const nextStats: ProgressStats = {
            workouts: loadedWorkouts.length,
            hours: formatHours(totalSeconds),
            streak: getStreak(loadedWorkouts),
            records: recordSummary.improvements,
          };

          const nextWeeklyStats =
            calculateWeeklyStats(loadedWorkouts);

          const nextMuscleDistribution =
            calculateMuscleDistribution(loadedWorkouts);

          if (mounted) {
            setWorkouts(loadedWorkouts);
            setStats(nextStats);
            setWeeklyStats(nextWeeklyStats);
            setMuscleDistribution(nextMuscleDistribution);
          }
        } catch (err) {
          console.error("Progress loading error:", err);

          if (mounted) {
            setError(
              err instanceof Error
                ? err.message
                : "Unable to load progress."
            );
          }
        } finally {
          if (mounted) {
            setLoading(false);
          }
        }
      }

      void loadProgress();

      return () => {
        mounted = false;
      };
    }, [session])
  );

  const workoutCounts = getMonthWorkoutCounts(workouts);
  const calendarDates = getMonthCalendarDates(calendarMonth);

  const activeDays = Object.keys(workoutCounts).filter((date) => {
    const [year, month] = date.split("-").map(Number);

    return (
      year === calendarMonth.getFullYear() &&
      month === calendarMonth.getMonth() + 1
    );
  }).length;

  const monthlyWorkouts = Object.entries(workoutCounts).reduce(
    (total, [date, count]) => {
      const [year, month] = date.split("-").map(Number);

      return (
        year === calendarMonth.getFullYear() &&
        month === calendarMonth.getMonth() + 1
      )
        ? total + count
        : total;
    },
    0
  );

  const monthlyReview = useMemo(
    () => calculateMonthlyFitnessReview(workouts, calendarMonth),
    [workouts, calendarMonth]
  );

  const selectedWorkoutCount = selectedDate
    ? workoutCounts[selectedDate] ?? 0
    : 0;

  const selectedWorkouts = selectedDate
    ? workouts
        .filter(
          (workout) =>
            getLocalDateKey(workout.started_at) === selectedDate
        )
        .sort(
          (a, b) =>
            new Date(a.started_at).getTime() -
            new Date(b.started_at).getTime()
        )
    : [];

  const progressTrends = useMemo(
    () => calculateProgressTrends(workouts, trendRange),
    [workouts, trendRange]
  );

  // PROGRESSIVE OVERLOAD CALCULATIONS
  const overloadResults = useMemo(
    () => calculateProgressiveOverload(workouts),
    [workouts]
  );

  const overloadImprovements = overloadResults.filter(
    (item) => item.status !== "maintained"
  ).length;

  const displayedOverloadResults = overloadResults.slice(0, 6);
  const trainingInsights = useMemo(
  () => calculateTrainingInsights(workouts),
  [workouts]
);
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 22,
      paddingTop: 55,
      paddingBottom: 40,
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 2,
    },
    heading: {
      color: colors.text,
      fontSize: 32,
      fontWeight: "900",
      marginTop: 8,
    },
    subtitle: {
      color: colors.muted,
      fontSize: 14,
      marginTop: 7,
      lineHeight: 21,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 19,
      marginTop: 22,
    },
    cardTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "800",
    },
    cardDescription: {
      color: colors.muted,
      fontSize: 12,
      marginTop: 6,
      lineHeight: 19,
    },
    statsRow: {
      flexDirection: "row",
      gap: 12,
      marginTop: 18,
    },
    stat: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 15,
      padding: 14,
    },
    statValue: {
      color: colors.primary,
      fontSize: 25,
      fontWeight: "900",
    },
    statLabel: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 5,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 19,
      fontWeight: "800",
      marginTop: 30,
    },
    feature: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 15,
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
    },
    featureIcon: {
      width: 45,
      height: 45,
      borderRadius: 14,
      backgroundColor: colors.surface,
      justifyContent: "center",
      alignItems: "center",
    },
    featureText: {
      flex: 1,
      marginLeft: 13,
    },
    featureTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
    },
    featureSubtitle: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 5,
    },
    errorText: {
      color: colors.error,
      fontSize: 11,
      marginTop: 12,
    },
    weeklyCard: {
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 19,
      marginTop: 18,
    },
    weeklyHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    weeklyChart: {
      height: 130,
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      marginTop: 24,
    },
    weeklyBarColumn: {
      flex: 1,
      alignItems: "center",
      justifyContent: "flex-end",
      height: "100%",
      gap: 8,
    },
    weeklyBar: {
      width: 15,
      borderRadius: 8,
      backgroundColor: colors.primary,
    },
    weeklyDay: {
      color: colors.muted,
      fontSize: 11,
    },
    weeklyStatsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 24,
      paddingTop: 18,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    weeklyStat: {
      flex: 1,
    },
    weeklyValue: {
      color: colors.text,
      fontSize: 19,
      fontWeight: "900",
    },
    weeklyLabel: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 5,
    },
    weeklyComparison: {
      color: colors.muted,
      fontSize: 12,
      marginTop: 12,
    },
    muscleCard: {
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 19,
      marginTop: 18,
    },
    muscleRow: {
      marginTop: 20,
    },
    muscleHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 9,
    },
    muscleName: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "700",
    },
    muscleValue: {
      color: colors.muted,
      fontSize: 12,
      fontWeight: "700",
    },
    muscleTrack: {
      height: 9,
      backgroundColor: colors.surface,
      borderRadius: 10,
      overflow: "hidden",
    },
    muscleFill: {
      height: "100%",
      backgroundColor: colors.primary,
      borderRadius: 10,
    },
    trendCard: {
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 19,
      marginTop: 18,
    },
    trendSelector: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 4,
      marginTop: 18,
    },
    trendOption: {
      flex: 1,
      paddingVertical: 10,
      alignItems: "center",
      borderRadius: 9,
    },
    trendOptionText: {
      color: colors.muted,
      fontSize: 11,
      fontWeight: "700",
    },
    trendActiveOption: {
      backgroundColor: colors.primary,
    },
    trendActiveText: {
      color: "#FFFFFF",
    },
    trendChart: {
      height: 155,
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      marginTop: 25,
    },
    trendBarColumn: {
      flex: 1,
      height: "100%",
      alignItems: "center",
      justifyContent: "flex-end",
    },
    trendBarTrack: {
      width: 17,
      height: 115,
      justifyContent: "flex-end",
      backgroundColor: colors.surface,
      borderRadius: 9,
      overflow: "hidden",
    },
    trendBar: {
      width: "100%",
      backgroundColor: colors.primary,
      borderRadius: 9,
    },
    trendLabel: {
      color: colors.muted,
      fontSize: 9,
      marginTop: 9,
    },
    trendSummary: {
      marginTop: 20,
      padding: 14,
      borderRadius: 13,
      backgroundColor: colors.surface,
    },
    trendSummaryValue: {
      color: colors.primary,
      fontSize: 23,
      fontWeight: "900",
    },
    trendSummaryLabel: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 5,
    },

    // PROGRESSIVE OVERLOAD STYLES
    overloadCard: {
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 19,
      marginTop: 18,
    },
    overloadSummary: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 14,
      padding: 14,
      marginTop: 17,
    },
    overloadSummaryValue: {
      color: colors.primary,
      fontSize: 25,
      fontWeight: "900",
    },
    overloadSummaryLabel: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 4,
    },
    overloadItem: {
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    overloadItemHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 10,
    },
    overloadExerciseName: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
      flex: 1,
    },
    overloadStatus: {
      fontSize: 10,
      fontWeight: "800",
    },
    overloadComparison: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 13,
      gap: 8,
    },
    overloadPerformance: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 11,
      padding: 11,
    },
    overloadPerformanceLabel: {
      color: colors.muted,
      fontSize: 10,
      marginBottom: 5,
    },
    overloadPerformanceValue: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "800",
    },
    overloadDate: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 6,
    },
    overloadEmpty: {
      alignItems: "center",
      paddingVertical: 25,
    },
    insightsCard: {
  backgroundColor: colors.card,
  borderRadius: 20,
  borderWidth: 1,
  borderColor: colors.border,
  padding: 19,
  marginTop: 18,
},
insightItem: {
  flexDirection: "row",
  alignItems: "flex-start",
  paddingVertical: 15,
  borderBottomWidth: 1,
  borderBottomColor: colors.border,
},
insightIcon: {
  width: 42,
  height: 42,
  borderRadius: 13,
  backgroundColor: colors.surface,
  justifyContent: "center",
  alignItems: "center",
},
insightContent: {
  flex: 1,
  marginLeft: 13,
},
insightTitle: {
  color: colors.text,
  fontSize: 13,
  fontWeight: "800",
},
insightDescription: {
  color: colors.muted,
  fontSize: 11,
  lineHeight: 18,
  marginTop: 5,
},
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>FORGE / ANALYTICS</Text>

      <Text style={styles.heading}>Your progress.</Text>

      <Text style={styles.subtitle}>
        Every session counts. Track your journey and
        celebrate your consistency.
      </Text>

      {/* OVERVIEW */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your overview</Text>

        <Text style={styles.cardDescription}>
          Your training activity, calculated from completed sessions.
        </Text>

        {loading ? (
          <View style={{ paddingVertical: 25 }}>
            <ActivityIndicator color={colors.primary} size="large" />
            <Text
              style={[
                styles.cardDescription,
                { textAlign: "center" },
              ]}
            >
              Loading your progress...
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>
                  {stats.workouts}
                </Text>
                <Text style={styles.statLabel}>Workouts</Text>
              </View>

              <View style={styles.stat}>
                <Text style={styles.statValue}>
                  {stats.hours}
                </Text>
                <Text style={styles.statLabel}>Hours trained</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>
                  {stats.streak}
                </Text>
                <Text style={styles.statLabel}>Day streak</Text>
              </View>

              <View style={styles.stat}>
                <Text style={styles.statValue}>
                  {stats.records}
                </Text>
                <Text style={styles.statLabel}>Weight PRs</Text>
              </View>
            </View>
          </>
        )}

        {error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : null}
      </View>

      {/* PROGRESS TRENDS */}
      {!loading && !error && (
        <View style={styles.trendCard}>
          <View style={styles.weeklyHeader}>
            <Text style={styles.cardTitle}>Progress trends</Text>
            <Ionicons
              name="trending-up-outline"
              size={21}
              color={colors.primary}
            />
          </View>

          <Text style={styles.cardDescription}>
            Track how your training changes over time.
          </Text>

          <View style={styles.trendSelector}>
            {([
              { label: "Volume", value: "volume" },
              { label: "Duration", value: "duration" },
              { label: "Frequency", value: "frequency" },
            ] as const).map((option) => {
              const active = trendMetric === option.value;

              return (
                <Pressable
                  key={option.value}
                  onPress={() => setTrendMetric(option.value)}
                  style={[
                    styles.trendOption,
                    active && styles.trendActiveOption,
                  ]}
                >
                  <Text
                    style={[
                      styles.trendOptionText,
                      active && styles.trendActiveText,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.trendSelector}>
            {([4, 8, 12] as const).map((range) => {
              const active = trendRange === range;

              return (
                <Pressable
                  key={range}
                  onPress={() => setTrendRange(range)}
                  style={[
                    styles.trendOption,
                    active && styles.trendActiveOption,
                  ]}
                >
                  <Text
                    style={[
                      styles.trendOptionText,
                      active && styles.trendActiveText,
                    ]}
                  >
                    {range} weeks
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {(() => {
            const values = progressTrends.map((point) =>
              trendMetric === "volume"
                ? point.volume
                : trendMetric === "duration"
                  ? point.duration
                  : point.workouts
            );

            const maximum = Math.max(1, ...values);
            const total = values.reduce(
              (sum, value) => sum + value,
              0
            );

            const summaryValue =
              trendMetric === "volume"
                ? formatVolume(total)
                : trendMetric === "duration"
                  ? formatHours(total)
                  : `${total} workouts`;

            const weeklyAverage = total / trendRange;

            const averageValue =
              trendMetric === "volume"
                ? formatVolume(weeklyAverage)
                : trendMetric === "duration"
                  ? formatHours(weeklyAverage)
                  : `${weeklyAverage.toFixed(1)} workouts`;

            const summaryLabel =
              trendMetric === "volume"
                ? "Total Training Volume"
                : trendMetric === "duration"
                  ? "Total Training Time"
                  : "Total Completed Workouts";

            return (
              <>
                {values.every((value) => value === 0) ? (
                  <View
                    style={{
                      paddingVertical: 35,
                      alignItems: "center",
                    }}
                  >
                    <Ionicons
                      name="bar-chart-outline"
                      size={30}
                      color={colors.muted}
                    />
                    <Text style={styles.cardDescription}>
                      Complete workouts to build your trends.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.trendChart}>
                    {progressTrends.map((point, index) => {
                      const value = values[index];
                      const height =
                        value > 0
                          ? Math.max(5, (value / maximum) * 115)
                          : 0;

                      return (
                        <View
                          key={`${point.label}-${index}`}
                          style={styles.trendBarColumn}
                        >
                          <View style={styles.trendBarTrack}>
                            <View
                              style={[
                                styles.trendBar,
                                { height },
                              ]}
                            />
                          </View>

                          <Text style={styles.trendLabel}>
                            {point.label}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                <View style={styles.trendSummary}>
                  <Text style={styles.trendSummaryValue}>
                    {summaryValue}
                  </Text>

                  <Text style={styles.trendSummaryLabel}>
                    {summaryLabel} · Last {trendRange} weeks
                  </Text>

                  <Text
                    style={[
                      styles.trendSummaryLabel,
                      { marginTop: 10 },
                    ]}
                  >
                    Weekly average: {averageValue}
                  </Text>

                  {trendMetric === "volume" && (
                    <Text style={styles.trendSummaryLabel}>
                      Weight × reps across completed weighted sets.
                    </Text>
                  )}
                </View>
              </>
            );
          })()}
        </View>
      )}

      {/* PROGRESSIVE OVERLOAD */}
      {!loading && !error && (
        <View style={styles.overloadCard}>
          <View style={styles.weeklyHeader}>
            <Text style={styles.cardTitle}>
              Progressive overload
            </Text>

            <Ionicons
              name="trending-up-outline"
              size={22}
              color={colors.primary}
            />
          </View>

          <Text style={styles.cardDescription}>
            Compare your latest exercise performance with your
            previous session.
          </Text>

          <View style={styles.overloadSummary}>
            <View style={{ flex: 1 }}>
              <Text style={styles.overloadSummaryValue}>
                {overloadImprovements}
              </Text>
              <Text style={styles.overloadSummaryLabel}>
                Exercises with an increase
              </Text>
            </View>

            <View
              style={{
                width: 1,
                height: 40,
                backgroundColor: colors.border,
                marginHorizontal: 15,
              }}
            />

            <View style={{ flex: 1 }}>
              <Text style={styles.overloadSummaryValue}>
                {overloadResults.length}
              </Text>
              <Text style={styles.overloadSummaryLabel}>
                Exercises compared
              </Text>
            </View>
          </View>

          {overloadResults.length === 0 ? (
            <View style={styles.overloadEmpty}>
              <Ionicons
                name="barbell-outline"
                size={32}
                color={colors.muted}
              />

              <Text
                style={[
                  styles.cardDescription,
                  { textAlign: "center", marginTop: 12 },
                ]}
              >
                Complete at least two workouts containing the
                same weighted exercise to see your progression.
              </Text>
            </View>
          ) : (
            <>
              {displayedOverloadResults.map((item) => {
                const loadIncreased =
                  item.status === "load_increased";

                const repsIncreased =
                  item.status === "reps_increased";

                const statusLabel = loadIncreased
                  ? "LOAD INCREASED"
                  : repsIncreased
                    ? "REPS INCREASED"
                    : "NO INCREASE";

                const statusColor =
                  loadIncreased || repsIncreased
                    ? colors.primary
                    : colors.muted;

                return (
                  <View
                    key={item.exerciseId}
                    style={styles.overloadItem}
                  >
                    <View style={styles.overloadItemHeader}>
                      <Text style={styles.overloadExerciseName}>
                        {item.exerciseName}
                      </Text>

                      <Text
                        style={[
                          styles.overloadStatus,
                          { color: statusColor },
                        ]}
                      >
                        {statusLabel}
                      </Text>
                    </View>

                    <View style={styles.overloadComparison}>
                      <View style={styles.overloadPerformance}>
                        <Text
                          style={styles.overloadPerformanceLabel}
                        >
                          PREVIOUS
                        </Text>

                        <Text
                          style={styles.overloadPerformanceValue}
                        >
                          {item.previousWeight} kg
                        </Text>

                        <Text
                          style={styles.overloadPerformanceLabel}
                        >
                          {item.previousReps} reps
                        </Text>

                        <Text style={styles.overloadDate}>
                          {formatWorkoutDate(item.previousDate)}
                        </Text>
                      </View>

                      <Ionicons
                        name="arrow-forward"
                        size={18}
                        color={colors.muted}
                      />

                      <View style={styles.overloadPerformance}>
                        <Text
                          style={styles.overloadPerformanceLabel}
                        >
                          LATEST
                        </Text>

                        <Text
                          style={styles.overloadPerformanceValue}
                        >
                          {item.currentWeight} kg
                        </Text>

                        <Text
                          style={styles.overloadPerformanceLabel}
                        >
                          {item.currentReps} reps
                        </Text>

                        <Text style={styles.overloadDate}>
                          {formatWorkoutDate(item.currentDate)}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}

              {overloadResults.length > 6 && (
                <Text
                  style={[
                    styles.cardDescription,
                    { textAlign: "center", marginTop: 15 },
                  ]}
                >
                  Showing 6 of {overloadResults.length} exercise
                  comparisons.
                </Text>
              )}
            </>
          )}

          <Text
            style={[
              styles.cardDescription,
              { marginTop: 14 },
            ]}
          >
            Comparisons use the best completed weighted set from
            each exercise session. Bodyweight-only sets are not
            included yet.
          </Text>
        </View>
      )}

            {/* TRAINING INSIGHTS */}
      {!loading && !error && (
        <View style={styles.insightsCard}>
          <View style={styles.weeklyHeader}>
            <Text style={styles.cardTitle}>
              Training insights
            </Text>

            <Ionicons
              name="bulb-outline"
              size={22}
              color={colors.primary}
            />
          </View>

          <Text style={styles.cardDescription}>
            Observations based on your completed workout history.
          </Text>

          {trainingInsights.map((insight, index) => {
            const sentimentColor =
              insight.sentiment === "positive"
                ? colors.primary
                : insight.sentiment === "attention"
                  ? colors.secondary
                  : colors.muted;

            return (
              <View
                key={insight.id}
                style={[
                  styles.insightItem,
                  index === trainingInsights.length - 1 && {
                    borderBottomWidth: 0,
                    paddingBottom: 0,
                  },
                ]}
              >
                <View style={styles.insightIcon}>
                  <Ionicons
                    name={insight.icon}
                    size={21}
                    color={sentimentColor}
                  />
                </View>

                <View style={styles.insightContent}>
                  <Text style={styles.insightTitle}>
                    {insight.title}
                  </Text>

                  <Text style={styles.insightDescription}>
                    {insight.description}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
      {/* WEEKLY ACTIVITY */}
      {!loading && !error && (
        <View style={styles.weeklyCard}>
          <View style={styles.weeklyHeader}>
            <Text style={styles.cardTitle}>Weekly activity</Text>
            <Ionicons
              name="bar-chart-outline"
              size={21}
              color={colors.primary}
            />
          </View>

          <Text style={styles.cardDescription}>
            Your training activity from Monday to Sunday.
          </Text>

          <View style={styles.weeklyChart}>
            {["M", "T", "W", "T", "F", "S", "S"].map(
              (day, index) => {
                const count = weeklyStats.dailyWorkouts[index];
                const maximum = Math.max(
                  1,
                  ...weeklyStats.dailyWorkouts
                );

                return (
                  <View
                    key={index}
                    style={styles.weeklyBarColumn}
                  >
                    <View
                      style={[
                        styles.weeklyBar,
                        {
                          height: Math.max(
                            4,
                            (count / maximum) * 90
                          ),
                          opacity: count > 0 ? 1 : 0.2,
                        },
                      ]}
                    />

                    <Text style={styles.weeklyDay}>{day}</Text>
                  </View>
                );
              }
            )}
          </View>

          <View style={styles.weeklyStatsRow}>
            <View style={styles.weeklyStat}>
              <Text style={styles.weeklyValue}>
                {weeklyStats.workouts}
              </Text>
              <Text style={styles.weeklyLabel}>Workouts</Text>
            </View>

            <View style={styles.weeklyStat}>
              <Text style={styles.weeklyValue}>
                {formatHours(weeklyStats.seconds)}
              </Text>
              <Text style={styles.weeklyLabel}>Training time</Text>
            </View>

            <View style={styles.weeklyStat}>
              <Text style={styles.weeklyValue}>
                {weeklyStats.sets}
              </Text>
              <Text style={styles.weeklyLabel}>Completed sets</Text>
            </View>
          </View>

          <Text style={styles.weeklyComparison}>
            {weeklyStats.workouts -
              weeklyStats.previousWorkouts > 0
              ? `+${weeklyStats.workouts - weeklyStats.previousWorkouts} workouts compared with last week`
              : weeklyStats.workouts -
                  weeklyStats.previousWorkouts < 0
                ? `${weeklyStats.workouts - weeklyStats.previousWorkouts} workouts compared with last week`
                : "Same number of workouts as last week"}
          </Text>
        </View>
      )}

      {/* WORKOUT FREQUENCY CALENDAR */}
      {!loading && !error && (
        <View style={styles.muscleCard}>
          <View style={styles.weeklyHeader}>
            <Text style={styles.cardTitle}>
              Workout frequency
            </Text>

            <Ionicons
              name="calendar-outline"
              size={21}
              color={colors.primary}
            />
          </View>

          <Text style={styles.cardDescription}>
            Your workout consistency throughout the month.
          </Text>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 18,
              marginBottom: 18,
            }}
          >
            <Pressable
              onPress={() => {
                setCalendarMonth(
                  new Date(
                    calendarMonth.getFullYear(),
                    calendarMonth.getMonth() - 1,
                    1
                  )
                );
                setSelectedDate(null);
              }}
              style={{ padding: 8 }}
            >
              <Ionicons
                name="chevron-back"
                size={22}
                color={colors.text}
              />
            </Pressable>

            <Text style={styles.cardTitle}>
              {getMonthLabel(calendarMonth)}
            </Text>

            <Pressable
              onPress={() => {
                setCalendarMonth(
                  new Date(
                    calendarMonth.getFullYear(),
                    calendarMonth.getMonth() + 1,
                    1
                  )
                );
                setSelectedDate(null);
              }}
              style={{ padding: 8 }}
            >
              <Ionicons
                name="chevron-forward"
                size={22}
                color={colors.text}
              />
            </Pressable>
          </View>

          <View
            style={{
              flexDirection: "row",
              marginBottom: 10,
            }}
          >
            {["M", "T", "W", "T", "F", "S", "S"].map(
              (day, index) => (
                <View
                  key={index}
                  style={{
                    width: "14.2857%",
                    alignItems: "center",
                  }}
                >
                  <Text style={styles.weeklyDay}>{day}</Text>
                </View>
              )
            )}
          </View>

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
            }}
          >
            {calendarDates.map((day, index) => {
              if (day === null) {
                return (
                  <View
                    key={`empty-${index}`}
                    style={{
                      width: "14.2857%",
                      height: 46,
                    }}
                  />
                );
              }

              const dateKey = [
                calendarMonth.getFullYear(),
                String(calendarMonth.getMonth() + 1).padStart(2, "0"),
                String(day).padStart(2, "0"),
              ].join("-");

              const count = workoutCounts[dateKey] ?? 0;
              const isSelected = selectedDate === dateKey;

              return (
                <View
                  key={dateKey}
                  style={{
                    width: "14.2857%",
                    height: 46,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Pressable
                    onPress={() => setSelectedDate(dateKey)}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor:
                        count > 0
                          ? colors.primary
                          : "transparent",
                      borderWidth: isSelected ? 2 : 0,
                      borderColor: colors.text,
                    }}
                  >
                    <Text
                      style={{
                        color:
                          count > 0 ? "#FFFFFF" : colors.text,
                        fontSize: 13,
                        fontWeight:
                          count > 0 || isSelected
                            ? "700"
                            : "400",
                      }}
                    >
                      {day}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>

          <View
            style={{
              marginTop: 16,
              padding: 14,
              backgroundColor: colors.surface,
              borderRadius: 14,
            }}
          >
            <Text style={styles.cardDescription}>
              {selectedDate
                ? new Date(
                    `${selectedDate}T12:00:00`
                  ).toLocaleDateString("en-IN", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })
                : "Select a date to view workout activity"}
            </Text>

            {selectedDate && selectedWorkouts.length === 0 && (
              <View style={{ alignItems: "center", paddingVertical: 18 }}>
                <Ionicons
                  name="bed-outline"
                  size={27}
                  color={colors.muted}
                />
                <Text
                  style={{
                    color: colors.text,
                    fontSize: 14,
                    fontWeight: "700",
                    marginTop: 9,
                  }}
                >
                  No workouts on this day
                </Text>
                <Text style={styles.cardDescription}>
                  A rest day is part of a balanced training routine.
                </Text>
              </View>
            )}

            {selectedWorkouts.map((workout, index) => {
              const workoutName =
                workout.custom_workouts?.name ??
                workout.plan_days?.name ??
                "Workout";

              const completedSets = (workout.set_logs ?? []).filter(
                (set) => set.completed
              ).length;

              const duration = getDurationSeconds(
                workout.started_at,
                workout.completed_at
              );

              return (
                <View
                  key={workout.id}
                  style={{
                    marginTop: 13,
                    paddingTop: 13,
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          color: colors.text,
                          fontSize: 14,
                          fontWeight: "800",
                        }}
                      >
                        {workoutName}
                      </Text>

                      <Text style={styles.cardDescription}>
                        {new Date(workout.started_at).toLocaleTimeString(
                          "en-IN",
                          {
                            hour: "numeric",
                            minute: "2-digit",
                          }
                        )}
                      </Text>
                    </View>

                    <Ionicons
                      name="checkmark-circle"
                      size={21}
                      color={colors.primary}
                    />
                  </View>

                  <View
                    style={{
                      flexDirection: "row",
                      gap: 18,
                      marginTop: 12,
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Ionicons
                        name="checkmark-done-outline"
                        size={14}
                        color={colors.muted}
                      />
                      <Text style={[styles.cardDescription, { marginTop: 0, marginLeft: 5 }]}>
                        {completedSets} sets
                      </Text>
                    </View>

                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Ionicons
                        name="time-outline"
                        size={14}
                        color={colors.muted}
                      />
                      <Text style={[styles.cardDescription, { marginTop: 0, marginLeft: 5 }]}>
                        {formatHours(duration)}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}

            {selectedDate && selectedWorkouts.length > 0 && (
              <Text
                style={[
                  styles.cardDescription,
                  { marginTop: 13, fontWeight: "700" },
                ]}
              >
                {selectedWorkoutCount}{" "}
                {selectedWorkoutCount === 1 ? "workout" : "workouts"} completed
              </Text>
            )}
          </View>

          <View style={styles.weeklyStatsRow}>
            <View style={styles.weeklyStat}>
              <Text style={styles.weeklyValue}>
                {activeDays}
              </Text>
              <Text style={styles.weeklyLabel}>Active days</Text>
            </View>

            <View style={styles.weeklyStat}>
              <Text style={styles.weeklyValue}>
                {monthlyWorkouts}
              </Text>
              <Text style={styles.weeklyLabel}>Workouts</Text>
            </View>
          </View>
        </View>
      )}

      {/* MONTHLY FITNESS REVIEW */}
      {!loading && !error && (
        <View style={styles.muscleCard}>
          <View style={styles.weeklyHeader}>
            <Text style={styles.cardTitle}>Monthly fitness review</Text>
            <Ionicons
              name="stats-chart-outline"
              size={21}
              color={colors.primary}
            />
          </View>

          <Text style={styles.cardDescription}>
            Your summary for {monthlyReview.monthLabel}, compared with the previous month.
          </Text>

          <View style={styles.weeklyStatsRow}>
            <View style={styles.weeklyStat}>
              <Text style={styles.weeklyValue}>
                {monthlyReview.current.workouts}
              </Text>
              <Text style={styles.weeklyLabel}>Workouts</Text>
              <Text style={styles.weeklyComparison}>
                {monthlyReview.change.workouts > 0 ? "+" : ""}
                {monthlyReview.change.workouts} vs previous
              </Text>
            </View>

            <View style={styles.weeklyStat}>
              <Text style={styles.weeklyValue}>
                {monthlyReview.current.activeDays}
              </Text>
              <Text style={styles.weeklyLabel}>Active days</Text>
              <Text style={styles.weeklyComparison}>
                {monthlyReview.change.activeDays > 0 ? "+" : ""}
                {monthlyReview.change.activeDays} vs previous
              </Text>
            </View>
          </View>

          <View style={styles.weeklyStatsRow}>
            <View style={styles.weeklyStat}>
              <Text style={styles.weeklyValue}>
                {monthlyReview.current.completedSets}
              </Text>
              <Text style={styles.weeklyLabel}>Completed sets</Text>
              <Text style={styles.weeklyComparison}>
                {monthlyReview.change.completedSets > 0 ? "+" : ""}
                {monthlyReview.change.completedSets} vs previous
              </Text>
            </View>

            <View style={styles.weeklyStat}>
              <Text style={styles.weeklyValue}>
                {formatHours(monthlyReview.current.trainingSeconds)}
              </Text>
              <Text style={styles.weeklyLabel}>Training time</Text>
              <Text style={styles.weeklyComparison}>
                {monthlyReview.change.trainingSeconds > 0 ? "+" : ""}
                {formatHours(Math.abs(monthlyReview.change.trainingSeconds))} vs previous
              </Text>
            </View>
          </View>

          {monthlyReview.current.workouts === 0 && (
            <Text style={styles.cardDescription}>
              No completed workouts recorded for this month yet.
            </Text>
          )}
        </View>
      )}

      {/* MUSCLE GROUP DISTRIBUTION */}
      {!loading && !error && (
        <View style={styles.muscleCard}>
          <View style={styles.weeklyHeader}>
            <Text style={styles.cardTitle}>
              Muscle distribution
            </Text>

            <Ionicons
              name="fitness-outline"
              size={21}
              color={colors.primary}
            />
          </View>

          <Text style={styles.cardDescription}>
            How your completed training sets are distributed
            across muscle groups.
          </Text>

          {muscleDistribution.every(
            (muscle) => muscle.sets === 0
          ) ? (
            <Text style={styles.cardDescription}>
              Complete some workouts to see your training
              distribution here.
            </Text>
          ) : (
            muscleDistribution.map((muscle) => (
              <View
                key={muscle.name}
                style={styles.muscleRow}
              >
                <View style={styles.muscleHeader}>
                  <Text style={styles.muscleName}>
                    {muscle.name}
                  </Text>

                  <Text style={styles.muscleValue}>
                    {muscle.sets} sets · {muscle.percentage}%
                  </Text>
                </View>

                <View style={styles.muscleTrack}>
                  <View
                    style={[
                      styles.muscleFill,
                      {
                        width: `${muscle.percentage}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            ))
          )}
        </View>
      )}

      {/* EXPLORE PROGRESS */}
      <Text style={styles.sectionTitle}>Explore progress</Text>

      <Pressable
        style={styles.feature}
        onPress={() => router.push("/muscle-development")}
      >
        <View style={styles.featureIcon}>
          <Ionicons
            name="fitness-outline"
            size={23}
            color={colors.primary}
          />
        </View>

        <View style={styles.featureText}>
          <Text style={styles.featureTitle}>
            Muscle Development
          </Text>
          <Text style={styles.featureSubtitle}>
            View muscle XP, ranks and development
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={18}
          color={colors.muted}
        />
      </Pressable>

      <Pressable
        style={styles.feature}
        onPress={() => router.push("/(app)/personal-records")}
      >
        <View style={styles.featureIcon}>
          <Ionicons
            name="trophy-outline"
            size={23}
            color={colors.secondary}
          />
        </View>

        <View style={styles.featureText}>
          <Text style={styles.featureTitle}>
            Personal records
          </Text>
          <Text style={styles.featureSubtitle}>
            Keep track of your achievements
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={18}
          color={colors.muted}
        />
      </Pressable>

      <Pressable
        style={styles.feature}
        onPress={() => router.push("/workout-history")}
      >
        <View style={styles.featureIcon}>
          <Ionicons
            name="calendar-outline"
            size={23}
            color={colors.primary}
          />
        </View>

        <View style={styles.featureText}>
          <Text style={styles.featureTitle}>
            Training history
          </Text>
          <Text style={styles.featureSubtitle}>
            Review your previous sessions
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={18}
          color={colors.muted}
        />
      </Pressable>
    </ScrollView>
  );
}
