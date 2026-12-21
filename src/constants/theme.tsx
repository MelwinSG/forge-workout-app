import React, {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

// ==========================================
// TEMPORARY THEME PREVIEW
// Change this value to preview another theme
// ==========================================

const DEFAULT_THEME = 6;

// 0 = FORGE Hybrid
// 1 = FORGE Royale
// 2 = FORGE Forest
// 3 = Midnight Neon
// 4 = Crimson Edge
// 5 = Charcoal Coral & Bone
// ==========================================
// COLORS INTERFACE
// ==========================================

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

// ==========================================
// THEME PALETTES
// ==========================================

const themes: ThemePalette[] = [
  // 0 - FORGE HYBRID
  {
    name: "FORGE Hybrid",
    dark: {
      background: "#11121C",
      card: "#1A1B2A",
      surface: "#20213A",
      surfaceAlt: "#292A40",
      border: "#34354D",
      primary: "#FF7138",
      secondary: "#9565FF",
      tertiary: "#55C9FF",
      soft: "#B9A7D8",
      text: "#F5F4FA",
      muted: "#A1A2B5",
      error: "#FF5B65",
      success: "#55D6A0",
      onPrimary: "#11121C",
      onPrimarySoft: "rgba(17,18,28,0.15)",
      onPrimaryMuted: "rgba(17,18,28,0.75)",
      onPrimaryBorder: "rgba(17,18,28,0.25)",
    },
    light: {
      background: "#F5F4FA",
      card: "#FFFFFF",
      surface: "#EBEAF4",
      surfaceAlt: "#E2E1EF",
      border: "#D7D5E5",
      primary: "#F05B28",
      secondary: "#8050E8",
      tertiary: "#159BCB",
      soft: "#B9A7D8",
      text: "#191827",
      muted: "#77768A",
      error: "#D93645",
      success: "#209D70",
      onPrimary: "#FFFFFF",
      onPrimarySoft: "rgba(255,255,255,0.18)",
      onPrimaryMuted: "rgba(255,255,255,0.85)",
      onPrimaryBorder: "rgba(255,255,255,0.3)",
    },
  },

  // 1 - FORGE ROYALE
  {
    name: "FORGE Royale",
    dark: {
      background: "#100F1D",
      card: "#211C35",
      surface: "#2B2545",
      surfaceAlt: "#352D52",
      border: "#453A65",
      primary: "#A78BFA",
      secondary: "#F0ABFC",
      tertiary: "#60A5FA",
      soft: "#C4B5FD",
      text: "#F9F7FF",
      muted: "#AAA2C0",
      error: "#FB7185",
      success: "#6EE7B7",
      onPrimary: "#171329",
      onPrimarySoft: "rgba(23,19,41,0.15)",
      onPrimaryMuted: "rgba(23,19,41,0.75)",
      onPrimaryBorder: "rgba(23,19,41,0.25)",
    },
    light: {
      background: "#F7F5FF",
      card: "#FFFFFF",
      surface: "#EEEAFB",
      surfaceAlt: "#E5DFFA",
      border: "#D9D0F0",
      primary: "#7C3AED",
      secondary: "#C026D3",
      tertiary: "#2563EB",
      soft: "#C4B5FD",
      text: "#171329",
      muted: "#77718C",
      error: "#DC3545",
      success: "#159B70",
      onPrimary: "#FFFFFF",
      onPrimarySoft: "rgba(255,255,255,0.18)",
      onPrimaryMuted: "rgba(255,255,255,0.85)",
      onPrimaryBorder: "rgba(255,255,255,0.3)",
    },
  },

  // 2 - FORGE FOREST
  {
    name: "FORGE Forest",
    dark: {
      background: "#101B18",
      card: "#1B3028",
      surface: "#234034",
      surfaceAlt: "#2C4B3C",
      border: "#3A5D4A",
      primary: "#55D6A0",
      secondary: "#B5E48C",
      tertiary: "#65C7D0",
      soft: "#B7C9A8",
      text: "#F0FFF7",
      muted: "#A2B9AC",
      error: "#FF6B6B",
      success: "#55D6A0",
      onPrimary: "#10251B",
      onPrimarySoft: "rgba(16,37,27,0.15)",
      onPrimaryMuted: "rgba(16,37,27,0.75)",
      onPrimaryBorder: "rgba(16,37,27,0.25)",
    },
    light: {
      background: "#F1F8F3",
      card: "#FFFFFF",
      surface: "#E5F1E8",
      surfaceAlt: "#D8EBDD",
      border: "#C6DDCD",
      primary: "#21865B",
      secondary: "#79A94A",
      tertiary: "#279BA5",
      soft: "#B7C9A8",
      text: "#17291F",
      muted: "#71877A",
      error: "#D93645",
      success: "#21865B",
      onPrimary: "#FFFFFF",
      onPrimarySoft: "rgba(255,255,255,0.18)",
      onPrimaryMuted: "rgba(255,255,255,0.85)",
      onPrimaryBorder: "rgba(255,255,255,0.3)",
    },
  },

  // 3 - MIDNIGHT NEON
  {
    name: "Midnight Neon",
    dark: {
      background: "#0B1020",
      card: "#171F38",
      surface: "#202B49",
      surfaceAlt: "#293655",
      border: "#35476A",
      primary: "#00E5FF",
      secondary: "#B026FF",
      tertiary: "#FF3D81",
      soft: "#8BA8C9",
      text: "#F5FAFF",
      muted: "#9BAAC5",
      error: "#FF5B65",
      success: "#39E6A5",
      onPrimary: "#07131C",
      onPrimarySoft: "rgba(7,19,28,0.15)",
      onPrimaryMuted: "rgba(7,19,28,0.75)",
      onPrimaryBorder: "rgba(7,19,28,0.25)",
    },
    light: {
      background: "#F0F7FF",
      card: "#FFFFFF",
      surface: "#E3EDFA",
      surfaceAlt: "#D8E6F7",
      border: "#C8D9ED",
      primary: "#0099B8",
      secondary: "#8528C9",
      tertiary: "#DB2777",
      soft: "#8BA8C9",
      text: "#10172A",
      muted: "#71809A",
      error: "#D93645",
      success: "#159B70",
      onPrimary: "#FFFFFF",
      onPrimarySoft: "rgba(255,255,255,0.18)",
      onPrimaryMuted: "rgba(255,255,255,0.85)",
      onPrimaryBorder: "rgba(255,255,255,0.3)",
    },
  },

  // 4 - CRIMSON EDGE
  {
    name: "Crimson Edge",
    dark: {
      background: "#171014",
      card: "#2B1A21",
      surface: "#38212B",
      surfaceAlt: "#472A35",
      border: "#593441",
      primary: "#FF4D67",
      secondary: "#FF9F43",
      tertiary: "#C084FC",
      soft: "#D6A0AC",
      text: "#FFF5F5",
      muted: "#BCA3AA",
      error: "#FF6B6B",
      success: "#55D6A0",
      onPrimary: "#25151A",
      onPrimarySoft: "rgba(37,21,26,0.15)",
      onPrimaryMuted: "rgba(37,21,26,0.75)",
      onPrimaryBorder: "rgba(37,21,26,0.25)",
    },
    light: {
      background: "#FFF5F5",
      card: "#FFFFFF",
      surface: "#F9E8EC",
      surfaceAlt: "#F2DCE2",
      border: "#E9C8D1",
      primary: "#DC294B",
      secondary: "#E88726",
      tertiary: "#9333EA",
      soft: "#D6A0AC",
      text: "#25151A",
      muted: "#88727A",
      error: "#C9273F",
      success: "#209D70",
      onPrimary: "#FFFFFF",
      onPrimarySoft: "rgba(255,255,255,0.18)",
      onPrimaryMuted: "rgba(255,255,255,0.85)",
      onPrimaryBorder: "rgba(255,255,255,0.3)",
    },
  },
  // 5 - CHARCOAL CORAL & BONE
{
  name: "Charcoal Coral & Bone",

  dark: {
    background: "#17191C",
    card: "#22262A",
    surface: "#2B3035",
    surfaceAlt: "#343A40",
    border: "#41484F",

    primary: "#FF6B5E",
    secondary: "#D98B78",
    tertiary: "#A8B8C0",
    soft: "#D8CBB7",

    text: "#F3EEE5",
    muted: "#AAA49A",

    error: "#E85D65",
    success: "#78B99A",

    onPrimary: "#FFFFFF",
    onPrimarySoft: "rgba(255,255,255,0.18)",
    onPrimaryMuted: "rgba(255,255,255,0.85)",
    onPrimaryBorder: "rgba(255,255,255,0.3)",
  },

  light: {
    background: "#F3EEE5",
    card: "#FFFCF6",
    surface: "#E9E2D6",
    surfaceAlt: "#DED5C7",
    border: "#D2C8B9",

    primary: "#E85D50",
    secondary: "#B96F61",
    tertiary: "#596B75",
    soft: "#A89A86",

    text: "#242629",
    muted: "#77736D",

    error: "#D93645",
    success: "#328567",

    onPrimary: "#FFFFFF",
    onPrimarySoft: "rgba(255,255,255,0.18)",
    onPrimaryMuted: "rgba(255,255,255,0.85)",
    onPrimaryBorder: "rgba(255,255,255,0.3)",
  },
},
// 5 - FORGE MIDNIGHT CHARCOAL
{
  name: "FORGE Midnight",

  dark: {
    // Backgrounds
    background: "#111018",
    card: "#1B1A24",
    surface: "#242331",
    surfaceAlt: "#2E2B3B",
    border: "#3A3648",

    // Brand colours
    primary: "#FF704F",
    secondary: "#9B83D5",
    tertiary: "#A9B2C3",
    soft: "#D8CDBD",

    // Text
    text: "#F2EEE8",
    muted: "#A5A0AD",

    // Status
    error: "#F06464",
    success: "#72C6A0",

    // Primary button content
    onPrimary: "#19131A",
    onPrimarySoft: "rgba(25,19,26,0.15)",
    onPrimaryMuted: "rgba(25,19,26,0.75)",
    onPrimaryBorder: "rgba(25,19,26,0.25)",
  },

  light: {
    // Backgrounds
    background: "#F2EEE8",
    card: "#FFFCF7",
    surface: "#E9E3DD",
    surfaceAlt: "#DED7D0",
    border: "#D3CBC4",

    // Brand colours
    primary: "#E95F43",
    secondary: "#8066BD",
    tertiary: "#65778A",
    soft: "#A99A89",

    // Text
    text: "#211E26",
    muted: "#79737B",

    // Status
    error: "#D94E55",
    success: "#328B68",

    // Primary button content
    onPrimary: "#FFFFFF",
    onPrimarySoft: "rgba(255,255,255,0.18)",
    onPrimaryMuted: "rgba(255,255,255,0.85)",
    onPrimaryBorder: "rgba(255,255,255,0.3)",
  },
},
];

// ==========================================
// THEME CONTEXT
// ==========================================

interface ThemeContextType {
  colors: Colors;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: number) => void;
  selectedTheme: number;
  themeName: string;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [selectedTheme, setSelectedTheme] = useState(
    Math.max(0, Math.min(DEFAULT_THEME, themes.length - 1))
  );

  const [isDark, setIsDark] = useState(true);

  const activeTheme = themes[selectedTheme];

  const colors = activeTheme[isDark ? "dark" : "light"];

  const toggleTheme = () => {
    setIsDark((previous) => !previous);
  };

  const setTheme = (theme: number) => {
    if (Number.isInteger(theme) && theme >= 0 && theme < themes.length) {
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

// ==========================================
// ACCESS CURRENT THEME
// ==========================================

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}

// ==========================================
// DYNAMIC STYLES
// ==========================================

export function useThemedStyles<T>(
  makeStyles: (colors: Colors) => T
): T {
  const { colors } = useTheme();

  return useMemo(() => makeStyles(colors), [colors, makeStyles]);
}

// ==========================================
// NAVIGATION HEADER STYLING
// ==========================================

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