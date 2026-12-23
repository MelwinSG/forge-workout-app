import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  Colors,
  useTheme,
  useThemedStyles,
} from "../../constants/theme";

import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";

type WorkoutRow = {
  id: string;
  started_at: string;
  completed_at: string | null;
  status: "in_progress" | "completed";
  plan_days: { name: string } | null;
};

const WEEKDAYS = [
  "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun",
];

function getWeekStart() {
  const date = new Date();

  date.setHours(0, 0, 0, 0);

  const day = date.getDay();

  date.setDate(
    date.getDate() - (day === 0 ? 6 : day - 1)
  );

  return date;
}

export default function Home() {
  const [profileMenuVisible, setProfileMenuVisible] = useState(false);

  const { colors, isDark, toggleTheme } = useTheme();

  const styles = useThemedStyles(makeStyles);

  const { session, profile } = useAuth();

  const [active, setActive] = useState<WorkoutRow | null>(null);

  const [weekWorkouts, setWeekWorkouts] = useState<WorkoutRow[]>([]);

  const [loading, setLoading] = useState(true);

  const [loadError, setLoadError] = useState<string | null>(null);

  const weekStart = useMemo(() => getWeekStart(), []);

  const weekStartIso = weekStart.toISOString();

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      async function loadDashboard() {
        if (!session?.user.id) {
          setLoading(false);
          return;
        }

        setLoading(true);
        setLoadError(null);

        const [activeResult, weekResult] = await Promise.all([
          supabase
            .from("workout_sessions")
            .select("id, started_at, completed_at, status, plan_days(name)")
            .eq("user_id", session.user.id)
            .eq("status", "in_progress")
            .order("started_at", { ascending: false })
            .limit(1)
            .maybeSingle(),

          supabase
            .from("workout_sessions")
            .select("id, started_at, completed_at, status, plan_days(name)")
            .eq("user_id", session.user.id)
            .gte("started_at", weekStartIso)
            .eq("status", "completed")
            .order("started_at", { ascending: false }),
        ]);

        if (!mounted) return;

        if (activeResult.error || weekResult.error) {
          setLoadError(
            activeResult.error?.message ??
            weekResult.error?.message ??
            "Could not load dashboard."
          );
        } else {
          setActive(
            activeResult.data as unknown as WorkoutRow | null
          );

          setWeekWorkouts(
            (weekResult.data ?? []) as unknown as WorkoutRow[]
          );
        }

        setLoading(false);
      }

      loadDashboard();

      return () => {
        mounted = false;
      };
    }, [session, weekStartIso])
  );

  const dailyCounts = useMemo(() => {
    const counts = Array(7).fill(0) as number[];

    for (const workout of weekWorkouts) {
      const date = new Date(workout.started_at);

      const day = (date.getDay() + 6) % 7;

      counts[day] += 1;
    }

    return counts;
  }, [weekWorkouts]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();

    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";

    return "Good evening";
  }, []);

  const firstName =
    profile?.display_name?.trim().split(/\s+/)[0] || "there";

  const totalThisWeek = weekWorkouts.length;

  const activeMinutes = weekWorkouts.reduce((total, workout) => {
    if (!workout.completed_at) return total;

    const duration =
      new Date(workout.completed_at).getTime() -
      new Date(workout.started_at).getTime();

    return total + (duration > 0 ? duration : 0);
  }, 0);

  const totalHours = Math.floor(activeMinutes / 3600000);

  const totalMinutes = Math.floor(
    (activeMinutes % 3600000) / 60000
  );

  const durationLabel =
    totalHours > 0
      ? `${totalHours}h ${totalMinutes}m`
      : `${totalMinutes}m`;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* HEADER */}

      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>FORGE</Text>

          <Text style={styles.greeting}>
            {greeting}, {firstName}
          </Text>

          <Text style={styles.subtitle}>
            Build strength. Keep showing up.
          </Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={toggleTheme}
            style={styles.themeButton}
          >
            <Ionicons
              name={isDark ? "sunny-outline" : "moon-outline"}
              size={21}
              color={colors.primary}
            />
          </Pressable>

          <Pressable
            style={styles.avatar}
            onPress={() => setProfileMenuVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Open profile menu"
          >
  <Text style={styles.avatarText}>
    {firstName.charAt(0).toUpperCase()}
  </Text>
</Pressable>
        </View>
      </View>

      {/* PROFILE MENU */}

<Modal
  visible={profileMenuVisible}
  transparent
  animationType="fade"
  onRequestClose={() => setProfileMenuVisible(false)}
>
  <Pressable
    style={styles.modalOverlay}
    onPress={() => setProfileMenuVisible(false)}
  >
    <Pressable
      style={styles.profileMenu}
      onPress={(event) => event.stopPropagation()}
    >
      <View style={styles.profileInfo}>
        <View style={styles.profileAvatar}>
          <Text style={styles.profileAvatarText}>
            {firstName.charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.profileName}>
            {profile?.display_name ?? "FORGE User"}
          </Text>

          <Text style={styles.profileEmail}>
            {session?.user.email ?? ""}
          </Text>
        </View>
      </View>

      <View style={styles.menuDivider} />

      <Pressable
        style={styles.logoutButton}
        accessibilityRole="button"
        onPress={() => {
          setProfileMenuVisible(false);

          Alert.alert(
            "Logout",
            "Are you sure you want to logout?",
            [
              {
                text: "Cancel",
                style: "cancel",
              },
              {
                text: "Logout",
                style: "destructive",
                onPress: async () => {
                  const { error } =
                    await supabase.auth.signOut();

                  if (error) {
                    Alert.alert(
                      "Logout failed",
                      error.message
                    );
                  }
                },
              },
            ]
          );
        }}
      >
        <Ionicons
          name="log-out-outline"
          size={20}
          color={colors.error}
        />

        <Text style={styles.logoutText}>
          Logout
        </Text>
      </Pressable>
    </Pressable>
  </Pressable>
</Modal>

      {/* ERROR */}

      {loadError ? (
        <View style={styles.errorCard}>
          <Ionicons
            name="alert-circle-outline"
            size={20}
            color={colors.error}
          />

          <Text style={styles.errorText}>
            {loadError}
          </Text>
        </View>
      ) : null}

      {/* NEXT WORKOUT */}

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>
          Your next move
        </Text>

        <Text style={styles.sectionHint}>
          TODAY
        </Text>
      </View>

      {loading ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator color={colors.primary} />

          <Text style={styles.mutedText}>
            Loading your training...
          </Text>
        </View>
      ) : active ? (
        <Pressable
          style={styles.activeCard}
          onPress={() =>
            router.push({
              pathname: "/workout/[id]",
              params: { id: active.id },
            })
          }
        >
          <View style={styles.activeTop}>
            <View style={styles.activeIcon}>
              <Ionicons
                name="barbell-outline"
                size={22}
                color={colors.primary}
              />
            </View>

            <Text style={styles.activeBadge}>
              IN PROGRESS
            </Text>
          </View>

          <Text style={styles.activeTitle}>
            {active.plan_days?.name ?? "Your workout"}
          </Text>

          <Text style={styles.activeDescription}>
            Pick up where you left off.
          </Text>

          <View style={styles.activeFooter}>
            <Text style={styles.activeCta}>
              Continue workout
            </Text>

            <Ionicons
              name="arrow-forward"
              size={18}
              color={colors.onPrimary}
            />
          </View>
        </Pressable>
      ) : (
        <View style={styles.emptyWorkoutCard}>
          <View style={styles.emptyIcon}>
            <Ionicons
              name="fitness-outline"
              size={25}
              color={colors.primary}
            />
          </View>

          <View style={styles.emptyCopy}>
            <Text style={styles.emptyTitle}>
              Ready when you are
            </Text>

            <Text style={styles.mutedText}>
              Choose a plan and make today count.
            </Text>
          </View>

          <Pressable
            style={styles.smallButton}
            onPress={() => router.push("/plans")}
          >
            <Text style={styles.smallButtonText}>
              Explore plans
            </Text>
          </Pressable>
        </View>
      )}

      {/* WEEKLY ACTIVITY */}

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>
          This week
        </Text>

        <Text style={styles.sectionHint}>
          MON – SUN
        </Text>
      </View>

      <View style={styles.activityCard}>
        <View style={styles.statsRow}>
          <View>
            <Text style={styles.statValue}>
              {totalThisWeek}
            </Text>

            <Text style={styles.statLabel}>
              Workouts completed
            </Text>
          </View>

          <View style={styles.statDivider} />

          <View>
            <Text style={styles.statValue}>
              {durationLabel}
            </Text>

            <Text style={styles.statLabel}>
              Training time
            </Text>
          </View>
        </View>

        <View style={styles.chart}>
          {WEEKDAYS.map((day, index) => {
            const count = dailyCounts[index];

            return (
              <View key={day} style={styles.dayColumn}>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height:
                          count > 0
                            ? Math.min(52, 18 + count * 12)
                            : 5,
                      },
                      count > 0 && styles.barActive,
                    ]}
                  />
                </View>

                <Text
                  style={[
                    styles.dayLabel,
                    count > 0 && styles.dayLabelActive,
                  ]}
                >
                  {day}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* QUICK ACTIONS */}

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>
          Explore FORGE
        </Text>
      </View>

      <View style={styles.quickActions}>
        <Pressable
          style={styles.actionCard}
          onPress={() => router.push("/plans")}
        >
          <View style={styles.actionIcon}>
            <Ionicons
              name="calendar-outline"
              size={21}
              color={colors.primary}
            />
          </View>

          <Text style={styles.actionTitle}>
            Workout plans
          </Text>

          <Text style={styles.actionSubtitle}>
            Find your routine
          </Text>

          <Ionicons
            name="arrow-forward"
            size={16}
            color={colors.muted}
            style={styles.actionArrow}
          />
        </Pressable>

        <Pressable
          style={styles.actionCard}
          onPress={() => router.push("/exercises")}
        >
          <View style={styles.actionIcon}>
            <Ionicons
              name="body-outline"
              size={21}
              color={colors.primary}
            />
          </View>

          <Text style={styles.actionTitle}>
            Exercises
          </Text>

          <Text style={styles.actionSubtitle}>
            Explore movements
          </Text>

          <Ionicons
            name="arrow-forward"
            size={16}
            color={colors.muted}
            style={styles.actionArrow}
          />
        </Pressable>
      </View>

      <Text style={styles.footerNote}>
        Consistency is built one session at a time.
      </Text>
    </ScrollView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },

    content: {
      padding: 20,
      paddingTop: 18,
      paddingBottom: 32,
    },

    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 28,
    },

    headerCopy: {
      flex: 1,
    },

    headerActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },

    themeButton: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },

    eyebrow: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: "900",
      letterSpacing: 3,
    },

    greeting: {
      color: colors.text,
      fontSize: 25,
      fontWeight: "800",
      marginTop: 8,
    },

    subtitle: {
      color: colors.muted,
      fontSize: 14,
      marginTop: 5,
    },

    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.soft,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },

    avatarText: {
      color: colors.primary,
      fontSize: 18,
      fontWeight: "800",
    },

    modalOverlay: {
      flex: 1,
      alignItems: "flex-end",
      paddingTop: 72,
      paddingRight: 20,
      paddingLeft: 20,
      backgroundColor: "rgba(0, 0, 0, 0.35)",
    },

    profileMenu: {
      width: 270,
      maxWidth: "100%",
      padding: 16,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 0.16,
      shadowRadius: 12,
      elevation: 8,
    },

    profileInfo: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingBottom: 14,
    },

    profileAvatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.soft,
      alignItems: "center",
      justifyContent: "center",
    },

    profileAvatarText: {
      color: colors.primary,
      fontSize: 18,
      fontWeight: "800",
    },

    profileName: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
    },

    profileEmail: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 3,
    },

    menuDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginBottom: 8,
    },

    logoutButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 12,
      paddingHorizontal: 8,
      borderRadius: 10,
    },

    logoutText: {
      color: colors.error,
      fontSize: 14,
      fontWeight: "700",
    },

    sectionHeading: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
      marginTop: 8,
    },

    sectionTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: "800",
    },

    sectionHint: {
      color: colors.muted,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1.2,
    },

    loadingCard: {
      minHeight: 125,
      backgroundColor: colors.card,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },

    mutedText: {
      color: colors.muted,
      fontSize: 13,
      lineHeight: 19,
    },

    activeCard: {
      backgroundColor: colors.primary,
      borderRadius: 20,
      padding: 18,
      marginBottom: 22,
    },

    activeTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },

    activeIcon: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: colors.onPrimarySoft,
      alignItems: "center",
      justifyContent: "center",
    },

    activeBadge: {
      color: colors.onPrimary,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 1.1,
    },

    activeTitle: {
      color: colors.onPrimary,
      fontSize: 22,
      fontWeight: "800",
      marginTop: 18,
    },

    activeDescription: {
      color: colors.onPrimaryMuted,
      fontSize: 13,
      marginTop: 5,
    },

    activeFooter: {
      marginTop: 20,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: colors.onPrimaryBorder,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },

    activeCta: {
      color: colors.onPrimary,
      fontWeight: "800",
      fontSize: 14,
    },

    emptyWorkoutCard: {
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 22,
    },

    emptyIcon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: colors.soft,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 12,
    },

    emptyCopy: {
      marginBottom: 14,
    },

    emptyTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: "800",
      marginBottom: 4,
    },

    smallButton: {
      alignSelf: "flex-start",
      backgroundColor: colors.primary,
      paddingHorizontal: 15,
      paddingVertical: 10,
      borderRadius: 11,
    },

    smallButtonText: {
      color: colors.onPrimary,
      fontSize: 12,
      fontWeight: "800",
    },

    activityCard: {
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 17,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 22,
    },

    statsRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 18,
    },

    statValue: {
      color: colors.text,
      fontSize: 24,
      fontWeight: "800",
    },

    statLabel: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 4,
    },

    statDivider: {
      width: 1,
      height: 38,
      backgroundColor: colors.border,
      marginHorizontal: 28,
    },

    chart: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
      paddingTop: 8,
    },

    dayColumn: {
      flex: 1,
      alignItems: "center",
      gap: 8,
    },

    barTrack: {
      height: 56,
      justifyContent: "flex-end",
      alignItems: "center",
    },

    bar: {
      width: 12,
      borderRadius: 8,
      backgroundColor: colors.border,
    },

    barActive: {
      backgroundColor: colors.primary,
    },

    dayLabel: {
      color: colors.muted,
      fontSize: 10,
      fontWeight: "600",
    },

    dayLabelActive: {
      color: colors.primary,
      fontWeight: "800",
    },

    quickActions: {
      flexDirection: "row",
      gap: 12,
    },

    actionCard: {
      flex: 1,
      minHeight: 142,
      backgroundColor: colors.card,
      borderRadius: 17,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },

    actionIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: colors.soft,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 13,
    },

    actionTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
    },

    actionSubtitle: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 4,
    },

    actionArrow: {
      position: "absolute",
      right: 14,
      bottom: 15,
    },

    footerNote: {
      color: colors.muted,
      fontSize: 11,
      textAlign: "center",
      marginTop: 24,
    },

    errorCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.card,
      borderColor: colors.error,
      borderWidth: 1,
      borderRadius: 12,
      padding: 12,
      marginBottom: 16,
    },

    errorText: {
      color: colors.error,
      flex: 1,
      fontSize: 12,
    },
  });