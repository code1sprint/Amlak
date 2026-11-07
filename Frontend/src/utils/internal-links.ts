export type InternalEntityType =
  | "property"
  | "customer"
  | "deal"
  | "article"
  | "page";

export interface PageMeta {
  title: string;
  subtitle: string;
  description: string;
  iconName: string;
  badge?: string;
}

export interface InternalEntity {
  type: InternalEntityType;
  id?: string;
  pathname: string;
  url: string;
  pageMeta?: PageMeta;
}

export const KNOWN_INTERNAL_PAGES: Record<string, PageMeta> = {
  "/dashboard": {
    title: "داشبورد مدیریت",
    subtitle: "صفحه اصلی سامانه",
    description: "مشاهده آمار کلیدی، نمودارهای عملکرد، وضعیت فایل‌ها و فعالیت‌های روزانه",
    iconName: "LayoutDashboard",
  },
  "/properties": {
    title: "فهرست فایل‌های ملکی",
    subtitle: "بانک فایل‌های آژانس",
    description: "مدیریت، فیلتر و جستجوی تمام املاک مسکونی، تجاری، اداری و ویلایی",
    iconName: "Building2",
  },
  "/properties/new": {
    title: "ثبت ملک جدید",
    subtitle: "افزودن فایل ملکی",
    description: "فرم ثبت مشخصات ملک، قیمت‌گذاری، امکانات و بارگذاری تصاویر فایل",
    iconName: "Building2",
    badge: "جدید",
  },
  "/properties/sheets": {
    title: "شیت و چاپ املاک",
    subtitle: "برگه مشخصات فایل‌ها",
    description: "تولید و چاپ برگه مشخصات فایل‌ها جهت ارائه به مشتریان و بایگانی",
    iconName: "Building2",
  },
  "/listings": {
    title: "فهرست عمومی املاک",
    subtitle: "ویترین فایل‌ها",
    description: "فهرست فایل‌های ملکی منتشرشده و قابل اشتراک با مشتریان",
    iconName: "Building2",
  },
  "/customers": {
    title: "بانک مشتریان",
    subtitle: "فهرست مخاطبین",
    description: "مدیریت خریداران، مالکین، مستاجرین و سرمایه‌گذاران با سوابق درخواست",
    iconName: "Users",
  },
  "/customers/new": {
    title: "ثبت مشتری جدید",
    subtitle: "پرونده مشتری",
    description: "ثبت اطلاعات تماس و مشخصات درخواست و بودجه مشتری جدید",
    iconName: "Users",
    badge: "جدید",
  },
  "/deals": {
    title: "معاملات و قراردادها",
    subtitle: "مدیریت قراردادها",
    description: "پیگیری وضعیت قراردادها، پیش‌قرارداد، مبالغ، کمیسیون و طرفین معامله",
    iconName: "Handshake",
  },
  "/leads": {
    title: "قیف فروش و سرنخ‌ها",
    subtitle: "مدیریت تقاضاها",
    description: "بررسی لیدهای ورودی، تبدیل سرنخ به مشتری و پیگیری تقاضاها",
    iconName: "Kanban",
  },
  "/follow-ups": {
    title: "پیگیری‌ها و یادآورها",
    subtitle: "تسک‌های کاری",
    description: "مدیریت تماس‌ها، جلسات حضوری، بازدیدها و یادآورهای روزانه مشاورین",
    iconName: "BellRing",
  },
  "/map": {
    title: "نقشه هوشمند املاک",
    subtitle: "جستجوی جغرافیایی",
    description: "مشاهده توزیع موقعیت مکانی فایل‌های ملکی روی نقشه همراه با فیلترها",
    iconName: "MapPin",
  },
  "/search": {
    title: "جستجوی هوشمند",
    subtitle: "فیلتر پیشرفته",
    description: "جستجوی دقیق و چندمعیاره در میان املاک، مشتریان و پرونده‌ها",
    iconName: "Search",
  },
  "/reports": {
    title: "گزارش‌ها و تحلیل‌ها",
    subtitle: "آمار و شاخص‌های کلیدی",
    description: "گزارش‌های تحلیلی، نمودارهای فروش و اجاره و عملکرد مشاورین",
    iconName: "BarChart3",
  },
  "/reports/sheet": {
    title: "شیت گزارش‌ها",
    subtitle: "نسخه چاپی گزارش",
    description: "تهیه و چاپ خروجی گزارش‌های عملکرد به صورت برگه و شیت",
    iconName: "BarChart3",
  },
  "/marketing": {
    title: "مارکتینگ و پیامک",
    subtitle: "ارتباط با مشتریان",
    description: "ارسال پیامک‌های تبلیغاتی، اطلاع‌رسانی فایل جدید و کمپین‌های هوشمند",
    iconName: "Megaphone",
  },
  "/marketing/campaigns": {
    title: "کمپین‌های بازاریابی",
    subtitle: "تبلیغات هدفمند",
    description: "مدیریت و رصد بازخورد کمپین‌های پیامکی و اطلاع‌رسانی",
    iconName: "Megaphone",
  },
  "/assistant": {
    title: "دستیار هوشمند هوش مصنوعی",
    subtitle: "AI Assistant",
    description: "چت با هوش مصنوعی برای تحلیل بازار، قیمت‌گذاری و نگارش متن آگهی",
    iconName: "Bot",
    badge: "AI",
  },
  "/live-location": {
    title: "موقعیت زنده مشاورین",
    subtitle: "ردیابی کارشناسی",
    description: "مشاهده لحظه‌ای موقعیت مکانی مشاورین در زمان کارشناسی و بازدیدها",
    iconName: "LocateFixed",
  },
  "/chat": {
    title: "پیام‌رسان و چت همکاران",
    subtitle: "ارتباطات درون‌سازمانی",
    description: "گفتگوی مستقیم با همکاران، اشتراک فایل‌ها و کانال‌های موضوعی",
    iconName: "MessageSquare",
  },
  "/notifications": {
    title: "صندوق اعلان‌ها",
    subtitle: "هشدارهای سیستمی",
    description: "مشاهده آخرین اطلاعیه‌ها، تغییرات فایل‌ها و هشدارهای سررسید پیگیری",
    iconName: "Inbox",
  },
  "/users": {
    title: "مدیریت کاربران و مشاورین",
    subtitle: "اعضای تیم آژانس",
    description: "فهرست مشاورین، سرپرستان، کارشناسان و تنظیم دسترسی‌های پرسنل",
    iconName: "UserCog",
  },
  "/settings": {
    title: "تنظیمات سامانه",
    subtitle: "پیکربندی CRM",
    description: "تنظیمات عمومی، برندینگ آژانس، خطوط پیامک، قالب‌ها و امنیت",
    iconName: "Settings",
  },
  "/permissions": {
    title: "سطوح دسترسی و مجوزها",
    subtitle: "مدیریت نقش‌ها",
    description: "تعریف نقش‌ها و تنظیم اختیارات دسترسی به بخش‌های مختلف برنامه",
    iconName: "ShieldCheck",
  },
  "/activity-log": {
    title: "تاریخچه فعالیت‌ها",
    subtitle: "لاگ سیستم",
    description: "گزارش کامل رویدادها، ورود و خروج‌ها و تغییرات داده‌ها توسط کاربران",
    iconName: "ScrollText",
  },
  "/archive": {
    title: "آرشیو فایل‌ها",
    subtitle: "بایگانی املاک",
    description: "دسترسی به فایل‌های منقضی، واگذار شده یا راکد جهت مراجعات آتی",
    iconName: "FolderArchive",
  },
  "/trash": {
    title: "سطل زباله",
    subtitle: "موارد حذف شده",
    description: "فایل‌ها و داده‌های حذف‌شده با قابلیت بازیابی یا پاک‌سازی نهایی",
    iconName: "Trash2",
  },
  "/support": {
    title: "مرکز راهنما و پشتیبانی",
    subtitle: "آموزش و تیکت‌ها",
    description: "مقالات آموزشی کار با سامانه، پایگاه دانش و ارتباط با واحد پشتیبانی",
    iconName: "LifeBuoy",
  },
  "/admin/ai-usage": {
    title: "گزارش مصرف هوش مصنوعی",
    subtitle: "مانیتورینگ هوش مصنوعی",
    description: "آمار استفاده از توکن‌ها، درخواست‌های مدل‌ها و هزینه مصرف AI",
    iconName: "Bot",
  },
  "/admin/deletion-log": {
    title: "تاریخچه فایل‌های حذف شده",
    subtitle: "لاگ حذفیات دائم",
    description: "مشاهده ردپا و جزئیات املاک و پرونده‌های حذف‌شده از سامانه",
    iconName: "ScrollText",
  },
  "/tv": {
    title: "حالت نمایشگاهی (TV Mode)",
    subtitle: "پخش اسلایدشو",
    description: "نمایش تمام‌صفحه فایل‌های منتخب برای تلویزیون و مانیتور ورودی آژانس",
    iconName: "LayoutDashboard",
  },
  "/about": {
    title: "درباره سامانه املاک",
    subtitle: "معرفی نرم‌افزار",
    description: "اطلاعات نسخه، امکانات و راهنمای سیستم یکپارچه مدیریت املاک",
    iconName: "LayoutDashboard",
  },
};

