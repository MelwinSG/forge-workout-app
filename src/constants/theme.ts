import { useMemo } from "react";
import { useColorScheme } from "react-native";

const dark = {
  background: "#17191F",
  card: "#2C3039",
  border: "#3A3F49",
  primary: "#C6F464",
  text: "#F5F5F5",
  muted: "#A0A5B1",
  error: "#FF6B6B",
};

const light: Colors = {
  background: "#F5F6F2",
  card: "#FFFFFF",
  border: "#E1E5DA",
  primary: "#6F9825",
  text: "#20241B",
  muted: "#73796D",
  error: "#D93025",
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
