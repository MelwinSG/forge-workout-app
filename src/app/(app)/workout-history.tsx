
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Colors, useTheme, useThemedStyles } from "../../constants/theme";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";

type WorkoutHistorySet = {
  id: string;
  exercise_position: number;
  set_number: number;
  reps: number;
  weight_kg: number;
  completed: boolean;
  exercises: {
    name: string;
    equipment: string;
  } | null;
};

type WorkoutHistoryItem = {
  id: string;
  started_at: string;
  completed_at: string | null;
  status: "in_progress" | "completed";
  plan_days: { name: string } | null;
  custom_workouts: { name: string } | null;
  set_logs: WorkoutHistorySet[];
};

function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "—";
  }

  if (seconds < 60) {
    return `${seconds} sec`;
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes} min`;
}

function getDurationSeconds(
  startedAt: string,
  completedAt: string | null
) {
  if (!startedAt || !completedAt) return 0;

  const start = new Date(startedAt).getTime();
  const end = new Date(completedAt).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return 0;
  }

  return Math.max(0, Math.floor((end - start) / 1000));
}

function formatDate(dateString: string) {
  const date = new Date(dateString);

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function WorkoutHistoryScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { session } = useAuth();

  const [workouts, setWorkouts] = useState<WorkoutHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      async function loadHistory() {
        if (!session?.user.id) {
          setWorkouts([]);
          setLoading(false);
          return;
        }

        setLoading(true);
        setError(null);

        const { data, error } = await supabase
          .from("workout_sessions")
          .select(`
            id,
            started_at,
            completed_at,
            status,
            plan_days(name),
            custom_workouts(name),
            set_logs(
              id,
              exercise_position,
              set_number,
              reps,
              weight_kg,
              completed,
              exercises(name, equipment)
            )
          `)
          .eq("user_id", session.user.id)
          .eq("status", "completed")
          .order("started_at", { ascending: false });

        if (!mounted) return;

        if (error) {
          setError(error.message);
          setWorkouts([]);
        } else {
          setWorkouts(
            (data ?? []) as unknown as WorkoutHistoryItem[]
          );
        }

        setLoading(false);
      }

      loadHistory();

      return () => {
        mounted = false;
      };
    }, [session])
  );

  const totalWorkouts = workouts.length;

  const totalSets = workouts.reduce(
    (total, workout) =>
      total +
      (workout.set_logs ?? []).filter(
        (set) => set.completed
      ).length,
    0
  );

  const totalSeconds = workouts.reduce(
    (total, workout) =>
      total +
      getDurationSeconds(
        workout.started_at,
        workout.completed_at
      ),
    0
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>FORGE / TRAINING LOG</Text>

      <Text style={styles.heading}>Workout history.</Text>

      <Text style={styles.subtitle}>
        Every session is another step forward. Review the
        work you&apos;ve put in.
      </Text>

      {/* OVERVIEW */}

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Ionicons
            name="barbell-outline"
            size={21}
            color={colors.primary}
          />

          <Text style={styles.statValue}>
            {loading ? "—" : totalWorkouts}
          </Text>

          <Text style={styles.statLabel}>WORKOUTS</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons
            name="checkmark-done-outline"
            size={21}
            color={colors.secondary}
          />

          <Text style={styles.statValue}>
            {loading ? "—" : totalSets}
          </Text>

          <Text style={styles.statLabel}>SETS COMPLETED</Text>
        </View>

        <View style={styles.statCard}>
          <Ionicons
            name="time-outline"
            size={21}
            color={colors.primary}
          />

          <Text style={styles.statValue}>
            {loading ? "—" : formatDuration(totalSeconds)}
          </Text>

          <Text style={styles.statLabel}>TRAINING TIME</Text>
        </View>
      </View>

      {/* HISTORY */}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Previous sessions</Text>

        <Text style={styles.sessionCount}>
          {totalWorkouts} TOTAL
        </Text>
      </View>

      {loading ? (
        <View style={styles.stateCard}>
          <ActivityIndicator color={colors.primary} size="large" />

          <Text style={styles.stateText}>
            Loading your workout history...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.stateCard}>
          <Ionicons
            name="alert-circle-outline"
            size={30}
            color={colors.error}
          />

          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : workouts.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <Ionicons
              name="calendar-outline"
              size={30}
              color={colors.primary}
            />
          </View>

          <Text style={styles.emptyTitle}>
            No workouts yet
          </Text>

          <Text style={styles.emptyDescription}>
            Your completed workouts will appear here.
            Start your first session and build your history.
          </Text>
        </View>
      ) : (
        workouts.map((workout) => {
          const workoutName =
            workout.custom_workouts?.name ??
            workout.plan_days?.name ??
            "Workout";

          const orderedSets = [...(workout.set_logs ?? [])].sort(
            (a, b) =>
              a.exercise_position - b.exercise_position ||
              a.set_number - b.set_number
          );

          const completedSets = orderedSets.filter(
            (set) => set.completed
          ).length;

          const durationSeconds = getDurationSeconds(
            workout.started_at,
            workout.completed_at
          );

          const isExpanded = expandedWorkoutId === workout.id;

          const exerciseGroups = new Map<
            number,
            WorkoutHistorySet[]
          >();

          orderedSets.forEach((set) => {
            const existing =
              exerciseGroups.get(set.exercise_position) ?? [];

            existing.push(set);
            exerciseGroups.set(set.exercise_position, existing);
          });

          return (
            <View key={workout.id} style={styles.workoutCard}>
              {/* WORKOUT HEADER */}

              <Pressable
                onPress={() =>
                  setExpandedWorkoutId(
                    isExpanded ? null : workout.id
                  )
                }
                accessibilityRole="button"
                accessibilityLabel={`${workoutName}, ${isExpanded ? "collapse" : "expand"} workout details`}
              >
                <View style={styles.workoutTop}>
                  <View style={styles.workoutIcon}>
                    <Ionicons
                      name="barbell-outline"
                      size={22}
                      color={colors.primary}
                    />
                  </View>

                  <View style={styles.workoutInfo}>
                    <Text style={styles.workoutName}>
                      {workoutName}
                    </Text>

                    <Text style={styles.workoutDate}>
                      {formatDate(workout.started_at)}
                    </Text>
                  </View>

                  <View style={styles.completedBadge}>
                    <Ionicons
                      name="checkmark-circle"
                      size={15}
                      color={colors.primary}
                    />

                    <Text style={styles.completedText}>
                      DONE
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.workoutStats}>
                  <View style={styles.workoutStat}>
                    <Ionicons
                      name="checkmark-done-outline"
                      size={16}
                      color={colors.muted}
                    />

                    <Text style={styles.workoutStatText}>
                      {completedSets} sets
                    </Text>
                  </View>

                  <View style={styles.workoutStat}>
                    <Ionicons
                      name="time-outline"
                      size={16}
                      color={colors.muted}
                    />

                    <Text style={styles.workoutStatText}>
                      {formatDuration(durationSeconds)}
                    </Text>
                  </View>

                  <View style={styles.expandIndicator}>
                    <Ionicons
                      name={
                        isExpanded ? "chevron-up" : "chevron-down"
                      }
                      size={19}
                      color={colors.primary}
                    />
                  </View>
                </View>
              </Pressable>

              {/* EXPANDED EXERCISE DETAILS */}

              {isExpanded && (
                <View style={styles.expandedDetails}>
                  <View style={styles.expandedDivider} />

                  <Text style={styles.detailsHeading}>
                    EXERCISE BREAKDOWN
                  </Text>

                  {Array.from(exerciseGroups.entries()).map(
                    ([position, exerciseSets], index) => {
                      const exercise = exerciseSets[0]?.exercises;

                      const exerciseCompleted = exerciseSets.filter(
                        (set) => set.completed
                      ).length;

                      return (
                        <View
                          key={position}
                          style={styles.historyExercise}
                        >
                          <View style={styles.historyExerciseHeader}>
                            <View style={styles.exerciseNameContainer}>
                              <Text style={styles.historyExerciseName}>
                                {index + 1}. {exercise?.name ?? "Exercise"}
                              </Text>

                              {!!exercise?.equipment && (
                                <Text style={styles.historyEquipment}>
                                  {exercise.equipment}
                                </Text>
                              )}
                            </View>

                            <Text style={styles.historySetCount}>
                              {exerciseCompleted}/{exerciseSets.length}
                            </Text>
                          </View>

                          {exerciseSets.map((set) => (
                            <View
                              key={set.id}
                              style={styles.historySetRow}
                            >
                              <Text style={styles.historySetNumber}>
                                Set {set.set_number}
                              </Text>

                              <Text style={styles.historySetDetails}>
                                {set.weight_kg} kg × {set.reps} reps
                              </Text>

                              <Ionicons
                                name={
                                  set.completed
                                    ? "checkmark-circle"
                                    : "ellipse-outline"
                                }
                                size={19}
                                color={
                                  set.completed
                                    ? colors.primary
                                    : colors.muted
                                }
                              />
                            </View>
                          ))}
                        </View>
                      );
                    }
                  )}

                  {orderedSets.length === 0 && (
                    <Text style={styles.noExerciseDetails}>
                      No exercise details available.
                    </Text>
                  )}
                </View>
              )}
            </View>
          );
        })
      )}

      {/* FOOTER */}

      <View style={styles.footer}>
        <Text style={styles.footerBrand}>FORGE</Text>

        <Text style={styles.footerText}>
          CONSISTENCY BUILDS STRENGTH.
        </Text>
      </View>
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
      paddingTop: 55,
      paddingBottom: 40,
    },

    eyebrow: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 2,
    },

    heading: {
      color: colors.text,
      fontSize: 30,
      fontWeight: "900",
      marginTop: 9,
    },

    subtitle: {
      color: colors.muted,
      fontSize: 13,
      lineHeight: 20,
      marginTop: 8,
      marginBottom: 24,
    },

    statsGrid: {
      flexDirection: "row",
      gap: 9,
    },

    statCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 11,
      minHeight: 115,
      justifyContent: "center",
    },

    statValue: {
      color: colors.text,
      fontSize: 19,
      fontWeight: "900",
      marginTop: 10,
    },

    statLabel: {
      color: colors.muted,
      fontSize: 8,
      fontWeight: "800",
      letterSpacing: 0.5,
      marginTop: 4,
    },

    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 32,
      marginBottom: 14,
    },

    sectionTitle: {
      color: colors.text,
      fontSize: 19,
      fontWeight: "900",
    },

    sessionCount: {
      color: colors.muted,
      fontSize: 9,
      fontWeight: "800",
    },

    workoutCard: {
      backgroundColor: colors.card,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 15,
      marginBottom: 12,
    },

    workoutTop: {
      flexDirection: "row",
      alignItems: "center",
    },

    workoutIcon: {
      width: 43,
      height: 43,
      borderRadius: 13,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },

    workoutInfo: {
      flex: 1,
      marginLeft: 11,
    },

    workoutName: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
    },

    workoutDate: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 4,
    },

    completedBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.surface,
      paddingHorizontal: 8,
      paddingVertical: 6,
      borderRadius: 8,
    },

    completedText: {
      color: colors.primary,
      fontSize: 8,
      fontWeight: "900",
    },

    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 13,
    },

    workoutStats: {
      flexDirection: "row",
      alignItems: "center",
      gap: 20,
    },

    workoutStat: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },

    workoutStatText: {
      color: colors.muted,
      fontSize: 11,
      fontWeight: "600",
    },

    expandIndicator: {
      marginLeft: "auto",
    },

    expandedDetails: {
      marginTop: 2,
    },

    expandedDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginBottom: 16,
    },

    detailsHeading: {
      color: colors.primary,
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 1.2,
      marginBottom: 15,
    },

    historyExercise: {
      marginBottom: 17,
    },

    historyExerciseHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 10,
      gap: 8,
    },

    exerciseNameContainer: {
      flex: 1,
    },

    historyExerciseName: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "800",
    },

    historyEquipment: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 3,
    },

    historySetCount: {
      color: colors.muted,
      fontSize: 10,
      fontWeight: "700",
    },

    historySetRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 9,
      paddingHorizontal: 11,
      paddingVertical: 10,
      marginBottom: 6,
    },

    historySetNumber: {
      color: colors.muted,
      fontSize: 11,
      width: 48,
      fontWeight: "700",
    },

    historySetDetails: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "700",
      flex: 1,
    },

    noExerciseDetails: {
      color: colors.muted,
      fontSize: 11,
      paddingBottom: 10,
    },

    stateCard: {
      backgroundColor: colors.card,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 25,
      alignItems: "center",
      gap: 12,
    },

    stateText: {
      color: colors.muted,
      fontSize: 12,
    },

    errorText: {
      color: colors.error,
      fontSize: 12,
      textAlign: "center",
    },

    emptyCard: {
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 25,
      alignItems: "center",
    },

    emptyIcon: {
      width: 60,
      height: 60,
      borderRadius: 18,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 15,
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
      alignItems: "center",
      marginTop: 35,
      gap: 6,
    },

    footerBrand: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "900",
      letterSpacing: 3,
    },

    footerText: {
      color: colors.muted,
      fontSize: 8,
      fontWeight: "800",
      letterSpacing: 1,
    },
  });