const VALID_ROOT_SLUGS = [
  "dashboard",
  "properties",
  "listings",
  "customers",
  "deals",
  "leads",
  "follow-ups",
  "map",
  "search",
  "reports",
  "marketing",
  "assistant",
  "live-location",
  "chat",
  "notifications",
  "users",
  "settings",
  "permissions",
  "activity-log",
  "archive",
  "trash",
  "support",
  "admin",
  "tv",
  "about",
];

const ROOT_SLUGS_PATTERN = VALID_ROOT_SLUGS.join("|");

// Regex matching internal paths (either full URL or relative)
const INTERNAL_URL_PATTERN = new RegExp(
  `(?:https?:\\/\\/[^\\s/]+)?\\/(${ROOT_SLUGS_PATTERN})(?:\\/([a-zA-Z0-9_.-]+))*[a-zA-Z0-9_.-]*(?:[?#][^\\s]*)?`,
  "gi",
);

// Regex to tokenize text for links
const GENERAL_URL_PATTERN = new RegExp(
  `(https?:\\/\\/[^\\s]+|\\/(${ROOT_SLUGS_PATTERN})(?:\\/[a-zA-Z0-9_.-]+)*(?:[?#][^\\s]*)?)`,
  "gi",
);

function extractPathname(url: string): string {
  try {
    if (url.startsWith("http://") || url.startsWith("https://")) {
      const parsed = new URL(url);
      return parsed.pathname;
    }
  } catch {
    // fallback to regex extraction
  }
  const match = url.match(/^([a-zA-Z0-9_-]+:\/\/[^/]+)?([^?#]*)/);
  return match ? match[2] : url;
}

/**
 * Extracts all unique internal entities and pages from any text string.
 */
export function extractInternalEntities(text?: string | null): InternalEntity[] {
  if (!text || typeof text !== "string") return [];

  const entities: InternalEntity[] = [];
  const seen = new Set<string>();

  INTERNAL_URL_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = INTERNAL_URL_PATTERN.exec(text)) !== null) {
    const matchedUrl = match[0];
    const cleanUrl = matchedUrl.replace(/[.,،!?:;)]+$/, "");
    let pathname = extractPathname(cleanUrl);

    // Remove trailing slash if not root
    if (pathname.length > 1 && pathname.endsWith("/")) {
      pathname = pathname.slice(0, -1);
    }

    // 1. Dynamic Entity: Properties
    const propMatch = pathname.match(/^\/(?:properties|listings)\/([a-zA-Z0-9_-]+)$/i);
    if (propMatch) {
      const id = propMatch[1];
      if (id && !["new", "sheets", "sheet", "all"].includes(id.toLowerCase())) {
        const key = `property:${id}`;
        if (!seen.has(key)) {
          seen.add(key);
          entities.push({
            type: "property",
            id,
            pathname,
            url: cleanUrl,
          });
        }
        if (entities.length >= 3) break;
        continue;
      }
    }

    // 2. Dynamic Entity: Customers
    const custMatch = pathname.match(/^\/customers\/([a-zA-Z0-9_-]+)$/i);
    if (custMatch) {
      const id = custMatch[1];
      if (id && id.toLowerCase() !== "new") {
        const key = `customer:${id}`;
        if (!seen.has(key)) {
          seen.add(key);
          entities.push({
            type: "customer",
            id,
            pathname,
            url: cleanUrl,
          });
        }
        if (entities.length >= 3) break;
        continue;
      }
    }

    // 3. Dynamic Entity: Deals
    const dealMatch = pathname.match(/^\/deals\/([a-zA-Z0-9_-]+)$/i);
    if (dealMatch) {
      const id = dealMatch[1];
      if (id && !["new", "board", "analytics"].includes(id.toLowerCase())) {
        const key = `deal:${id}`;
        if (!seen.has(key)) {
          seen.add(key);
          entities.push({
            type: "deal",
            id,
            pathname,
            url: cleanUrl,
          });
        }
        if (entities.length >= 3) break;
        continue;
      }
    }

    // 4. Dynamic Entity: Support Articles
    const articleMatch = pathname.match(/^\/support\/articles\/([a-zA-Z0-9_-]+)$/i);
    if (articleMatch) {
      const slug = articleMatch[1];
      const key = `article:${slug}`;
      if (!seen.has(key)) {
        seen.add(key);
        entities.push({
          type: "article",
          id: slug,
          pathname,
          url: cleanUrl,
        });
      }
      if (entities.length >= 3) break;
      continue;
    }

    // 4. Special Sub-pages
    if (pathname.match(/^\/properties\/[a-zA-Z0-9_-]+\/sheet$/i)) {
      const key = `page:${pathname}`;
      if (!seen.has(key)) {
        seen.add(key);
        entities.push({
          type: "page",
          pathname,
          url: cleanUrl,
          pageMeta: {
            title: "چاپ شناسنامه ملک",
            subtitle: "نسخه چاپی فایل ملکی",
            description: "برگه رسمی مشخصات فایل جهت ارائه به متقاضی یا بایگانی",
            iconName: "Building2",
          },
        });
      }
      if (entities.length >= 3) break;
      continue;
    }

    if (pathname.match(/^\/properties\/[a-zA-Z0-9_-]+\/edit$/i)) {
      const key = `page:${pathname}`;
      if (!seen.has(key)) {
        seen.add(key);
        entities.push({
          type: "page",
          pathname,
          url: cleanUrl,
          pageMeta: {
            title: "ویرایش فایل ملکی",
            subtitle: "فرم ویرایش اطلاعات",
            description: "ویرایش مشخصات، تصاویر، قیمت و وضعیت ملک در سیستم",
            iconName: "Building2",
          },
        });
      }
      if (entities.length >= 3) break;
      continue;
    }

    // 5. Known Static Pages
    const staticMeta = KNOWN_INTERNAL_PAGES[pathname];
    if (staticMeta) {
      const key = `page:${pathname}`;
      if (!seen.has(key)) {
        seen.add(key);
        entities.push({
          type: "page",
          pathname,
          url: cleanUrl,
          pageMeta: staticMeta,
        });
      }
      if (entities.length >= 3) break;
      continue;
    }

    // 6. Generic Internal Route Fallback
    const firstSegment = pathname.split("/")[1]?.toLowerCase();
    if (firstSegment && VALID_ROOT_SLUGS.includes(firstSegment)) {
      const key = `page:${pathname}`;
      if (!seen.has(key)) {
        seen.add(key);
        entities.push({
          type: "page",
          pathname,
          url: cleanUrl,
          pageMeta: {
            title: `صفحه داخلی ${pathname}`,
            subtitle: "بخش‌های سامانه املاک",
            description: "برای مشاهده جزئیات این بخش روی دکمه ورود کلیک کنید.",
            iconName: "LayoutDashboard",
          },
        });
      }
      if (entities.length >= 3) break;
    }
  }

  return entities;
}

