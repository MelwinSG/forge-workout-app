import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import ForgeIntro from "../components/ForgeIntro";
import { AuthProvider, useAuth } from "../lib/auth";
import {
  ThemeProvider,
  useTheme,
} from "../constants/theme";

// Hold the native splash until the intro is ready to play
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [showIntro, setShowIntro] = useState(true);
  const hideIntro = useCallback(() => setShowIntro(false), []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <View style={{ flex: 1 }}>
          <RootNavigator />
          {showIntro && <ForgeIntro onDone={hideIntro} />}
        </View>
      </AuthProvider>
    </ThemeProvider>
  );
}

function RootNavigator() {
  const { session, loading, profileComplete } = useAuth();
  const { colors, isDark } = useTheme();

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
        <StatusBar style={isDark ? "light" : "dark"} />

        <ActivityIndicator
          color={colors.primary}
          size="large"
        />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        <Stack.Protected guard={!!session && profileComplete}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>

        <Stack.Protected guard={!!session && !profileComplete}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>

        <Stack.Protected guard={!session}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
