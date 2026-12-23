import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { label } from "../../../constants/muscles";
import { supabase } from "../../../lib/supabase";
import { MuscleGroup } from "../../../types";

const TIMED = ["Plank", "Wall Sit", "Mountain Climber"];
const REST_PRESETS = [30, 60, 90, 120];

type SetData = {
  id: string;
  session_id: string;
  exercise_id: string;
  exercise_position: number;
  set_number: number;
  reps: number;
  weight_kg: number;
  completed: boolean;
  exercises: {
    id: string;
    name: string;
    primary_muscle: MuscleGroup;
    equipment: string;
  } | null;
};

type Session = {
  id: string;
  status: "in_progress" | "completed";
  plan_days: { name: string } | null;
  custom_workouts: { name: string } | null;
  set_logs: SetData[];
};

type Patch = {
  reps?: number;
  weight_kg?: number;
  completed?: boolean;
};

function SetRow({
  set,
  timed,
  needsWeight,
  onChange,
}: {
  set: SetData;
  timed: boolean;
  needsWeight: boolean;
  onChange: (patch: Patch) => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [w, setW] = useState(set.weight_kg ? String(set.weight_kg) : "");
  const [r, setR] = useState(String(set.reps));

  function values(): { reps: number; weight_kg: number } {
    const weight = parseFloat(w.replace(",", "."));
    const reps = parseInt(r, 10);

    return {
      weight_kg: isNaN(weight) ? 0 : Math.max(0, weight),
      reps: isNaN(reps) ? 0 : Math.max(0, reps),
    };
  }

  function toggleDone() {
    const v = values();

    if (!set.completed) {
      if (needsWeight && v.weight_kg <= 0) {
        Alert.alert(
          "Add the weight",
          "Enter the weight in kg before marking this set done."
        );
        return;
      }

      if (v.reps <= 0) {
        Alert.alert(
          timed ? "Add the time" : "Add the reps",
          timed
            ? "Enter how many seconds you held before marking this set done."
            : "Enter how many reps you did before marking this set done."
        );
        return;
      }
    }

    onChange({ ...v, completed: !set.completed });
  }

  return (
    <View style={[styles.setRow, set.completed && styles.setRowDone]}>
      <Text style={styles.setNum}>{set.set_number}</Text>

      <TextInput
        style={styles.input}
        value={w}
        onChangeText={setW}
        onEndEditing={() => onChange(values())}
        placeholder={needsWeight ? "0" : "BW"}
        placeholderTextColor={colors.muted}
        keyboardType="numeric"
      />

      <Text style={styles.x}>×</Text>

      <TextInput
        style={styles.input}
        value={r}
        onChangeText={setR}
        onEndEditing={() => onChange(values())}
        placeholder="0"
        placeholderTextColor={colors.muted}
        keyboardType="numeric"
      />

      <View style={{ flex: 1, alignItems: "flex-end" }}>
        <Pressable onPress={toggleDone} hitSlop={10}>
          <Ionicons
            name={set.completed ? "checkmark-circle" : "ellipse-outline"}
            size={32}
            color={set.completed ? colors.primary : colors.muted}
          />
        </Pressable>
      </View>
    </View>
  );
}

export default function WorkoutScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();

  // Workout elapsed clock
  const [workoutStartedAt] = useState(() => Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [session, setSession] = useState<Session | null>(null);
  const [sets, setSets] = useState<SetData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Rest timer state
  const [restDuration, setRestDuration] = useState(60);
  const [restRemaining, setRestRemaining] = useState(60);
  const [restRunning, setRestRunning] = useState(false);
  const [showRestTimer, setShowRestTimer] = useState(true);

  // Load workout
  useEffect(() => {
    supabase
      .from("workout_sessions")
      .select(
        "*, plan_days(name), custom_workouts(name), set_logs(*, exercises(id, name, primary_muscle, equipment))"
      )
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          setError(error.message);
        } else if (!data) {
          setError(`No workout found. Looking for id: ${id}`);
        } else {
          const s = data as unknown as Session;
          setSession(s);
          setSets(s.set_logs);
        }

        setLoading(false);
      });
  }, [id]);

  // Live workout elapsed clock
  useEffect(() => {
    if (session?.status === "completed") return;

    const interval = setInterval(() => {
      setElapsedSeconds(
        Math.floor((Date.now() - workoutStartedAt) / 1000)
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [session?.status, workoutStartedAt]);

  // Rest timer countdown
  useEffect(() => {
    if (!restRunning) return;

    const timer = setTimeout(() => {
      if (restRemaining <= 1) {
        setRestRemaining(0);
        setRestRunning(false);
      } else {
        setRestRemaining((prev) => prev - 1);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [restRunning, restRemaining]);

  // Timer controls
  function startRest() {
    if (restRemaining <= 0) {
      setRestRemaining(restDuration);
    }

    setRestRunning(true);
  }

  function pauseRest() {
    setRestRunning(false);
  }

  function resetRest() {
    setRestRunning(false);
    setRestRemaining(restDuration);
  }

  function skipRest() {
    setRestRunning(false);
    setRestRemaining(restDuration);
  }

  function selectRestDuration(seconds: number) {
    setRestRunning(false);
    setRestDuration(seconds);
    setRestRemaining(seconds);
  }

  function formatTime(seconds: number) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }

  function formatDuration(totalSeconds: number) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${String(hours).padStart(2, "0")}:${String(
        minutes
      ).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    return `${String(minutes).padStart(2, "0")}:${String(
      seconds
    ).padStart(2, "0")}`;
  }

  // Group exercises and their sets
  const groups = useMemo(() => {
    const map = new Map<
      string,
      {
        exerciseId: string;
        name: string;
        muscle: MuscleGroup | null;
        equipment: string;
        position: number;
        sets: SetData[];
      }
    >();

    for (const s of sets) {
      const g = map.get(s.exercise_id) ?? {
        exerciseId: s.exercise_id,
        name: s.exercises?.name ?? "Exercise",
        muscle: s.exercises?.primary_muscle ?? null,
        equipment: s.exercises?.equipment ?? "bodyweight",
        position: s.exercise_position,
        sets: [],
      };

      g.sets.push(s);
      map.set(s.exercise_id, g);
    }

    return [...map.values()]
      .map((g) => ({
        ...g,
        sets: [...g.sets].sort((a, b) => a.set_number - b.set_number),
      }))
      .sort((a, b) => a.position - b.position);
  }, [sets]);

  // Update set and automatically start rest after completion
  async function changeSet(setId: string, patch: Patch) {
    const currentSet = sets.find((s) => s.id === setId);

    if (!currentSet || session?.status === "completed") return;

    const updatedSet = { ...currentSet, ...patch };

    setSets((prev) =>
      prev.map((s) => (s.id === setId ? updatedSet : s))
    );

    const { error } = await supabase
      .from("set_logs")
      .update(patch)
      .eq("id", setId);

    if (error) {
      setSets((prev) =>
        prev.map((s) => (s.id === setId ? currentSet : s))
      );

      Alert.alert("Could not save", error.message);
      return;
    }

    if (patch.completed === true && !currentSet.completed) {
      setRestRunning(false);
      setRestRemaining(restDuration);
      setShowRestTimer(true);

      setTimeout(() => {
        setRestRunning(true);
      }, 0);
    }
  }

  // Add set
  async function addSet(group: (typeof groups)[number]) {
    if (session?.status === "completed") return;

    const last = group.sets[group.sets.length - 1];

    const { data, error } = await supabase
      .from("set_logs")
      .insert({
        session_id: id,
        exercise_id: group.exerciseId,
        exercise_position: group.position,
        set_number: last.set_number + 1,
        reps: last.reps,
        weight_kg: last.weight_kg,
      })
      .select("*")
      .single();

    if (error || !data) {
      Alert.alert("Could not add set", error?.message ?? "Unknown error");
      return;
    }

    setSets((prev) => [
      ...prev,
      { ...(data as SetData), exercises: last.exercises },
    ]);
  }

  // Remove last set
  async function removeLastSet(group: (typeof groups)[number]) {
    if (session?.status === "completed" || group.sets.length <= 1) return;

    const last = group.sets[group.sets.length - 1];

    const { error } = await supabase
      .from("set_logs")
      .delete()
      .eq("id", last.id);

    if (error) {
      Alert.alert("Could not remove set", error.message);
      return;
    }

    setSets((prev) => prev.filter((s) => s.id !== last.id));
  }

  // Finish workout
  async function finishNow() {
    setBusy(true);
    setRestRunning(false);

    const completedSets = sets.filter((s) => s.completed).length;
    const totalSets = sets.length;

    const exerciseCount = new Set(
      sets.map((s) => s.exercise_id)
    ).size;

    const durationSeconds = Math.max(
      0,
      Math.floor((Date.now() - workoutStartedAt) / 1000)
    );

    const workoutName =
      session?.custom_workouts?.name ??
      session?.plan_days?.name ??
      "Workout";

    const { error } = await supabase
      .from("workout_sessions")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", id);

    setBusy(false);

    if (error) {
      Alert.alert("Could not finish", error.message);
      return;
    }

    router.replace({
      pathname: "/workout/completed",
      params: {
        workoutName,
        completedSets: String(completedSets),
        totalSets: String(totalSets),
        exerciseCount: String(exerciseCount),
        durationSeconds: String(durationSeconds),
      },
    });
  }

  function finish() {
    const done = sets.filter((s) => s.completed).length;
    const remaining = sets.length - done;

    if (done === 0) {
      Alert.alert("No sets completed", "Finish this workout anyway?", [
        { text: "Keep going", style: "cancel" },
        { text: "Finish", onPress: finishNow },
      ]);
    } else if (remaining > 0) {
      Alert.alert(
        "Some sets aren't done",
        `${remaining} ${remaining === 1 ? "set is" : "sets are"} not ticked off. Finish anyway?`,
        [
          { text: "Keep going", style: "cancel" },
          { text: "Finish", onPress: finishNow },
        ]
      );
    } else {
      finishNow();
    }
  }

  // Cancel workout
  function cancelWorkout() {
    Alert.alert(
      "Cancel workout?",
      "This deletes the workout and everything you logged in it.",
      [
        { text: "Keep it", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const { error } = await supabase
              .from("workout_sessions")
              .delete()
              .eq("id", id);

            if (error) {
              Alert.alert("Could not delete", error.message);
            } else {
              setRestRunning(false);
              router.replace("/");
            }
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (error || !session) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.error, textAlign: "center" }}>
          {error ?? "Workout not found."}
        </Text>

        <Pressable
          style={{ marginTop: 16 }}
          onPress={() => router.replace("/")}
        >
          <Text style={{ color: colors.primary, fontWeight: "bold" }}>
            Back to Home
          </Text>
        </Pressable>
      </View>
    );
  }

  const done = sets.filter((s) => s.completed).length;
  const isDone = session.status === "completed";

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>
          {session.custom_workouts?.name ??
            session.plan_days?.name ??
            "Workout"}
        </Text>

        {!isDone && (
          <View style={styles.durationRow}>
            <Ionicons
              name="time-outline"
              size={17}
              color={colors.primary}
            />
            <Text style={styles.durationText}>
              {formatDuration(elapsedSeconds)}
            </Text>
            <Text style={styles.durationLabel}>ELAPSED TIME</Text>
          </View>
        )}

        <Text style={styles.progress}>
          {isDone ? "Completed ✅  " : ""}
          {done} / {sets.length} sets done
        </Text>

        {/* REST TIMER */}
        {!isDone && (
          <View style={styles.timerCard}>
            <View style={styles.timerHeader}>
              <View>
                <Text style={styles.timerTitle}>REST TIMER</Text>
                <Text style={styles.timerSubtitle}>
                  {restRunning
                    ? "Take your recovery time"
                    : restRemaining === 0
                      ? "Rest complete"
                      : "Ready when you are"}
                </Text>
              </View>

              <Pressable
                onPress={() => setShowRestTimer((prev) => !prev)}
                hitSlop={10}
              >
                <Ionicons
                  name={showRestTimer ? "chevron-up" : "chevron-down"}
                  size={22}
                  color={colors.muted}
                />
              </Pressable>
            </View>

            {showRestTimer && (
              <>
                <Text style={styles.timerValue}>
                  {formatTime(restRemaining)}
                </Text>

                <View style={styles.timerPresets}>
                  {REST_PRESETS.map((seconds) => (
                    <Pressable
                      key={seconds}
                      style={[
                        styles.timerPreset,
                        restDuration === seconds &&
                          styles.timerPresetActive,
                      ]}
                      onPress={() => selectRestDuration(seconds)}
                    >
                      <Text
                        style={[
                          styles.timerPresetText,
                          restDuration === seconds &&
                            styles.timerPresetTextActive,
                        ]}
                      >
                        {seconds}s
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <View style={styles.timerActions}>
                  <Pressable
                    style={styles.timerButton}
                    onPress={restRunning ? pauseRest : startRest}
                  >
                    <Ionicons
                      name={restRunning ? "pause" : "play"}
                      size={18}
                      color="#fff"
                    />
                    <Text style={styles.timerButtonText}>
                      {restRunning ? "Pause" : "Start"}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.timerSecondaryButton}
                    onPress={resetRest}
                  >
                    <Ionicons
                      name="refresh"
                      size={18}
                      color={colors.text}
                    />
                    <Text style={styles.timerSecondaryText}>Reset</Text>
                  </Pressable>

                  <Pressable
                    style={styles.timerSecondaryButton}
                    onPress={skipRest}
                  >
                    <Ionicons
                      name="play-skip-forward"
                      size={18}
                      color={colors.text}
                    />
                    <Text style={styles.timerSecondaryText}>Skip</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        )}

        {/* EXERCISES */}
        {groups.map((g) => {
          const timed = TIMED.includes(g.name);
          const needsWeight = g.equipment !== "bodyweight";

          return (
            <View key={g.exerciseId} style={styles.card}>
              <Text style={styles.exName}>{g.name}</Text>

              {g.muscle && (
                <Text style={styles.exMuscle}>{label(g.muscle)}</Text>
              )}

              <View style={styles.headerRow}>
                <Text style={[styles.headerText, { width: 24 }]}>
                  SET
                </Text>

                <Text
                  style={[
                    styles.headerText,
                    { width: 70, textAlign: "center" },
                  ]}
                >
                  {needsWeight ? "KG" : "+KG"}
                </Text>

                <View style={{ width: 24 }} />

                <Text
                  style={[
                    styles.headerText,
                    { width: 70, textAlign: "center" },
                  ]}
                >
                  {timed ? "SEC" : "REPS"}
                </Text>
              </View>

              {g.sets.map((s) => (
                <SetRow
                  key={s.id}
                  set={s}
                  timed={timed}
                  needsWeight={needsWeight}
                  onChange={(patch) => changeSet(s.id, patch)}
                />
              ))}

              {!isDone && (
                <View style={styles.actions}>
                  <Pressable onPress={() => addSet(g)}>
                    <Text style={styles.link}>+ Add set</Text>
                  </Pressable>

                  {g.sets.length > 1 && (
                    <Pressable onPress={() => removeLastSet(g)}>
                      <Text style={styles.linkMuted}>
                        Remove last set
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          );
        })}

        {!isDone && (
          <>
            <Pressable
              style={[styles.finish, busy && { opacity: 0.6 }]}
              onPress={finish}
              disabled={busy}
            >
              <Text style={styles.finishText}>Finish workout</Text>
            </Pressable>

            <Pressable
              style={{ alignItems: "center", marginTop: 14 }}
              onPress={cancelWorkout}
            >
              <Text style={{ color: colors.error }}>Cancel workout</Text>
            </Pressable>
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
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

    durationRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      marginTop: 8,
      marginBottom: 4,
    },

    durationText: {
      color: colors.primary,
      fontSize: 18,
      fontWeight: "bold",
      fontVariant: ["tabular-nums"],
    },

    durationLabel: {
      color: colors.muted,
      fontSize: 10,
      fontWeight: "bold",
      letterSpacing: 1,
    },

    progress: {
      color: colors.muted,
      marginTop: 4,
      marginBottom: 14,
    },

    card: {
      backgroundColor: colors.card,
      borderRadius: 12,
      borderColor: colors.border,
      borderWidth: 1,
      padding: 14,
      marginBottom: 14,
    },

    exName: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "bold",
    },

    exMuscle: {
      color: colors.muted,
      marginBottom: 10,
      marginTop: 2,
    },

    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 4,
    },

    headerText: {
      color: colors.muted,
      fontSize: 12,
      fontWeight: "bold",
    },

    setRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 8,
      borderTopColor: colors.border,
      borderTopWidth: 1,
    },

    setRowDone: {
      opacity: 0.6,
    },

    setNum: {
      color: colors.muted,
      width: 24,
      fontWeight: "bold",
    },

    input: {
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 8,
      color: colors.text,
      width: 70,
      padding: 8,
      textAlign: "center",
      fontSize: 16,
    },

    x: {
      color: colors.muted,
      width: 24,
      textAlign: "center",
    },

    actions: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 10,
    },

    link: {
      color: colors.primary,
      fontWeight: "bold",
    },

    linkMuted: {
      color: colors.muted,
    },

    finish: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      padding: 15,
      alignItems: "center",
      marginTop: 6,
    },

    finishText: {
      color: "#fff",
      fontSize: 16,
      fontWeight: "bold",
    },

    // Rest timer styles
    timerCard: {
      backgroundColor: colors.card,
      borderRadius: 12,
      borderColor: colors.border,
      borderWidth: 1,
      padding: 16,
      marginBottom: 16,
      alignItems: "center",
    },

    timerHeader: {
      width: "100%",
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },

    timerTitle: {
      color: colors.muted,
      fontSize: 12,
      fontWeight: "bold",
      letterSpacing: 1,
    },

    timerSubtitle: {
      color: colors.muted,
      fontSize: 12,
      marginTop: 3,
    },

    timerValue: {
      color: colors.text,
      fontSize: 42,
      fontWeight: "bold",
      marginVertical: 12,
      fontVariant: ["tabular-nums"],
    },

    timerPresets: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 16,
    },

    timerPreset: {
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 8,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },

    timerPresetActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },

    timerPresetText: {
      color: colors.muted,
      fontWeight: "bold",
    },

    timerPresetTextActive: {
      color: "#fff",
    },

    timerActions: {
      flexDirection: "row",
      gap: 8,
      width: "100%",
    },

    timerButton: {
      flex: 1,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.primary,
      padding: 12,
      borderRadius: 8,
    },

    timerButtonText: {
      color: "#fff",
      fontWeight: "bold",
    },

    timerSecondaryButton: {
      flex: 1,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.background,
      padding: 12,
      borderRadius: 8,
    },

    timerSecondaryText: {
      color: colors.text,
      fontWeight: "bold",
    },
  });