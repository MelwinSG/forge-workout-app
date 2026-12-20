import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { Colors, useTheme, useThemedStyles } from "../../../constants/theme";
import { label } from "../../../constants/muscles";
import { supabase } from "../../../lib/supabase";
import { Exercise } from "../../../types";

function Tag({ text }: { text: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.tag}>
      <Text style={styles.tagText}>{text}</Text>
    </View>
  );
}

export default function ExerciseDetail() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("exercises")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setExercise(data as Exercise);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (error || !exercise) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.error }}>{error ?? "Exercise not found."}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>{exercise.name}</Text>

      <View style={styles.tags}>
        <Tag text={`Primary: ${label(exercise.primary_muscle)}`} />
        {exercise.secondary_muscles.map((m) => (
          <Tag key={m} text={label(m)} />
        ))}
      </View>
      <View style={styles.tags}>
        <Tag text={label(exercise.equipment)} />
        <Tag text={label(exercise.difficulty)} />
        <Tag text={exercise.location === "both" ? "Gym or home" : label(exercise.location)} />
      </View>

      <Text style={styles.heading}>How to do it</Text>
      <Text style={styles.body}>{exercise.instructions}</Text>

      <Text style={styles.note}>
        Start light and focus on form. Stop if you feel sharp pain.
      </Text>
    </ScrollView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
    title: { color: colors.text, fontSize: 26, fontWeight: "bold", marginBottom: 14 },
    tags: { flexDirection: "row", flexWrap: "wrap", marginBottom: 8 },
    tag: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      paddingVertical: 6,
      paddingHorizontal: 12,
      marginRight: 8,
      marginBottom: 8,
    },
    tagText: { color: colors.text },
    heading: {
      color: colors.primary,
      fontSize: 18,
      fontWeight: "bold",
      marginTop: 16,
      marginBottom: 8,
    },
    body: { color: colors.text, fontSize: 16, lineHeight: 24 },
    note: { color: colors.muted, marginTop: 24, fontStyle: "italic" },
  });