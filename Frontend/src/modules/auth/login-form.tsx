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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { safeInternalPath } from "@/lib/safe-redirect";

interface LoginFormProps {
  /** Called after a successful login; defaults to router.replace. */
  onSuccess?: () => void;
}

/**
 * Login form with email/password validation, inline errors, and a loading state.
 */
export function LoginForm({ onSuccess }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const login = useUserStore((s) => s.login);
  const authLoading = useUserStore((s) => s.authLoading);
  const authError = useUserStore((s) => s.authError);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [touched, setTouched] = React.useState(false);

  // Redirect already-authenticated visitors away from the login page.
  React.useEffect(() => {
    if (isAuthenticated) {
      const redirect = safeInternalPath(searchParams.get("redirect"));
      router.replace(redirect);
    }
  }, [isAuthenticated, router, searchParams]);

  // Mobile autofill often fills the DOM without firing React onChange.
  React.useEffect(() => {
    const syncAutofill = () => {
      const e =
        (document.getElementById("email") as HTMLInputElement | null)?.value ??
        "";
      const p =
        (document.getElementById("password") as HTMLInputElement | null)
          ?.value ?? "";
      if (e && e !== email) setEmail(e);
      if (p && p !== password) setPassword(p);
    };
    const id = window.setInterval(syncAutofill, 400);
    window.addEventListener("focusin", syncAutofill);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focusin", syncAutofill);
    };
  }, [email, password]);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const passwordValid = password.length >= 6;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    const liveEmail = (
      (document.getElementById("email") as HTMLInputElement | null)?.value ||
      email
    )
      .trim()
      .toLowerCase();
    const livePassword =
      (document.getElementById("password") as HTMLInputElement | null)?.value ||
      password;
    setEmail(liveEmail);
    setPassword(livePassword);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(liveEmail)) {
      toast.error("یک ایمیل معتبر وارد کنید.");
      return;
    }
    if (livePassword.length < 6) {
      toast.error("رمز عبور باید حداقل ۶ نویسه باشد.");
      return;
    }

    try {
      const user = await login(liveEmail, livePassword);
      toast.success(`خوش آمدید، ${user.name}`);
      const redirect = safeInternalPath(searchParams.get("redirect"));
      if (onSuccess) {
        onSuccess();
      } else {
        router.replace(redirect);
      }
    } catch {
      /* error already surfaced via authError in the store */
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email">ایمیل</Label>
          <div className="relative">
            <MailIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="email"
              type="email"
              inputMode="email"
              dir="ltr"
              autoComplete="username"
              placeholder="superadmin@amlak.ir"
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
            <p className="text-xs text-destructive">
              یک ایمیل معتبر وارد کنید.
            </p>
          ) : null}
        </div>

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
          {touched && !passwordValid ? (
            <p className="text-xs text-destructive">
              رمز عبور باید حداقل ۶ نویسه باشد.
            </p>
          ) : null}
        </div>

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
          disabled={authLoading}
        >
          {authLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <LogInIcon className="size-4" />
          )}
          ورود به سامانه
        </Button>
      </form>
    </div>
  );
}
