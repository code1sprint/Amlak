import {
  Search,
  MapPin,
  Building2,
  Home,
  Briefcase,
  Store,
  LandPlot,
  Crown,
  TrendingUp,
  KeyRound,
  ShieldCheck,
  UserCheck,
  Zap,
  Headphones,
  FileCheck2,
  CreditCard,
  Eye,
  Handshake,
  FileSignature,
  HandCoins,
  CalendarCheck,
  PieChart,
  Scale,
  Compass,
  Globe2,
  Smartphone,
  Ruler,
  type LucideIcon,
} from "lucide-react";

import { DEFAULT_AGENCY, DEFAULT_LOGO_GOLD } from "@/lib/default-agency";

/* ============================================================================
 * Brand — static defaults; live values come from AgencyProvider / useAgency.
 * ========================================================================== */
export const BRAND = {
  name: DEFAULT_AGENCY.name,
  shortName: DEFAULT_AGENCY.shortName,
  englishName: DEFAULT_AGENCY.englishName,
  suffix: DEFAULT_AGENCY.suffix,
  tagline: DEFAULT_AGENCY.tagline,
  logoSrc: DEFAULT_LOGO_GOLD,
  logos: {
    gold: DEFAULT_LOGO_GOLD,
    light: DEFAULT_AGENCY.logoLightUrl,
    dark: DEFAULT_AGENCY.logoDarkUrl,
  },
} as const;

/* Navigation anchors (RTL landing). */
export const NAV_LINKS = [
  { label: "املاک ویژه", href: "#featured" },
  { label: "دسته‌بندی", href: "#categories" },
  { label: "نقشه", href: "#map" },
  { label: "مشاوران", href: "#agents" },
  { label: "وبلاگ", href: "#blog" },
  { label: "سؤالات", href: "#faq" },
] as const;

/* Trusted partners / banks / developers (marquee). */
export const TRUSTED_BY = [
  "بانک مسکن",
  "گروه ساختمانی پارسیان",
  "سرمایه‌گذاری دلتا",
  "بانک ملّی",
  "گروه رویال‌هاوس",
  "بازرگانی آرمان",
  "ساختمان هخامنش",
  "سرمایه‌گذاری پاسارگاد",
] as const;

/* ============================================================================
 * Price formatting (Toman → human-readable Persian)
 * ========================================================================== */

/** Convert a Toman amount into a compact Persian string (میلیارد / میلیون). */
export function formatToman(value: number): string {
  if (value >= 1_000_000_000) {
    const v = value / 1_000_000_000;
    return `${trimFa(v)} میلیارد تومان`;
  }
  if (value >= 1_000_000) {
    const v = value / 1_000_000;
    return `${trimFa(v)} میلیون تومان`;
  }
  return `${toFa(Math.round(value))} تومان`;
}

/** Remove trailing .0 from a numeric value. */
function trimFa(v: number): string {
  const rounded = Math.round(v * 100) / 100;
  return toFa(Number.isInteger(rounded) ? rounded : rounded);
}

/** Persian digits + thousands separators. */
export function toFa(n: number): string {
  return n.toLocaleString("fa-IR");
}

/* ============================================================================
 * Hero
 * ========================================================================== */

/** Animated statistics in the hero stage. */
export const HERO_STATS: { value: number; suffix?: string; label: string; color: string }[] = [
  { value: 8920, label: "ملک فعال", color: "var(--brand-primary)" },
  { value: 3240, label: "معامله موفق", color: "var(--chart-emerald)" },
  { value: 12500, label: "مشتری راضی", color: "var(--brand-secondary)" },
  { value: 180, label: "مشاور حرفه‌ای", color: "var(--chart-amber)" },
];

/** Floating mini property cards in the hero. */
export const HERO_FLOATING: { title: string; place: string; price: string; tag: string; color: string; img: string }[] = [
  {
    title: "ویلا دوبلکس نیاوران",
    place: "نیاوران، تهران",
    price: "۲۵ میلیارد",
    tag: "فروش",
    color: "var(--chart-amber)",
    img: "https://picsum.photos/seed/amlak-hero-villa/400/300",
  },
  {
    title: "آپارتمان لوکس سعادت‌آباد",
    place: "سعادت‌آباد، تهران",
    price: "۸٫۲ میلیارد",
    tag: "فروش",
    color: "var(--brand-secondary)",
    img: "https://picsum.photos/seed/amlak-hero-apt/400/300",
  },
];

