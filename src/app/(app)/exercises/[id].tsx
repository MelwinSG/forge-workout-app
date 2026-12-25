import ExerciseProgressChart from "../../../components/exercise-progress-chart";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Colors, useTheme, useThemedStyles } from "../../../constants/theme";
import { label } from "../../../constants/muscles";
import { useAuth } from "../../../lib/auth";
import { calculateExerciseHistory } from "../../../lib/exercise-history";
import type {
  ExerciseHistorySessionInput,
  ExerciseHistorySummary,
} from "../../../lib/exercise-history";
import { supabase } from "../../../lib/supabase";
import type { Exercise } from "../../../types";

type ExerciseHistorySet =
  ExerciseHistorySessionInput["set_logs"][number];

type WorkoutSessionRow = {
  id: string;
  started_at: string;
  completed_at: string | null;
  set_logs: (ExerciseHistorySet & {
    exercise_id: string;
  })[];
};

function Tag({ text }: { text: string }) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{text}</Text>
    </View>
  );
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatWeight(weight: number | null) {
  if (weight === null || weight === 0) {
    return "Bodyweight";
  }

  return `${weight} kg`;
}

function formatVolume(volume: number) {
  return `${Math.round(volume).toLocaleString()} kg`;
}

export default function ExerciseDetail() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { session } = useAuth();

  const { id } = useLocalSearchParams<{ id: string }>();

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [history, setHistory] =
    useState<ExerciseHistorySummary | null>(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Load exercise information.
  useEffect(() => {
    if (!id) return;

    let active = true;

    async function loadExercise() {
      setLoading(true);
      setError(null);
      setExercise(null);

      const { data, error: queryError } = await supabase
        .from("exercises")
        .select("*")
        .eq("id", id)
        .single();

      if (!active) return;

      if (queryError) {
        setError(queryError.message);
      } else {
        setExercise(data as Exercise);
      }

      setLoading(false);
    }

    loadExercise();

    return () => {
      active = false;
    };
  }, [id]);

  // Load the signed-in user's history for this exercise.
  useEffect(() => {
    if (!id) return;

    let active = true;

    async function loadHistory() {
      setHistoryLoading(true);
      setHistoryError(null);
      setHistory(null);

      if (!session?.user.id) {
        setHistoryLoading(false);
        return;
      }

      const { data, error: queryError } = await supabase
        .from("workout_sessions")
        .select(`
          id,
          started_at,
          completed_at,
          set_logs (
            id,
            exercise_id,
            set_number,
            reps,
            weight_kg,
            completed
          )
        `)
        .eq("user_id", session.user.id)
        .eq("status", "completed")
        .order("started_at", { ascending: false });

      if (!active) return;

      if (queryError) {
        setHistoryError(queryError.message);
        setHistoryLoading(false);
        return;
      }

      const matchingSessions = (
        (data ?? []) as unknown as WorkoutSessionRow[]
      )
        .map((workout) => ({
          ...workout,
          set_logs: (workout.set_logs ?? []).filter(
            (set) => set.exercise_id === id && set.completed
          ),
        }))
        .filter((workout) => workout.set_logs.length > 0);

      const summary = calculateExerciseHistory(
        matchingSessions as ExerciseHistorySessionInput[]
      );

      setHistory(summary);
      setHistoryLoading(false);
    }

    loadHistory();

    return () => {
      active = false;
    };
  }, [id, session?.user.id]);

  // Handle a missing exercise ID without setting state inside an effect.
  if (!id) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.error }}>
          Exercise ID is missing.
        </Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (error || !exercise) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.error }}>
          {error ?? "Exercise not found."}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* EXERCISE INFORMATION */}

      <Text style={styles.eyebrow}>FORGE / EXERCISE</Text>

      <Text style={styles.title}>{exercise.name}</Text>

      <View style={styles.tags}>
        <Tag text={`Primary: ${label(exercise.primary_muscle)}`} />

        {exercise.secondary_muscles.map((muscle) => (
          <Tag key={muscle} text={label(muscle)} />
        ))}
      </View>

      <View style={styles.tags}>
        <Tag text={label(exercise.equipment)} />
        <Tag text={label(exercise.difficulty)} />
        <Tag
          text={
            exercise.location === "both"
              ? "Gym or home"
              : label(exercise.location)
          }
        />
      </View>

      <Text style={styles.heading}>How to do it</Text>

      <Text style={styles.body}>{exercise.instructions}</Text>

      <Text style={styles.note}>
        Focus on controlled movement and good technique.
        Stop if you experience sharp pain.
      </Text>

      {/* PERFORMANCE HISTORY */}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionEyebrow}>
          YOUR PERFORMANCE
        </Text>

        <Text style={styles.historyTitle}>
          Exercise history.
        </Text>

        <Text style={styles.historySubtitle}>
          Track your completed sets and performance over time.
        </Text>
      </View>

      {historyLoading ? (
        <View style={styles.stateCard}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.stateText}>
            Loading exercise history...
          </Text>
        </View>
      ) : historyError ? (
        <View style={styles.stateCard}>
          <Text style={styles.errorText}>
            Could not load exercise history.
          </Text>
          <Text style={styles.stateText}>{historyError}</Text>
        </View>
      ) : !history || history.totalSessions === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>
            No history yet
          </Text>

          <Text style={styles.emptyDescription}>
            Complete this exercise in a workout. Your sets,
            weights and reps will appear here.
          </Text>
        </View>
      ) : (
        <>
          {/* PERFORMANCE SUMMARY */}

          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {history.totalSessions}
              </Text>
              <Text style={styles.statLabel}>SESSIONS</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {history.totalSets}
              </Text>
              <Text style={styles.statLabel}>SETS</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {history.bestWeight > 0
                  ? `${history.bestWeight}`
                  : "BW"}
              </Text>
              <Text style={styles.statLabel}>BEST KG</Text>
            </View>
          </View>

          <View style={styles.volumeCard}>
            <Text style={styles.volumeLabel}>
              TOTAL RECORDED VOLUME
            </Text>

            <Text style={styles.volumeValue}>
              {formatVolume(history.totalVolume)}
            </Text>

            <Text style={styles.volumeDescription}>
              Calculated from completed weighted sets.
              Bodyweight sets are included in your history.
            </Text>
          </View>
                            {/* STRENGTH PROGRESSION CHARTS */}

          <ExerciseProgressChart sessions={history.sessions} />
          {/* SESSION HISTORY */}

          <Text style={styles.sessionHeading}>
            Previous sessions
          </Text>

          {history.sessions.map((entry) => (
            <View
              key={entry.sessionId}
              style={styles.sessionCard}
            >
              <View style={styles.sessionHeader}>
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionDate}>
                    {formatDate(entry.date)}
                  </Text>

                  <Text style={styles.sessionMeta}>
                    {entry.totalSets} completed sets
                  </Text>
                </View>

                <View style={styles.bestBadge}>
                  <Text style={styles.bestBadgeText}>
                    BEST{" "}
                    {entry.bestWeight > 0
                      ? `${entry.bestWeight} KG`
                      : "BW"}
                  </Text>
                </View>
              </View>

              <View style={styles.sessionDivider} />

              {entry.sets.map((set) => (
                <View
                  key={set.id}
                  style={styles.setRow}
                >
                  <Text style={styles.setNumber}>
                    SET {set.set_number}
                  </Text>

                  <Text style={styles.setDetails}>
                    {formatWeight(set.weight_kg)} × {set.reps ?? 0} reps
                  </Text>

                  <Text style={styles.completedLabel}>
                    DONE
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </>
      )}

      <Text style={styles.footer}>
        FORGE · BECOME BETTER THAN YESTERDAY
      </Text>
    </ScrollView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 20,
      paddingTop: 25,
      paddingBottom: 45,
    },
    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
      backgroundColor: colors.background,
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 2,
      marginBottom: 10,
    },
    title: {
      color: colors.text,
      fontSize: 28,
      fontWeight: "900",
      marginBottom: 14,
    },
    tags: {
      flexDirection: "row",
      flexWrap: "wrap",
      marginBottom: 8,
    },
    tag: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      paddingVertical: 6,
      paddingHorizontal: 12,
      marginRight: 8,
      marginBottom: 8,
    },
    tagText: {
      color: colors.text,
      fontSize: 12,
    },
    heading: {
      color: colors.primary,
      fontSize: 18,
      fontWeight: "bold",
      marginTop: 18,
      marginBottom: 8,
    },
    body: {
      color: colors.text,
      fontSize: 15,
      lineHeight: 24,
    },
    note: {
      color: colors.muted,
      marginTop: 18,
      fontSize: 12,
      lineHeight: 19,
      fontStyle: "italic",
    },
    sectionHeader: {
      marginTop: 34,
      marginBottom: 18,
    },
    sectionEyebrow: {
      color: colors.primary,
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 1.5,
    },
    historyTitle: {
      color: colors.text,
      fontSize: 25,
      fontWeight: "900",
      marginTop: 7,
    },
    historySubtitle: {
      color: colors.muted,
      fontSize: 12,
      lineHeight: 19,
      marginTop: 6,
    },
    statsGrid: {
      flexDirection: "row",
      gap: 9,
      marginBottom: 12,
    },
    statCard: {
      flex: 1,
      minHeight: 91,
      justifyContent: "center",
      backgroundColor: colors.card,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
    },
    statValue: {
      color: colors.text,
      fontSize: 21,
      fontWeight: "900",
    },
    statLabel: {
      color: colors.muted,
      fontSize: 9,
      fontWeight: "800",
      letterSpacing: 0.6,
      marginTop: 6,
    },
    volumeCard: {
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 17,
      marginBottom: 27,
    },
    volumeLabel: {
      color: colors.muted,
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 1,
    },
    volumeValue: {
      color: colors.primary,
      fontSize: 27,
      fontWeight: "900",
      marginTop: 8,
    },
    volumeDescription: {
      color: colors.muted,
      fontSize: 10,
      lineHeight: 16,
      marginTop: 5,
    },
    sessionHeading: {
      color: colors.text,
      fontSize: 18,
      fontWeight: "900",
      marginBottom: 13,
    },
    sessionCard: {
      backgroundColor: colors.card,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 15,
      marginBottom: 11,
    },
    sessionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    sessionInfo: {
      flex: 1,
    },
    sessionDate: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "900",
    },
    sessionMeta: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 5,
    },
    bestBadge: {
      backgroundColor: colors.surface,
      paddingHorizontal: 9,
      paddingVertical: 7,
      borderRadius: 8,
    },
    bestBadgeText: {
      color: colors.primary,
      fontSize: 9,
      fontWeight: "900",
    },
    sessionDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 13,
    },
    setRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 9,
      paddingHorizontal: 11,
      paddingVertical: 11,
      marginBottom: 7,
    },
    setNumber: {
      color: colors.muted,
      fontSize: 10,
      fontWeight: "800",
      width: 48,
    },
    setDetails: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "700",
      flex: 1,
    },
    completedLabel: {
      color: colors.primary,
      fontSize: 9,
      fontWeight: "900",
    },
    stateCard: {
      backgroundColor: colors.card,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 25,
      alignItems: "center",
      gap: 12,
    },
    stateText: {
      color: colors.muted,
      fontSize: 11,
      textAlign: "center",
    },
    errorText: {
      color: colors.error,
      fontSize: 13,
      textAlign: "center",
      fontWeight: "700",
    },
    emptyCard: {
      backgroundColor: colors.card,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 24,
      alignItems: "center",
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "900",
    },
    emptyDescription: {
      color: colors.muted,
      fontSize: 12,
      lineHeight: 19,
      textAlign: "center",
      marginTop: 8,
    },
    footer: {
      color: colors.muted,
      fontSize: 9,
      fontWeight: "800",
      letterSpacing: 1,
      textAlign: "center",
      marginTop: 30,
    },
  });
