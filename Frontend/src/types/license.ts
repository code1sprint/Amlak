export type AmlakPlanCode = "core" | "professional" | "enterprise";

export type AmlakSubscriptionStatus =
  | "trialing"
  | "active"
  | "past_due"
  | "read_only"
  | "canceled"
  | "suspended";

export type AmlakFeatureFlag =
  | "trash"
  | "divar_scraper"
  | "smart_matching"
  | "lead_followup"
  | "deals_commission"
  | "contracts"
  | "activity_log"
  | "live_location"
  | "vip_files"
  | "sms_automation"
  | "sms_marketing_basic"
  | "push_notifications"
  | "divar_publish"
  | "ai_chatbot"
  | "sms_marketing_advanced"
  | "landing_site"
  | "tv_display";

export interface LicenseUsageSnapshot {
  activeUsers: number;
  smsSegmentsUsed: number;
  chatbotMessagesUsed: number;
}

export interface LicenseStatusSnapshot {
  configured: boolean;
  plan: AmlakPlanCode | string;
  status: AmlakSubscriptionStatus | string;
  features: readonly (AmlakFeatureFlag | string)[];
  limits: Record<string, number>;
  creditsRemaining: Record<string, number>;
  usage: LicenseUsageSnapshot;
  periodStart?: string;
  periodEnd?: string;
  graceEnd?: string;
  lastSyncedAt?: string;
  lastError?: string;
  enterpriseCustomSmsActive: boolean;
}
