
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useTheme } from "../../constants/theme";
import { useAuth } from "../../lib/auth";

export default function ProfileScreen() {
  const { profile, session, loading, profileError } = useAuth();

  const {
    colors,
    isDark,
    toggleTheme,
    themeName,
  } = useTheme();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 22,
      paddingTop: 55,
      paddingBottom: 45,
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
    },
    identity: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 22,
      padding: 20,
      marginTop: 26,
      alignItems: "center",
    },
    avatar: {
      width: 76,
      height: 76,
      borderRadius: 25,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    name: {
      color: colors.text,
      fontSize: 21,
      fontWeight: "900",
      marginTop: 13,
    },
    username: {
      color: colors.muted,
      fontSize: 13,
      marginTop: 5,
    },
    rank: {
      backgroundColor: colors.soft,
      borderRadius: 10,
      paddingHorizontal: 13,
      paddingVertical: 7,
      marginTop: 14,
    },
    rankText: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "900",
      letterSpacing: 1,
    },
    stats: {
      flexDirection: "row",
      gap: 12,
      marginTop: 16,
    },
    stat: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 14,
      padding: 14,
      alignItems: "center",
    },
    statValue: {
      color: colors.text,
      fontSize: 19,
      fontWeight: "900",
    },
    statLabel: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 5,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 19,
      fontWeight: "800",
      marginTop: 30,
      marginBottom: 13,
    },
    option: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      marginBottom: 10,
    },
    optionIcon: {
      width: 42,
      height: 42,
      borderRadius: 13,
      backgroundColor: colors.surface,
      justifyContent: "center",
      alignItems: "center",
    },
    optionText: {
      flex: 1,
      marginLeft: 13,
    },
    optionTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
    },
    optionSubtitle: {
      color: colors.muted,
      fontSize: 11,
      marginTop: 4,
    },
  });

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.muted, marginTop: 12 }}>
          Loading your profile...
        </Text>
      </View>
    );
  }

  const options = [
    {
      title: "Achievements",
      subtitle: "Your milestones and rewards",
      icon: "trophy-outline" as const,
    },
    {
      title: "Muscle ranks",
      subtitle: "Your individual muscle progression",
      icon: "barbell-outline" as const,
    },
    {
      title: "Edit profile",
      subtitle: "Update your personal information and goals",
      icon: "create-outline" as const,
    },
    {
  title: "Account settings",
  subtitle: "Manage your account and security",
  icon: "settings-outline" as const,
},
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>FORGE / IDENTITY</Text>

      <Text style={styles.heading}>Your profile.</Text>

      <Text style={styles.subtitle}>
        Your journey. Your achievements. Your identity.
      </Text>

      {profileError && (
        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 12,
            padding: 14,
            marginTop: 16,
          }}
        >
          <Text style={{ color: colors.primary, fontWeight: "700" }}>
            Unable to load profile
          </Text>
          <Text style={{ color: colors.muted, marginTop: 5 }}>
            {profileError}
          </Text>
        </View>
      )}

      <View style={styles.identity}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={36} color={colors.primary} />
        </View>

        <Text style={styles.name}>
          {profile?.display_name || "FORGE MEMBER"}
        </Text>

        <Text style={styles.username}>
          {session?.user.email || "Email unavailable"}
        </Text>

        <View style={styles.rank}>
          <Text style={styles.rankText}>
            RANK E • {(profile?.experience_level || "BEGINNER").toUpperCase()}
          </Text>
        </View>

        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>--</Text>
            <Text style={styles.statLabel}>LEVEL</Text>
          </View>

          <View style={styles.stat}>
            <Text style={styles.statValue}>--</Text>
            <Text style={styles.statLabel}>XP</Text>
          </View>

          <View style={styles.stat}>
            <Text style={styles.statValue}>◆ --</Text>
            <Text style={styles.statLabel}>DIAMONDS</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Your account</Text>

      {options.map((option) => (
        <TouchableOpacity
          key={option.title}
          style={styles.option}
          activeOpacity={0.8}
          onPress={() => {
  if (option.title === "Edit profile") {
    router.push("/(app)/edit-profile");
  } else if (option.title === "Account settings") {
    router.push("/(app)/account-settings");
  }
}}
        >
          <View style={styles.optionIcon}>
            <Ionicons
              name={option.icon}
              size={21}
              color={colors.primary}
            />
          </View>

          <View style={styles.optionText}>
            <Text style={styles.optionTitle}>{option.title}</Text>
            <Text style={styles.optionSubtitle}>
              {option.subtitle}
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={18}
            color={colors.muted}
          />
        </TouchableOpacity>
      ))}

      <Text style={styles.sectionTitle}>Appearance</Text>

      <TouchableOpacity
        style={styles.option}
        onPress={toggleTheme}
        activeOpacity={0.8}
      >
        <View style={styles.optionIcon}>
          <Ionicons
            name="moon-outline"
            size={21}
            color={colors.primary}
          />
        </View>

        <View style={styles.optionText}>
          <Text style={styles.optionTitle}>Theme</Text>
          <Text style={styles.optionSubtitle}>
            {themeName} • {isDark ? "Dark mode" : "Light mode"}
          </Text>
        </View>

        <Ionicons
          name="swap-horizontal"
          size={19}
          color={colors.muted}
        />
      </TouchableOpacity>
    </ScrollView>
  );
}