/** Hero primary / secondary search suggestions. */
export const POPULAR_SEARCHES = ["آپارتمان سعادت‌آباد", "ویلا نیاوران", "اجاره الهیه", "دفتر کار میرداماد"] as const;

/* ============================================================================
 * Smart Property Search
 * ========================================================================== */

export const SEARCH_TABS = [
  { id: "buy", label: "خرید" },
  { id: "rent", label: "اجاره" },
] as const;

export type SearchTabId = (typeof SEARCH_TABS)[number]["id"];

/** Search field definitions rendered as modern dropdowns/inputs. */
export const SEARCH_FIELDS: {
  id: string;
  label: string;
  icon: LucideIcon;
  placeholder: string;
  options: string[];
}[] = [
  {
    id: "city",
    label: "شهر",
    icon: MapPin,
    placeholder: "انتخاب شهر",
    options: ["تهران", "کرج", "اصفهان", "مشهد", "شیراز", "کیسار"],
  },
  {
    id: "neighborhood",
    label: "محله",
    icon: Compass,
    placeholder: "انتخاب محله",
    options: ["سعادت‌آباد", "نیاوران", "الهیه", "میرداماد", "فرمانیه", "شهرک غرب"],
  },
  {
    id: "type",
    label: "نوع ملک",
    icon: Building2,
    placeholder: "همه نوع",
    options: ["آپارتمان", "ویلا", "دفتر کار", "مغازه", "زمین"],
  },
  {
    id: "price",
    label: "بازه قیمت",
    icon: CreditCard,
    placeholder: "هر مبلغی",
    options: ["تا ۵ میلیارد", "۵ تا ۱۵ میلیارد", "۱۵ تا ۳۰ میلیارد", "بیش از ۳۰ میلیارد"],
  },
  {
    id: "area",
    label: "متراژ",
    icon: Ruler,
    placeholder: "هر متراژی",
    options: ["تا ۱۰۰ متر", "۱۰۰ تا ۲۰۰ متر", "۲۰۰ تا ۴۰۰ متر", "بیش از ۴۰۰ متر"],
  },
  {
    id: "rooms",
    label: "تعداد خواب",
    icon: Home,
    placeholder: "هر تعداد",
    options: ["۱ خواب", "۲ خواب", "۳ خواب", "۴ خواب و بیشتر"],
  },
];

export const SEARCH_FACILITIES = [
  "پارکینگ",
  "آسانسور",
  "انباری",
  "بالکن",
  "استخر",
  "نگهبان",
  "پکیج",
  "تهویه",
] as const;

export const RECENT_SEARCHES = ["ویلا نیاوران — خرید", "آپارتمان الهیه — اجاره", "دفتر میرداماد"] as const;

/* ============================================================================
 * Featured properties
 * ========================================================================== */

export interface FeaturedProperty {
  id: string;
  title: string;
  place: string;
  type: string;
  status: "فروش" | "اجاره";
  price: string;
  subPrice?: string;
  area: number;
  rooms: number;
  baths: number;
  img: string;
  gallery: number;
  accent: string;
  featured?: boolean;
}

