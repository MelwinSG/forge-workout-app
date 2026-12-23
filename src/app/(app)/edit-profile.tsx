
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import MultiOptionPicker from "../../components/MultiOptionPicker";
import OptionPicker from "../../components/OptionPicker";
import { Colors, useTheme, useThemedStyles } from "../../constants/theme";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";

export default function EditProfileScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { profile, session, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading your profile...</Text>
      </View>
    );
  }

  if (!profile || !session) {
    return (
      <View style={styles.loading}>
        <Text style={styles.error}>
          Your profile could not be loaded.
        </Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.backText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <EditProfileForm
      key={session.user.id}
      profile={profile}
      session={session}
    />
  );
}

type EditProfileFormProps = {
  profile: NonNullable<ReturnType<typeof useAuth>["profile"]>;
  session: NonNullable<ReturnType<typeof useAuth>["session"]>;
};

function EditProfileForm({ profile, session }: EditProfileFormProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { refreshProfile } = useAuth();

  const [name, setName] = useState(profile.display_name ?? "");
  const [age, setAge] = useState(profile.age?.toString() ?? "");
  const [height, setHeight] = useState(profile.height_cm?.toString() ?? "");
  const [weight, setWeight] = useState(profile.weight_kg?.toString() ?? "");
  const [level, setLevel] = useState<string | null>(
    profile.experience_level ?? null
  );
  const [goals, setGoals] = useState<string[]>(profile.goals ?? []);
  const [places, setPlaces] = useState<string[]>(
    profile.training_locations ?? []
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function saveProfile() {
    setError(null);
    setSuccess(false);

    const ageN = Number(age);
    const h = Number(height.replace(",", "."));
    const w = Number(weight.replace(",", "."));

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!Number.isInteger(ageN) || ageN < 10 || ageN > 100) {
      setError("Enter an age between 10 and 100.");
      return;
    }

    if (!Number.isFinite(h) || h < 100 || h > 250) {
      setError("Enter a valid height between 100 and 250 cm.");
      return;
    }

    if (!Number.isFinite(w) || w < 25 || w > 300) {
      setError("Enter a valid weight between 25 and 300 kg.");
      return;
    }

    if (!level) {
      setError("Please select your experience level.");
      return;
    }

    if (goals.length === 0) {
      setError("Select at least one fitness goal.");
      return;
    }

    if (places.length === 0) {
      setError("Select at least one training location.");
      return;
    }

    setBusy(true);

    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          display_name: name.trim(),
          age: ageN,
          height_cm: h,
          weight_kg: w,
          experience_level: level,
          goals,
          training_locations: places,
        })
        .eq("id", session.user.id);

      if (updateError) {
        throw updateError;
      }

      await refreshProfile();
      setSuccess(true);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save your profile. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
          <Text style={styles.backText}>Back to profile</Text>
        </Pressable>

        <Text style={styles.eyebrow}>FORGE / ACCOUNT</Text>

        <Text style={styles.title}>Edit profile.</Text>

        <Text style={styles.subtitle}>
          Keep your personal information and training preferences updated.
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal information</Text>

          <Text style={styles.label}>Display name</Text>
          <TextInput
            style={styles.input}
            placeholder="Your name"
            placeholderTextColor={colors.muted}
            value={name}
            onChangeText={setName}
            maxLength={60}
          />

          <Text style={styles.label}>Age</Text>
          <TextInput
            style={styles.input}
            placeholder="Age"
            placeholderTextColor={colors.muted}
            keyboardType="number-pad"
            value={age}
            onChangeText={setAge}
            maxLength={3}
          />

          <View style={styles.row}>
            <View style={styles.half}>
              <Text style={styles.label}>Height (cm)</Text>
              <TextInput
                style={styles.input}
                placeholder="Height"
                placeholderTextColor={colors.muted}
                keyboardType="decimal-pad"
                value={height}
                onChangeText={setHeight}
                maxLength={6}
              />
            </View>

            <View style={styles.half}>
              <Text style={styles.label}>Weight (kg)</Text>
              <TextInput
                style={styles.input}
                placeholder="Weight"
                placeholderTextColor={colors.muted}
                keyboardType="decimal-pad"
                value={weight}
                onChangeText={setWeight}
                maxLength={6}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Training preferences</Text>

          <OptionPicker
            title="Experience level"
            value={level}
            onChange={setLevel}
            options={[
              { value: "beginner", label: "Beginner" },
              { value: "intermediate", label: "Intermediate" },
              { value: "advanced", label: "Advanced" },
            ]}
          />

          <MultiOptionPicker
            title="Main goals"
            hint="Select one or more"
            values={goals}
            onChange={setGoals}
            options={[
              { value: "lose_fat", label: "Lose fat" },
              { value: "build_muscle", label: "Build muscle" },
              { value: "get_stronger", label: "Get stronger" },
              { value: "stay_fit", label: "Stay fit" },
            ]}
          />

          <MultiOptionPicker
            title="Training locations"
            hint="Select one or both"
            values={places}
            onChange={setPlaces}
            options={[
              { value: "gym", label: "Gym" },
              { value: "home", label: "Home" },
            ]}
          />
        </View>

        {error && (
          <View style={styles.message}>
            <Text style={styles.error}>{error}</Text>
          </View>
        )}

        {success && (
          <View style={styles.message}>
            <Text style={styles.success}>
              Profile updated successfully!
            </Text>
          </View>
        )}

        <Pressable
          style={[styles.button, busy && styles.disabled]}
          onPress={saveProfile}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons
                name="checkmark-circle-outline"
                size={20}
                color="#fff"
              />
              <Text style={styles.buttonText}>Save changes</Text>
            </>
          )}
        </Pressable>

        <Text style={styles.footer}>
          Your information is saved securely to your FORGE account.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    container: {
      padding: 22,
      paddingTop: 55,
      paddingBottom: 50,
    },
    loading: {
      flex: 1,
      backgroundColor: colors.background,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    loadingText: {
      color: colors.muted,
      marginTop: 12,
    },
    backButton: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 28,
      gap: 9,
    },
    backText: {
      color: colors.text,
      fontWeight: "700",
      fontSize: 14,
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 2,
    },
    title: {
      color: colors.text,
      fontSize: 32,
      fontWeight: "900",
      marginTop: 8,
    },
    subtitle: {
      color: colors.muted,
      fontSize: 14,
      marginTop: 7,
      marginBottom: 25,
      lineHeight: 21,
    },
    section: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 16,
      marginBottom: 18,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "900",
      marginBottom: 17,
    },
    label: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "700",
      marginBottom: 7,
    },
    input: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 10,
      color: colors.text,
      padding: 13,
      marginBottom: 14,
      fontSize: 15,
    },
    row: {
      flexDirection: "row",
      gap: 10,
    },
    half: {
      flex: 1,
    },
    message: {
      padding: 12,
      marginBottom: 14,
      borderRadius: 10,
      backgroundColor: colors.surface,
    },
    error: {
      color: colors.error,
      fontWeight: "600",
    },
    success: {
      color: colors.primary,
      fontWeight: "700",
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      padding: 16,
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "row",
      gap: 9,
    },
    buttonText: {
      color: "#fff",
      fontSize: 16,
      fontWeight: "800",
    },
    disabled: {
      opacity: 0.6,
    },
    footer: {
      color: colors.muted,
      textAlign: "center",
      fontSize: 11,
      marginTop: 16,
    },
  });
