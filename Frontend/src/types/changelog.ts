export type ChangelogCategory = "feature" | "improvement" | "fix" | "announcement";

export interface ChangelogItem {
  type: ChangelogCategory;
  title?: string;
  description: string;
}

export interface ChangelogRelease {
  version: string;
  date: string; // Persian date (e.g. "۱۴۰۳/۰۸/۰۲")
  title: string;
  summary?: string;
  badge?: string; // Optional tag like "نسخه اصلی" or "ویژه"
  items: ChangelogItem[];
}
