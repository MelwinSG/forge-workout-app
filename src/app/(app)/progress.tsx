import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useTheme } from "../../constants/theme";

export default function ProgressScreen() {
  const { colors } = useTheme();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 22,
      paddingTop: 55,
      paddingBottom: 40,
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 2,
    },
    heading: {
      color: colors.text,
      fontSize: 32,
      fontWeight: "900",
      marginTop: 8,
    },
    subtitle: {
      color: colors.muted,
      fontSize: 14,
      marginTop: 7,
      lineHeight: 21,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 19,
      marginTop: 22,
    },
    cardTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "800",
    },
    cardDescription: {
      color: colors.muted,
      fontSize: 12,
      marginTop: 6,
      lineHeight: 19,
    },
    statsRow: {
      flexDirection: "row",
      gap: 12,
      marginTop: 18,
    },
    stat: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 15,
      padding: 14,
    },
    statValue: {
      color: colors.primary,
      fontSize: 25,
      fontWeight: "900",
    },
    statLabel: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 5,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 19,
      fontWeight: "800",
      marginTop: 30,
    },
    feature: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 15,
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
    },
    featureIcon: {
      width: 45,
      height: 45,
      borderRadius: 14,
      backgroundColor: colors.surface,
      justifyContent: "center",
      alignItems: "center",
    },
    featureText: {
      flex: 1,
      marginLeft: 13,
    },
    featureTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
    },
    featureSubtitle: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 5,
    },
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>FORGE / ANALYTICS</Text>

      <Text style={styles.heading}>Your progress.</Text>

      <Text style={styles.subtitle}>
        Every session counts. Track your journey and
        celebrate your consistency.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your overview</Text>

        <Text style={styles.cardDescription}>
          Your training statistics will appear here as
          you complete workouts.
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>--</Text>
            <Text style={styles.statLabel}>Workouts</Text>
          </View>

          <View style={styles.stat}>
            <Text style={styles.statValue}>--</Text>
            <Text style={styles.statLabel}>Hours trained</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>--</Text>
            <Text style={styles.statLabel}>Streak</Text>
          </View>

          <View style={styles.stat}>
            <Text style={styles.statValue}>--</Text>
            <Text style={styles.statLabel}>Records</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Explore progress</Text>

      {/* Muscle development */}
      <Pressable
        style={styles.feature}
        onPress={() => {}}
      >
        <View style={styles.featureIcon}>
          <Ionicons
            name="body-outline"
            size={23}
            color={colors.primary}
          />
        </View>

        <View style={styles.featureText}>
          <Text style={styles.featureTitle}>
            Muscle development
          </Text>

          <Text style={styles.featureSubtitle}>
            Visualise your muscle training history
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={18}
          color={colors.muted}
        />
      </Pressable>

      {/* Personal records */}
      <Pressable
        style={styles.feature}
        onPress={() => {}}
      >
        <View style={styles.featureIcon}>
          <Ionicons
            name="trophy-outline"
            size={23}
            color={colors.secondary}
          />
        </View>

        <View style={styles.featureText}>
          <Text style={styles.featureTitle}>
            Personal records
          </Text>

          <Text style={styles.featureSubtitle}>
            Keep track of your achievements
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={18}
          color={colors.muted}
        />
      </Pressable>

      {/* Training history */}
      <Pressable
        style={styles.feature}
        onPress={() => router.push("/workout-history")}
      >
        <View style={styles.featureIcon}>
          <Ionicons
            name="calendar-outline"
            size={23}
            color={colors.primary}
          />
        </View>

        <View style={styles.featureText}>
          <Text style={styles.featureTitle}>
            Training history
          </Text>

          <Text style={styles.featureSubtitle}>
            Review your previous sessions
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={18}
          color={colors.muted}
        />
      </Pressable>
    </ScrollView>
  );
}