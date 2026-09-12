/**
 * Iranian mobile helpers — Persian display in UI, Latin digits for API/DB.
 *
 * Accepted input forms (after digit latinization), e.g.:
 * 09149008000, 9149008000, +989149008000, 00989149008000, 989149008000, 0989149008000
 */

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"] as const;

/** Core local mobile: 9 + 9 digits. */
const LOCAL_MOBILE = /^9\d{9}$/;

/** Convert Persian/Arabic-Indic digits to Latin (0-9). */
export function toLatinDigits(input: string): string {
  return String(input)
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - "۰".charCodeAt(0)))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - "٠".charCodeAt(0)));
}

/** Convert Latin digits to Persian (۰-۹). Leaves other characters intact. */
export function toPersianDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]!);
}

/** Strip spaces / dashes / invisible chars; keep leading + and digits. */
export function sanitizePhoneInput(raw: string): string {
  const latin = toLatinDigits(raw).replace(/[\u200c\u200e\u200f\s\-()]/g, "");
  if (latin.startsWith("+")) {
    return `+${latin.slice(1).replace(/\D/g, "")}`;
  }
  return latin.replace(/\D/g, "");
}

/** Extract 10-digit local mobile (9XXXXXXXXX) from common Iran prefixes. */
export function extractIranLocalMobile(raw: string): string | null {
  let s = sanitizePhoneInput(raw);
  if (!s) return null;

  // Peel country / trunk prefixes until we reach 9XXXXXXXXX.
  for (let i = 0; i < 4; i++) {
    if (LOCAL_MOBILE.test(s)) return s;
    if (s.startsWith("+98")) {
      s = s.slice(3);
      continue;
    }
    if (s.startsWith("0098")) {
      s = s.slice(4);
      continue;
    }
    if (s.startsWith("98") && s.length > 10) {
      s = s.slice(2);
      continue;
    }
    if (s.startsWith("0") && s.length > 10) {
      s = s.slice(1);
      continue;
    }
    break;
  }
  return LOCAL_MOBILE.test(s) ? s : null;
}

/**
 * Matches the agreed family of formats:
 * ^(?:\+98|0098|98|0)?9\d{9}$  (also accepts stacked prefixes like 098… via extract)
 */
export function isValidIranMobile(raw: string): boolean {
  return extractIranLocalMobile(raw) !== null;
}

/** Normalize to Latin `09XXXXXXXXX` for DB. Empty input → "". Invalid → "". */
export function normalizeIranMobile(raw: string): string {
  const local = extractIranLocalMobile(raw);
  return local ? `0${local}` : "";
}

/** Display value for phone inputs (Persian digits). */
export function formatIranMobileForDisplay(raw: string): string {
  if (!raw?.trim()) return "";
  const normalized = normalizeIranMobile(raw);
  return toPersianDigits(normalized || sanitizePhoneInput(raw));
}
