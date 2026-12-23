
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useTheme } from "../../constants/theme";

export default function TrainScreen() {
  const { colors } = useTheme();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 22,
      paddingTop: 55,
      paddingBottom: 35,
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
    sectionTitle: {
      color: colors.text,
      fontSize: 19,
      fontWeight: "800",
      marginTop: 30,
      marginBottom: 14,
    },
    featured: {
      backgroundColor: colors.card,
      borderRadius: 22,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
      marginTop: 26,
    },
    featuredTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    tag: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 1,
    },
    featuredTitle: {
      color: colors.text,
      fontSize: 23,
      fontWeight: "900",
      marginTop: 17,
    },
    description: {
      color: colors.muted,
      fontSize: 13,
      marginTop: 8,
      lineHeight: 20,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      borderRadius: 13,
      paddingVertical: 15,
      alignItems: "center",
      marginTop: 22,
      flexDirection: "row",
      justifyContent: "center",
      gap: 9,
    },
    primaryButtonText: {
      color: colors.onPrimary,
      fontSize: 14,
      fontWeight: "800",
    },
    option: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 17,
      borderRadius: 17,
      marginBottom: 12,
    },
    optionIcon: {
      width: 46,
      height: 46,
      borderRadius: 14,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    optionText: {
      flex: 1,
      marginLeft: 14,
    },
    optionTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "800",
    },
    optionSubtitle: {
      color: colors.muted,
      fontSize: 12,
      marginTop: 5,
    },
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>FORGE / TRAINING</Text>

      <Text style={styles.heading}>Train smarter.</Text>
      <Text style={styles.subtitle}>
        Every session is another step towards becoming stronger.
      </Text>

      <View style={styles.featured}>
        <View style={styles.featuredTop}>
          <Text style={styles.tag}>YOUR TRAINING HUB</Text>
          <Ionicons
            name="flame"
            size={23}
            color={colors.primary}
          />
        </View>

        <Text style={styles.featuredTitle}>
          Ready to get to work?
        </Text>

        <Text style={styles.description}>
          Pick up your training, follow your routine and
          keep building consistency.
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push("/plans")}
          activeOpacity={0.8}
        >
          <Text style={styles.primaryButtonText}>
            Explore workout plans
          </Text>
          <Ionicons
            name="arrow-forward"
            size={17}
            color={colors.onPrimary}
          />
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Your training tools</Text>

      <TouchableOpacity
        style={styles.option}
        onPress={() => router.push("/plans")}
        activeOpacity={0.8}
      >
        <View style={styles.optionIcon}>
          <Ionicons
            name="calendar-outline"
            size={23}
            color={colors.primary}
          />
        </View>

        <View style={styles.optionText}>
          <Text style={styles.optionTitle}>Workout plans</Text>
          <Text style={styles.optionSubtitle}>
            Explore your training routines
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={19}
          color={colors.muted}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.option}
        onPress={() => router.push("/exercises")}
        activeOpacity={0.8}
      >
        <View style={styles.optionIcon}>
          <Ionicons
            name="barbell-outline"
            size={23}
            color={colors.secondary}
          />
        </View>

        <View style={styles.optionText}>
          <Text style={styles.optionTitle}>Exercise library</Text>
          <Text style={styles.optionSubtitle}>
            Browse exercises and movements
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={19}
          color={colors.muted}
        />
      </TouchableOpacity>


      <TouchableOpacity
        style={styles.option}
        onPress={() => router.push("/custom-workouts")}
        activeOpacity={0.8}
      >
        <View style={styles.optionIcon}>
          <Ionicons
            name="create-outline"
            size={23}
            color={colors.tertiary}
          />
        </View>

        <View style={styles.optionText}>
          <Text style={styles.optionTitle}>My Custom Workouts</Text>
          <Text style={styles.optionSubtitle}>
            Create and manage your own routines
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={19}
          color={colors.muted}
        />
      </TouchableOpacity>

    </ScrollView>
  );
}
