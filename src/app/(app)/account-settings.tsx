
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useState } from "react";

import { useTheme } from "../../constants/theme";
import { useAuth } from "../../lib/auth";

export default function AccountSettingsScreen() {
  const { session, profile, signOut } = useAuth();
  const { colors } = useTheme();

  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      "Log out",
      "Are you sure you want to log out of FORGE?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Log out",
          style: "destructive",
          onPress: async () => {
            try {
              setIsSigningOut(true);
              await signOut();
            } catch (error) {
              Alert.alert(
                "Logout failed",
                error instanceof Error
                  ? error.message
                  : "Please try again."
              );
            } finally {
              setIsSigningOut(false);
            }
          },
        },
      ]
    );
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 22,
      paddingTop: 55,
      paddingBottom: 50,
    },
    backButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 25,
    },
    backText: {
      color: colors.muted,
      fontSize: 14,
      fontWeight: "700",
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 2,
    },
    heading: {
      color: colors.text,
      fontSize: 30,
      fontWeight: "900",
      marginTop: 8,
    },
    subtitle: {
      color: colors.muted,
      fontSize: 13,
      marginTop: 7,
      marginBottom: 28,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "800",
      marginBottom: 12,
      marginTop: 15,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      marginBottom: 12,
    },
    infoRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 13,
      paddingVertical: 10,
    },
    iconBox: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: colors.surface,
      justifyContent: "center",
      alignItems: "center",
    },
    infoContent: {
      flex: 1,
    },
    label: {
      color: colors.muted,
      fontSize: 11,
      fontWeight: "600",
    },
    value: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "700",
      marginTop: 4,
    },
    logoutButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.error,
      borderRadius: 15,
      padding: 17,
      marginTop: 10,
    },
    logoutText: {
      color: colors.error,
      fontSize: 14,
      fontWeight: "800",
    },
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <Ionicons
          name="arrow-back"
          size={20}
          color={colors.muted}
        />
        <Text style={styles.backText}>Back to profile</Text>
      </TouchableOpacity>

      <Text style={styles.eyebrow}>FORGE / SETTINGS</Text>
      <Text style={styles.heading}>Account settings.</Text>
      <Text style={styles.subtitle}>
        Manage your account and personal information.
      </Text>

      <Text style={styles.sectionTitle}>Account information</Text>

      <View style={styles.card}>
        <View style={styles.infoRow}>
          <View style={styles.iconBox}>
            <Ionicons
              name="person-outline"
              size={20}
              color={colors.primary}
            />
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.label}>DISPLAY NAME</Text>
            <Text style={styles.value}>
              {profile?.display_name || "Not available"}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.iconBox}>
            <Ionicons
              name="mail-outline"
              size={20}
              color={colors.primary}
            />
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <Text style={styles.value}>
              {session?.user.email || "Not available"}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.iconBox}>
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color={colors.primary}
            />
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.label}>ACCOUNT STATUS</Text>
            <Text style={styles.value}>Active</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Profile management</Text>

      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.8}
        onPress={() => router.push("/(app)/edit-profile")}
      >
        <View style={styles.infoRow}>
          <View style={styles.iconBox}>
            <Ionicons
              name="create-outline"
              size={20}
              color={colors.primary}
            />
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.value}>Edit profile</Text>
            <Text style={styles.label}>
              Update your personal information
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={19}
            color={colors.muted}
          />
        </View>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Security</Text>

      <TouchableOpacity
        style={styles.logoutButton}
        activeOpacity={0.8}
        disabled={isSigningOut}
        onPress={handleLogout}
      >
        <Ionicons
          name="log-out-outline"
          size={21}
          color={colors.error}
        />
        <Text style={styles.logoutText}>
          {isSigningOut ? "Logging out..." : "Log out"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
