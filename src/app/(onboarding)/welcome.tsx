import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ActivityIndicator,
  Image,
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

type OnboardingDraft = {
  name: string;
  age: string;
  height: string;
  weight: string;
  level: string | null;
  goals: string[];
  places: string[];
};

export default function Welcome() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { session, refreshProfile } = useAuth();

  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [level, setLevel] = useState<string | null>(null);
  const [goals, setGoals] = useState<string[]>([]);
  const [places, setPlaces] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);

  const draftKey = session ? `forge_onboarding_draft_${session.user.id}` : null;

  useEffect(() => {
    if (!draftKey) return;

    let active = true;

    async function loadDraft() {
      try {
        const savedDraft = await AsyncStorage.getItem(draftKey!);

        if (savedDraft && active) {
          const draft: OnboardingDraft = JSON.parse(savedDraft);

          setName(draft.name ?? "");
          setAge(draft.age ?? "");
          setHeight(draft.height ?? "");
          setWeight(draft.weight ?? "");
          setLevel(draft.level ?? null);
          setGoals(draft.goals ?? []);
          setPlaces(draft.places ?? []);
        }
      } catch (error) {
        console.error("Unable to restore onboarding draft:", error);
      } finally {
        if (active) setDraftLoaded(true);
      }
    }

    loadDraft();

    return () => {
      active = false;
    };
  }, [draftKey]);

  useEffect(() => {
    if (!draftKey || !draftLoaded) return;

    const draft: OnboardingDraft = {
      name,
      age,
      height,
      weight,
      level,
      goals,
      places,
    };

    AsyncStorage.setItem(draftKey, JSON.stringify(draft)).catch((error) => {
      console.error("Unable to save onboarding draft:", error);
    });
  }, [draftKey, draftLoaded, name, age, height, weight, level, goals, places]);

  async function save() {
    setError(null);

    const ageN = parseInt(age, 10);
    const h = parseFloat(height.replace(",", "."));
    const w = parseFloat(weight.replace(",", "."));

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!ageN || ageN < 10 || ageN > 100) {
      setError("Enter an age between 10 and 100.");
      return;
    }

    if (!h || h < 100 || h > 250) {
      setError("Enter your height in cm (100 to 250).");
      return;
    }

    if (!w || w < 25 || w > 300) {
      setError("Enter your weight in kg (25 to 300).");
      return;
    }

    if (!level) {
      setError("Please pick your experience level.");
      return;
    }

    if (goals.length === 0) {
      setError("Pick at least one goal.");
      return;
    }

    if (places.length === 0) {
      setError("Pick at least one place to train.");
      return;
    }

    if (!session) return;

    setBusy(true);

    try {
      const result = await supabase
        .from("profiles")
        .upsert({
          id: session.user.id,
          display_name: name.trim(),
          age: ageN,
          height_cm: h,
          weight_kg: w,
          experience_level: level,
          goals,
          training_locations: places,
        })
        .select()
        .single();

      const savedProfile = result.data;
      const saveError = result.error as { message: string } | null;

      if (saveError) {
        setError(saveError.message);
        return;
      }

      if (!savedProfile) {
        setError("Your profile could not be saved.");
        return;
      }

      await refreshProfile();

      if (draftKey) {
        try {
          await AsyncStorage.removeItem(draftKey);
        } catch (draftError) {
          console.error("Unable to clear onboarding draft:", draftError);
        }
      }
    } catch (saveException) {
      setError(
        saveException instanceof Error
          ? saveException.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Image
          source={require("../../../assets/images/logo/transparent.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.title}>Tell us about you</Text>
        <Text style={styles.sub}>
          This helps us build workouts that fit you.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Your name"
          placeholderTextColor={colors.muted}
          value={name}
          onChangeText={setName}
        />

        <TextInput
          style={styles.input}
          placeholder="Age"
          placeholderTextColor={colors.muted}
          keyboardType="numeric"
          value={age}
          onChangeText={setAge}
        />

        <View style={styles.twoCols}>
          <TextInput
            style={[styles.input, { flex: 1, marginRight: 6 }]}
            placeholder="Height (cm)"
            placeholderTextColor={colors.muted}
            keyboardType="numeric"
            value={height}
            onChangeText={setHeight}
          />

          <TextInput
            style={[styles.input, { flex: 1, marginLeft: 6 }]}
            placeholder="Weight (kg)"
            placeholderTextColor={colors.muted}
            keyboardType="numeric"
            value={weight}
            onChangeText={setWeight}
          />
        </View>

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
          hint="Pick one or more"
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
          title="Where do you train?"
          hint="Pick one or both"
          values={places}
          onChange={setPlaces}
          options={[
            { value: "gym", label: "Gym" },
            { value: "home", label: "Home" },
          ]}
        />

        {error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          style={[styles.button, busy && { opacity: 0.6 }]}
          onPress={save}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Continue</Text>
          )}
        </Pressable>

        <Pressable
          style={{ marginTop: 16, alignItems: "center" }}
          onPress={() => supabase.auth.signOut()}
        >
          <Text style={{ color: colors.muted }}>Log out</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: {
      padding: 24,
      paddingTop: 60,
    },
    logo: {
      width: 150,
      height: 100,
      alignSelf: "center",
      marginBottom: 4,
    },
    title: {
      color: colors.text,
      fontSize: 22,
      textAlign: "center",
      marginTop: 4,
    },
    sub: {
      color: colors.muted,
      textAlign: "center",
      marginBottom: 24,
      marginTop: 4,
    },
    input: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 10,
      color: colors.text,
      padding: 14,
      marginBottom: 12,
      fontSize: 16,
    },
    twoCols: {
      flexDirection: "row",
    },
    error: {
      color: colors.error,
      marginBottom: 12,
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      padding: 15,
      alignItems: "center",
    },
    buttonText: {
      color: "#fff",
      fontSize: 16,
      fontWeight: "bold",
    },
  });