export const FEATURED_PROPERTIES: FeaturedProperty[] = [
  {
    id: "fp-1",
    title: "ویلای دوبلکس نیاوران",
    place: "نیاوران، خیابان یاسر",
    type: "ویلا",
    status: "فروش",
    price: "۲۵ میلیارد تومان",
    area: 500,
    rooms: 5,
    baths: 4,
    img: "https://picsum.photos/seed/amlak-villa-niavaran/900/640",
    gallery: 12,
    accent: "var(--chart-amber)",
    featured: true,
  },
  {
    id: "fp-2",
    title: "آپارتمان لوکس سعادت‌آباد",
    place: "سعادت‌آباد، خیابان بیست‌ویک",
    type: "آپارتمان",
    status: "فروش",
    price: "۸٫۲ میلیارد تومان",
    area: 145,
    rooms: 3,
    baths: 2,
    img: "https://picsum.photos/seed/amlak-apt-saadat/900/640",
    gallery: 8,
    accent: "var(--chart-blue)",
  },
  {
    id: "fp-3",
    title: "آپارتمان مبله الهیه",
    place: "الهیه، خیابان فرشته",
    type: "آپارتمان",
    status: "اجاره",
    price: "۲۸ میلیون ماهانه",
    subPrice: "رهن ۲ میلیارد",
    area: 110,
    rooms: 2,
    baths: 2,
    img: "https://picsum.photos/seed/amlak-apt-elahieh/900/640",
    gallery: 10,
    accent: "var(--chart-emerald)",
  },
  {
    id: "fp-4",
    title: "دفتر کار مدرن میرداماد",
    place: "میرداماد، نلسون ماندلا",
    type: "اداری",
    status: "اجاره",
    price: "۲۲ میلیون ماهانه",
    subPrice: "رهن ۱٫۵ میلیارد",
    area: 85,
    rooms: 1,
    baths: 1,
    img: "https://picsum.photos/seed/amlak-office-mirdamad/900/640",
    gallery: 6,
    accent: "var(--chart-violet)",
  },
  {
    id: "fp-5",
    title: "پنت‌هاوس پانوراما فرمانیه",
    place: "فرمانیه، خیابان باهنر",
    type: "پنت‌هاوس",
    status: "فروش",
    price: "۱۸ میلیارد تومان",
    area: 260,
    rooms: 4,
    baths: 3,
    img: "https://picsum.photos/seed/amlak-pent-farmanieh/900/640",
    gallery: 14,
    accent: "var(--chart-rose)",
    featured: true,
  },
  {
    id: "fp-6",
    title: "ویلای حیاط‌دار شهرک غرب",
    place: "شهرک غرب، بوستان نهم",
    type: "ویلا",
    status: "فروش",
    price: "۱۹ میلیارد تومان",
    area: 380,
    rooms: 4,
    baths: 3,
    img: "https://picsum.photos/seed/amlak-villa-shahrak/900/640",
    gallery: 11,
    accent: "var(--chart-cyan)",
  },
];

/* ============================================================================
 * Interactive map
 * ========================================================================== */

export const MAP_STATS = [
  { label: "ملک روی نقشه", value: 8920, color: "var(--chart-blue)" },
  { label: "منطقه پوشش‌داده‌شده", value: 12, color: "var(--chart-emerald)" },
  { label: "میانگین زمان واکنش (دقیقه)", value: 9, color: "var(--chart-amber)" },
];

export const MAP_HOTSPOTS = [
  { x: "24%", y: "34%", color: "var(--chart-blue)", label: "سعادت‌آباد", count: "۱٬۲۴۰ ملک" },
  { x: "52%", y: "46%", color: "var(--chart-emerald)", label: "نیاوران", count: "۹۸۰ ملک" },
  { x: "72%", y: "30%", color: "var(--chart-amber)", label: "الهیه", count: "۷۶۰ ملک" },
  { x: "40%", y: "68%", color: "var(--chart-rose)", label: "میرداماد", count: "۶۴۰ ملک" },
];

/* ============================================================================
 * Property categories
 * ========================================================================== */

export const CATEGORIES: { label: string; count: string; icon: LucideIcon; accent: string }[] = [
  { label: "آپارتمان", count: "۴٬۲۰۰ ملک", icon: Building2, accent: "var(--chart-blue)" },
  { label: "ویلا و خانه", count: "۱٬۸۵۰ ملک", icon: Home, accent: "var(--chart-emerald)" },
  { label: "اداری و دفتر", count: "۹۸۰ ملک", icon: Briefcase, accent: "var(--chart-violet)" },
  { label: "تجاری و مغازه", count: "۶۴۰ ملک", icon: Store, accent: "var(--chart-amber)" },
  { label: "زمین و کلنگی", count: "۵۲۰ ملک", icon: LandPlot, accent: "var(--chart-cyan)" },
  { label: "لوکس و ویژه", count: "۳۱۰ ملک", icon: Crown, accent: "var(--chart-rose)" },
  { label: "سرمایه‌گذاری", count: "۴۳۰ ملک", icon: TrendingUp, accent: "var(--chart-indigo)" },
  { label: "اجاره و رهن", count: "۲٬۶۰۰ ملک", icon: KeyRound, accent: "var(--chart-blue)" },
];

