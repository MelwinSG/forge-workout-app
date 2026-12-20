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
} from "react-native";
import { supabase } from "../../lib/supabase";
import { useTheme, useThemedStyles, Colors } from "../../constants/theme";
import { Link } from "expo-router";
import * as Linking from "expo-linking";

export default function ForgotPassword() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleReset() {
    if (busy) return;

    setError("");
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setBusy(true);

    try {
      const redirectTo = Linking.createURL("reset-password");

      console.log("FORGE Recovery Redirect:", redirectTo);

      const { error } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        {
          redirectTo: redirectTo,
        }
      );

      if (error) {
        setError(error.message);
      } else {
        setMessage(
          "If an account exists for this email, a password recovery email will be sent."
        );
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.logo}>FORGE</Text>

        <Text style={styles.title}>Forgot Password?</Text>

        <Text style={styles.description}>
          Enter your registered email address to receive a password recovery
          email.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Email address"
          placeholderTextColor={colors.muted}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
          editable={!busy}
        />

        {!!error && <Text style={styles.error}>{error}</Text>}

        {!!message && <Text style={styles.success}>{message}</Text>}

        <Pressable
          style={styles.button}
          onPress={handleReset}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Send Recovery Email</Text>
          )}
        </Pressable>

        <Link href="/login" style={styles.link}>
          Back to Login
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: {
      flexGrow: 1,
      justifyContent: "center",
      padding: 24,
    },
    logo: {
      color: colors.primary,
      fontSize: 44,
      fontWeight: "bold",
      textAlign: "center",
    },
    title: {
      color: colors.text,
      fontSize: 24,
      textAlign: "center",
      marginVertical: 20,
    },
    description: {
      color: colors.muted,
      textAlign: "center",
      marginBottom: 24,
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
    error: {
      color: colors.error,
      marginBottom: 12,
    },
    success: {
      color: "#16A34A",
      marginBottom: 12,
    },
    link: {
      color: colors.primary,
      textAlign: "center",
      marginTop: 22,
      fontWeight: "bold",
    },
  });