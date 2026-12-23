
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Colors, useTheme, useThemedStyles } from "../../../constants/theme";
import { supabase } from "../../../lib/supabase";

type CustomWorkoutSummary = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  custom_workout_exercises: { id: string }[];
};

export default function CustomWorkoutsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const [workouts, setWorkouts] = useState<CustomWorkoutSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWorkouts = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error: fetchError } = await supabase
      .from("custom_workouts")
      .select(`
        id,
        name,
        description,
        created_at,
        custom_workout_exercises(id)
      `)
      .order("created_at", { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setWorkouts((data ?? []) as CustomWorkoutSummary[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
  const timer = setTimeout(() => {
    void loadWorkouts();
  }, 0);

  return () => clearTimeout(timer);
}, [loadWorkouts]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={workouts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        onRefresh={loadWorkouts}
        refreshing={loading}
        ListHeaderComponent={
          <View>
            <Text style={styles.heading}>My routines</Text>
            <Text style={styles.subtitle}>
              Build training routines that work for you.
            </Text>

            <Pressable
              style={styles.createButton}
              onPress={() => router.push("/custom-workouts/create")}
            >
              <Text style={styles.createButtonText}>+ Create routine</Text>
            </Pressable>

            <Text style={styles.sectionTitle}>Your workouts</Text>
          </View>
        }
        ListEmptyComponent={
          error ? (
            <Text style={styles.emptyText}>
              Could not load routines: {error}
            </Text>
          ) : (
            <Text style={styles.emptyText}>
              No custom routines yet. Create your first routine!
            </Text>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() =>
              router.push({
                pathname: "/custom-workouts/[id]",
                params: { id: item.id },
              })
            }
          >
            <Text style={styles.cardTitle}>{item.name}</Text>

            <Text style={styles.description}>
              {item.description || "Your custom training routine"}
            </Text>

            <Text style={styles.exerciseCount}>
              {item.custom_workout_exercises?.length ?? 0} exercises
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 20,
      paddingBottom: 40,
      flexGrow: 1,
    },
    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: colors.background,
    },
    heading: {
      color: colors.text,
      fontSize: 28,
      fontWeight: "900",
    },
    subtitle: {
      color: colors.muted,
      fontSize: 14,
      marginTop: 7,
    },
    createButton: {
      backgroundColor: colors.primary,
      padding: 16,
      borderRadius: 13,
      alignItems: "center",
      marginTop: 24,
    },
    createButtonText: {
      color: colors.onPrimary,
      fontSize: 15,
      fontWeight: "800",
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 19,
      fontWeight: "800",
      marginTop: 30,
      marginBottom: 14,
    },
    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 15,
      padding: 17,
      marginBottom: 12,
    },
    cardTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: "800",
    },
    description: {
      color: colors.muted,
      fontSize: 13,
      marginTop: 7,
    },
    exerciseCount: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "700",
      marginTop: 13,
    },
    emptyText: {
      color: colors.muted,
      textAlign: "center",
      marginTop: 25,
      lineHeight: 21,
    },
  });
