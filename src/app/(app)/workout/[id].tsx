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

type Patch = { reps?: number; weight_kg?: number; completed?: boolean };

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
        Alert.alert("Add the weight", "Enter the weight in kg before marking this set done.");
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
  const [session, setSession] = useState<Session | null>(null);
  const [sets, setSets] = useState<SetData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase
      .from("workout_sessions")
      .select(
  "*, plan_days(name), custom_workouts(name), set_logs(*, exercises(id, name, primary_muscle, equipment))"
)
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else if (!data) setError(`No workout found. Looking for id: ${id}`);
        else {
          const s = data as unknown as Session;
          setSession(s);
          setSets(s.set_logs);
        }
        setLoading(false);
      });
  }, [id]);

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
      .map((g) => ({ ...g, sets: [...g.sets].sort((a, b) => a.set_number - b.set_number) }))
      .sort((a, b) => a.position - b.position);
  }, [sets]);

  async function changeSet(setId: string, patch: Patch) {
    setSets((prev) => prev.map((s) => (s.id === setId ? { ...s, ...patch } : s)));
    const { error } = await supabase.from("set_logs").update(patch).eq("id", setId);
    if (error) Alert.alert("Could not save", error.message);
  }

  async function addSet(group: (typeof groups)[number]) {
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
    setSets((prev) => [...prev, { ...(data as SetData), exercises: last.exercises }]);
  }

  async function removeLastSet(group: (typeof groups)[number]) {
    if (group.sets.length <= 1) return;
    const last = group.sets[group.sets.length - 1];
    const { error } = await supabase.from("set_logs").delete().eq("id", last.id);
    if (error) {
      Alert.alert("Could not remove set", error.message);
      return;
    }
    setSets((prev) => prev.filter((s) => s.id !== last.id));
  }

  async function finishNow() {
    setBusy(true);
    const { error } = await supabase
      .from("workout_sessions")
      .update({ status: "completed", completed_at: new Date().toISOString() })
      .eq("id", id);
    setBusy(false);
    if (error) {
      Alert.alert("Could not finish", error.message);
      return;
    }
    router.replace("/");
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

  function cancelWorkout() {
    Alert.alert("Cancel workout?", "This deletes the workout and everything you logged in it.", [
      { text: "Keep it", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const { error } = await supabase.from("workout_sessions").delete().eq("id", id);
          if (error) Alert.alert("Could not delete", error.message);
          else router.replace("/");
        },
      },
    ]);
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
        <Pressable style={{ marginTop: 16 }} onPress={() => router.replace("/")}>
          <Text style={{ color: colors.primary, fontWeight: "bold" }}>Back to Home</Text>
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
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>
  {session.custom_workouts?.name ?? session.plan_days?.name ?? "Workout"}
</Text>
        <Text style={styles.progress}>
          {isDone ? "Completed ✅  " : ""}
          {done} / {sets.length} sets done
        </Text>

        {groups.map((g) => {
          const timed = TIMED.includes(g.name);
          const needsWeight = g.equipment !== "bodyweight";
          return (
            <View key={g.exerciseId} style={styles.card}>
              <Text style={styles.exName}>{g.name}</Text>
              {g.muscle && <Text style={styles.exMuscle}>{label(g.muscle)}</Text>}

              <View style={styles.headerRow}>
                <Text style={[styles.headerText, { width: 24 }]}>SET</Text>
                <Text style={[styles.headerText, { width: 70, textAlign: "center" }]}>
                  {needsWeight ? "KG" : "+KG"}
                </Text>
                <View style={{ width: 24 }} />
                <Text style={[styles.headerText, { width: 70, textAlign: "center" }]}>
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

              <View style={styles.actions}>
                <Pressable onPress={() => addSet(g)}>
                  <Text style={styles.link}>+ Add set</Text>
                </Pressable>
                {g.sets.length > 1 && (
                  <Pressable onPress={() => removeLastSet(g)}>
                    <Text style={styles.linkMuted}>Remove last set</Text>
                  </Pressable>
                )}
              </View>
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
            <Pressable style={{ alignItems: "center", marginTop: 14 }} onPress={cancelWorkout}>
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
    center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
    title: { color: colors.text, fontSize: 24, fontWeight: "bold" },
    progress: { color: colors.muted, marginTop: 4, marginBottom: 14 },
    card: {
      backgroundColor: colors.card,
      borderRadius: 12,
      borderColor: colors.border,
      borderWidth: 1,
      padding: 14,
      marginBottom: 14,
    },
    exName: { color: colors.text, fontSize: 17, fontWeight: "bold" },
    exMuscle: { color: colors.muted, marginBottom: 10, marginTop: 2 },
    headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
    headerText: { color: colors.muted, fontSize: 12, fontWeight: "bold" },
    setRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 8,
      borderTopColor: colors.border,
      borderTopWidth: 1,
    },
    setRowDone: { opacity: 0.6 },
    setNum: { color: colors.muted, width: 24, fontWeight: "bold" },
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
    x: { color: colors.muted, width: 24, textAlign: "center" },
    actions: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
    link: { color: colors.primary, fontWeight: "bold" },
    linkMuted: { color: colors.muted },
    finish: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      padding: 15,
      alignItems: "center",
      marginTop: 6,
    },
    finishText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  });