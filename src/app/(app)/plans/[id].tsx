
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
import { PlanDayRow, WorkoutPlan } from "../../../types";

const DEFAULT_REST_SECONDS = 60;

export default function PlanDetail() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();

  const [plan, setPlan] = useState<WorkoutPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase
      .from("workout_plans")
      .select(
        "*, plan_days(id, day_number, name, plan_exercises(id, position, target_sets, target_reps, exercises(id, name, primary_muscle)))"
      )
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setPlan(data as unknown as WorkoutPlan);

        setLoading(false);
      });
  }, [id]);

  async function startDay(day: PlanDayRow) {
    if (!session || busy) return;

    setBusy(true);

    const { data: ws, error: wsError } = await supabase
      .from("workout_sessions")
      .insert({
        user_id: session.user.id,
        plan_day_id: day.id,
        status: "in_progress",
      })
      .select("id")
      .single();

    if (wsError || !ws) {
      setBusy(false);
      Alert.alert("Could not start", wsError?.message ?? "Unknown error");
      return;
    }

    // Create individual rest settings for every exercise.
    const restRows = [...day.plan_exercises]
      .sort((a, b) => a.position - b.position)
      .filter((pe) => pe.exercises)
      .map((pe) => ({
        session_id: ws.id,
        exercise_id: pe.exercises!.id,
        exercise_position: pe.position,
        rest_seconds: DEFAULT_REST_SECONDS,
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

    // Create the workout set logs.
    const rows = day.plan_exercises
      .filter((pe) => pe.exercises)
      .flatMap((pe) =>
        Array.from({ length: pe.target_sets }, (_, i) => ({
          session_id: ws.id,
          exercise_id: pe.exercises!.id,
          exercise_position: pe.position,
          set_number: i + 1,
          reps: pe.target_reps,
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
      Alert.alert("Could not start", setsError.message);
      return;
    }

    setBusy(false);

    router.push({
      pathname: "/workout/[id]",
      params: { id: ws.id },
    });
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (error || !plan) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.error }}>
          {error ?? "Plan not found."}
        </Text>
      </View>
    );
  }

  const days = [...plan.plan_days].sort(
    (a, b) => a.day_number - b.day_number
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.title}>{plan.name}</Text>
      <Text style={styles.desc}>{plan.description}</Text>

      {days.map((day) => (
        <View key={day.id} style={styles.card}>
          <Text style={styles.dayName}>
            Day {day.day_number}: {day.name}
          </Text>

          {[...day.plan_exercises]
            .sort((a, b) => a.position - b.position)
            .map((pe) => (
              <Text key={pe.id} style={styles.ex}>
                {pe.exercises?.name ?? "Exercise"} ·{" "}
                {pe.target_sets}×{pe.target_reps}
                {pe.exercises
                  ? ` · ${label(pe.exercises.primary_muscle)}`
                  : ""}
              </Text>
            ))}

          <Pressable
            style={[styles.button, busy && { opacity: 0.6 }]}
            onPress={() => startDay(day)}
            disabled={busy}
          >
            <Text style={styles.buttonText}>Start this workout</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    title: {
      color: colors.text,
      fontSize: 24,
      fontWeight: "bold",
    },
    desc: {
      color: colors.muted,
      marginTop: 4,
      marginBottom: 16,
      lineHeight: 20,
    },
    card: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      padding: 14,
      marginBottom: 14,
    },
    dayName: {
      color: colors.primary,
      fontSize: 17,
      fontWeight: "bold",
      marginBottom: 8,
    },
    ex: {
      color: colors.text,
      paddingVertical: 3,
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      padding: 13,
      alignItems: "center",
      marginTop: 12,
    },
    buttonText: {
      color: "#fff",
      fontWeight: "bold",
    },
  });
