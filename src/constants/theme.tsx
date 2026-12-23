
import React, {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface Colors {
  background: string;
  card: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  primary: string;
  secondary: string;
  tertiary: string;
  soft: string;
  text: string;
  muted: string;
  error: string;
  success: string;
  onPrimary: string;
  onPrimarySoft: string;
  onPrimaryMuted: string;
  onPrimaryBorder: string;
}

interface ThemePalette {
  name: string;
  dark: Colors;
  light: Colors;
}

const themes: ThemePalette[] = [
  {
    name: "Midnight Ember",

    dark: {
      background: "#101014",
      card: "#1F1E26",
      surface: "#17171D",
      surfaceAlt: "#292731",
      border: "#34313D",

      primary: "#F07845",
      secondary: "#A78BFA",
      tertiary: "#B8A9D9",
      soft: "#342A2A",

      text: "#F5F1EB",
      muted: "#9996A1",

      error: "#F06464",
      success: "#65C99A",

      onPrimary: "#171116",
      onPrimarySoft: "rgba(23,17,22,0.15)",
      onPrimaryMuted: "rgba(23,17,22,0.75)",
      onPrimaryBorder: "rgba(23,17,22,0.25)",
    },

    light: {
      background: "#F5F1EB",
      card: "#FFFFFF",
      surface: "#ECE7E0",
      surfaceAlt: "#E3DDD5",
      border: "#D7CFC5",

      primary: "#D95F35",
      secondary: "#8065C5",
      tertiary: "#68788A",
      soft: "#D8CDBD",

      text: "#211E24",
      muted: "#77717A",

      error: "#D94E55",
      success: "#328B68",

      onPrimary: "#FFFFFF",
      onPrimarySoft: "rgba(255,255,255,0.15)",
      onPrimaryMuted: "rgba(255,255,255,0.8)",
      onPrimaryBorder: "rgba(255,255,255,0.3)",
    },
  },
];

const DEFAULT_THEME = 0;

interface ThemeContextType {
  colors: Colors;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: number) => void;
  selectedTheme: number;
  themeName: string;
}

const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined
);

export function ThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [selectedTheme, setSelectedTheme] = useState(DEFAULT_THEME);
  const [isDark, setIsDark] = useState(true);

  const activeTheme = themes[selectedTheme];
  const colors = activeTheme[isDark ? "dark" : "light"];

  const toggleTheme = () => {
    setIsDark((previous) => !previous);
  };

  const setTheme = (theme: number) => {
    if (
      Number.isInteger(theme) &&
      theme >= 0 &&
      theme < themes.length
    ) {
      setSelectedTheme(theme);
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        colors,
        isDark,
        toggleTheme,
        setTheme,
        selectedTheme,
        themeName: activeTheme.name,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}

export function useThemedStyles<T>(
  makeStyles: (colors: Colors) => T
): T {
  const { colors } = useTheme();

  return useMemo(
    () => makeStyles(colors),
    [colors, makeStyles]
  );
}

export function useStackOptions() {
  const { colors } = useTheme();

  return useMemo(
    () => ({
      headerStyle: {
        backgroundColor: colors.background,
      },
      headerTintColor: colors.text,
      headerTitleStyle: {
        fontWeight: "700" as const,
      },
      headerShadowVisible: false,
      contentStyle: {
        backgroundColor: colors.background,
      },
    }),
    [colors]
  );
}