/* ============================================================================
 * Why choose us
 * ========================================================================== */

export const WHY_ITEMS: { title: string; desc: string; icon: LucideIcon; accent: string }[] = [
  {
    title: "املاک تأییدشده",
    desc: "هر ملک پس از بررسی سندی، حقوقی و فنی توسط کارشناسان، تأیید می‌شود تا با خیال راحت انتخاب کنید.",
    icon: ShieldCheck,
    accent: "var(--chart-blue)",
  },
  {
    title: "مشاوران حرفه‌ای",
    desc: "تیمی از باتجربه‌ترین مشاوران املاک همراه شماست؛ از اولین بازدید تا تحویل کلید.",
    icon: UserCheck,
    accent: "var(--chart-violet)",
  },
  {
    title: "معاملات سریع",
    desc: "با ابزار هوشمند تطبیق و فرایند روان، ملک دلخواه را در کمترین زمان پیدا و معامله کنید.",
    icon: Zap,
    accent: "var(--chart-emerald)",
  },
  {
    title: "پشتیبانی حقوقی",
    desc: "کارشناسان حقوقی املاک پالیز در تنظیم قرارداد و انتقال سند کنار شما هستند؛ امنیت کامل معامله.",
    icon: Scale,
    accent: "var(--chart-amber)",
  },
  {
    title: "سرمایه‌گذاری امن",
    desc: "تحلیل بازار و مناطق پررشد، تصمیم سرمایه‌گذاری شما راdata-محور و مطمئن می‌کند.",
    icon: PieChart,
    accent: "var(--chart-rose)",
  },
  {
    title: "پشتیبانی ۲۴/۷",
    desc: "هر ساعت از شبانه‌روز، تیم پشتیبانی املاک پالیز از طریق چت، تماس و اپلیکیشن پاسخگوی شماست.",
    icon: Headphones,
    accent: "var(--chart-cyan)",
  },
];

export const WHY_SECONDARY: { icon: LucideIcon; title: string; desc: string }[] = [
  { icon: FileCheck2, title: "اسناد شفاف", desc: "بررسی کامل مدارک" },
  { icon: CreditCard, title: "پرداخت امن", desc: "اسکرو و تضمین معامله" },
  { icon: Globe2, title: "پوشش سراسری", desc: "املاک کل کشور" },
  { icon: Smartphone, title: "همه‌جا در دسترس", desc: "تجربه موبایل بی‌نقص" },
];

/* ============================================================================
 * Buying process timeline
 * ========================================================================== */

export const BUYING_STEPS: { step: string; title: string; desc: string; icon: LucideIcon; accent: string }[] = [
  {
    step: "۰۱",
    title: "جستجو",
    desc: "با فیلترهای هوشمند و نقشه، ملک منطبق با نیاز خود را پیدا کنید.",
    icon: Search,
    accent: "var(--chart-blue)",
  },
  {
    step: "۰۲",
    title: "بازدید",
    desc: "بازدید حضوری ملک را با هماهنگی مشاور، آنلاین و سریع رزرو کنید.",
    icon: Eye,
    accent: "var(--chart-violet)",
  },
  {
    step: "۰۳",
    title: "مذاکره",
    desc: "مشاور املاک پالیز برای بهترین قیمت و شرایط، طرف شما وارد مذاکره می‌شود.",
    icon: Handshake,
    accent: "var(--chart-emerald)",
  },
  {
    step: "۰۴",
    title: "قرارداد",
    desc: "تدوین قرارداد شفاف و امن با نظارت کارشناسان حقوقی املاک پالیز.",
    icon: FileSignature,
    accent: "var(--chart-amber)",
  },
  {
    step: "۰۵",
    title: "مالکیت",
    desc: "انتقال سند و تحویل کلید؛ شما رسماً مالک ملک جدیدتان می‌شوید.",
    icon: HandCoins,
    accent: "var(--chart-rose)",
  },
];

/* ============================================================================
 * Statistics
 * ========================================================================== */

