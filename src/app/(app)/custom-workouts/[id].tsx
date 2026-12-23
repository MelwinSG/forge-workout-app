
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Colors, useTheme, useThemedStyles } from "../../../constants/theme";
import { label } from "../../../constants/muscles";
import { useAuth } from "../../../lib/auth";
import { supabase } from "../../../lib/supabase";

type Routine = {
  id: string;
  name: string;
  description: string | null;
  custom_workout_exercises: {
    id: string;
    position: number;
    target_sets: number;
    target_reps: number;
    exercises: {
      id: string;
      name: string;
      primary_muscle: string;
    } | null;
  }[];
};

export default function CustomWorkoutDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const [workout, setWorkout] = useState<Routine | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const loadWorkout = async () => {
      const { data, error } = await supabase
        .from("custom_workouts")
        .select(`
          id,
          name,
          description,
          custom_workout_exercises (
            id,
            position,
            target_sets,
            target_reps,
            exercises (
              id,
              name,
              primary_muscle
            )
          )
        `)
        .eq("id", id)
        .single();

      if (error) {
        Alert.alert("Could not load routine", error.message);
      } else {
        setWorkout(data as unknown as Routine);
      }

      setLoading(false);
    };

    void loadWorkout();
  }, [id]);

  const startWorkout = async () => {
    if (!session || !workout || busy) return;

    setBusy(true);

    const { data: ws, error: wsError } = await supabase
      .from("workout_sessions")
      .insert({
        user_id: session.user.id,
        plan_day_id: null,
        custom_workout_id: workout.id,
        status: "in_progress",
      })
      .select("id")
      .single();

    if (wsError || !ws) {
      setBusy(false);
      Alert.alert(
        "Could not start workout",
        wsError?.message ?? "Unknown error"
      );
      return;
    }

    const rows = [...workout.custom_workout_exercises]
      .sort((a, b) => a.position - b.position)
      .filter((item) => item.exercises)
      .flatMap((item) =>
        Array.from({ length: item.target_sets }, (_, index) => ({
          session_id: ws.id,
          exercise_id: item.exercises!.id,
          exercise_position: item.position,
          set_number: index + 1,
          reps: item.target_reps,
          weight_kg: 0,
        }))
      );

    const { error: setsError } = await supabase
      .from("set_logs")
      .insert(rows);

    if (setsError) {
      await supabase
        .from("workout_sessions")
        .delete()
        .eq("id", ws.id);

      setBusy(false);
      Alert.alert("Could not prepare workout", setsError.message);
      return;
    }

    setBusy(false);

    router.push({
      pathname: "/workout/[id]",
      params: { id: ws.id },
    });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!workout) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Routine not found.</Text>
      </View>
    );
  }

  const exercises = [...workout.custom_workout_exercises].sort(
    (a, b) => a.position - b.position
  );

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>{workout.name}</Text>

      <Text style={styles.description}>
        {workout.description || "Your custom training routine"}
      </Text>

      <Text style={styles.sectionTitle}>
        Exercises ({exercises.length})
      </Text>

      {exercises.map((item, index) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.exerciseName}>
            {index + 1}. {item.exercises?.name ?? "Exercise unavailable"}
          </Text>

          <Text style={styles.exerciseInfo}>
            {item.target_sets} sets × {item.target_reps} reps
          </Text>

          {item.exercises && (
            <Text style={styles.muscle}>
              {label(item.exercises.primary_muscle)}
            </Text>
          )}
        </View>
      ))}

      {exercises.length === 0 && (
        <Text style={styles.error}>This routine has no exercises.</Text>
      )}

      <Pressable
        style={[
          styles.startButton,
          (busy || exercises.length === 0) && styles.disabled,
        ]}
        onPress={startWorkout}
        disabled={busy || exercises.length === 0}
      >
        {busy ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <Text style={styles.startText}>Start workout</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    content: {
      padding: 18,
      paddingBottom: 40,
      backgroundColor: colors.background,
      flexGrow: 1,
    },
    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: colors.background,
      padding: 24,
    },
    title: {
      color: colors.text,
      fontSize: 27,
      fontWeight: "900",
    },
    description: {
      color: colors.muted,
      marginTop: 8,
      lineHeight: 21,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 20,
      fontWeight: "800",
      marginTop: 28,
      marginBottom: 14,
    },
    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 13,
      padding: 16,
      marginBottom: 11,
    },
    exerciseName: {
      color: colors.text,
      fontSize: 16,
      fontWeight: "800",
    },
    exerciseInfo: {
      color: colors.primary,
      fontWeight: "700",
      marginTop: 9,
    },
    muscle: {
      color: colors.muted,
      fontSize: 12,
      marginTop: 5,
    },
    startButton: {
      backgroundColor: colors.primary,
      padding: 16,
      borderRadius: 12,
      alignItems: "center",
      marginTop: 24,
    },
    startText: {
      color: colors.onPrimary,
      fontWeight: "900",
      fontSize: 16,
    },
    disabled: {
      opacity: 0.5,
    },
    error: {
      color: colors.error,
      textAlign: "center",
    },
  });
