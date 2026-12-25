import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useTheme } from "../../constants/theme";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";

import {
  calculateMuscleProgress,
  type MuscleProgress,
  type MuscleSetLog,
} from "../../lib/muscle-progression";
import {
  calculateMuscleIntelligence,
  type MuscleIntelligence,
  type MuscleIntelligenceSession,
} from "../../lib/muscle-intelligence";
import {
  calculateMuscleRecommendations,
  type MuscleRecommendation,
} from "../../lib/muscle-recommendations";
import {
  calculateMusclePerformance,
  type MusclePerformanceSession,
} from "../../lib/muscle-performance";
import {
  calculateMuscleRecovery,
  getRecoveryStatusLabel,
  getRecoveryTimeLabel,
  type MuscleRecoveryStatus,
} from "../../lib/muscle-recovery";

function formatLastTrained(value: string | null) {
  if (!value) return "Not trained in this period";

  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Date unavailable";

  return `Last trained ${date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  })}`;
}

export default function MuscleDevelopmentScreen() {
  const { colors } = useTheme();
  const { session } = useAuth();

  const [muscleProgress, setMuscleProgress] =
    useState<MuscleProgress[]>([]);
  const [muscleIntelligence, setMuscleIntelligence] =
    useState<MuscleIntelligence[]>([]);
  const [recovery, setRecovery] = useState<MuscleRecoveryStatus[]>([]);
  const [performanceSessions, setPerformanceSessions] = useState<MusclePerformanceSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      async function loadProgress() {
        if (!session?.user.id) {
          setMuscleProgress(calculateMuscleProgress([]));
          setMuscleIntelligence(calculateMuscleIntelligence([]));
          setRecovery(calculateMuscleRecovery([]));
          setPerformanceSessions([]);
          setLoading(false);
          return;
        }

        setLoading(true);
        setError(null);

        const { data, error: queryError } = await supabase
          .from("workout_sessions")
          .select(`
            id,
            started_at,
            set_logs(
              exercise_id,
              weight_kg,
              reps,
              completed,
              exercises(
                name,
                primary_muscle,
                secondary_muscles
              )
            )
          `)
          .eq("user_id", session.user.id)
          .eq("status", "completed")
          .order("started_at", { ascending: true });

        if (!mounted) return;

        if (queryError) {
          setError(queryError.message);
        } else {
          const sessions = (data ?? []) as unknown as MuscleIntelligenceSession[];
          const logs = sessions.flatMap((workout) => workout.set_logs ?? []) as MuscleSetLog[];

          setMuscleProgress(calculateMuscleProgress(logs));
          setMuscleIntelligence(calculateMuscleIntelligence(sessions));
          setRecovery(calculateMuscleRecovery(sessions));
          setPerformanceSessions(sessions as unknown as MusclePerformanceSession[]);
        }

        setLoading(false);
      }

      void loadProgress();

      return () => {
        mounted = false;
      };
    }, [session]),
  );

  const recommendations = useMemo(
    () => calculateMuscleRecommendations(muscleIntelligence, recovery),
    [muscleIntelligence, recovery],
  );

  const musclePerformance = useMemo(
    () => calculateMusclePerformance(performanceSessions),
    [performanceSessions],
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
    backButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 28,
    },
    backText: {
      color: colors.muted,
      fontSize: 13,
      fontWeight: "700",
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 2,
    },
    heading: {
      color: colors.text,
      fontSize: 30,
      fontWeight: "900",
      marginTop: 8,
    },
    subtitle: {
      color: colors.muted,
      fontSize: 13,
      marginTop: 8,
      lineHeight: 20,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "900",
      marginTop: 26,
      marginBottom: 5,
    },
    sectionDescription: {
      color: colors.muted,
      fontSize: 12,
      lineHeight: 18,
      marginBottom: 14,
    },
    grid: {
      gap: 12,
      marginTop: 20,
    },
    muscleCard: {
      backgroundColor: colors.card,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 15,
    },
    muscleTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    muscleName: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "800",
      textTransform: "capitalize",
    },
    rankBadge: {
      backgroundColor: colors.surface,
      borderRadius: 8,
      paddingHorizontal: 9,
      paddingVertical: 5,
    },
    rankText: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "900",
    },
    xp: {
      color: colors.text,
      fontSize: 18,
      fontWeight: "900",
      marginTop: 12,
    },
    track: {
      height: 6,
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      overflow: "hidden",
      marginTop: 10,
    },
    fill: {
      height: "100%",
      backgroundColor: colors.primary,
      borderRadius: 10,
    },
    hint: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 7,
    },
    loading: {
      padding: 35,
      alignItems: "center",
      gap: 12,
    },
    error: {
      color: colors.error,
      fontSize: 12,
      marginTop: 20,
    },
    recoveryCard: {
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 6,
    },
    recoveryTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 10,
    },
    recoveryStatus: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "800",
    },
    recoveryDetail: {
      color: colors.muted,
      fontSize: 11,
      lineHeight: 17,
    },
    recommendationCard: {
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 15,
      gap: 7,
    },
    recommendationTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
    },
    recommendationReason: {
      color: colors.muted,
      fontSize: 11,
      lineHeight: 17,
    },
    recommendationAction: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "700",
      lineHeight: 17,
    },
    performanceCard: {
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 8,
    },
    performanceMetric: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "800",
    },
    performanceDetail: {
      color: colors.muted,
      fontSize: 11,
      lineHeight: 17,
    },
    empty: {
      color: colors.muted,
      fontSize: 12,
      lineHeight: 19,
      padding: 15,
      backgroundColor: colors.card,
      borderRadius: 12,
      marginTop: 12,
    },
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Pressable
        style={styles.backButton}
        onPress={() => router.navigate("/progress")}
      >
        <Ionicons name="arrow-back" size={20} color={colors.text} />
        <Text style={styles.backText}>Back to Progress</Text>
      </Pressable>

      <Text style={styles.eyebrow}>FORGE / INTELLIGENCE</Text>
      <Text style={styles.heading}>Muscle Development</Text>
      <Text style={styles.subtitle}>
        Follow your muscle XP, rank and progression as you complete workouts.
      </Text>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.subtitle}>Loading muscle intelligence...</Text>
        </View>
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <>
          <Text style={styles.sectionTitle}>Today’s recommendations</Text>
          <Text style={styles.sectionDescription}>
            Suggestions based on your recent training history and recovery estimates.
            Use them as guidance alongside your planned routine and how you feel.
          </Text>
          <View style={styles.grid}>
            {recommendations.map((item: MuscleRecommendation, index: number) => (
              <View key={`${item.muscle}-${item.priority}-${index}`} style={styles.recommendationCard}>
                <Text style={styles.recommendationTitle}>{item.title}</Text>
                <Text style={styles.recommendationReason}>{item.reason}</Text>
                <Text style={styles.recommendationAction}>{item.action}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Muscle performance</Text>
          <Text style={styles.sectionDescription}>
            Your logged training over the latest 28 days compared with the previous 28 days.
            Set totals are estimates from exercise muscle mapping.
          </Text>
          <View style={styles.grid}>
            {musclePerformance.filter((item) => item.currentEffectiveSets > 0 || item.previousEffectiveSets > 0).map((item) => (
              <View key={item.muscle} style={styles.performanceCard}>
                <View style={styles.muscleTop}>
                  <Text style={styles.muscleName}>{item.muscle}</Text>
                  <Text style={styles.recoveryStatus}>
                    {item.changePercent === null ? "Building history" : item.changePercent > 0 ? `↑ ${item.changePercent}%` : item.changePercent < 0 ? `↓ ${Math.abs(item.changePercent)}%` : "Steady"}
                  </Text>
                </View>
                <Text style={styles.performanceMetric}>
                  {item.currentEffectiveSets.toFixed(1)} estimated sets · {item.sessions} sessions
                </Text>
                <Text style={styles.performanceDetail}>
                  Previous 28 days: {item.previousEffectiveSets.toFixed(1)} estimated sets
                </Text>
                {item.latestExercises.map((exercise) => (
                  <Text key={exercise.exerciseId} style={styles.performanceDetail}>
                    {exercise.exerciseName}: {exercise.latestWeight} kg × {exercise.latestReps} reps{exercise.previousWeight !== null ? ` · ${exercise.improved ? "Improved" : "Compared with previous"}` : " · First recorded performance"}
                  </Text>
                ))}
              </View>
            ))}
            {musclePerformance.every((item) => item.currentEffectiveSets === 0 && item.previousEffectiveSets === 0) ? (
              <Text style={styles.empty}>Record completed workouts with mapped exercises to build muscle performance history.</Text>
            ) : null}
          </View>

          <Text style={styles.sectionTitle}>Muscle recovery</Text>
          <Text style={styles.sectionDescription}>
            A rough estimate based on your recent completed workouts. It is not
            a measurement of your body or a substitute for how you feel.
          </Text>
          <View style={styles.grid}>
            {recovery.map((item) => (
              <View key={item.muscle} style={styles.recoveryCard}>
                <View style={styles.recoveryTop}>
                  <Text style={styles.muscleName}>{item.muscle}</Text>
                  <Text style={styles.recoveryStatus}>
                    {getRecoveryStatusLabel(item.status)}
                  </Text>
                </View>
                <Text style={styles.recoveryDetail}>
                  {item.lastTrainedAt
                    ? `Last trained ${new Date(item.lastTrainedAt).toLocaleDateString("en-US", { day: "numeric", month: "short" })}`
                    : "No mapped training in recent history"}
                </Text>
                {item.status !== "lower_fatigue" ? (
                  <Text style={styles.recoveryDetail}>
                    {getRecoveryTimeLabel(item.estimatedHoursToLowerFatigue)}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Muscle ranks</Text>
          <Text style={styles.sectionDescription}>
            Each muscle earns progression XP through your completed workouts.
          </Text>

          {muscleIntelligence.every((item) => item.effectiveSets28 === 0) ? (
            <Text style={styles.empty}>
              Complete a workout with mapped exercises to start building your
              muscle training history.
            </Text>
          ) : null}

          <View style={styles.grid}>
            {muscleProgress.map((progress) => {
              const item = muscleIntelligence.find(
                (entry) => entry.muscle === progress.muscle,
              );
              if (!item) return null;

              return (
                <View key={progress.muscle} style={styles.muscleCard}>
                  <View style={styles.muscleTop}>
                    <Text style={styles.muscleName}>{progress.muscle}</Text>
                    <View style={styles.rankBadge}>
                      <Text style={styles.rankText}>{progress.rank}</Text>
                    </View>
                  </View>

                  <Text style={styles.xp}>{progress.xp} XP</Text>
                  <View style={styles.track}>
                    <View
                      style={[
                        styles.fill,
                        { width: `${progress.progress}%` },
                      ]}
                    />
                  </View>
                  <Text style={styles.hint}>
                    {progress.nextRank
                      ? `${progress.xpToNextRank} XP to ${progress.nextRank}`
                      : "Maximum rank reached"}
                  </Text>

                </View>
              );
            })}
          </View>

        </>
      )}
    </ScrollView>
  );
}
