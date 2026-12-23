
import { Link, Href } from "expo-router";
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

import { Colors, useTheme, useThemedStyles } from "../constants/theme";

type SubmitResult = {
  error?: string;
  success?: string;
} | null;

function getFriendlyAuthError(message: string): string {
  const error = message.toLowerCase();

  if (error.includes("invalid login credentials")) {
    return "Incorrect email or password.";
  }

  if (error.includes("email not confirmed")) {
    return "Please verify your email before logging in.";
  }

  if (error.includes("email rate limit exceeded")) {
    return "Too many requests. Please wait a while and try again.";
  }

  if (
  error.includes("user already registered") ||
  error.includes("this email is already registered")
) {
  return "This email is already registered. Please log in.";
}

  if (
    error.includes("network request failed") ||
    error.includes("failed to fetch")
  ) {
    return "Connection problem. Please check your internet and try again.";
  }

  return "Something went wrong. Please try again.";
}

type Props = {
  title: string;
  buttonLabel: string;
  onSubmit: (email: string, password: string) => Promise<SubmitResult>;
  footerText: string;
  footerLinkLabel: string;
  footerHref: Href;
  showForgotPassword?: boolean;
  onResendVerification?: (email: string) => Promise<SubmitResult>;
  topSpacing?: number;
};

export default function AuthForm({
  title,
  buttonLabel,
  onSubmit,
  footerText,
  footerLinkLabel,
  footerHref,
  showForgotPassword = false,
  onResendVerification,
  topSpacing = 24,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit() {
    if (busy) return;

    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    setBusy(true);

    try {
      const result = await onSubmit(cleanEmail, password);

      if (result?.error) {
        setError(getFriendlyAuthError(result.error));
      }

      if (result?.success) {
        setSuccess(result.success);
      }
    } catch (err) {
      console.error("AUTH SUBMIT ERROR:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleResendVerification() {
    if (!onResendVerification || busy) return;

    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your email address first.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setBusy(true);

    try {
      const result = await onResendVerification(cleanEmail);

      if (result?.error) {
        setError(getFriendlyAuthError(result.error));
      }

      if (result?.success) {
        setSuccess(result.success);
      }
    } catch {
      setError("Unable to resend email. Please try again.");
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
        contentContainerStyle={[
          styles.container,
          { paddingTop: topSpacing },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>{title}</Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
          value={email}
          onChangeText={setEmail}
          editable={!busy}
        />

        <View style={styles.passwordContainer}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Password"
            placeholderTextColor={colors.muted}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoComplete="password"
            value={password}
            onChangeText={setPassword}
            editable={!busy}
          />

          <Pressable
            onPress={() => setShowPassword(!showPassword)}
            disabled={busy}
            style={styles.toggleButton}
          >
            <Text style={{ color: colors.primary }}>
              {showPassword ? "Hide" : "Show"}
            </Text>
          </Pressable>
        </View>

        {showForgotPassword && (
          <View style={{ alignItems: "flex-end", marginBottom: 12 }}>
            <Link
              href="/forgot-password"
              style={{ color: colors.primary, fontWeight: "600" }}
            >
              Forgot Password?
            </Link>
          </View>
        )}

        {error && <Text style={styles.error}>{error}</Text>}
        {success && <Text style={styles.success}>{success}</Text>}

        <Pressable
          style={[styles.button, busy && { opacity: 0.6 }]}
          onPress={handleSubmit}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>{buttonLabel}</Text>
          )}
        </Pressable>

        {onResendVerification && (
          <Pressable
            onPress={handleResendVerification}
            disabled={busy}
            style={{ marginTop: 16, alignItems: "center" }}
          >
            <Text style={{ color: colors.primary, fontWeight: "600" }}>
              Didn&apos;t receive the confirmation email? Resend
            </Text>
          </Pressable>
        )}

        <View style={styles.footer}>
          <Text style={{ color: colors.muted }}>{footerText} </Text>

          <Link
            href={footerHref}
            style={{ color: colors.primary, fontWeight: "bold" }}
          >
            {footerLinkLabel}
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: {
      flexGrow: 1,
      justifyContent: "center",
      paddingHorizontal: 24,
      paddingBottom: 24,
    },
    title: {
      color: colors.text,
      fontSize: 22,
      textAlign: "center",
      marginBottom: 28,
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
    passwordContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 10,
      marginBottom: 12,
    },
    passwordInput: {
      flex: 1,
      color: colors.text,
      padding: 14,
      fontSize: 16,
    },
    toggleButton: {
      paddingHorizontal: 14,
    },
    error: {
      color: colors.error,
      marginBottom: 12,
    },
    success: {
      color: "#16A34A",
      marginBottom: 12,
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      padding: 15,
      alignItems: "center",
      marginTop: 4,
    },
    buttonText: {
      color: "#fff",
      fontSize: 16,
      fontWeight: "bold",
    },
    footer: {
      flexDirection: "row",
      justifyContent: "center",
      marginTop: 20,
    },
  });
