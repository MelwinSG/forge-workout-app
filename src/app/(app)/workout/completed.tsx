import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
} from "react-native";

import { Colors, useTheme, useThemedStyles } from "../../../constants/theme";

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
    workoutName?: string;
    completedSets?: string;
    totalSets?: string;
    exerciseCount?: string;
    durationSeconds?: string;
  }>();

  const workoutName = params.workoutName ?? "Workout";
  const completedSets = getNumber(params.completedSets);
  const totalSets = getNumber(params.totalSets);
  const exerciseCount = getNumber(params.exerciseCount);
  const durationSeconds = getNumber(params.durationSeconds);

  const duration = formatDuration(durationSeconds);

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
          <View style={styles.successCircle}>
            <Ionicons name="checkmark" size={54} color="#fff" />
          </View>

          <Text style={styles.heading}>Workout Complete!</Text>

          <Text style={styles.subtitle}>
            {completionMessage}
          </Text>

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