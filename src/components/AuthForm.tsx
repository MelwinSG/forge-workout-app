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

type Props = {
  title: string;
  buttonLabel: string;
  onSubmit: (email: string, password: string) => Promise<string | null>;
  footerText: string;
  footerLinkLabel: string;
  footerHref: Href;
};

export default function AuthForm({
  title,
  buttonLabel,
  onSubmit,
  footerText,
  footerLinkLabel,
  footerHref,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setError(null);
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setBusy(true);
    const message = await onSubmit(email.trim(), password);
    setBusy(false);
    if (message) setError(message);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.logo}>FORGE</Text>
        <Text style={styles.title}>{title}</Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password (min 6 characters)"
          placeholderTextColor={colors.muted}
          secureTextEntry
          autoCapitalize="none"
          value={password}
          onChangeText={setPassword}
        />

        {error && <Text style={styles.error}>{error}</Text>}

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

        <View style={styles.footer}>
          <Text style={{ color: colors.muted }}>{footerText} </Text>
          <Link href={footerHref} style={{ color: colors.primary, fontWeight: "bold" }}>
            {footerLinkLabel}
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: { flexGrow: 1, justifyContent: "center", padding: 24 },
    logo: { color: colors.primary, fontSize: 44, fontWeight: "bold", textAlign: "center" },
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
    error: { color: colors.error, marginBottom: 12 },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      padding: 15,
      alignItems: "center",
      marginTop: 4,
    },
    buttonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
    footer: { flexDirection: "row", justifyContent: "center", marginTop: 20 },
  });