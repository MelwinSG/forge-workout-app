
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../../lib/auth";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
} from "react-native";

import { Colors, useTheme, useThemedStyles } from "../../../constants/theme";
import { supabase } from "../../../lib/supabase";
import {
  calculateMuscleProgress,
  calculateMuscleRankUps,
  type MuscleSetLog,
  type MuscleRankUp,
} from "../../../lib/muscle-progression";
import { label } from "../../../constants/muscles";
import { getLevelProgress } from "../../../lib/player-progression";

type WorkoutSet = {
  id: string;
  exercise_position: number;
  set_number: number;
  reps: number;
  weight_kg: number;
  completed: boolean;
  exercises: {
  name: string;
  equipment: string;
  primary_muscle: MuscleSetLog["exercises"] extends infer E
    ? E extends { primary_muscle: infer M }
      ? M
      : never
    : never;
  secondary_muscles: MuscleSetLog["exercises"] extends infer E
    ? E extends { secondary_muscles: infer M }
      ? M
      : never
    : never;
} | null;
};

function getNumber(value?: string) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function formatDuration(totalSeconds: number) {
  if (totalSeconds <= 0) return "—";

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }

  return `${seconds}s`;
}

export default function WorkoutCompletedScreen() {
  const { colors } = useTheme();
  const { session } = useAuth();

const [muscleRankUps, setMuscleRankUps] = useState<MuscleRankUp[]>([]);
const [rankUpError, setRankUpError] = useState<string | null>(null);
  const styles = useThemedStyles(makeStyles);

  const params = useLocalSearchParams<{
    sessionId?: string;
    workoutName?: string;
    completedSets?: string;
    totalSets?: string;
    exerciseCount?: string;
    durationSeconds?: string;
    playerXpAwarded?: string;
    playerTotalXp?: string;
    playerLevel?: string;
    previousPlayerLevel?: string;
  }>();

  const [muscleProgress, setMuscleProgress] = useState<
    ReturnType<typeof calculateMuscleProgress>
  >([]);

  const [xpLoading, setXpLoading] = useState(true);
  const [xpError, setXpError] = useState<string | null>(null);

  const [workoutSets, setWorkoutSets] = useState<WorkoutSet[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  // Load workout details and Muscle XP.
  useEffect(() => {
    let isActive = true;

    async function loadWorkoutXP() {
      if (!params.sessionId) {
        setXpError("Workout session ID is missing.");
        setDetailsError("Workout session ID is missing.");
        setDetailsLoading(false);
        setXpLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("set_logs")
        .select(`
          id,
          exercise_position,
          set_number,
          reps,
          weight_kg,
          completed,
          exercises(
            name,
            equipment,
            primary_muscle,
            secondary_muscles
          )
        `)
        .eq("session_id", params.sessionId)
        .order("exercise_position", { ascending: true })
        .order("set_number", { ascending: true });

      if (!isActive) return;

      if (error) {
        setXpError(error.message);
        setDetailsError(error.message);
      } else {
        const logs = (data ?? []) as unknown as WorkoutSet[];

        setWorkoutSets(logs);

        setMuscleProgress(
          calculateMuscleProgress(
            logs as unknown as MuscleSetLog[],
          ),
        );
        // Load all previous completed workout logs.
if (session?.user.id) {
  const { data: previousWorkouts, error: previousError } =
    await supabase
      .from("workout_sessions")
      .select(`
        id,
        set_logs(
          completed,
          exercises(
            primary_muscle,
            secondary_muscles
          )
        )
      `)
      .eq("user_id", session.user.id)
      .eq("status", "completed")
      .neq("id", params.sessionId);

  if (previousError) {
    setRankUpError(previousError.message);
  } else {
    const previousLogs = (previousWorkouts ?? []).flatMap(
      (workout) => workout.set_logs ?? [],
    ) as unknown as MuscleSetLog[];

    const rankUps = calculateMuscleRankUps(
      previousLogs,
      logs as unknown as MuscleSetLog[],
    );

    setMuscleRankUps(rankUps);
  }
}
      }

      setDetailsLoading(false);
      setXpLoading(false);
    }

    loadWorkoutXP();

    return () => {
      isActive = false;
    };
  }, [params.sessionId, session?.user.id]);

  const workoutName = params.workoutName ?? "Workout";
  const completedSets = getNumber(params.completedSets);
  const totalSets = getNumber(params.totalSets);
  const exerciseCount = getNumber(params.exerciseCount);
  const durationSeconds = getNumber(params.durationSeconds);

  const duration = formatDuration(durationSeconds);
  const playerXpAwarded = getNumber(params.playerXpAwarded);
  const playerTotalXp = getNumber(params.playerTotalXp);
  const playerLevel = Math.max(1, getNumber(params.playerLevel) || 1);
  const previousPlayerLevel = Math.max(
    1,
    getNumber(params.previousPlayerLevel) || 1,
  );
  const {
    xpIntoLevel,
    xpForNextLevel: nextLevelXp,
    percentage: levelProgress,
  } = getLevelProgress(playerTotalXp, playerLevel);
  const didLevelUp = playerLevel > previousPlayerLevel;

  // Group sets by exercise position.
  const groupedExercises = useMemo(() => {
    const groups = new Map<number, WorkoutSet[]>();

    workoutSets.forEach((set) => {
      const existing = groups.get(set.exercise_position) ?? [];
      existing.push(set);
      groups.set(set.exercise_position, existing);
    });

    return Array.from(groups.entries()).map(
      ([position, sets]) => ({
        position,
        name: sets[0]?.exercises?.name ?? "Exercise",
        equipment: sets[0]?.exercises?.equipment ?? "",
        sets,
      }),
    );
  }, [workoutSets]);

  const earnedMuscles = muscleProgress.filter(
    (item) => item.xp > 0,
  );

  const totalXP = earnedMuscles.reduce(
    (total, item) => total + item.xp,
    0,
  );

  const completionPercentage =
    totalSets > 0
      ? Math.min(100, Math.round((completedSets / totalSets) * 100))
      : 0;

  const completionMessage =
    totalSets > 0 && completionPercentage === 100
      ? "Every planned set completed. Excellent work!"
      : totalSets > 0
        ? "Your session is saved. Keep building consistency."
        : "Your workout session has been saved.";

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* SUCCESS HEADER */}
          <View style={styles.successCircle}>
            <Ionicons name="checkmark" size={54} color="#fff" />
          </View>

          <Text style={styles.heading}>Workout Complete!</Text>

          <Text style={styles.subtitle}>
            {completionMessage}
          </Text>

          {/* SESSION SUMMARY */}
          <View style={styles.workoutCard}>
            <Text style={styles.workoutLabel}>
              SESSION SUMMARY
            </Text>

            <Text style={styles.workoutName}>
              {workoutName}
            </Text>

            <View style={styles.divider} />

            <View style={styles.statsGrid}>
              <View style={styles.stat}>
                <Ionicons
                  name="checkmark-done-circle-outline"
                  size={25}
                  color={colors.primary}
                />
                <Text style={styles.statValue}>
                  {completedSets}/{totalSets}
                </Text>
                <Text style={styles.statLabel}>
                  Sets completed
                </Text>
              </View>

              <View style={styles.stat}>
                <Ionicons
                  name="barbell-outline"
                  size={25}
                  color={colors.primary}
                />
                <Text style={styles.statValue}>
                  {exerciseCount}
                </Text>
                <Text style={styles.statLabel}>
                  Exercises
                </Text>
              </View>

              <View style={styles.stat}>
                <Ionicons
                  name="time-outline"
                  size={25}
                  color={colors.primary}
                />
                <Text style={styles.statValue}>
                  {duration}
                </Text>
                <Text style={styles.statLabel}>
                  Duration
                </Text>
              </View>
            </View>

            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>
                  Set completion
                </Text>

                <Text style={styles.progressPercentage}>
                  {completionPercentage}%
                </Text>
              </View>

              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${completionPercentage}%` },
                  ]}
                />
              </View>
            </View>
          </View>

          {/* PLAYER XP & LEVEL */}
          <View style={styles.playerXpCard}>
            <View style={styles.playerXpTop}>
              <View>
                <Text style={styles.playerXpEyebrow}>PLAYER PROGRESSION</Text>
                <Text style={styles.playerXpTitle}>
                  Level {playerLevel}
                </Text>
                <Text style={styles.playerXpSubtitle}>
                  {didLevelUp
                    ? `LEVEL UP! You reached Level ${playerLevel}.`
                    : "Every completed set moves you forward."}
                </Text>
              </View>
              <View style={styles.playerXpIcon}>
                <Ionicons name="flash" size={25} color={colors.primary} />
              </View>
            </View>

            <View style={styles.playerXpRewardRow}>
              <Text style={styles.playerXpReward}>
                +{playerXpAwarded} XP
              </Text>
              <Text style={styles.playerXpTotal}>
                {playerTotalXp.toLocaleString()} TOTAL XP
              </Text>
            </View>

            <View style={styles.playerXpTrack}>
              <View
                style={[
                  styles.playerXpFill,
                  { width: `${levelProgress}%` },
                ]}
              />
            </View>
            <Text style={styles.playerXpProgress}>
              {xpIntoLevel} / {nextLevelXp} XP to Level {playerLevel + 1}
            </Text>
          </View>

          {/* EXERCISE BREAKDOWN */}
          <View style={styles.exerciseCard}>
            <Text style={styles.exerciseTitle}>
              Exercise Breakdown
            </Text>

            <Text style={styles.exerciseSubtitle}>
              Your sets, weights and reps from this session
            </Text>

            {detailsLoading ? (
              <ActivityIndicator
                color={colors.primary}
                style={{ marginVertical: 24 }}
              />
            ) : detailsError ? (
              <Text style={styles.exerciseEmpty}>
                Could not load exercise details.
              </Text>
            ) : groupedExercises.length === 0 ? (
              <Text style={styles.exerciseEmpty}>
                No exercise details available.
              </Text>
            ) : (
              groupedExercises.map((exercise, index) => (
                <View
                  key={exercise.position}
                  style={styles.exerciseGroup}
                >
                  <View style={styles.exerciseHeading}>
                    <View style={styles.exerciseNameContainer}>
                      <Text style={styles.exerciseName}>
                        {index + 1}. {exercise.name}
                      </Text>

                      {!!exercise.equipment && (
                        <Text style={styles.exerciseEquipment}>
                          {exercise.equipment}
                        </Text>
                      )}
                    </View>

                    <Text style={styles.exerciseSetCount}>
                      {exercise.sets.length} sets
                    </Text>
                  </View>

                  {exercise.sets.map((set) => (
                    <View
                      key={set.id}
                      style={styles.setRow}
                    >
                      <Text style={styles.setNumber}>
                        Set {set.set_number}
                      </Text>

                      <Text style={styles.setDetails}>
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
              ))
            )}
          </View>

          {/* MUSCLE XP EARNED */}
          <View style={styles.xpCard}>
            <View style={styles.xpHeader}>
              <View>
                <Text style={styles.xpTitle}>
                  Muscle XP Earned
                </Text>
                <Text style={styles.xpSubtitle}>
                  Progress from this workout
                </Text>
              </View>

              <View style={styles.xpIcon}>
                <Ionicons
                  name="flash"
                  size={24}
                  color={colors.primary}
                />
              </View>
            </View>

            {xpLoading ? (
              <ActivityIndicator
                color={colors.primary}
                size="large"
                style={styles.xpLoading}
              />
            ) : xpError ? (
              <View style={styles.xpEmpty}>
                <Ionicons
                  name="alert-circle-outline"
                  size={25}
                  color={colors.muted}
                />
                <Text style={styles.xpMessage}>
                  Could not load muscle XP.
                </Text>
                <Text style={styles.xpError}>
                  {xpError}
                </Text>
              </View>
            ) : earnedMuscles.length === 0 ? (
              <View style={styles.xpEmpty}>
                <Ionicons
                  name="fitness-outline"
                  size={28}
                  color={colors.muted}
                />
                <Text style={styles.xpMessage}>
                  No muscle XP earned in this session.
                </Text>
                <Text style={styles.xpSubtitle}>
                  Complete sets to earn muscle XP.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.xpTotal}>
                  <Text style={styles.xpTotalValue}>
                    +{totalXP} XP
                  </Text>
                  <Text style={styles.xpTotalLabel}>
                    TOTAL XP EARNED
                  </Text>
                </View>

                <View style={styles.xpDivider} />

                {earnedMuscles.map((item) => (
                  <View
                    key={item.muscle}
                    style={styles.xpRow}
                  >
                    <View style={styles.xpMuscleInfo}>
                      <View style={styles.muscleDot} />
                      <Text style={styles.xpMuscle}>
                        {label(item.muscle)}
                      </Text>
                    </View>

                    <Text style={styles.xpValue}>
                      +{item.xp} XP
                    </Text>
                  </View>
                ))}
              </>
            )}
          </View>
          {rankUpError && (
  <Text style={styles.xpError}>
    Muscle rank information couldn&apos;t be loaded.
  </Text>
)}
          {/* MUSCLE RANK UP */}
{!xpLoading && muscleRankUps.length > 0 && (
  <View style={styles.rankUpCard}>
    <View style={styles.rankUpHeader}>
      <Ionicons
        name="trophy"
        size={27}
        color={colors.primary}
      />
      <View style={{ flex: 1 }}>
        <Text style={styles.rankUpTitle}>
          MUSCLE RANK UP!
        </Text>
        <Text style={styles.rankUpSubtitle}>
          Your training has pushed these muscles to a new rank.
        </Text>
      </View>
    </View>

    {muscleRankUps.map((item) => (
      <View key={item.muscle} style={styles.rankUpRow}>
        <Text style={styles.rankUpMuscle}>
          {label(item.muscle)}
        </Text>

        <View style={styles.rankUpRanks}>
          <Text style={styles.oldRank}>
            {item.previousRank}
          </Text>
          <Ionicons
            name="arrow-forward"
            size={17}
            color={colors.primary}
          />
          <Text style={styles.newRank}>
            {item.newRank}
          </Text>
        </View>
      </View>
    ))}
  </View>
)}

          {/* DASHBOARD BUTTON */}
          <Pressable
            style={({ pressed }) => [
              styles.homeButton,
              pressed && styles.pressed,
            ]}
            onPress={() => router.replace("/")}
          >
            <Text style={styles.homeButtonText}>
              Back to Dashboard
            </Text>
            <Ionicons
              name="arrow-forward"
              size={20}
              color="#fff"
            />
          </Pressable>

          {/* HISTORY BUTTON */}
          <Pressable
            style={({ pressed }) => [
              styles.historyButton,
              pressed && styles.pressed,
            ]}
            onPress={() => router.replace("/workout-history")}
          >
            <Ionicons
              name="time-outline"
              size={19}
              color={colors.text}
            />
            <Text style={styles.historyButtonText}>
              View Training History
            </Text>
          </Pressable>

          <Text style={styles.footer}>
            FORGE · BECOME BETTER THAN YESTERDAY
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: "center",
      padding: 20,
    },
    content: {
      alignItems: "center",
      width: "100%",
      paddingVertical: 20,
    },
    successCircle: {
      width: 100,
      height: 100,
      borderRadius: 50,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 24,
    },
    heading: {
      color: colors.text,
      fontSize: 28,
      fontWeight: "bold",
      textAlign: "center",
    },
    subtitle: {
      color: colors.muted,
      fontSize: 14,
      marginTop: 8,
      marginBottom: 28,
      textAlign: "center",
      lineHeight: 21,
    },
    playerXpCard: {
      width: "100%",
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      marginBottom: 18,
    },
    playerXpTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    playerXpEyebrow: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 1.2,
    },
    playerXpTitle: {
      color: colors.text,
      fontSize: 25,
      fontWeight: "900",
      marginTop: 5,
    },
    playerXpSubtitle: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 4,
    },
    playerXpIcon: {
      width: 46,
      height: 46,
      borderRadius: 15,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    playerXpRewardRow: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      marginTop: 20,
      marginBottom: 10,
    },
    playerXpReward: {
      color: colors.primary,
      fontSize: 25,
      fontWeight: "900",
    },
    playerXpTotal: {
      color: colors.muted,
      fontSize: 9,
      fontWeight: "800",
      letterSpacing: 0.7,
    },
    playerXpTrack: {
      height: 7,
      borderRadius: 8,
      backgroundColor: colors.surfaceAlt,
      overflow: "hidden",
    },
    playerXpFill: {
      height: "100%",
      borderRadius: 8,
      backgroundColor: colors.primary,
    },
    playerXpProgress: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 9,
    },
    workoutCard: {
      width: "100%",
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
    },
    workoutLabel: {
      color: colors.muted,
      fontSize: 11,
      fontWeight: "bold",
      letterSpacing: 1,
    },
    workoutName: {
      color: colors.text,
      fontSize: 22,
      fontWeight: "bold",
      marginTop: 8,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 20,
    },
    statsGrid: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    stat: {
      flex: 1,
      alignItems: "center",
      gap: 6,
    },
    statValue: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "bold",
    },
    statLabel: {
      color: colors.muted,
      fontSize: 11,
      textAlign: "center",
    },
    progressSection: {
      marginTop: 26,
    },
    progressHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    progressLabel: {
      color: colors.muted,
      fontSize: 13,
    },
    progressPercentage: {
      color: colors.primary,
      fontWeight: "bold",
    },
    progressTrack: {
      height: 8,
      borderRadius: 8,
      backgroundColor: colors.background,
      overflow: "hidden",
    },
    progressFill: {
      height: "100%",
      backgroundColor: colors.primary,
      borderRadius: 8,
    },

    // EXERCISE BREAKDOWN
    exerciseCard: {
      width: "100%",
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      marginTop: 16,
    },
    exerciseTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: "bold",
    },
    exerciseSubtitle: {
      color: colors.muted,
      fontSize: 12,
      marginTop: 5,
    },
    exerciseEmpty: {
      color: colors.muted,
      fontSize: 13,
      textAlign: "center",
      paddingVertical: 24,
    },
    exerciseGroup: {
      marginTop: 20,
    },
    exerciseHeading: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    exerciseNameContainer: {
      flex: 1,
      marginRight: 10,
    },
    exerciseName: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "bold",
    },
    exerciseEquipment: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 4,
    },
    exerciseSetCount: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "600",
    },
    setRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 11,
      paddingHorizontal: 12,
      backgroundColor: colors.background,
      borderRadius: 9,
      marginTop: 6,
    },
    setNumber: {
      color: colors.muted,
      fontSize: 12,
      flex: 1,
    },
    setDetails: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "600",
      flex: 2,
      textAlign: "center",
    },

    // MUSCLE XP CARD
    xpCard: {
      width: "100%",
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      marginTop: 16,
    },
    xpHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    xpTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: "bold",
    },
    xpSubtitle: {
      color: colors.muted,
      fontSize: 12,
      marginTop: 5,
    },
    xpIcon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: colors.background,
      alignItems: "center",
      justifyContent: "center",
    },
    xpLoading: {
      marginVertical: 28,
    },
    xpEmpty: {
      alignItems: "center",
      paddingVertical: 24,
      gap: 8,
    },
    xpMessage: {
      color: colors.text,
      fontSize: 13,
      textAlign: "center",
    },
    xpError: {
      color: colors.muted,
      fontSize: 11,
      textAlign: "center",
    },
    xpTotal: {
      alignItems: "center",
      paddingVertical: 24,
    },
    xpTotalValue: {
      color: colors.primary,
      fontSize: 36,
      fontWeight: "bold",
    },
    xpTotalLabel: {
      color: colors.muted,
      fontSize: 10,
      fontWeight: "bold",
      letterSpacing: 1.5,
      marginTop: 5,
    },
    xpDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginBottom: 12,
    },
    xpRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    xpMuscleInfo: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    muscleDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
    },
    xpMuscle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "600",
    },
    xpValue: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: "bold",
    },

    // MUSCLE RANK UP
rankUpCard: {
  width: "100%",
  backgroundColor: colors.card,
  borderRadius: 16,
  borderWidth: 1,
  borderColor: colors.primary,
  padding: 20,
  marginTop: 16,
},
rankUpHeader: {
  flexDirection: "row",
  alignItems: "center",
  gap: 12,
  marginBottom: 18,
},
rankUpTitle: {
  color: colors.primary,
  fontSize: 16,
  fontWeight: "900",
  letterSpacing: 1,
},
rankUpSubtitle: {
  color: colors.muted,
  fontSize: 11,
  marginTop: 4,
  lineHeight: 17,
},
rankUpRow: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
  paddingVertical: 13,
  borderTopWidth: 1,
  borderTopColor: colors.border,
},
rankUpMuscle: {
  color: colors.text,
  fontSize: 14,
  fontWeight: "700",
},
rankUpRanks: {
  flexDirection: "row",
  alignItems: "center",
  gap: 12,
},
oldRank: {
  color: colors.muted,
  fontSize: 16,
  fontWeight: "800",
},
newRank: {
  color: colors.primary,
  fontSize: 21,
  fontWeight: "900",
},

    // NAVIGATION
    homeButton: {
      width: "100%",
      backgroundColor: colors.primary,
      padding: 16,
      borderRadius: 12,
      marginTop: 24,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 10,
    },
    homeButtonText: {
      color: "#fff",
      fontWeight: "bold",
      fontSize: 15,
    },
    historyButton: {
      width: "100%",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 15,
      borderRadius: 12,
      marginTop: 12,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 9,
    },
    historyButtonText: {
      color: colors.text,
      fontWeight: "600",
      fontSize: 14,
    },
    pressed: {
      opacity: 0.75,
    },
    footer: {
      color: colors.muted,
      fontSize: 10,
      letterSpacing: 1,
      marginTop: 28,
      textAlign: "center",
    },
  });
