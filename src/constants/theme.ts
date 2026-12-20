import { useMemo } from "react";
import { useColorScheme } from "react-native";

const dark = {
  background: "#0f0f14",
  card: "#1a1a22",
  border: "#2a2a35",
  primary: "#ff6b35",
  text: "#ffffff",
  muted: "#aaaaaa",
  error: "#ff5c5c",
};

const light: Colors = {
  background: "#f4f4f7",
  card: "#ffffff",
  border: "#dcdce4",
  primary: "#ff6b35",
  text: "#14141a",
  muted: "#6b6b78",
  error: "#d93025",
};

export type Colors = { [K in keyof typeof dark]: string };

export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme !== "light"; // dark is the default if the OS doesn't report one
  return { colors: isDark ? (dark as Colors) : light, isDark };
}

/** Build a StyleSheet from the current palette. Pass a module-level factory. */
export function useThemedStyles<T>(factory: (colors: Colors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [factory, colors]);
}

/** Shared header/screen options for the nested Stack layouts. */
export function useStackOptions() {
  const { colors } = useTheme();
  return {
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.text,
    headerShadowVisible: false,
    contentStyle: { backgroundColor: colors.background },
  };
}