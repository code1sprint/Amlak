"use client";

/**
 * AMLAK CRM — Dedicated staff assistant page.
 */

import * as React from "react";

import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { PageHeader } from "@/components/shared";
import { useUIStore } from "@/store/ui-store";

export default function AssistantPage() {
  const setAssistantOpen = useUIStore((s) => s.setAssistantOpen);

  // Avoid stacking drawer + full page chat.
  React.useEffect(() => {
    setAssistantOpen(false);
  }, [setAssistantOpen]);

  return (
    <div className="flex h-full w-full min-h-0 flex-1 flex-col overflow-hidden">
      <div className="hidden md:block shrink-0 mb-3">
        <PageHeader
          title="دستیار هوشمند"
          description="پرسش روی لید، فایل، معامله و پیگیری‌های قابل‌مشاهدهٔ شما"
          breadcrumbs={[
            { label: "داشبورد", href: "/dashboard" },
            { label: "دستیار هوشمند" },
          ]}
        />
      </div>
      <AssistantPanel variant="page" />
    </div>
  );
}
