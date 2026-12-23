
import { Ionicons } from "@expo/vector-icons";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useTheme } from "../../constants/theme";

export default function CommunityScreen() {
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
    hero: {
      backgroundColor: colors.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      marginTop: 26,
    },
    heroIcon: {
      width: 48,
      height: 48,
      borderRadius: 15,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    heroTitle: {
      color: colors.text,
      fontSize: 21,
      fontWeight: "900",
      marginTop: 17,
    },
    description: {
      color: colors.muted,
      fontSize: 13,
      lineHeight: 20,
      marginTop: 8,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 19,
      fontWeight: "800",
      marginTop: 30,
      marginBottom: 14,
    },
    feature: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      marginBottom: 12,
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
    badge: {
      backgroundColor: colors.soft,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 8,
    },
    badgeText: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "800",
    },
  });

  const features = [
    {
      title: "Find friends",
      subtitle: "Connect with other FORGE members",
      icon: "people-outline" as const,
    },
    {
      title: "Challenges",
      subtitle: "Compete and build consistency together",
      icon: "flame-outline" as const,
    },
    {
      title: "Leaderboard",
      subtitle: "See how the community is progressing",
      icon: "trophy-outline" as const,
    },
    {
      title: "Activity feed",
      subtitle: "Discover achievements and milestones",
      icon: "newspaper-outline" as const,
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>FORGE / COMMUNITY</Text>

      <Text style={styles.heading}>Stronger together.</Text>

      <Text style={styles.subtitle}>
        Connect, challenge yourself and grow alongside
        the FORGE community.
      </Text>

      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons
            name="people"
            size={25}
            color={colors.primary}
          />
        </View>

        <Text style={styles.heroTitle}>
          Your fitness community awaits.
        </Text>

        <Text style={styles.description}>
          Meet people who share your passion for training.
          Build connections and celebrate progress together.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Discover</Text>

      {features.map((feature) => (
        <TouchableOpacity
          key={feature.title}
          style={styles.feature}
          activeOpacity={0.8}
        >
          <View style={styles.featureIcon}>
            <Ionicons
              name={feature.icon}
              size={23}
              color={colors.primary}
            />
          </View>

          <View style={styles.featureText}>
            <Text style={styles.featureTitle}>
              {feature.title}
            </Text>
            <Text style={styles.featureSubtitle}>
              {feature.subtitle}
            </Text>
          </View>

          <View style={styles.badge}>
            <Text style={styles.badgeText}>SOON</Text>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}
