import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#fafaf8",
    foreground: "#0b1628",
    card: "#ffffff",
    cardForeground: "#0b1628",
    primary: "#2c8736",
    primaryForeground: "#ffffff",
    secondary: "#e7f2e6",
    secondaryForeground: "#254326",
    muted: "#ecebe6",
    mutedForeground: "#56647a",
    destructive: "#d40924",
    destructiveForeground: "#ffffff",
    border: "#e3e2dc",
    input: "#efeee9",
  },
  dark: {
    background: "#09120b",
    foreground: "#eef4ee",
    card: "#121e14",
    cardForeground: "#eef4ee",
    primary: "#5bbe62",
    primaryForeground: "#061308",
    secondary: "#1c2b1f",
    secondaryForeground: "#eef4ee",
    muted: "#1c2b1f",
    mutedForeground: "#a4b7a7",
    destructive: "#fa6863",
    destructiveForeground: "#1a0504",
    border: "#253127",
    input: "#1c2b1f",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

// Cresia's own tones beyond the semantic set: the header band and the income, expense and warning marks.
export const brand = {
  light: { bandTop: "#237a2d", bandMid: "#2c8736", onBand: "#ffffff", income: "#2c8736", expense: "#c53637", warning: "#8f5f00", mark: "#68ae8c" },
  dark: { bandTop: "#0d4a22", bandMid: "#0d4a22", onBand: "#ffffff", income: "#5bbe62", expense: "#fa6863", warning: "#edb345", mark: "#68ae8c" },
} as const;

export function useBrand() {
  return brand[useAppColorScheme()];
}