export const STATS: { value: number; suffix?: string; label: string; color: string }[] = [
  { value: 5000, suffix: "+", label: "ملک فعال", color: "var(--chart-blue)" },
  { value: 1500, suffix: "+", label: "مشتری راضی", color: "var(--chart-violet)" },
  { value: 320, suffix: "+", label: "معامله موفق", color: "var(--chart-emerald)" },
  { value: 98, suffix: "٪", label: "رضایت مشتریان", color: "var(--chart-amber)" },
];

/* ============================================================================
 * Testimonials
 * ========================================================================== */

export const TESTIMONIALS: { quote: string; name: string; role: string; rating: number; city: string }[] = [
  {
    quote:
      "تجربه خرید آپارتمان از املاک پالیز فوق‌العاده بود. از بازدید آنلاین تا تحویل سند، همه‌چیز شفاف و سریع پیش رفت.",
    name: "سارا محمدی",
    role: "خریدار آپارتمان",
    rating: 5,
    city: "سعادت‌آباد",
  },
  {
    quote:
      "مشاور اختصاصی املاک پالیز دقیقاً ملکی که می‌خواستم را پیدا کرد. صبور، حرفه‌ای و در تمام مراحل همراه من بود.",
    name: "امیر حسینی",
    role: "سرمایه‌گذار املاک",
    rating: 5,
    city: "نیاوران",
  },
  {
    quote:
      "نقشه هوشمند و فیلترهای پیشرفته وقت زیادی را برای من صرفه‌جویی کرد. خانه رویایی‌ام را در یک هفته پیدا کردم.",
    name: "مریم رضایی",
    role: "خریدار ویلایی",
    rating: 5,
    city: "فرمانیه",
  },
  {
    quote:
      "پشتیبانی حقوقی املاک پالیز خیالم را راحت کرد. قرارداد کاملاً شفاف بود و نگران هیچ چیزی نبودم.",
    name: "رضا کریمی",
    role: "مستأجر دفتر کار",
    rating: 5,
    city: "میرداماد",
  },
  {
    quote:
      "به‌عنوان فروشنده، فرایند فروش ملکم در املاک پالیز بسیار حرفه‌ای مدیریت شد و خیلی زودتر از انتظار به نتیجه رسید.",
    name: "الهام احمدی",
    role: "فروشنده ملک",
    rating: 5,
    city: "الهیه",
  },
];

/* ============================================================================
 * Professional agents
 * ========================================================================== */

export interface Agent {
  id: string;
  name: string;
  role: string;
  specialty: string;
  experience: string;
  languages: string[];
  deals: number;
  rating: number;
  avatar: string;
  accent: string;
}

