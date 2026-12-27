export type ThemeMode = "dark" | "light";

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface BrandPreset {
  id: string;
  labelKey: "neonGreen" | "electricLime" | "amberGold" | "iceCyan" | "crimsonPulse";
  hex: string;
}

export const DEFAULT_ACCENT_HEX = "#39ff14";
export const DEFAULT_THEME_MODE: ThemeMode = "light";

export const BRAND_PRESETS: readonly BrandPreset[] = [
  { id: "neon-green", labelKey: "neonGreen", hex: "#39ff14" },
  { id: "electric-lime", labelKey: "electricLime", hex: "#a3e635" },
  { id: "amber-gold", labelKey: "amberGold", hex: "#f59e0b" },
  { id: "ice-cyan", labelKey: "iceCyan", hex: "#06b6d4" },
  { id: "crimson-pulse", labelKey: "crimsonPulse", hex: "#ef4444" },
] as const;

const HEX_PATTERN = /^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

/** Parse a 3- or 6-digit hex color string into normalized #rrggbb and RGB channels. */
export function normalizeHexColor(input: string): string | null {
  const trimmed = input.trim();
  const match = HEX_PATTERN.exec(trimmed);
  if (!match) return null;

  const raw = match[1]!;
  const expanded =
    raw.length === 3
      ? raw
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : raw;

  return `#${expanded.toLowerCase()}`;
}

export function hexToRgb(hex: string): RgbColor | null {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return null;

  return {
    r: Number.parseInt(normalized.slice(1, 3), 16),
    g: Number.parseInt(normalized.slice(3, 5), 16),
    b: Number.parseInt(normalized.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

function linearizeChannel(channel255: number): number {
  const srgb = channel255 / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.1 relative luminance in [0, 1]. */
export function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) {
    throw new Error(`Invalid hex color: ${hex}`);
  }
  const r = linearizeChannel(rgb.r);
  const g = linearizeChannel(rgb.g);
  const b = linearizeChannel(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.1 contrast ratio in [1, 21]. */
export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Choose dark or white foreground text for maximum contrast on a given fill. */
export function pickReadableForeground(backgroundHex: string): string {
  const darkInk = "#041102";
  const lightInk = "#ffffff";
  return contrastRatio(darkInk, backgroundHex) >= contrastRatio(lightInk, backgroundHex)
    ? darkInk
    : lightInk;
}

function mixRgb(a: RgbColor, b: RgbColor, t: number): RgbColor {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

/**
 * Adjust an owner-chosen accent color so text/links rendered on `surfaceHex`
 * always meet at least `minRatio` (WCAG AA 4.5:1 by default).
 */
export function ensureReadableTextColor(
  accentHex: string,
  surfaceHex: string,
  minRatio = 4.5,
): string {
  const normalizedAccent = normalizeHexColor(accentHex) ?? DEFAULT_ACCENT_HEX;
  if (contrastRatio(normalizedAccent, surfaceHex) >= minRatio) {
    return normalizedAccent;
  }

  const accentRgb = hexToRgb(normalizedAccent)!;
  const surfaceLum = relativeLuminance(surfaceHex);
  const targetRgb: RgbColor =
    surfaceLum > 0.5 ? { r: 4, g: 24, b: 8 } : { r: 244, g: 255, b: 246 };

  // Binary search blend factor towards dark or light endpoint for minimal hue shift.
  let low = 0;
  let high = 1;
  let best = rgbToHex(targetRgb);

  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    const candidate = rgbToHex(mixRgb(accentRgb, targetRgb, mid));
    if (contrastRatio(candidate, surfaceHex) >= minRatio) {
      best = candidate;
      high = mid;
    } else {
      low = mid;
    }
  }

  return best;
}

export interface ResolvedThemeTokens {
  theme: ThemeMode;
  accentHex: string;
  accentForegroundHex: string;
  accentTextHex: string;
  bgHex: string;
  surfaceHex: string;
  surfaceAltHex: string;
  fgHex: string;
  mutedHex: string;
  borderHex: string;
  cssVariables: Record<string, string>;
  contrastMetrics: {
    bodyOnSurface: number;
    accentFgOnAccent: number;
    accentTextOnSurface: number;
  };
}

const DARK_PALETTE = {
  bgHex: "#050706",
  surfaceHex: "#0c110e",
  surfaceAltHex: "#141d18",
  fgHex: "#f4f7f5",
  mutedHex: "#a3b3aa",
  borderHex: "#24312a",
} as const;

const LIGHT_PALETTE = {
  bgHex: "#f4f7f5",
  surfaceHex: "#ffffff",
  surfaceAltHex: "#e9f0ec",
  fgHex: "#0a120d",
  mutedHex: "#44544b",
  borderHex: "#cbd8d1",
} as const;

/** Resolve complete theme CSS variables with guaranteed readable contrast. */
export function resolveThemeTokens(
  theme: ThemeMode,
  requestedAccentHex: string = DEFAULT_ACCENT_HEX,
): ResolvedThemeTokens {
  const base = theme === "dark" ? DARK_PALETTE : LIGHT_PALETTE;
  const accentHex = normalizeHexColor(requestedAccentHex) ?? DEFAULT_ACCENT_HEX;
  const accentForegroundHex = pickReadableForeground(accentHex);
  const accentTextHex = ensureReadableTextColor(accentHex, base.surfaceHex, 4.5);

  const cssVariables: Record<string, string> = {
    "--bg": base.bgHex,
    "--surface": base.surfaceHex,
    "--surface-alt": base.surfaceAltHex,
    "--fg": base.fgHex,
    "--muted": base.mutedHex,
    "--border": base.borderHex,
    "--brand-accent": accentHex,
    "--brand-accent-fg": accentForegroundHex,
    "--brand-accent-text": accentTextHex,
  };

  return {
    theme,
    accentHex,
    accentForegroundHex,
    accentTextHex,
    ...base,
    cssVariables,
    contrastMetrics: {
      bodyOnSurface: Number(contrastRatio(base.fgHex, base.surfaceHex).toFixed(2)),
      accentFgOnAccent: Number(contrastRatio(accentForegroundHex, accentHex).toFixed(2)),
      accentTextOnSurface: Number(contrastRatio(accentTextHex, base.surfaceHex).toFixed(2)),
    },
  };
}
