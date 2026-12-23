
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

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

function getWeekStart() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);

  const day = date.getDay();
  date.setDate(date.getDate() - (day === 0 ? 6 : day - 1));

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
            .select(
              "id, started_at, completed_at, status, plan_days(name)"
            )
            .eq("user_id", session.user.id)
            .eq("status", "in_progress")
            .order("started_at", { ascending: false })
            .limit(1)
            .maybeSingle(),

          supabase
            .from("workout_sessions")
            .select(
              "id, started_at, completed_at, status, plan_days(name)"
            )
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
  const weeklyGoal = 3;

  const weeklyProgress = Math.min(
    totalThisWeek / weeklyGoal,
    1
  );

  const weeklyProgressPercent = Math.round(
    weeklyProgress * 100
  );

  const activeMilliseconds = weekWorkouts.reduce(
    (total, workout) => {
      if (!workout.completed_at) return total;

      const duration =
        new Date(workout.completed_at).getTime() -
        new Date(workout.started_at).getTime();

      return total + (duration > 0 ? duration : 0);
    },
    0
  );

  const totalHours = Math.floor(
    activeMilliseconds / 3600000
  );

  const totalMinutes = Math.floor(
    (activeMilliseconds % 3600000) / 60000
  );

  const durationLabel =
    totalHours > 0
      ? `${totalHours}h ${totalMinutes}m`
      : `${totalMinutes}m`;

  function openWorkout() {
    if (active) {
      router.push({
        pathname: "/workout/[id]",
        params: { id: active.id },
      });
    } else {
      router.push("/plans");
    }
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* TOP BAR */}

      <View style={styles.topBar}>
        <View style={styles.brand}>
          <View style={styles.brandMark}>
            <Ionicons
              name="flame"
              size={20}
              color={colors.primary}
            />
          </View>

          <View>
            <Text style={styles.brandName}>FORGE</Text>
            <Text style={styles.brandCaption}>
              TRAINING SYSTEM
            </Text>
          </View>
        </View>

        <View style={styles.topActions}>
          <Pressable
            style={styles.iconButton}
            onPress={toggleTheme}
          >
            <Ionicons
              name={isDark ? "sunny-outline" : "moon-outline"}
              size={20}
              color={colors.text}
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

              <Text style={styles.logoutText}>Logout</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* WELCOME */}

      <View style={styles.welcomeSection}>
        <Text style={styles.welcomeEyebrow}>
          YOUR JOURNEY CONTINUES
        </Text>

        <Text style={styles.welcomeTitle}>
          {greeting},{"\n"}
          <Text style={styles.welcomeName}>
            {firstName}.
          </Text>
        </Text>

        <Text style={styles.welcomeSubtitle}>
          Show up. Put in the work. Keep evolving.
        </Text>
      </View>

      {/* ERROR */}

      {loadError ? (
        <View style={styles.errorCard}>
          <Ionicons
            name="alert-circle-outline"
            size={20}
            color={colors.error}
          />

          <Text style={styles.errorText}>{loadError}</Text>
        </View>
      ) : null}

      {/* MAIN WORKOUT HERO */}

      <View style={styles.workoutHero}>
        <View style={styles.heroDecorOne} />
        <View style={styles.heroDecorTwo} />

        <View style={styles.heroTop}>
          <View style={styles.heroTag}>
            <View style={styles.liveDot} />
            <Text style={styles.heroTagText}>
              {active ? "SESSION ACTIVE" : "YOUR NEXT SESSION"}
            </Text>
          </View>

          <Ionicons
            name="barbell-outline"
            size={25}
            color={colors.onPrimaryMuted}
          />
        </View>

        <View style={styles.heroMain}>
          <Text style={styles.heroTitle}>
            {active
              ? active.plan_days?.name ?? "Your workout"
              : "Ready to\nget stronger?"}
          </Text>

          <Text style={styles.heroDescription}>
            {active
              ? "Your workout is waiting. Pick up where you left off."
              : "Your next step starts here. Make today's session count."}
          </Text>
        </View>

        <Pressable
          style={styles.heroButton}
          onPress={openWorkout}
        >
          <Text style={styles.heroButtonText}>
            {active ? "CONTINUE WORKOUT" : "EXPLORE WORKOUTS"}
          </Text>

          <Ionicons
            name="arrow-forward"
            size={19}
            color={colors.onPrimary}
          />
        </Pressable>

        <View style={styles.heroBottom}>
          <Text style={styles.heroBottomText}>
            {active ? "PICK UP WHERE YOU LEFT OFF" : "BUILD YOUR ROUTINE"}
          </Text>

          <Text style={styles.heroBottomText}>FORGE / 01</Text>
        </View>
      </View>

      {/* PROGRESS */}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionEyebrow}>
            KEEP MOVING
          </Text>

          <Text style={styles.sectionTitle}>
            Your progress
          </Text>
        </View>

        <View style={styles.progressIcon}>
          <Ionicons
            name="trending-up"
            size={19}
            color={colors.primary}
          />
        </View>
      </View>

      <View style={styles.progressCard}>
        <View style={styles.progressTop}>
          <View>
            <Text style={styles.progressLabel}>
              WEEKLY TRAINING GOAL
            </Text>

            <Text style={styles.progressNumber}>
              {totalThisWeek}
              <Text style={styles.progressTarget}>
                {" "}/ {weeklyGoal}
              </Text>
            </Text>

            <Text style={styles.progressCaption}>
              Completed sessions
            </Text>
          </View>

          <View style={styles.progressCircle}>
            <Text style={styles.progressPercent}>
              {weeklyProgressPercent}%
            </Text>
            <Text style={styles.progressCircleLabel}>
              COMPLETE
            </Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${weeklyProgressPercent}%` },
            ]}
          />
        </View>

        <Text style={styles.progressHint}>
          {totalThisWeek >= weeklyGoal
            ? "Weekly target reached. Keep building consistency."
            : `${weeklyGoal - totalThisWeek} more ${
                weeklyGoal - totalThisWeek === 1
                  ? "session"
                  : "sessions"
              } to reach your weekly target.`}
        </Text>
      </View>

      {/* STATISTICS */}

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <Ionicons
              name="fitness-outline"
              size={19}
              color={colors.primary}
            />
          </View>

          <Text style={styles.statValue}>
            {loading ? "—" : totalThisWeek}
          </Text>

          <Text style={styles.statLabel}>
            WORKOUTS
          </Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <Ionicons
              name="time-outline"
              size={19}
              color={colors.secondary}
            />
          </View>

          <Text style={styles.statValue}>
            {loading ? "—" : durationLabel}
          </Text>

          <Text style={styles.statLabel}>
            TRAINING TIME
          </Text>
        </View>
      </View>

      {/* WEEKLY ACTIVITY */}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionEyebrow}>
            YOUR CONSISTENCY
          </Text>

          <Text style={styles.sectionTitle}>
            Weekly activity
          </Text>
        </View>

        <Text style={styles.weekLabel}>MON — SUN</Text>
      </View>

      <View style={styles.activityCard}>
        {loading ? (
          <View style={styles.activityLoading}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.mutedText}>
              Loading activity...
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.activitySummary}>
              <Text style={styles.activitySummaryNumber}>
                {totalThisWeek}
              </Text>

              <Text style={styles.activitySummaryText}>
                completed sessions this week
              </Text>
            </View>

            <View style={styles.chart}>
              {WEEKDAYS.map((day, index) => {
                const count = dailyCounts[index];

                return (
                  <View key={index} style={styles.dayColumn}>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.bar,
                          {
                            height:
                              count > 0
                                ? Math.min(55, 18 + count * 12)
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
          </>
        )}
      </View>

      {/* EXPLORE */}

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionEyebrow}>
            DISCOVER MORE
          </Text>

          <Text style={styles.sectionTitle}>
            Explore FORGE
          </Text>
        </View>
      </View>

      <View style={styles.exploreList}>
        <Pressable
          style={styles.exploreCard}
          onPress={() => router.push("/plans")}
        >
          <View style={styles.exploreIcon}>
            <Ionicons
              name="calendar-outline"
              size={22}
              color={colors.primary}
            />
          </View>

          <View style={styles.exploreCopy}>
            <Text style={styles.exploreTitle}>
              Workout plans
            </Text>

            <Text style={styles.exploreSubtitle}>
              Find your training routine
            </Text>
          </View>

          <Ionicons
            name="arrow-forward"
            size={19}
            color={colors.muted}
          />
        </Pressable>

        <Pressable
          style={styles.exploreCard}
          onPress={() => router.push("/exercises")}
        >
          <View style={styles.exploreIcon}>
            <Ionicons
              name="body-outline"
              size={22}
              color={colors.primary}
            />
          </View>

          <View style={styles.exploreCopy}>
            <Text style={styles.exploreTitle}>
              Exercise library
            </Text>

            <Text style={styles.exploreSubtitle}>
              Discover movements and exercises
            </Text>
          </View>

          <Ionicons
            name="arrow-forward"
            size={19}
            color={colors.muted}
          />
        </Pressable>
      </View>

      {/* FOOTER */}

      <View style={styles.footer}>
        <View style={styles.footerLine} />

        <Text style={styles.footerBrand}>FORGE</Text>

        <Text style={styles.footerText}>
          BECOME STRONGER THAN YESTERDAY.
        </Text>
      </View>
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
      paddingHorizontal: 20,
      paddingTop: 18,
      paddingBottom: 36,
    },

    /* TOP BAR */

    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 34,
    },

    brand: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },

    brandMark: {
      width: 40,
      height: 40,
      borderRadius: 13,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },

    brandName: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "900",
      letterSpacing: 2.5,
    },

    brandCaption: {
      color: colors.muted,
      fontSize: 8,
      fontWeight: "800",
      letterSpacing: 1.5,
      marginTop: 3,
    },

    topActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },

    iconButton: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },

    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.soft,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },

    avatarText: {
      color: colors.primary,
      fontSize: 17,
      fontWeight: "900",
    },

    /* PROFILE MENU */

    modalOverlay: {
      flex: 1,
      alignItems: "flex-end",
      paddingTop: 72,
      paddingHorizontal: 20,
      backgroundColor: "rgba(0,0,0,0.4)",
    },

    profileMenu: {
      width: 270,
      maxWidth: "100%",
      padding: 16,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.card,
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
    },

    logoutText: {
      color: colors.error,
      fontSize: 14,
      fontWeight: "700",
    },

    /* WELCOME */

    welcomeSection: {
      marginBottom: 25,
    },

    welcomeEyebrow: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 2,
      marginBottom: 10,
    },

    welcomeTitle: {
      color: colors.text,
      fontSize: 34,
      lineHeight: 39,
      fontWeight: "900",
      letterSpacing: -1.2,
    },

    welcomeName: {
      color: colors.primary,
    },

    welcomeSubtitle: {
      color: colors.muted,
      fontSize: 13,
      marginTop: 10,
      lineHeight: 19,
    },

    /* WORKOUT HERO */

    workoutHero: {
      backgroundColor: colors.primary,
      borderRadius: 25,
      padding: 20,
      marginBottom: 31,
      overflow: "hidden",
    },

    heroDecorOne: {
      position: "absolute",
      width: 180,
      height: 180,
      borderRadius: 90,
      backgroundColor: "rgba(255,255,255,0.07)",
      right: -75,
      top: -85,
    },

    heroDecorTwo: {
      position: "absolute",
      width: 115,
      height: 115,
      borderRadius: 58,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.12)",
      right: -35,
      top: -35,
    },

    heroTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },

    heroTag: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      backgroundColor: "rgba(0,0,0,0.13)",
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: 20,
    },

    liveDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: colors.onPrimary,
    },

    heroTagText: {
      color: colors.onPrimary,
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 1,
    },

    heroMain: {
      marginTop: 27,
      marginBottom: 22,
    },

    heroTitle: {
      color: colors.onPrimary,
      fontSize: 30,
      fontWeight: "900",
      lineHeight: 35,
      letterSpacing: -0.7,
    },

    heroDescription: {
      color: colors.onPrimaryMuted,
      fontSize: 12,
      lineHeight: 19,
      marginTop: 10,
      maxWidth: 260,
    },

    heroButton: {
      backgroundColor: colors.onPrimary,
      borderRadius: 13,
      paddingHorizontal: 16,
      paddingVertical: 15,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },

    heroButtonText: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "900",
      letterSpacing: 0.8,
    },

    heroBottom: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 17,
    },

    heroBottomText: {
      color: colors.onPrimaryMuted,
      fontSize: 8,
      fontWeight: "800",
      letterSpacing: 1,
    },

    /* SECTION HEADERS */

    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 14,
      marginTop: 5,
    },

    sectionEyebrow: {
      color: colors.primary,
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 1.7,
      marginBottom: 5,
    },

    sectionTitle: {
      color: colors.text,
      fontSize: 21,
      fontWeight: "900",
      letterSpacing: -0.4,
    },

    progressIcon: {
      width: 39,
      height: 39,
      borderRadius: 13,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },

    /* PROGRESS CARD */

    progressCard: {
      backgroundColor: colors.card,
      borderRadius: 21,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 13,
    },

    progressTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 18,
    },

    progressLabel: {
      color: colors.muted,
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 1.2,
    },

    progressNumber: {
      color: colors.text,
      fontSize: 34,
      fontWeight: "900",
      marginTop: 8,
    },

    progressTarget: {
      color: colors.muted,
      fontSize: 18,
      fontWeight: "600",
    },

    progressCaption: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 2,
    },

    progressCircle: {
      width: 76,
      height: 76,
      borderRadius: 38,
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },

    progressPercent: {
      color: colors.text,
      fontSize: 18,
      fontWeight: "900",
    },

    progressCircleLabel: {
      color: colors.muted,
      fontSize: 7,
      fontWeight: "900",
      letterSpacing: 0.6,
      marginTop: 2,
    },

    progressTrack: {
      height: 7,
      backgroundColor: colors.surfaceAlt,
      borderRadius: 10,
      overflow: "hidden",
    },

    progressFill: {
      height: "100%",
      backgroundColor: colors.primary,
      borderRadius: 10,
    },

    progressHint: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 11,
    },

    /* STATISTICS */

    statsGrid: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 30,
    },

    statCard: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 15,
      borderWidth: 1,
      borderColor: colors.border,
    },

    statIcon: {
      width: 37,
      height: 37,
      borderRadius: 12,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 13,
    },

    statValue: {
      color: colors.text,
      fontSize: 24,
      fontWeight: "900",
    },

    statLabel: {
      color: colors.muted,
      fontSize: 9,
      fontWeight: "800",
      letterSpacing: 0.8,
      marginTop: 5,
    },

    /* ACTIVITY */

    weekLabel: {
      color: colors.muted,
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 1,
    },

    activityCard: {
      backgroundColor: colors.card,
      borderRadius: 21,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 30,
      minHeight: 160,
    },

    activityLoading: {
      minHeight: 120,
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
    },

    activitySummary: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 8,
      marginBottom: 20,
    },

    activitySummaryNumber: {
      color: colors.text,
      fontSize: 26,
      fontWeight: "900",
    },

    activitySummaryText: {
      color: colors.muted,
      fontSize: 11,
    },

    chart: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
    },

    dayColumn: {
      flex: 1,
      alignItems: "center",
      gap: 9,
    },

    barTrack: {
      height: 57,
      justifyContent: "flex-end",
      alignItems: "center",
    },

    bar: {
      width: 15,
      borderRadius: 8,
      backgroundColor: colors.surfaceAlt,
    },

    barActive: {
      backgroundColor: colors.primary,
    },

    dayLabel: {
      color: colors.muted,
      fontSize: 10,
      fontWeight: "700",
    },

    dayLabelActive: {
      color: colors.primary,
      fontWeight: "900",
    },

    /* EXPLORE */

    exploreList: {
      gap: 11,
    },

    exploreCard: {
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 15,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: "row",
      alignItems: "center",
      gap: 13,
    },

    exploreIcon: {
      width: 45,
      height: 45,
      borderRadius: 14,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },

    exploreCopy: {
      flex: 1,
    },

    exploreTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
    },

    exploreSubtitle: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 4,
    },

    /* FOOTER */

    footer: {
      alignItems: "center",
      marginTop: 35,
      gap: 7,
    },

    footerLine: {
      width: 35,
      height: 2,
      backgroundColor: colors.primary,
      borderRadius: 2,
      marginBottom: 7,
    },

    footerBrand: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "900",
      letterSpacing: 3,
    },

    footerText: {
      color: colors.muted,
      fontSize: 8,
      fontWeight: "800",
      letterSpacing: 1.4,
    },

    /* COMMON */

    mutedText: {
      color: colors.muted,
      fontSize: 12,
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
