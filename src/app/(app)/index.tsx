import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors, useThemedStyles } from "../../constants/theme";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";

type Active = { id: string; plan_days: { name: string } | null } | null;

export default function Home() {
  const styles = useThemedStyles(makeStyles);
  const { session, profile } = useAuth();
  const [active, setActive] = useState<Active>(null);

  useFocusEffect(
    useCallback(() => {
      supabase
        .from("workout_sessions")
        .select("id, plan_days(name)")
        .eq("status", "in_progress")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle()
        .then(({ data }) => setActive(data as unknown as Active));
    }, [])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>FORGE</Text>
      <Text style={styles.text}>Welcome, {profile?.display_name}!</Text>
      <Text style={styles.muted}>{session?.user.email}</Text>

      {active ? (
        <Pressable
          style={styles.activeCard}
          onPress={() => router.push({ pathname: "/workout/[id]", params: { id: active.id } })}
        >
          <Text style={styles.activeLabel}>WORKOUT IN PROGRESS</Text>
          <Text style={styles.activeTitle}>{active.plan_days?.name ?? "Workout"}</Text>
          <Text style={styles.activeCta}>Tap to continue →</Text>
        </Pressable>
      ) : (
        <Text style={[styles.muted, { marginTop: 24 }]}>
          Open the Plans tab to start a workout.
        </Text>
      )}

      <Pressable style={styles.button} onPress={() => supabase.auth.signOut()}>
        <Text style={styles.buttonText}>Log out</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    logo: { color: colors.primary, fontSize: 44, fontWeight: "bold" },
    text: { color: colors.text, marginTop: 12, fontSize: 18 },
    muted: { color: colors.muted, marginTop: 4 },
    activeCard: {
      marginTop: 28,
      alignSelf: "stretch",
      backgroundColor: colors.card,
      borderColor: colors.primary,
      borderWidth: 1,
      borderRadius: 12,
      padding: 16,
    },
    activeLabel: { color: colors.primary, fontWeight: "bold", fontSize: 12 },
    activeTitle: { color: colors.text, fontSize: 20, fontWeight: "bold", marginTop: 6 },
    activeCta: { color: colors.muted, marginTop: 6 },
    button: {
      marginTop: 32,
      borderColor: colors.primary,
      borderWidth: 1,
      borderRadius: 10,
      paddingVertical: 12,
      paddingHorizontal: 28,
    },
    buttonText: { color: colors.primary, fontWeight: "bold" },
  });