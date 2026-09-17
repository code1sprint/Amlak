/**
 * Client-side password checks aligned with Backend/internal/security/password.go
 * and DefaultPolicy defaults.
 */

import type { SecurityPolicy } from "@/types";

export type PasswordPolicyRules = Pick<
  SecurityPolicy,
  | "passwordMinLength"
  | "passwordRequireLetter"
  | "passwordRequireNumber"
  | "passwordRequireSpecial"
>;

/** Mirrors Backend DefaultPolicy password rules. */
export const DEFAULT_PASSWORD_POLICY: PasswordPolicyRules = {
  passwordMinLength: 8,
  passwordRequireLetter: true,
  passwordRequireNumber: false,
  passwordRequireSpecial: false,
};

export function normalizePasswordPolicy(
  policy?: PasswordPolicyRules | null,
): PasswordPolicyRules {
  const minLen = Math.max(
    6,
    policy?.passwordMinLength ?? DEFAULT_PASSWORD_POLICY.passwordMinLength,
  );
  return {
    passwordMinLength: minLen,
    passwordRequireLetter:
      policy?.passwordRequireLetter ??
      DEFAULT_PASSWORD_POLICY.passwordRequireLetter,
    passwordRequireNumber:
      policy?.passwordRequireNumber ??
      DEFAULT_PASSWORD_POLICY.passwordRequireNumber,
    passwordRequireSpecial:
      policy?.passwordRequireSpecial ??
      DEFAULT_PASSWORD_POLICY.passwordRequireSpecial,
  };
}

/** Short hint suitable for placeholders / helper text. */
export function passwordPolicyHint(
  policy?: PasswordPolicyRules | null,
): string {
  const p = normalizePasswordPolicy(policy);
  const parts = [`حداقل ${p.passwordMinLength} نویسه`];
  if (p.passwordRequireLetter) {
    parts.push("حرف بزرگ و کوچک انگلیسی");
  }
  if (p.passwordRequireNumber) parts.push("عدد");
  if (p.passwordRequireSpecial) parts.push("نویسهٔ ویژه");
  if (parts.length === 1) return parts[0];
  return `${parts[0]}؛ الزام: ${parts.slice(1).join("، ")}`;
}

/**
 * Returns a Persian error message if invalid, otherwise null.
 * Empty string is treated as invalid (caller should skip when optional).
 */
export function validatePasswordAgainstPolicy(
  password: string,
  policy?: PasswordPolicyRules | null,
): string | null {
  const p = normalizePasswordPolicy(policy);
  if (password.length < p.passwordMinLength) {
    return `رمز عبور باید حداقل ${p.passwordMinLength} نویسه باشد`;
  }

  let hasUpper = false;
  let hasLower = false;
  let hasNumber = false;
  let hasSpecial = false;
  for (const ch of password) {
    if (/[a-z]/.test(ch)) {
      hasLower = true;
    } else if (/[A-Z]/.test(ch)) {
      hasUpper = true;
    } else if (/\p{L}/u.test(ch)) {
      return "رمز عبور فقط می‌تواند شامل حروف انگلیسی باشد";
    } else if (/\p{N}/u.test(ch)) {
      hasNumber = true;
    } else if (/[\p{P}\p{S}]/u.test(ch)) {
      hasSpecial = true;
    }
  }

  if (p.passwordRequireLetter && (!hasLower || !hasUpper)) {
    return "رمز عبور باید حداقل یک حرف بزرگ و یک حرف کوچک انگلیسی داشته باشد";
  }
  if (p.passwordRequireNumber && !hasNumber) {
    return "رمز عبور باید حداقل یک عدد داشته باشد";
  }
  if (p.passwordRequireSpecial && !hasSpecial) {
    return "رمز عبور باید حداقل یک نویسهٔ ویژه داشته باشد";
  }
  return null;
}
