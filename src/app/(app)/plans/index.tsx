import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { Colors, useTheme, useThemedStyles } from "../../../constants/theme";
import { label } from "../../../constants/muscles";
import { useAuth } from "../../../lib/auth";
import { supabase } from "../../../lib/supabase";

type PlanSummary = {
  id: string;
  name: string;
  description: string;
  experience_level: string;
  location: "gym" | "home";
  plan_days: { id: string }[];
};

export default function PlanList() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { profile } = useAuth();
  const [plans, setPlans] = useState<PlanSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("workout_plans")
      .select("id, name, description, experience_level, location, plan_days(id)")
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setPlans((data ?? []) as unknown as PlanSummary[]);
        setLoading(false);
      });
  }, []);

  const sorted = useMemo(() => {
    const isRecommended = (p: PlanSummary) =>
      p.experience_level === profile?.experience_level &&
      !!profile?.training_locations?.includes(p.location);
    return [...plans]
      .map((p) => ({ ...p, recommended: isRecommended(p) }))
      .sort((a, b) => Number(b.recommended) - Number(a.recommended) || a.name.localeCompare(b.name));
  }, [plans, profile]);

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
        <Text style={{ color: colors.error }}>Could not load plans: {error}</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={sorted}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: 16 }}
      renderItem={({ item }) => (
        <Pressable
          style={[styles.card, item.recommended && styles.cardRecommended]}
          onPress={() => router.push({ pathname: "/plans/[id]", params: { id: item.id } })}
        >
          {item.recommended && <Text style={styles.badge}>RECOMMENDED FOR YOU</Text>}
          <Text style={styles.title}>{item.name}</Text>
          <Text style={styles.sub}>
            {label(item.location)} • {label(item.experience_level)} • {item.plan_days.length} days/week
          </Text>
          <Text style={styles.desc}>{item.description}</Text>
        </Pressable>
      )}
    />
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
    card: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderColor: colors.border,
      borderWidth: 1,
    },
    cardRecommended: { borderColor: colors.primary },
    badge: { color: colors.primary, fontWeight: "bold", fontSize: 12, marginBottom: 6 },
    title: { color: colors.text, fontSize: 18, fontWeight: "bold" },
    sub: { color: colors.muted, marginTop: 4 },
    desc: { color: colors.text, marginTop: 8, lineHeight: 20 },
  });