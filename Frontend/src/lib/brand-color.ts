/**
 * Resolves and applies theme-aware CSS brand tokens from the agency's configured primary color.
 *
 * Curated presets (`#480010` Burgundy Premium, `#183354` Classic Navy) activate full
 * calibrated OKLCH palettes in `globals.css` (via `:root` / `.dark` or `[data-palette="navy"]`).
 * Custom hex colors fall back to `--agency-brand-primary` / `--agency-brand-primary-dark`,
 * lifting low-luminance colors so dark mode stays legible.
 */

const DARK_SURFACE_MIN_LUMINANCE = 0.22;

export type AgencyColorPalette = "burgundy" | "navy";

export interface AgencyColorPreset {
  id: AgencyColorPalette;
  name: string;
  englishName: string;
  description: string;
  primaryHex: string;
  secondaryHex: string;
  surfaceHex: string;
}

export const AGENCY_COLOR_PRESETS: readonly AgencyColorPreset[] = [
  {
    id: "burgundy",
    name: "زرشکی سلطنتی",
    englishName: "Burgundy Premium",
    description: "هویت اصیل، لوکس و گرم",
    primaryHex: "#480010",
    secondaryHex: "#702020",
    surfaceHex: "#FAF5F6",
  },
  {
    id: "navy",
    name: "سرمه‌ای لاجوردی",
    englishName: "Classic Navy",
    description: "رسمی، آرام و خوانا برای کار طولانی",
    primaryHex: "#183354",
    secondaryHex: "#254B7A",
    surfaceHex: "#F2F5F9",
  },
] as const;

export interface AgencyBrandTokens {
  agencyPrimary: string;
  palette: AgencyColorPalette | null;
  brandPrimaryLight: string | null;
  brandPrimaryDark: string | null;
}

function normalizeHex(input: string): string | null {
  const trimmed = input.trim();
  const shortMatch = /^#([0-9a-fA-F]{3})$/.exec(trimmed);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split("");
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return null;
}

/** Formats any valid 3/6-digit hex into lowercase `#rrggbb` for `<input type="color">`. */
export function toColorInputValue(
  hex: string | undefined,
  fallback = "#480010",
): string {
  return normalizeHex(hex ?? "") ?? normalizeHex(fallback) ?? "#480010";
}

function relativeLuminance(hex6: string): number {
  const r = parseInt(hex6.slice(1, 3), 16) / 255;
  const g = parseInt(hex6.slice(3, 5), 16) / 255;
  const b = parseInt(hex6.slice(5, 7), 16) / 255;
  const linearize = (c: number) =>
    c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return (
    0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
  );
}

export function resolveAgencyBrandTokens(
  hex: string | undefined,
  defaultColor = "#480010",
): AgencyBrandTokens {
  const trimmed = (hex ?? "").trim();
  const color = trimmed || defaultColor;
  const normalized = normalizeHex(color);
  const normalizedDefault = normalizeHex(defaultColor);

  // Keep calibrated `:root` and `.dark` OKLCH tokens from `globals.css` when using default.
  if (
    !trimmed ||
    (normalized && normalizedDefault && normalized === normalizedDefault)
  ) {
    return {
      agencyPrimary: defaultColor,
      palette: null,
      brandPrimaryLight: null,
      brandPrimaryDark: null,
    };
  }

  if (normalized) {
    const matchedPreset = AGENCY_COLOR_PRESETS.find(
      (preset) =>
        preset.id !== "burgundy" &&
        normalizeHex(preset.primaryHex) === normalized,
    );
    if (matchedPreset) {
      return {
        agencyPrimary: matchedPreset.primaryHex,
        palette: matchedPreset.id,
        brandPrimaryLight: null,
        brandPrimaryDark: null,
      };
    }
  }

  const isDarkColor =
    normalized === null ||
    relativeLuminance(normalized) < DARK_SURFACE_MIN_LUMINANCE;

  return {
    agencyPrimary: color,
    palette: null,
    brandPrimaryLight: color,
    brandPrimaryDark: isDarkColor
      ? `color-mix(in oklab, ${color} 45%, white)`
      : color,
  };
}

export function applyAgencyBrandTokens(
  hex: string | undefined,
  defaultColor = "#480010",
  root: HTMLElement | undefined = typeof document !== "undefined"
    ? document.documentElement
    : undefined,
): AgencyBrandTokens {
  const tokens = resolveAgencyBrandTokens(hex, defaultColor);
  if (!root) return tokens;

  // Never set `--brand-primary` or `--primary` inline on `<html>` — that would
  // override `.dark` and `[data-palette]` tokens in `globals.css`.
  root.style.removeProperty("--brand-primary");
  root.style.removeProperty("--primary");
  root.style.setProperty("--agency-primary", tokens.agencyPrimary);

  if (tokens.palette) {
    root.dataset.palette = tokens.palette;
  } else {
    delete root.dataset.palette;
  }

  if (tokens.brandPrimaryLight) {
    root.style.setProperty("--agency-brand-primary", tokens.brandPrimaryLight);
  } else {
    root.style.removeProperty("--agency-brand-primary");
  }

  if (tokens.brandPrimaryDark) {
    root.style.setProperty(
      "--agency-brand-primary-dark",
      tokens.brandPrimaryDark,
    );
  } else {
    root.style.removeProperty("--agency-brand-primary-dark");
  }

  return tokens;
}
