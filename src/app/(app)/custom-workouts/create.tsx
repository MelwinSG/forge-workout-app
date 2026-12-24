
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { Colors, useTheme, useThemedStyles } from "../../../constants/theme";
import { useAuth } from "../../../lib/auth";
import { supabase } from "../../../lib/supabase";
import { Exercise } from "../../../types";

const REST_PRESETS = [30, 60, 90, 120];

type SelectedExercise = {
  exercise: Exercise;
  target_sets: number;
  target_reps: number;
  rest_seconds: number;
};

type RoutineExerciseRow = {
  target_sets: number;
  target_reps: number;
  rest_seconds: number | null;
  position: number;
  exercises: Exercise | Exercise[] | null;
};

type RoutineData = {
  id: string;
  name: string;
  description: string | null;
  custom_workout_exercises: RoutineExerciseRow[];
};

function getFriendlyErrorMessage(error: unknown): string {
  const message =
    typeof error === "object" && error !== null && "message" in error
      ? String(error.message)
      : error instanceof Error
        ? error.message
        : String(error ?? "");

  const normalized = message.toLowerCase();

  if (
    normalized.includes("unknownhostexception") ||
    normalized.includes("unable to resolve host") ||
    normalized.includes("fetch failed") ||
    normalized.includes("network request failed") ||
    normalized.includes("failed to fetch") ||
    normalized.includes("networkerror") ||
    normalized.includes("network error")
  ) {
    return "No internet connection. Check your Wi-Fi or mobile data and try again.";
  }

  if (
    normalized.includes("timeout") ||
    normalized.includes("timed out")
  ) {
    return "The connection is taking too long. Please try again.";
  }

  return "Something went wrong. Please try again.";
}