export const AGENTS: Agent[] = [
  {
    id: "a-1",
    name: "حبیب نوری",
    role: "مدیر تیم فروش",
    specialty: "مناطق شمال تهران",
    experience: "۱۵ سال تجربه",
    languages: ["فارسی", "انگلیسی"],
    deals: 420,
    rating: 5.0,
    avatar: "/images/Users/01-حبیب نوری.jpeg",
    accent: "var(--chart-blue)",
  },
  {
    id: "a-2",
    name: "آراز قلی‌وند",
    role: "مشاور ارشد فروش",
    specialty: "سعادت‌آباد و نیاوران",
    experience: "۱۰ سال تجربه",
    languages: ["فارسی", "انگلیسی"],
    deals: 310,
    rating: 4.9,
    avatar: "/images/Users/02-آراز قلی وند.jpeg",
    accent: "var(--chart-emerald)",
  },
  {
    id: "a-3",
    name: "افشین نخجری",
    role: "مشاور تخصصی ویلا",
    specialty: "ویلا و خانه‌های لوکس",
    experience: "۹ سال تجربه",
    languages: ["فارسی", "ترکی"],
    deals: 240,
    rating: 4.8,
    avatar: "/images/Users/03-افشین نخجری.jpeg",
    accent: "var(--chart-violet)",
  },
  {
    id: "a-4",
    name: "آیناز غیائی مقدم",
    role: "مشاور فروش مسکونی",
    specialty: "آپارتمان و واحدهای نوساز",
    experience: "۷ سال تجربه",
    languages: ["فارسی", "انگلیسی"],
    deals: 265,
    rating: 4.9,
    avatar: "/images/Users/04-آیناز غیائی مقدم.jpeg",
    accent: "var(--chart-amber)",
  },
  {
    id: "a-5",
    name: "رضا عبداللهی",
    role: "مشاور سرمایه‌گذاری",
    specialty: "تحلیل بازار و مناطق رشد",
    experience: "۱۱ سال تجربه",
    languages: ["فارسی", "انگلیسی"],
    deals: 290,
    rating: 4.9,
    avatar: "/images/Users/05-رضا عبداللهی.jpeg",
    accent: "var(--chart-rose)",
  },
  {
    id: "a-6",
    name: "محمد مکمل",
    role: "مشاور فروش",
    specialty: "غرب تهران",
    experience: "۸ سال تجربه",
    languages: ["فارسی"],
    deals: 220,
    rating: 4.8,
    avatar: "/images/Users/06-محمد مکمل.jpeg",
    accent: "var(--chart-cyan)",
  },
  {
    id: "a-7",
    name: "نازنین پرنیان",
    role: "مشاور اجاره و رهن",
    specialty: "اداری و مسکونی",
    experience: "۶ سال تجربه",
    languages: ["فارسی", "انگلیسی"],
    deals: 275,
    rating: 4.9,
    avatar: "/images/Users/07-نازنین پرنیان.jpeg",
    accent: "var(--chart-indigo)",
  },
  {
    id: "a-8",
    name: "مهران عابد",
    role: "مشاور فروش",
    specialty: "الهیه و فرمانیه",
    experience: "۹ سال تجربه",
    languages: ["فارسی", "انگلیسی"],
    deals: 255,
    rating: 4.8,
    avatar: "/images/Users/08-مهران عابد.jpeg",
    accent: "var(--chart-blue)",
  },
  {
    id: "a-9",
    name: "مهیار قلی‌وند",
    role: "مشاور فروش",
    specialty: "شرق و مرکز تهران",
    experience: "۵ سال تجربه",
    languages: ["فارسی"],
    deals: 180,
    rating: 4.7,
    avatar: "/images/Users/09-مهیار قلی وند.jpeg",
    accent: "var(--chart-emerald)",
  },
];

/* ============================================================================
 * Blog & articles
 * ========================================================================== */

export const BLOG_POSTS: {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readTime: string;
  img: string;
  accent: string;
}[] = [
  {
    id: "b-1",
    title: "راهنمای کامل خرید اولین خانه در تهران",
    excerpt: "از تعیین بودجه تا انتخاب محله و بررسی سند؛ هرآنچه پیش از خرید باید بدانید.",
    category: "راهنمای خرید",
    date: "۱۲ تیر ۱۴۰۴",
    readTime: "۸ دقیقه",
    img: "https://picsum.photos/seed/amlak-blog-buy/800/520",
    accent: "var(--chart-blue)",
  },
  {
    id: "b-2",
    title: "بهترین مناطق سرمایه‌گذاری املاک در سال ۱۴۰۴",
    excerpt: "تحلیل مناطق دارای پتانسیل رشد و نکات کلیدی برای سرمایه‌گذاری هوشمند.",
    category: "سرمایه‌گذاری",
    date: "۸ تیر ۱۴۰۴",
    readTime: "۶ دقیقه",
    img: "https://picsum.photos/seed/amlak-blog-invest/800/520",
    accent: "var(--chart-emerald)",
  },
  {
    id: "b-3",
    title: "نکات حقوقی که پیش از امضای قرارداد باید بدانید",
    excerpt: "مواد مهم قرارداد، نکات امنیتی و هزینه‌های انتقال سند را ساده توضیح داده‌ایم.",
    category: "مشاوره حقوقی",
    date: "۳ تیر ۱۴۰۴",
    readTime: "۵ دقیقه",
    img: "https://picsum.photos/seed/amlak-blog-legal/800/520",
    accent: "var(--chart-amber)",
  },
];

/* ============================================================================
 * FAQ
 * ========================================================================== */