export interface TextToken {
  type: "text" | "link";
  content: string;
  href?: string;
  isInternal?: boolean;
}

/**
 * Tokenizes text into plain segments and clickable URL links.
 */
export function tokenizeTextWithLinks(text?: string | null): TextToken[] {
  if (!text) return [];

  const tokens: TextToken[] = [];
  let lastIndex = 0;

  GENERAL_URL_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = GENERAL_URL_PATTERN.exec(text)) !== null) {
    const matchIndex = match.index;
    const matchedUrl = match[0];

    const cleanUrl = matchedUrl.replace(/[.,،!?:;)]+$/, "");
    const trailingPunctuation = matchedUrl.slice(cleanUrl.length);

    if (matchIndex > lastIndex) {
      tokens.push({
        type: "text",
        content: text.slice(lastIndex, matchIndex),
      });
    }

    const pathname = extractPathname(cleanUrl);
    const firstSegment = pathname.split("/")[1]?.toLowerCase();
    const isInternal =
      Boolean(firstSegment && VALID_ROOT_SLUGS.includes(firstSegment)) ||
      cleanUrl.startsWith("/");

    let href = cleanUrl;
    if (isInternal && cleanUrl.startsWith("http")) {
      try {
        const parsed = new URL(cleanUrl);
        href = parsed.pathname + parsed.search + parsed.hash;
      } catch {
        href = cleanUrl;
      }
    }

    tokens.push({
      type: "link",
      content: cleanUrl,
      href,
      isInternal,
    });

    if (trailingPunctuation) {
      tokens.push({
        type: "text",
        content: trailingPunctuation,
      });
    }

    lastIndex = matchIndex + matchedUrl.length;
  }

  if (lastIndex < text.length) {
    tokens.push({
      type: "text",
      content: text.slice(lastIndex),
    });
  }

  return tokens;
}
