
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
const DEFAULT_REST = 60;

type SetData = {
  id: string;
  session_id: string;
  exercise_id: string;
  exercise_position: number;
  set_number: number;
  reps: number;
  weight_kg: number;
  weight_manually_set: boolean;
  completed: boolean;
  exercises: {
    id: string;
    name: string;
    primary_muscle: MuscleGroup;
    secondary_muscles: MuscleGroup[] | null;
    equipment: string;
  } | null;
};

type Session = {
  id: string;
  status: "in_progress" | "completed";
  started_at: string;
  completed_at: string | null;
  rest_status: "idle" | "running" | "paused";
  rest_ends_at: string | null;
  rest_remaining_seconds: number;
  rest_duration_seconds: number;
  rest_exercise_name: string | null;
  plan_days: { name: string } | null;
  custom_workouts: { name: string } | null;
  set_logs: SetData[];
};

type RestSetting = {
  exercise_id: string;
  exercise_position: number;
  rest_seconds: number;
};

type Patch = {
  reps?: number;
  completed?: boolean;
};

function SetRow({
  set,
  timed,
  needsWeight,
  onChange,
  onWeightChange,
}: {
  set: SetData;
  timed: boolean;
  needsWeight: boolean;
  onChange: (patch: Patch) => void;
  onWeightChange: (weight: number) => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const [w, setW] = useState(String(set.weight_kg ?? 0));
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

    if (!set.completed && v.reps <= 0) {
      Alert.alert(
        timed ? "Add the time" : "Add the reps",
        timed
          ? "Enter how many seconds you held before marking this set done."
          : "Enter how many reps you did before marking this set done."
      );
      return;
    }

    // Do not include weight here. Completing a set must not mark
    // its weight as manually customized.
    onChange({
      reps: v.reps,
      completed: !set.completed,
    });
  }

  return (
    <View style={[styles.setRow, set.completed && styles.setRowDone]}>
      <Text style={styles.setNum}>{set.set_number}</Text>

      <TextInput
        style={styles.input}
        value={w}
        onChangeText={setW}
        onEndEditing={() => onWeightChange(values().weight_kg)}
        placeholder={needsWeight ? "0" : "BW"}
        placeholderTextColor={colors.muted}
        keyboardType="decimal-pad"
      />

      <Text style={styles.x}>×</Text>

      <TextInput
        style={styles.input}
        value={r}
        onChangeText={setR}
        onEndEditing={() => onChange({ reps: values().reps })}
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

function getRestEndTimestamp(duration: number): number {
  return Date.now() + duration * 1000;
}

export default function WorkoutScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();

  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [session, setSession] = useState<Session | null>(null);
  const [sets, setSets] = useState<SetData[]>([]);
  const [restSettings, setRestSettings] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Rest timer state is restored from workout_sessions.
  const [restDuration, setRestDuration] = useState(DEFAULT_REST);
  const [restRemaining, setRestRemaining] = useState(DEFAULT_REST);
  const [restRunning, setRestRunning] = useState(false);
  const [restEndAt, setRestEndAt] = useState<number | null>(null);
  const [restExerciseName, setRestExerciseName] = useState("");
  const [showRestTimer, setShowRestTimer] = useState(true);

  // Load session, sets and individual rest settings.
  useEffect(() => {
    let cancelled = false;

    async function loadWorkout() {
      const { data, error } = await supabase
        .from("workout_sessions")
        .select(
          "*, plan_days(name), custom_workouts(name), set_logs(*, exercises(id, name, primary_muscle, secondary_muscles, equipment))"
        )
        .eq("id", id)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      if (!data) {
        setError(`No workout found. Looking for id: ${id}`);
        setLoading(false);
        return;
      }

      const s = data as unknown as Session;

      const { data: settings, error: settingsError } = await supabase
        .from("workout_session_exercises")
        .select("exercise_id, exercise_position, rest_seconds")
        .eq("session_id", id);

      if (cancelled) return;

      if (settingsError) {
        setError(settingsError.message);
        setLoading(false);
        return;
      }

      const settingMap: Record<number, number> = {};

      (settings as RestSetting[] | null)?.forEach((setting) => {
        settingMap[setting.exercise_position] = setting.rest_seconds;
      });

      // Older sessions without settings get the default.
      s.set_logs.forEach((set) => {
        if (settingMap[set.exercise_position] === undefined) {
          settingMap[set.exercise_position] = DEFAULT_REST;
        }

        // Database default is false. This fallback also protects
        // against older or incomplete records.
        if (set.weight_manually_set === undefined) {
          set.weight_manually_set = false;
        }

        if (set.weight_kg === null || set.weight_kg === undefined) {
          set.weight_kg = 0;
        }
      });

      setSession(s);
      setSets(s.set_logs);
      setRestSettings(settingMap);

      // Restore the saved rest timer.
      const savedDuration = s.rest_duration_seconds ?? DEFAULT_REST;
      const savedRemaining = s.rest_remaining_seconds ?? 0;

      setRestDuration(savedDuration);
      setRestExerciseName(s.rest_exercise_name ?? "");

      if (s.rest_status === "running" && s.rest_ends_at) {
        const endAt = new Date(s.rest_ends_at).getTime();
        const remaining = Math.max(
          0,
          Math.ceil((endAt - Date.now()) / 1000)
        );

        if (remaining > 0) {
          setRestRemaining(remaining);
          setRestEndAt(endAt);
          setRestRunning(true);
        } else {
          // Option B: an expired timer is automatically dismissed.
          const { error: timerError } = await supabase
            .from("workout_sessions")
            .update({
              rest_status: "idle",
              rest_ends_at: null,
              rest_remaining_seconds: 0,
            })
            .eq("id", id);

          if (timerError) {
            setError(timerError.message);
            setLoading(false);
            return;
          }

          setRestRemaining(0);
          setRestEndAt(null);
          setRestRunning(false);
        }
      } else if (s.rest_status === "paused") {
        setRestRemaining(savedRemaining);
        setRestRunning(false);
        setRestEndAt(null);
      } else {
        setRestRemaining(savedRemaining > 0 ? savedRemaining : savedDuration);
        setRestRunning(false);
        setRestEndAt(null);
      }

      setLoading(false);
    }

    loadWorkout();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Workout elapsed clock — measured from the original session start.
  useEffect(() => {
    if (session?.status !== "in_progress") return;

    const updateElapsed = () => {
      const startedAt = new Date(session.started_at).getTime();
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
      );
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);

    return () => clearInterval(interval);
  }, [session]);

  // Rest timer uses an absolute end timestamp.
  useEffect(() => {
    if (!restRunning || !restEndAt) return;

    let expired = false;

    const updateTimer = async () => {
      const remaining = Math.max(
        0,
        Math.ceil((restEndAt - Date.now()) / 1000)
      );

      setRestRemaining(remaining);

      if (remaining <= 0 && !expired) {
        expired = true;
        setRestRunning(false);
        setRestEndAt(null);

        const { error: timerError } = await supabase
          .from("workout_sessions")
          .update({
            rest_status: "idle",
            rest_ends_at: null,
            rest_remaining_seconds: 0,
          })
          .eq("id", id);

        if (timerError) {
          Alert.alert("Could not update rest timer", timerError.message);
        }
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [restRunning, restEndAt, id]);

  async function startRest() {
    if (session?.status === "completed") return;

    const duration = restRemaining > 0 ? restRemaining : restDuration;
    const endAt = Date.now() + duration * 1000;

    const { error: timerError } = await supabase
      .from("workout_sessions")
      .update({
        rest_status: "running",
        rest_ends_at: new Date(endAt).toISOString(),
        rest_remaining_seconds: duration,
        rest_duration_seconds: restDuration,
        rest_exercise_name: restExerciseName || null,
      })
      .eq("id", id);

    if (timerError) {
      Alert.alert("Could not start rest timer", timerError.message);
      return;
    }

    setRestRemaining(duration);
    setRestEndAt(endAt);
    setRestRunning(true);
  }

  async function pauseRest() {
    if (session?.status === "completed") return;

    const remaining = restEndAt
      ? Math.max(0, Math.ceil((restEndAt - Date.now()) / 1000))
      : restRemaining;

    const { error: timerError } = await supabase
      .from("workout_sessions")
      .update({
        rest_status: "paused",
        rest_ends_at: null,
        rest_remaining_seconds: remaining,
      })
      .eq("id", id);

    if (timerError) {
      Alert.alert("Could not pause rest timer", timerError.message);
      return;
    }

    setRestRunning(false);
    setRestEndAt(null);
    setRestRemaining(remaining);
  }

  async function resetRest() {
    if (session?.status === "completed") return;

    const { error: timerError } = await supabase
      .from("workout_sessions")
      .update({
        rest_status: "paused",
        rest_ends_at: null,
        rest_remaining_seconds: restDuration,
        rest_duration_seconds: restDuration,
      })
      .eq("id", id);

    if (timerError) {
      Alert.alert("Could not reset rest timer", timerError.message);
      return;
    }

    setRestRunning(false);
    setRestEndAt(null);
    setRestRemaining(restDuration);
  }

  async function skipRest() {
    if (session?.status === "completed") return;

    const { error: timerError } = await supabase
      .from("workout_sessions")
      .update({
        rest_status: "idle",
        rest_ends_at: null,
        rest_remaining_seconds: 0,
      })
      .eq("id", id);

    if (timerError) {
      Alert.alert("Could not skip rest timer", timerError.message);
      return;
    }

    setRestRunning(false);
    setRestEndAt(null);
    setRestRemaining(0);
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

  // Group by exercise position, not exercise ID.
  // This supports the same exercise appearing more than once.
  const groups = useMemo(() => {
    const map = new Map<
      number,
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
      const g = map.get(s.exercise_position) ?? {
        exerciseId: s.exercise_id,
        name: s.exercises?.name ?? "Exercise",
        muscle: s.exercises?.primary_muscle ?? null,
        equipment: s.exercises?.equipment ?? "bodyweight",
        position: s.exercise_position,
        sets: [],
      };

      g.sets.push(s);
      map.set(s.exercise_position, g);
    }

    return [...map.values()]
      .map((g) => ({
        ...g,
        sets: [...g.sets].sort((a, b) => a.set_number - b.set_number),
      }))
      .sort((a, b) => a.position - b.position);
  }, [sets]);

  // Save a rest setting for one exercise.
  async function updateExerciseRest(
    group: (typeof groups)[number],
    seconds: number
  ) {
    if (session?.status === "completed") return;

    const previous = restSettings[group.position] ?? DEFAULT_REST;

    setRestSettings((prev) => ({
      ...prev,
      [group.position]: seconds,
    }));

    const { error } = await supabase
      .from("workout_session_exercises")
      .upsert(
        {
          session_id: id,
          exercise_id: group.exerciseId,
          exercise_position: group.position,
          rest_seconds: seconds,
        },
        {
          onConflict: "session_id,exercise_position",
        }
      );

    if (error) {
      setRestSettings((prev) => ({
        ...prev,
        [group.position]: previous,
      }));

      Alert.alert("Could not save rest duration", error.message);
    }
  }

  // Save reps and completion without changing manual weight status.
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
      const duration =
        restSettings[currentSet.exercise_position] ?? DEFAULT_REST;

      const exerciseName = currentSet.exercises?.name ?? "Exercise";
      const endAt = getRestEndTimestamp(duration);

      const { error: timerError } = await supabase
        .from("workout_sessions")
        .update({
          rest_status: "running",
          rest_ends_at: new Date(endAt).toISOString(),
          rest_remaining_seconds: duration,
          rest_duration_seconds: duration,
          rest_exercise_name: exerciseName,
        })
        .eq("id", id);

      if (timerError) {
        Alert.alert(
          "Set saved, but rest timer could not be started",
          timerError.message
        );
        return;
      }

      setRestRunning(true);
      setRestDuration(duration);
      setRestRemaining(duration);
      setRestEndAt(endAt);
      setRestExerciseName(exerciseName);
      setShowRestTimer(true);
    }
  }

  // Change a set's weight and propagate it to subsequent automatic sets.
  async function changeSetWeight(setId: string, weight: number) {
    const currentSet = sets.find((s) => s.id === setId);

    if (!currentSet || session?.status === "completed") return;

    const newWeight = Number.isFinite(weight) ? Math.max(0, weight) : 0;

    // No need to update or customize a weight that has not changed.
    if (newWeight === currentSet.weight_kg) return;

    // Save the manually edited set first.
    const { error } = await supabase
      .from("set_logs")
      .update({
        weight_kg: newWeight,
        weight_manually_set: true,
      })
      .eq("id", setId);

    if (error) {
      Alert.alert("Could not save weight", error.message);
      return;
    }

    setSets((prev) =>
      prev.map((s) =>
        s.id === setId
          ? {
              ...s,
              weight_kg: newWeight,
              weight_manually_set: true,
            }
          : s
      )
    );

    // Find later sets in this exercise that are still automatic.
    const downstreamSets = sets.filter(
      (s) =>
        s.exercise_position === currentSet.exercise_position &&
        s.set_number > currentSet.set_number &&
        !s.weight_manually_set
    );

    if (downstreamSets.length === 0) return;

    // Persist the inherited weight to Supabase.
    const results = await Promise.all(
      downstreamSets.map(async (set) => {
        const result = await supabase
          .from("set_logs")
          .update({ weight_kg: newWeight })
          .eq("id", set.id);

        return {
          id: set.id,
          error: result.error,
        };
      })
    );

    const successfulIds = results
      .filter((result) => !result.error)
      .map((result) => result.id);

    // Only update local state for successfully saved rows.
    setSets((prev) =>
      prev.map((s) =>
        successfulIds.includes(s.id)
          ? { ...s, weight_kg: newWeight }
          : s
      )
    );

    const failedUpdates = results.filter((result) => result.error);

    if (failedUpdates.length > 0) {
      Alert.alert(
        "Some weights could not be updated",
        `${failedUpdates.length} subsequent set(s) could not be saved. Please check your connection and try again.`
      );
    }
  }

  // Add set.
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
        weight_manually_set: false,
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

  // Remove last set.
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

  // Finish workout.
  async function finishNow() {
    if (!session) return;

    setBusy(true);
    setRestRunning(false);

    const completedSets = sets.filter((s) => s.completed).length;
    const totalSets = sets.length;

    const exerciseCount = new Set(
      sets.map((s) => s.exercise_position)
    ).size;

    const durationSeconds = Math.max(
      0,
      Math.floor(
        (Date.now() - new Date(session.started_at).getTime()) / 1000
      )
    );

    const workoutName =
      session?.custom_workouts?.name ??
      session?.plan_days?.name ??
      "Workout";

    const { data, error } = await supabase.rpc(
      "complete_workout_and_award_xp",
      { p_session_id: id }
    );

    setBusy(false);

    if (error) {
      Alert.alert("Could not finish", error.message);
      return;
    }

    const reward = Array.isArray(data) ? data[0] : data;

    if (!reward) {
      Alert.alert("Could not finish", "The workout reward response was empty.");
      return;
    }

    router.replace({
      pathname: "/workout/completed",
      params: {
        sessionId: id,
        workoutName,
        completedSets: String(completedSets),
        totalSets: String(totalSets),
        exerciseCount: String(exerciseCount),
        durationSeconds: String(durationSeconds),
        playerXpAwarded: String(reward.xp_awarded ?? 0),
        playerTotalXp: String(reward.total_xp ?? 0),
        playerLevel: String(reward.level ?? 1),
        previousPlayerLevel: String(reward.previous_level ?? 1),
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

  // Cancel workout.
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
  const isDone = session?.status === "completed";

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
                  {restExerciseName
                    ? `After ${restExerciseName}`
                    : "Exercise recovery"}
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

                <Text style={styles.timerSubtitle}>
                  {restRunning
                    ? "Take your recovery time"
                    : restRemaining === 0
                      ? "Rest complete"
                      : `Configured rest: ${restDuration} seconds`}
                </Text>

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
          const selectedRest =
            restSettings[g.position] ?? DEFAULT_REST;

          return (
            <View key={g.position} style={styles.card}>
              <Text style={styles.exName}>{g.name}</Text>

              {g.muscle && (
                <Text style={styles.exMuscle}>{label(g.muscle)}</Text>
              )}

              {/* Individual rest setting */}
              {!isDone && (
                <View style={styles.exerciseRest}>
                  <View style={styles.exerciseRestHeader}>
                    <Ionicons
                      name="timer-outline"
                      size={17}
                      color={colors.primary}
                    />
                    <Text style={styles.exerciseRestLabel}>
                      REST BETWEEN SETS
                    </Text>
                  </View>

                  <View style={styles.restPresets}>
                    {REST_PRESETS.map((seconds) => (
                      <Pressable
                        key={seconds}
                        style={[
                          styles.restPreset,
                          selectedRest === seconds &&
                            styles.restPresetActive,
                        ]}
                        onPress={() => updateExerciseRest(g, seconds)}
                      >
                        <Text
                          style={[
                            styles.restPresetText,
                            selectedRest === seconds &&
                              styles.restPresetTextActive,
                          ]}
                        >
                          {seconds}s
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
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
  key={`${s.id}-${s.weight_kg}`}
                  set={s}
                  timed={timed}
                  needsWeight={needsWeight}
                  onChange={(patch) => changeSet(s.id, patch)}
                  onWeightChange={(weight) =>
                    changeSetWeight(s.id, weight)
                  }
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

    exerciseRest: {
      marginTop: 12,
      marginBottom: 14,
      padding: 10,
      backgroundColor: colors.background,
      borderRadius: 9,
    },

    exerciseRestHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      marginBottom: 9,
    },

    exerciseRestLabel: {
      color: colors.muted,
      fontSize: 11,
      fontWeight: "bold",
      letterSpacing: 0.7,
    },

    restPresets: {
      flexDirection: "row",
      gap: 8,
    },

    restPreset: {
      flex: 1,
      alignItems: "center",
      paddingVertical: 9,
      borderRadius: 7,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },

    restPresetActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },

    restPresetText: {
      color: colors.muted,
      fontSize: 13,
      fontWeight: "bold",
    },

    restPresetTextActive: {
      color: "#fff",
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

    timerActions: {
      flexDirection: "row",
      gap: 8,
      width: "100%",
      marginTop: 14,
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
