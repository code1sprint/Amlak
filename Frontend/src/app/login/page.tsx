"use client";

import * as React from "react";
import { Building2, ShieldCheckIcon, SparklesIcon } from "lucide-react";

import { LoginForm } from "@/modules/auth/login-form";
import { Card, CardContent } from "@/components/ui/card";

const HIGHLIGHTS = [
  "مدیریت یکپارچهٔ مشتریان و املاک",
  "پیگیری هوشمند فعالیت‌های فروش",
  "گزارش‌گیری و داشبورد تحلیلی",
  "کنترل دسترسی مبتنی بر نقش",
];

/**
 * AMLAK CRM — Login Page
 * ----------------------
 * Split-screen layout: a branded marketing panel on the left and the login
 * form (with quick role-login cards) on the right.
 *
 * Sits outside the `(dashboard)` route group, so it has NO app shell / auth
 * guard. Authenticated visitors are auto-redirected to the dashboard by the
 * `LoginForm`.
 */
export default function LoginPage() {
  return (
    <div className="grid min-h-screen w-full lg:grid-cols-2">
      {/* Brand / marketing panel (hidden on small screens) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-primary via-primary to-primary/80 p-12 text-primary-foreground lg:flex">
        <div className="absolute inset-0 opacity-10">
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern
                id="login-grid"
                width="48"
                height="48"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 48 0 L 0 0 0 48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#login-grid)" />
          </svg>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary-foreground/15 backdrop-blur">
            <Building2 className="size-6" />
          </span>
          <div>
            <p className="text-lg font-bold">املک</p>
            <p className="text-xs text-primary-foreground/70">سیستم مدیریت ارتباط مشتریان</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <h1 className="text-3xl font-bold leading-tight">
            پلتفرم هوشمند مدیریت
            <br />
            آژانس‌های املاک
          </h1>
          <p className="max-w-md text-sm leading-7 text-primary-foreground/80">
            مشتریان، املاک، پیگیری‌ها و گزارش‌های خود را در یک سامانهٔ یکپارچه
            و قدرتمند مدیریت کنید و بهره‌وری تیم فروش خود را چند برابر کنید.
          </p>
          <ul className="space-y-2.5">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-sm">
                <span className="flex size-5 items-center justify-center rounded-full bg-primary-foreground/20">
                  <SparklesIcon className="size-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-primary-foreground/60">
          <ShieldCheckIcon className="size-3.5" />
          محیط امن با کنترل دسترسی چندسطحی
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-md">
          {/* Mobile brand */}
          <div className="mb-8 flex items-center justify-center gap-2.5 lg:hidden">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Building2 className="size-5" />
            </span>
            <span className="text-lg font-bold">املک <span className="font-light text-muted-foreground">CRM</span></span>
          </div>

          <Card className="border-border/60 shadow-sm">
            <CardContent className="space-y-1.5 p-6 md:p-8">
              <h2 className="text-xl font-bold text-foreground">ورود به حساب</h2>
              <p className="text-sm text-muted-foreground">
                برای ادامه، ایمیل و رمز عبور خود را وارد کنید.
              </p>

              <div className="pt-4">
                <React.Suspense fallback={null}>
                  <LoginForm />
                </React.Suspense>
              </div>
            </CardContent>
          </Card>

          {/* Demo credentials hint */}
          <p className="mt-6 text-center text-xs text-muted-foreground">
            نسخهٔ نمایشی — رمز عبور همهٔ حساب‌ها:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
              123456
            </code>
          </p>
        </div>
      </main>
    </div>
  );
}
