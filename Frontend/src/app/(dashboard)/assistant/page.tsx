"use client";

/**
 * AMLAK CRM — Dedicated staff assistant page.
 */

import * as React from "react";

import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { PageHeader } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { useUIStore } from "@/store/ui-store";

export default function AssistantPage() {
  const setAssistantOpen = useUIStore((s) => s.setAssistantOpen);

  // Avoid stacking drawer + full page chat.
  React.useEffect(() => {
    setAssistantOpen(false);
  }, [setAssistantOpen]);

  return (
    <div className="flex h-[calc(100vh-5rem)] flex-col gap-4">
      <PageHeader
        title="دستیار هوشمند"
        description="پرسش روی لید، فایل، معامله و پیگیری‌های قابل‌مشاهدهٔ شما"
        breadcrumbs={[
          { label: "داشبورد", href: "/dashboard" },
          { label: "دستیار هوشمند" },
        ]}
        actions={
          <Badge
            variant="outline"
            className="border-amber-500/30 bg-amber-500/10 text-xs px-2.5 py-1 text-amber-700 dark:text-amber-400 font-medium"
          >
            به زودی
          </Badge>
        }
      />
      <AssistantPanel variant="page" />
    </div>
  );
}
