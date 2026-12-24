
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
    rest_seconds: number;
    exercises: {
      id: string;
      name: string;
      primary_muscle: string;
    } | null;
  }[];
};

export default function CustomWorkoutDetail() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  const { session } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const [workout, setWorkout] = useState<Routine | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;

    const loadWorkout = async () => {
      if (!id || !session?.user.id) {
        setWorkout(null);
        setLoading(false);
        return;
      }

      setLoading(true);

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
            rest_seconds,
            exercises (
              id,
              name,
              primary_muscle
            )
          )
        `)
        .eq("id", id)
        .eq("user_id", session.user.id)
        .single();

      if (!active) return;

      if (error) {
        Alert.alert("Could not load routine", error.message);
        setWorkout(null);
      } else {
        setWorkout(data as unknown as Routine);
      }

      setLoading(false);
    };

    void loadWorkout();

    return () => {
      active = false;
    };
  }, [id, session?.user.id]);

  const editWorkout = () => {
    if (!workout || busy) return;

    router.push({
      pathname: "/custom-workouts/create",
      params: { id: workout.id },
    });
  };

  const deleteWorkout = () => {
    if (!workout || busy) return;

    Alert.alert(
      "Delete routine?",
      `Are you sure you want to delete "${workout.name}"? This action cannot be undone.`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void confirmDelete();
          },
        },
      ]
    );
  };

  
  const confirmDelete = async () => {
    if (!workout || !session?.user.id || busy) return;

    setBusy(true);

    const { error: deleteError } = await supabase.rpc(
      "delete_custom_workout",
      {
        p_workout_id: workout.id,
      }
    );

    if (deleteError) {
      setBusy(false);
      Alert.alert("Delete failed", deleteError.message);
      return;
    }

    setBusy(false);

    Alert.alert(
      "Routine deleted",
      "Your routine was deleted successfully."
    );

    router.replace("/custom-workouts");
  };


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

      const restRows = [...workout.custom_workout_exercises]
  .sort((a, b) => a.position - b.position)
  .filter((item) => item.exercises)
  .map((item) => ({
    session_id: ws.id,
    exercise_id: item.exercises!.id,
    exercise_position: item.position,
    rest_seconds: item.rest_seconds ?? 60,
  }));

const { error: restError } = await supabase
  .from("workout_session_exercises")
  .insert(restRows);

if (restError) {
  await supabase
    .from("workout_sessions")
    .delete()
    .eq("id", ws.id);

  setBusy(false);
  Alert.alert("Could not prepare workout", restError.message);
  return;
}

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

        <Pressable
          style={styles.backButton}
          onPress={() => router.replace("/custom-workouts")}
        >
          <Text style={styles.backText}>Back to routines</Text>
        </Pressable>
      </View>
    );
  }

  const exercises = [...workout.custom_workout_exercises].sort(
    (a, b) => a.position - b.position
  );

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>FORGE / MY ROUTINES</Text>

      <Text style={styles.title}>{workout.name}</Text>

      <Text style={styles.description}>
        {workout.description || "Your custom training routine"}
      </Text>

      <View style={styles.actionRow}>
        <Pressable
          style={[styles.editButton, busy && styles.disabled]}
          onPress={editWorkout}
          disabled={busy}
        >
          <Text style={styles.editText}>✎ Edit routine</Text>
        </Pressable>

        <Pressable
          style={[styles.deleteButton, busy && styles.disabled]}
          onPress={deleteWorkout}
          disabled={busy}
        >
          <Text style={styles.deleteText}>Delete</Text>
        </Pressable>
      </View>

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
    eyebrow: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "900",
      letterSpacing: 2,
      marginBottom: 10,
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
    actionRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 22,
    },
    editButton: {
      flex: 1,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.primary,
      padding: 14,
      borderRadius: 12,
      alignItems: "center",
    },
    editText: {
      color: colors.primary,
      fontWeight: "900",
      fontSize: 14,
    },
    deleteButton: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.error,
      paddingHorizontal: 17,
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    deleteText: {
      color: colors.error,
      fontWeight: "900",
      fontSize: 14,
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
    backButton: {
      marginTop: 18,
      padding: 13,
      backgroundColor: colors.card,
      borderRadius: 10,
    },
    backText: {
      color: colors.primary,
      fontWeight: "800",
    },
    disabled: {
      opacity: 0.5,
    },
    error: {
      color: colors.error,
      textAlign: "center",
    },
  });
