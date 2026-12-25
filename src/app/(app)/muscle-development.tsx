import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useState } from "react";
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

function formatLastTrained(value: string | null) {
  if (!value) return "Not trained in this period";

  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Date unavailable";

  return `Last trained ${date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  })}`;
}

function formatCredit(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export default function MuscleDevelopmentScreen() {
  const { colors } = useTheme();
  const { session } = useAuth();

  const [muscleProgress, setMuscleProgress] =
    useState<MuscleProgress[]>([]);
  const [muscleIntelligence, setMuscleIntelligence] =
    useState<MuscleIntelligence[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      async function loadProgress() {
        if (!session?.user.id) {
          setMuscleProgress(calculateMuscleProgress([]));
          setMuscleIntelligence(calculateMuscleIntelligence([]));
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
              completed,
              exercises(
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
        }

        setLoading(false);
      }

      void loadProgress();

      return () => {
        mounted = false;
      };
    }, [session]),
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
    intelligenceRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 8,
      marginTop: 16,
    },
    metric: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 10,
      padding: 9,
    },
    metricValue: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "900",
    },
    metricLabel: {
      color: colors.muted,
      fontSize: 9,
      marginTop: 4,
    },
    historyHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 15,
    },
    historyLabel: {
      color: colors.muted,
      fontSize: 10,
      fontWeight: "700",
    },
    weekBars: {
      height: 42,
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 7,
      marginTop: 8,
    },
    weekColumn: {
      flex: 1,
      alignItems: "center",
      justifyContent: "flex-end",
      height: 42,
      gap: 4,
    },
    weekBarTrack: {
      width: "100%",
      height: 30,
      justifyContent: "flex-end",
      backgroundColor: colors.surface,
      borderRadius: 5,
      overflow: "hidden",
    },
    weekBar: {
      width: "100%",
      backgroundColor: colors.primary,
      borderRadius: 5,
    },
    weekLabel: {
      color: colors.muted,
      fontSize: 8,
    },
    lastTrained: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 10,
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
    empty: {
      color: colors.muted,
      fontSize: 12,
      lineHeight: 19,
      padding: 15,
      backgroundColor: colors.card,
      borderRadius: 12,
      marginTop: 12,
    },
    footnote: {
      color: colors.muted,
      fontSize: 10,
      lineHeight: 16,
      marginTop: 16,
    },
  });

  const maxWeeklyCredit = Math.max(
    1,
    ...muscleIntelligence.flatMap((item) => item.weeklyEffectiveSets),
  );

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
        Track how each muscle is trained, how often it appears in your sessions,
        and how its contribution changes over time.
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
          <Text style={styles.sectionTitle}>Muscle training history</Text>
          <Text style={styles.sectionDescription}>
            Recent 28-day training contribution, compared with the previous
            28-day period.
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

              const change = item.effectiveSets28 - item.previous28EffectiveSets;
              const changeLabel =
                item.previous28EffectiveSets > 0
                  ? `${change > 0 ? "+" : ""}${formatCredit(change)} vs previous 28d`
                  : item.effectiveSets28 > 0
                    ? "No previous-period baseline"
                    : "No recent contribution";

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

                  <View style={styles.intelligenceRow}>
                    <View style={styles.metric}>
                      <Text style={styles.metricValue}>
                        {formatCredit(item.effectiveSets28)}
                      </Text>
                      <Text style={styles.metricLabel}>EST. SET CREDIT · 28D</Text>
                    </View>
                    <View style={styles.metric}>
                      <Text style={styles.metricValue}>{item.sessions28}</Text>
                      <Text style={styles.metricLabel}>SESSIONS · 28D</Text>
                    </View>
                    <View style={styles.metric}>
                      <Text style={styles.metricValue}>
                        {formatCredit(item.primarySets28)} / {formatCredit(item.secondarySets28 * 0.5)}
                      </Text>
                      <Text style={styles.metricLabel}>PRIMARY / SECONDARY</Text>
                    </View>
                  </View>

                  <View style={styles.historyHeader}>
                    <Text style={styles.historyLabel}>WEEKLY CONTRIBUTION</Text>
                    <Text style={styles.historyLabel}>{changeLabel}</Text>
                  </View>
                  <View style={styles.weekBars}>
                    {item.weeklyEffectiveSets.map((value, index) => (
                      <View key={index} style={styles.weekColumn}>
                        <View style={styles.weekBarTrack}>
                          <View
                            style={[
                              styles.weekBar,
                              {
                                height: `${Math.max(
                                  value > 0 ? 8 : 0,
                                  (value / maxWeeklyCredit) * 30,
                                )}px`,
                              },
                            ]}
                          />
                        </View>
                        <Text style={styles.weekLabel}>W{index + 1}</Text>
                      </View>
                    ))}
                  </View>

                  <Text style={styles.lastTrained}>
                    {formatLastTrained(item.lastTrainedAt)}
                  </Text>
                </View>
              );
            })}
          </View>

          <Text style={styles.footnote}>
            Set credit is an estimate based on the current app mapping:
            primary muscle = 1.0 and secondary muscle = 0.5 per completed set.
            It is a training-log metric, not a measurement of muscle growth or
            recovery. Stabilizer credit and effort/RIR adjustments are not
            included because those fields are not currently recorded.
          </Text>
        </>
      )}
    </ScrollView>
  );
}