export const FAQ = [
  {
    q: "چگونه می‌توانم ملک موردنظرم را در املاک پالیز پیدا کنم؟",
    a: "کافی است از نوار جستجوی هوشمند یا نقشه تعاملی استفاده کنید. با اعمال فیلترهای شهر، محله، نوع ملک، قیمت و متراژ، دقیق‌ترین نتایج را در چند ثانیه دریافت می‌کنید.",
  },
  {
    q: "آیا بازدید آنلاین و حضوری ملک امکان‌پذیر است؟",
    a: "بله. برای هر ملک می‌توانید بازدید مجازی و گالری تصاویر را ببینید و سپس بازدید حضوری را به‌صورت آنلاین با هماهنگی مشاور رزرو کنید.",
  },
  {
    q: "هزینه خدمات املاک پالیز برای خریدار و فروشنده چقدر است؟",
    a: "مشاوره اولیه و جستجوی املاک کاملاً رایگان است. کارمزد معامله مطابق تعرفه رسمی سازمان نظام املاک محاسبه و پیش از عقد قرارداد شفاف اعلام می‌شود.",
  },
  {
    q: "آیا املاک پالیز از نظر سندی و حقوقی تأییدشده هستند؟",
    a: "بله. تمام املاک پیش از انتشار، از نظر سندی و حقوقی توسط کارشناسان املاک پالیز بررسی می‌شوند و در تنظیم قرارداد نیز تیم حقوقی همراه شماست.",
  },
  {
    q: "چگونه ملک خودم را برای فروش یا اجاره ثبت کنم؟",
    a: "با ثبت‌نام در پنل کاربری، ملک خود را همراه با تصاویر و مشخصات ثبت کنید. کارشناسان املاک پالیز پس از تأیید، ملک شما را در معرض دید هزاران خریدار قرار می‌دهند.",
  },
  {
    q: "آیا اپلیکیشن موبایل املاک پالیز در دسترس است؟",
    a: "بله. اپلیکیشن املاک پالیز برای اندروید و iOS در دسترس است تا جستجو، بازدید و پیگیری املاک را هر زمان و هر کجا انجام دهید.",
  },
];

/* ============================================================================
 * Footer
 * ========================================================================== */

export const FOOTER_COLS = [
  {
    title: "املاک",
    links: [
      { label: "املاک ویژه", href: "#featured" },
      { label: "دسته‌بندی املاک", href: "#categories" },
      { label: "نقشه تعاملی", href: "#map" },
      { label: "ثبت ملک", href: "#cta" },
    ],
  },
  {
    title: "شرکت",
    links: [
      { label: "درباره املاک پالیز", href: "#" },
      { label: "مشاوران ما", href: "#agents" },
      { label: "وبلاگ", href: "#blog" },
      { label: "تماس با ما", href: "#" },
    ],
  },
  {
    title: "پشتیبانی",
    links: [
      { label: "مرکز راهنما", href: "#faq" },
      { label: "راهنمای خرید", href: "#" },
      { label: "سؤالات متداول", href: "#faq" },
      { label: "قوانین و مقررات", href: "#" },
    ],
  },
];

export const CONTACT_INFO = [
  { label: DEFAULT_AGENCY.address, icon: MapPin },
  { label: DEFAULT_AGENCY.phone, icon: Headphones },
  { label: DEFAULT_AGENCY.email, icon: Globe2 },
] as const;

export const FINAL_CTA_CARDS: { title: string; desc: string; href: string; icon: LucideIcon; accent: string }[] = [
  {
    title: "جستجوی ملک",
    desc: "هزاران ملک تأییدشده",
    href: "#featured",
    icon: Search,
    accent: "var(--chart-blue)",
  },
  {
    title: "مشاوره تخصصی",
    desc: "گفتگو با مشاور املاک پالیز",
    href: "#agents",
    icon: Headphones,
    accent: "var(--chart-violet)",
  },
  {
    title: "ثبت ملک شما",
    desc: "ملک خود را منتشر کنید",
    href: "#cta",
    icon: Building2,
    accent: "var(--chart-emerald)",
  },
  {
    title: "رزرو بازدید",
    desc: "هماهنگی بازدید حضوری",
    href: "#cta",
    icon: CalendarCheck,
    accent: "var(--chart-amber)",
  },
];

export const SECONDARY_FEATURES = WHY_SECONDARY;
