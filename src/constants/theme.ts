import { useMemo } from "react";
import { useColorScheme } from "react-native";

const dark = {
  background: "#101814",
  card: "#18231D",
  border: "#2A3A30",
  primary: "#8FCBB0",
  text: "#F3F7F3",
  muted: "#A5B4AA",
  error: "#FF7777",
  soft: "#23372C",
  onPrimary: "#102017",
  onPrimarySoft: "rgba(255,255,255,0.18)",
  onPrimaryMuted: "#D2E7DA",
  onPrimaryBorder: "rgba(255,255,255,0.2)",
};

const light: Colors = {
  background: "#F8F5ED",
  card: "#FFFFFF",
  border: "#E4E6DC",
  primary: "#244C3A",
  text: "#18221B",
  muted: "#6E796F",
  error: "#C73535",
  soft: "#DCEDE3",
  onPrimary: "#FFFFFF",
  onPrimarySoft: "rgba(255,255,255,0.18)",
  onPrimaryMuted: "#E0EEE5",
  onPrimaryBorder: "rgba(255,255,255,0.24)",
};

export type Colors = { [K in keyof typeof dark]: string };

export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme !== "light";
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
