
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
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
  type MuscleSetLog,
} from "../../../lib/muscle-progression";
import { label } from "../../../constants/muscles";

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
  const styles = useThemedStyles(makeStyles);

  const params = useLocalSearchParams<{
    sessionId?: string;
    workoutName?: string;
    completedSets?: string;
    totalSets?: string;
    exerciseCount?: string;
    durationSeconds?: string;
  }>();

  const [muscleProgress, setMuscleProgress] = useState<
    ReturnType<typeof calculateMuscleProgress>
  >([]);

  const [xpLoading, setXpLoading] = useState(true);
  const [xpError, setXpError] = useState<string | null>(null);

  // Load XP earned in this workout only.
  useEffect(() => {
    let isActive = true;

    async function loadWorkoutXP() {
      if (!params.sessionId) {
        setXpError("Workout session ID is missing.");
        setXpLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("set_logs")
        .select("completed, exercises(primary_muscle, secondary_muscles)")
        .eq("session_id", params.sessionId);

      if (!isActive) return;

      if (error) {
        setXpError(error.message);
      } else {
        setMuscleProgress(
          calculateMuscleProgress(
            (data ?? []) as unknown as MuscleSetLog[],
          ),
        );
      }

      setXpLoading(false);
    }

    loadWorkoutXP();

    return () => {
      isActive = false;
    };
  }, [params.sessionId]);

  const workoutName = params.workoutName ?? "Workout";
  const completedSets = getNumber(params.completedSets);
  const totalSets = getNumber(params.totalSets);
  const exerciseCount = getNumber(params.exerciseCount);
  const durationSeconds = getNumber(params.durationSeconds);

  const duration = formatDuration(durationSeconds);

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