export default function CreateCustomWorkout() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const workoutId = Array.isArray(id) ? id[0] : id;
  const isEditing = Boolean(workoutId);

  const { session } = useAuth();
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState("All");

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selected, setSelected] = useState<SelectedExercise[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load exercise library and existing routine when editing.
  useEffect(() => {
    let active = true;

    const loadData = async () => {
      setLoading(true);
      setError(null);

      const { data: exerciseData, error: exerciseError } =
        await supabase
          .from("exercises")
          .select("*")
          .order("name");

      if (!active) return;

      if (exerciseError) {
        setError(getFriendlyErrorMessage(exerciseError));
        setLoading(false);
        return;
      }

      setExercises((exerciseData ?? []) as Exercise[]);

      if (workoutId) {
        if (!session?.user.id) {
          setError("Please sign in again to edit this routine.");
          setLoading(false);
          return;
        }

        const { data: routineData, error: routineError } =
          await supabase
            .from("custom_workouts")
            .select(`
              id,
              name,
              description,
              custom_workout_exercises (
                target_sets,
                target_reps,
                rest_seconds,
                position,
                exercises (*)
              )
            `)
            .eq("id", workoutId)
            .eq("user_id", session.user.id)
            .single();

        if (!active) return;

        if (routineError || !routineData) {
          setError(
            getFriendlyErrorMessage(
              routineError ?? "Could not load this routine."
            )
          );
          setLoading(false);
          return;
        }

        const routine = routineData as unknown as RoutineData;

        setName(routine.name);
        setDescription(routine.description ?? "");

        const selectedExercises = [
          ...routine.custom_workout_exercises,
        ]
          .sort((a, b) => a.position - b.position)
          .map((item) => {
            const exercise = Array.isArray(item.exercises)
              ? item.exercises[0]
              : item.exercises;

            if (!exercise) return null;

            return {
              exercise,
              target_sets: item.target_sets,
              target_reps: item.target_reps,
              rest_seconds: item.rest_seconds ?? 60,
            };
          })
          .filter(
            (item): item is SelectedExercise => item !== null
          );

        setSelected(selectedExercises);
      }

      setLoading(false);
    };

    void loadData();

    return () => {
      active = false;
    };
  }, [workoutId, session?.user.id]);

  const muscleFilters = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(exercises.map((exercise) => exercise.primary_muscle))
      )
        .filter(Boolean)
        .sort(),
    ],
    [exercises]
  );

  const filteredExercises = useMemo(() => {
    const query = search.trim().toLowerCase();

    return exercises.filter((exercise) => {
      const matchesSearch = exercise.name
        .toLowerCase()
        .includes(query);

      const matchesMuscle =
        muscleFilter === "All" ||
        exercise.primary_muscle === muscleFilter;

      return matchesSearch && matchesMuscle;
    });
  }, [exercises, search, muscleFilter]);

  const isSelected = (exerciseId: string) =>
    selected.some((item) => item.exercise.id === exerciseId);

  const toggleExercise = (exercise: Exercise) => {
    setSelected((current) => {
      if (current.some((item) => item.exercise.id === exercise.id)) {
        return current.filter(
          (item) => item.exercise.id !== exercise.id
        );
      }

      return [
        ...current,
        {
          exercise,
          target_sets: 3,
          target_reps: 10,
          rest_seconds: 60,
        },
      ];
    });
  };

  const updateTarget = (
    exerciseId: string,
    field: "target_sets" | "target_reps",
    value: string
  ) => {
    const parsed = Number.parseInt(value, 10);

    setSelected((current) =>
      current.map((item) =>
        item.exercise.id === exerciseId
          ? {
              ...item,
              [field]:
                value === ""
                  ? 1
                  : Math.max(
                      1,
                      Math.min(
                        99,
                        Number.isNaN(parsed) ? 1 : parsed
                      )
                    ),
            }
          : item
      )
    );
  };

  const updateRestDuration = (
    exerciseId: string,
    seconds: number
  ) => {
    setSelected((current) =>
      current.map((item) =>
        item.exercise.id === exerciseId
          ? { ...item, rest_seconds: seconds }
          : item
      )
    );
  };

  const moveExercise = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= selected.length) return;

    setSelected((current) => {
      const updated = [...current];

      [updated[index], updated[nextIndex]] = [
        updated[nextIndex],
        updated[index],
      ];

      return updated;
    });
  };

  const saveWorkout = async () => {
    if (saving) return;

    if (!session?.user.id) {
      setError("Please sign in again before saving.");
      return;
    }

    if (!name.trim()) {
      setError("Enter a routine name.");
      return;
    }

    if (selected.length === 0) {
      setError("Add at least one exercise.");
      return;
    }

    setSaving(true);
    setError(null);

    let savedWorkoutId = workoutId;

    // EDIT EXISTING ROUTINE
    if (isEditing && workoutId) {
      const exerciseRows = selected.map((item, index) => ({
        exercise_id: item.exercise.id,
        position: index,
        target_sets: item.target_sets,
        target_reps: item.target_reps,
      }));

      const { error: updateError } = await supabase.rpc(
        "update_custom_workout_with_exercises",
        {
          p_workout_id: workoutId,
          p_name: name.trim(),
          p_description: description.trim() || null,
          p_exercises: exerciseRows,
        }
      );

      if (updateError) {
        setError(getFriendlyErrorMessage(updateError));
        setSaving(false);
        return;
      }

      // Save individual rest durations after the RPC
      // has updated the routine's exercise rows.
      const restUpdates = await Promise.all(
        selected.map((item) =>
          supabase
            .from("custom_workout_exercises")
            .update({
              rest_seconds: item.rest_seconds,
            })
            .eq("workout_id", workoutId)
            .eq("exercise_id", item.exercise.id)
        )
      );

      const restError = restUpdates.find(
        (result) => result.error
      )?.error;

      if (restError) {
        setError(getFriendlyErrorMessage(restError));
        setSaving(false);
        return;
      }

      setSaving(false);

      router.replace({
        pathname: "/custom-workouts/[id]",
        params: { id: workoutId },
      });

      return;
    } else {
      // CREATE NEW ROUTINE
      const { data: workout, error: workoutError } =
        await supabase
          .from("custom_workouts")
          .insert({
            user_id: session.user.id,
            name: name.trim(),
            description: description.trim() || null,
          })
          .select("id")
          .single();

      if (workoutError || !workout) {
        setError(
          getFriendlyErrorMessage(
            workoutError ?? "Could not create routine."
          )
        );
        setSaving(false);
        return;
      }

      savedWorkoutId = workout.id;
    }

    if (!savedWorkoutId) {
      setError("Could not identify the saved routine.");
      setSaving(false);
      return;
    }

    // Insert exercises with their individual rest durations.
    const exerciseRows = selected.map((item, index) => ({
      workout_id: savedWorkoutId,
      exercise_id: item.exercise.id,
      position: index,
      target_sets: item.target_sets,
      target_reps: item.target_reps,
      rest_seconds: item.rest_seconds,
    }));

    const { error: exerciseError } = await supabase
      .from("custom_workout_exercises")
      .insert(exerciseRows);

    if (exerciseError) {
      // Remove the new routine if its exercises could not be saved.
      if (!isEditing) {
        await supabase
          .from("custom_workouts")
          .delete()
          .eq("id", savedWorkoutId)
          .eq("user_id", session.user.id);
      }

      setError(getFriendlyErrorMessage(exerciseError));
      setSaving(false);
      return;
    }

    setSaving(false);

    router.replace({
      pathname: "/custom-workouts/[id]",
      params: { id: savedWorkoutId },
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <FlatList
        data={filteredExercises}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <Text style={styles.eyebrow}>FORGE / BUILDER</Text>

            <Text style={styles.heading}>
              {isEditing ? "Edit routine" : "Create routine"}
            </Text>

            <Text style={styles.subtitle}>
              {isEditing
                ? "Update your training routine."
                : "Build your own training session."}
            </Text>

            <Text style={styles.label}>Routine name *</Text>

            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Push Day"
              placeholderTextColor={colors.muted}
              maxLength={60}
            />

            <Text style={styles.label}>Description</Text>

            <TextInput
              style={[styles.input, styles.descriptionInput]}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe your routine..."
              placeholderTextColor={colors.muted}
              multiline
              maxLength={250}
            />

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Selected exercises
              </Text>

              <Text style={styles.count}>
                {selected.length} selected
              </Text>
            </View>

            {selected.length === 0 && (
              <View style={styles.emptySelected}>
                <Text style={styles.emptySelectedText}>
                  No exercises added yet. Choose exercises below.
                </Text>
              </View>
            )}

            {selected.map((item, index) => (
              <View
                key={item.exercise.id}
                style={styles.selectedCard}
              >
                <View style={styles.selectedHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      {index + 1}. {item.exercise.name}
                    </Text>

                    <Text style={styles.exerciseSub}>
                      {item.exercise.primary_muscle}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => toggleExercise(item.exercise)}
                    hitSlop={8}
                  >
                    <Text style={styles.removeText}>Remove</Text>
                  </Pressable>
                </View>

                <View style={styles.targetRow}>
                  <View style={styles.targetGroup}>
                    <Text style={styles.targetLabel}>Sets</Text>

                    <TextInput
                      style={styles.targetInput}
                      keyboardType="number-pad"
                      value={String(item.target_sets)}
                      onChangeText={(value) =>
                        updateTarget(
                          item.exercise.id,
                          "target_sets",
                          value
                        )
                      }
                    />
                  </View>

                  <View style={styles.targetGroup}>
                    <Text style={styles.targetLabel}>Reps</Text>

                    <TextInput
                      style={styles.targetInput}
                      keyboardType="number-pad"
                      value={String(item.target_reps)}
                      onChangeText={(value) =>
                        updateTarget(
                          item.exercise.id,
                          "target_reps",
                          value
                        )
                      }
                    />
                  </View>

                  <View style={styles.orderButtons}>
                    <Pressable
                      style={[
                        styles.orderButton,
                        index === 0 && styles.disabledButton,
                      ]}
                      disabled={index === 0}
                      onPress={() => moveExercise(index, -1)}
                    >
                      <Text style={styles.orderText}>↑</Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.orderButton,
                        index === selected.length - 1 &&
                          styles.disabledButton,
                      ]}
                      disabled={index === selected.length - 1}
                      onPress={() => moveExercise(index, 1)}
                    >
                      <Text style={styles.orderText}>↓</Text>
                    </Pressable>
                  </View>
                </View>

                <View style={styles.restSection}>
                  <Text style={styles.targetLabel}>
                    Rest duration
                  </Text>

                  <View style={styles.restOptions}>
                    {REST_PRESETS.map((seconds) => {
                      const active =
                        item.rest_seconds === seconds;

                      return (
                        <Pressable
                          key={seconds}
                          style={[
                            styles.restOption,
                            active && styles.restOptionActive,
                          ]}
                          onPress={() =>
                            updateRestDuration(
                              item.exercise.id,
                              seconds
                            )
                          }
                        >
                          <Text
                            style={[
                              styles.restOptionText,
                              active &&
                                styles.restOptionTextActive,
                            ]}
                          >
                            {seconds}s
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>
            ))}

            <Text style={styles.sectionTitle}>
              Exercise library
            </Text>

            <View style={styles.searchContainer}>
              <Text style={styles.searchIcon}>⌕</Text>

              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Search exercises..."
                placeholderTextColor={colors.muted}
              />

              {search.length > 0 && (
                <Pressable onPress={() => setSearch("")}>
                  <Text style={styles.clearSearch}>Clear</Text>
                </Pressable>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filterScroll}
              contentContainerStyle={styles.filterContent}
            >
              {muscleFilters.map((muscle) => {
                const active = muscleFilter === muscle;

                return (
                  <Pressable
                    key={muscle}
                    onPress={() => setMuscleFilter(muscle)}
                    style={[
                      styles.filterChip,
                      active && styles.filterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        active && styles.filterTextActive,
                      ]}
                    >
                      {muscle === "All"
                        ? "All"
                        : muscle.replace(/_/g, " ")}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.resultCount}>
              {filteredExercises.length} exercises found
            </Text>

            {loading && (
              <ActivityIndicator
                color={colors.primary}
                size="large"
                style={{ margin: 20 }}
              />
            )}

            {error && (
              <Text style={styles.error}>{error}</Text>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const added = isSelected(item.id);

          return (
            <Pressable
              style={[
                styles.exerciseCard,
                added && styles.exerciseSelected,
              ]}
              onPress={() => toggleExercise(item)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.name}</Text>

                <Text style={styles.exerciseSub}>
                  {item.primary_muscle} · {item.equipment}
                </Text>
              </View>

              <View
                style={[
                  styles.addButton,
                  added && styles.addButtonActive,
                ]}
              >
                <Text
                  style={[
                    styles.selectText,
                    added && styles.selectTextActive,
                  ]}
                >
                  {added ? "✓ Added" : "+ Add"}
                </Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <View />
          ) : (
            <Text style={styles.empty}>
              No exercises found. Try another search or filter.
            </Text>
          )
        }
      />

      <View style={styles.bottomBar}>
        {error && (
          <Text style={styles.bottomError} numberOfLines={2}>
            {error}
          </Text>
        )}

        <Pressable
          style={[
            styles.saveButton,
            saving && styles.savingButton,
          ]}
          onPress={saveWorkout}
          disabled={saving || loading}
        >
          {saving ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={styles.saveText}>
              {isEditing ? "Update routine" : "Save routine"} ·{" "}
              {selected.length} exercises
            </Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 18,
      paddingBottom: 24,
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "900",
      letterSpacing: 2,
      marginBottom: 8,
    },
    heading: {
      color: colors.text,
      fontSize: 27,
      fontWeight: "900",
    },
    subtitle: {
      color: colors.muted,
      marginTop: 5,
      marginBottom: 20,
    },
    label: {
      color: colors.text,
      fontWeight: "700",
      marginBottom: 7,
      marginTop: 14,
    },
    input: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 11,
      padding: 13,
      color: colors.text,
      fontSize: 15,
    },
    descriptionInput: {
      minHeight: 75,
      textAlignVertical: "top",
    },
    sectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 27,
      marginBottom: 12,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 19,
      fontWeight: "800",
      marginTop: 27,
      marginBottom: 12,
    },
    count: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "800",
    },
    emptySelected: {
      padding: 16,
      backgroundColor: colors.card,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.border,
    },
    emptySelectedText: {
      color: colors.muted,
      fontSize: 13,
    },
    selectedCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.primary,
      borderRadius: 12,
      padding: 13,
      marginBottom: 10,
    },
    selectedHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    cardTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "700",
    },
    removeText: {
      color: colors.error,
      fontWeight: "700",
      marginLeft: 10,
    },
    targetRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      marginTop: 13,
    },
    targetGroup: {
      flex: 1,
    },
    targetLabel: {
      color: colors.muted,
      fontSize: 12,
      marginBottom: 5,
    },
    targetInput: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 8,
      color: colors.text,
      textAlign: "center",
      fontWeight: "700",
    },
    orderButtons: {
      flexDirection: "row",
      gap: 8,
      marginTop: 17,
    },
    orderButton: {
      backgroundColor: colors.surfaceAlt,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 7,
    },
    disabledButton: {
      opacity: 0.3,
    },
    orderText: {
      color: colors.text,
      fontWeight: "800",
    },
    restSection: {
      marginTop: 14,
    },
    restOptions: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 8,
    },
    restOption: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      paddingVertical: 8,
      paddingHorizontal: 14,
    },
    restOptionActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    restOptionText: {
      color: colors.muted,
      fontSize: 12,
      fontWeight: "700",
    },
    restOptionTextActive: {
      color: colors.onPrimary,
    },
    searchContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 13,
    },
    searchIcon: {
      color: colors.muted,
      fontSize: 25,
      marginRight: 9,
    },
    searchInput: {
      flex: 1,
      color: colors.text,
      fontSize: 14,
      paddingVertical: 13,
    },
    clearSearch: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "700",
      paddingLeft: 8,
    },
    filterScroll: {
      marginTop: 13,
      marginBottom: 10,
    },
    filterContent: {
      gap: 8,
      paddingRight: 10,
    },
    filterChip: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      paddingHorizontal: 15,
      paddingVertical: 9,
      borderRadius: 20,
    },
    filterChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterText: {
      color: colors.text,
      fontWeight: "700",
      fontSize: 12,
    },
    filterTextActive: {
      color: colors.onPrimary,
    },
    resultCount: {
      color: colors.muted,
      fontSize: 11,
      marginBottom: 10,
    },
    exerciseCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 11,
      padding: 14,
      marginBottom: 9,
    },
    exerciseSelected: {
      borderColor: colors.primary,
    },
    exerciseSub: {
      color: colors.muted,
      fontSize: 12,
      marginTop: 5,
    },
    addButton: {
      backgroundColor: colors.surface,
      paddingHorizontal: 11,
      paddingVertical: 8,
      borderRadius: 8,
    },
    addButtonActive: {
      backgroundColor: colors.soft,
    },
    selectText: {
      color: colors.primary,
      fontWeight: "800",
      fontSize: 12,
    },
    selectTextActive: {
      color: colors.primary,
    },
    bottomBar: {
      paddingHorizontal: 18,
      paddingTop: 12,
      paddingBottom: Platform.OS === "ios" ? 24 : 14,
      backgroundColor: colors.background,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    bottomError: {
      color: colors.error,
      fontSize: 12,
      marginBottom: 8,
    },
    saveButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      padding: 16,
      alignItems: "center",
      minHeight: 52,
      justifyContent: "center",
    },
    savingButton: {
      opacity: 0.6,
    },
    saveText: {
      color: colors.onPrimary,
      fontSize: 15,
      fontWeight: "900",
    },
    error: {
      color: colors.error,
      marginTop: 12,
    },
    empty: {
      color: colors.muted,
      textAlign: "center",
      marginTop: 20,
      marginBottom: 20,
      fontSize: 13,
    },
  });
