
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

export default function MuscleDevelopmentScreen() {
  const { colors } = useTheme();
  const { session } = useAuth();

  const [muscleProgress, setMuscleProgress] =
    useState<MuscleProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      async function loadProgress() {
        if (!session?.user.id) {
          setMuscleProgress(calculateMuscleProgress([]));
          setLoading(false);
          return;
        }

        setLoading(true);
        setError(null);

        const { data, error: queryError } = await supabase
          .from("workout_sessions")
          .select(`
            set_logs(
              completed,
              exercises(
                primary_muscle,
                secondary_muscles
              )
            )
          `)
          .eq("user_id", session.user.id)
          .eq("status", "completed");

        if (!mounted) return;

        if (queryError) {
          setError(queryError.message);
        } else {
          const logs = (
            (data ?? []) as unknown as {
              set_logs: MuscleSetLog[] | null;
            }[]
          ).flatMap((workout) => workout.set_logs ?? []);

          setMuscleProgress(calculateMuscleProgress(logs));
        }

        setLoading(false);
      }

      loadProgress();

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
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      gap: 12,
      marginTop: 24,
    },
    muscleCard: {
      width: "47%",
      flexGrow: 1,
      backgroundColor: colors.card,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
    },
    muscleTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    muscleName: {
      color: colors.text,
      fontSize: 12,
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
      fontSize: 19,
      fontWeight: "900",
      marginTop: 15,
    },
    track: {
      height: 6,
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      overflow: "hidden",
      marginTop: 11,
    },
    fill: {
      height: "100%",
      backgroundColor: colors.primary,
      borderRadius: 10,
    },
    hint: {
      color: colors.muted,
      fontSize: 9,
      marginTop: 8,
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
        <Ionicons
          name="arrow-back"
          size={20}
          color={colors.text}
        />
        <Text style={styles.backText}>Back to Progress</Text>
      </Pressable>

      <Text style={styles.eyebrow}>FORGE / DEVELOPMENT</Text>

      <Text style={styles.heading}>Muscle Development</Text>

      <Text style={styles.subtitle}>
        Build your muscle ranks through completed workout sets.
      </Text>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.subtitle}>
            Loading muscle progress...
          </Text>
        </View>
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <View style={styles.grid}>
          {muscleProgress.map((item) => (
            <View key={item.muscle} style={styles.muscleCard}>
              <View style={styles.muscleTop}>
                <Text style={styles.muscleName}>
                  {item.muscle}
                </Text>

                <View style={styles.rankBadge}>
                  <Text style={styles.rankText}>
                    {item.rank}
                  </Text>
                </View>
              </View>

              <Text style={styles.xp}>{item.xp} XP</Text>

              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    { width: `${item.progress}%` },
                  ]}
                />
              </View>

              <Text style={styles.hint}>
                {item.nextRank
                  ? `${item.xpToNextRank} XP to ${item.nextRank}`
                  : "Maximum rank reached"}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
