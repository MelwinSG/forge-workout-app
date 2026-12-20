import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Colors, useTheme, useThemedStyles } from "../../../constants/theme";
import { label, MUSCLES } from "../../../constants/muscles";
import { supabase } from "../../../lib/supabase";
import { Exercise, MuscleGroup } from "../../../types";

type LocationFilter = "all" | "gym" | "home";

function Chip({ text, active, onPress }: { text: string; active: boolean; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && { color: "#fff" }]}>{text}</Text>
    </Pressable>
  );
}

export default function ExerciseList() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [muscle, setMuscle] = useState<MuscleGroup | "all">("all");
  const [location, setLocation] = useState<LocationFilter>("all");

  useEffect(() => {
    supabase
      .from("exercises")
      .select("*")
      .order("name")
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setExercises((data ?? []) as Exercise[]);
        setLoading(false);
      });
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter((e) => {
      if (q && !e.name.toLowerCase().includes(q)) return false;
      if (muscle !== "all" && e.primary_muscle !== muscle) return false;
      if (location !== "all" && e.location !== "both" && e.location !== location) return false;
      return true;
    });
  }, [exercises, search, muscle, location]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.error }}>Could not load exercises: {error}</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <TextInput
        style={styles.search}
        placeholder="Search exercises..."
        placeholderTextColor={colors.muted}
        value={search}
        onChangeText={setSearch}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
        <Chip text="All muscles" active={muscle === "all"} onPress={() => setMuscle("all")} />
        {MUSCLES.map((m) => (
          <Chip key={m} text={label(m)} active={muscle === m} onPress={() => setMuscle(m)} />
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
        <Chip text="Any place" active={location === "all"} onPress={() => setLocation("all")} />
        <Chip text="Gym" active={location === "gym"} onPress={() => setLocation("gym")} />
        <Chip text="Home" active={location === "home"} onPress={() => setLocation("home")} />
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingTop: 8 }}
        ListEmptyComponent={<Text style={styles.empty}>No exercises match your filters.</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => router.push({ pathname: "/exercises/[id]", params: { id: item.id } })}
          >
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={styles.cardSub}>
              {label(item.primary_muscle)} • {label(item.equipment)} • {label(item.difficulty)}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
    search: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 10,
      color: colors.text,
      padding: 12,
      marginHorizontal: 16,
      marginTop: 8,
      marginBottom: 10,
      fontSize: 16,
    },
    chipRow: { flexGrow: 0, paddingHorizontal: 12, marginBottom: 8 },
    chip: {
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 20,
      paddingVertical: 7,
      paddingHorizontal: 14,
      marginHorizontal: 4,
      backgroundColor: colors.card,
    },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { color: colors.muted, fontWeight: "600" },
    card: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 10,
      borderColor: colors.border,
      borderWidth: 1,
    },
    cardTitle: { color: colors.text, fontSize: 17, fontWeight: "bold" },
    cardSub: { color: colors.muted, marginTop: 4 },
    empty: { color: colors.muted, textAlign: "center", marginTop: 40 },
  });