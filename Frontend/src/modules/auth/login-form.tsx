"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  EyeIcon,
  EyeOffIcon,
  Loader2,
  LockIcon,
  LogInIcon,
  MailIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useUserStore } from "@/store/user-store";
import { getDemoUserForRole, DEMO_PASSWORD } from "@/services/auth-service";
import { USER_ROLE_LABELS, ROLE_DESCRIPTIONS, USER_ROLE_COLORS } from "@/constants";
import { UserRole } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Roles exposed as quick-login cards. */
const QUICK_ROLES: UserRole[] = [
  UserRole.SUPER_ADMIN,
  UserRole.MANAGER,
  UserRole.CONSULTANT,
  UserRole.ASSISTANT,
];

interface LoginFormProps {
  /** Called after a successful login; defaults to router.replace. */
  onSuccess?: () => void;
}

/**
 * Login form with email/password validation, inline errors, a loading state,
 * and "quick login" role cards that pre-fill demo credentials and submit.
 */
export function LoginForm({ onSuccess }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const login = useUserStore((s) => s.login);
  const authLoading = useUserStore((s) => s.authLoading);
  const authError = useUserStore((s) => s.authError);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState(DEMO_PASSWORD);
  const [showPassword, setShowPassword] = React.useState(false);
  const [touched, setTouched] = React.useState(false);

  // Redirect already-authenticated visitors away from the login page.
  React.useEffect(() => {
    if (isAuthenticated) {
      const redirect = searchParams.get("redirect");
      router.replace(redirect ? decodeURIComponent(redirect) : "/dashboard");
    }
  }, [isAuthenticated, router, searchParams]);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const passwordValid = password.length > 0;
  const formValid = emailValid && passwordValid;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!formValid) return;
    try {
      const user = await login(email, password);
      toast.success(`خوش آمدید، ${user.name}`);
      const redirect = searchParams.get("redirect");
      if (onSuccess) {
        onSuccess();
      } else {
        router.replace(redirect ? decodeURIComponent(redirect) : "/dashboard");
      }
    } catch {
      /* error already surfaced via authError in the store */
    }
  }

  /** Quick-login: resolve a representative demo account and sign in. */
  async function handleQuickLogin(role: UserRole) {
    const demo = await getDemoUserForRole(role);
    if (!demo) {
      toast.error("حساب دمو برای این نقش یافت نشد");
      return;
    }
    setEmail(demo.email);
    setPassword(DEMO_PASSWORD);
    try {
      const user = await login(demo.email, DEMO_PASSWORD);
      toast.success(`خوش آمدید، ${user.name}`);
      const redirect = searchParams.get("redirect");
      router.replace(redirect ? decodeURIComponent(redirect) : "/dashboard");
    } catch {
      /* surfaced via authError */
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Email */}
        <div className="space-y-1.5">
          <Label htmlFor="email">ایمیل</Label>
          <div className="relative">
            <MailIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              placeholder="name@paliz.ir"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched(true)}
              className={cn(
                "h-10 pr-9 text-left",
                touched && !emailValid && email.length > 0
                  ? "border-destructive"
                  : "",
              )}
            />
          </div>
          {touched && !emailValid && email.length > 0 ? (
            <p className="text-xs text-destructive">یک ایمیل معتبر وارد کنید.</p>
          ) : null}
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <Label htmlFor="password">رمز عبور</Label>
          <div className="relative">
            <LockIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              dir="ltr"
              autoComplete="current-password"
              placeholder="••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 px-9 text-left"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showPassword ? "پنهان کردن رمز" : "نمایش رمز"}
            >
              {showPassword ? (
                <EyeOffIcon className="size-4" />
              ) : (
                <EyeIcon className="size-4" />
              )}
            </button>
          </div>
        </div>

        {/* Global auth error */}
        {authError ? (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <ShieldCheckIcon className="size-3.5 shrink-0" />
            {authError}
          </div>
        ) : null}

        <Button
          type="submit"
          size="lg"
          className="h-10 w-full"
          disabled={authLoading || !formValid}
        >
          {authLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <LogInIcon className="size-4" />
          )}
          ورود به سامانه
        </Button>
      </form>

      {/* Quick login by role */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">ورود سریع به عنوان</span>
          <div className="h-px flex-1 bg-border" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {QUICK_ROLES.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => handleQuickLogin(role)}
              disabled={authLoading}
              className="group flex items-center gap-2.5 rounded-lg border border-border bg-card p-2.5 text-right transition-colors hover:border-primary/50 hover:bg-accent disabled:opacity-50"
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-md text-xs font-bold",
                  USER_ROLE_COLORS[role],
                )}
              >
                {USER_ROLE_LABELS[role].charAt(0)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium text-foreground">
                  {USER_ROLE_LABELS[role]}
                </span>
                <span className="block truncate text-[10px] text-muted-foreground">
                  {ROLE_DESCRIPTIONS[role]}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
