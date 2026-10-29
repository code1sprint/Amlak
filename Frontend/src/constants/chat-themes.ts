export type ChatThemeId =
  | "burgundy"
  | "emerald"
  | "navy"
  | "charcoal"
  | "terracotta"
  | "amethyst";

export interface ChatTheme {
  id: ChatThemeId;
  name: string;
  englishName: string;
  tagline: string;
  sentBubbleBg: string;
  sentBubbleFg: string;
  sentBubbleSecondary: string;
  bgLight: string;
  bgDark: string;
  doodleColorLight: string;
  doodleColorDark: string;
  previewPrimary: string;
  previewSecondary: string;
}

export const CHAT_THEMES: Record<ChatThemeId, ChatTheme> = {
  burgundy: {
    id: "burgundy",
    name: "زرشکی سلطنتی",
    englishName: "Burgundy Royale",
    tagline: "هویت اصیل برند املاک؛ لوکس، مقتدر و رسمی",
    sentBubbleBg: "#480010",
    sentBubbleFg: "#FFFFFF",
    sentBubbleSecondary: "#702020",
    bgLight: "#FAF5F6",
    bgDark: "#150408",
    doodleColorLight: "#480010",
    doodleColorDark: "#E59EA9",
    previewPrimary: "#480010",
    previewSecondary: "#702020",
  },
  emerald: {
    id: "emerald",
    name: "زمردی مدرن",
    englishName: "Emerald Estate",
    tagline: "حس رشد، قرارداد و موفقیت؛ آرامش‌بخش و شبیه واتساپ تجاری",
    sentBubbleBg: "#143E2C",
    sentBubbleFg: "#FFFFFF",
    sentBubbleSecondary: "#1E5B41",
    bgLight: "#F2F7F4",
    bgDark: "#0A1811",
    doodleColorLight: "#143E2C",
    doodleColorDark: "#7CD2A4",
    previewPrimary: "#143E2C",
    previewSecondary: "#1E5B41",
  },
  navy: {
    id: "navy",
    name: "سرمه‌ای لاجوردی",
    englishName: "Classic Navy",
    tagline: "تمرکز و اعتماد سازمانی؛ استاندارد و پرطرفدار برای مکالمات کاری",
    sentBubbleBg: "#183354",
    sentBubbleFg: "#FFFFFF",
    sentBubbleSecondary: "#254B7A",
    bgLight: "#F1F5F9",
    bgDark: "#09131F",
    doodleColorLight: "#183354",
    doodleColorDark: "#85B5EB",
    previewPrimary: "#183354",
    previewSecondary: "#254B7A",
  },
  charcoal: {
    id: "charcoal",
    name: "گرافیتی مینیمال",
    englishName: "Midnight Charcoal",
    tagline: "طراحی های‌تک و مونوکروم؛ خنثی، شیک و بدون حواس‌پرتی",
    sentBubbleBg: "#24272C",
    sentBubbleFg: "#FFFFFF",
    sentBubbleSecondary: "#3E434B",
    bgLight: "#F4F5F7",
    bgDark: "#121316",
    doodleColorLight: "#24272C",
    doodleColorDark: "#A4AAB6",
    previewPrimary: "#24272C",
    previewSecondary: "#3E434B",
  },
  terracotta: {
    id: "terracotta",
    name: "کهربایی کویری",
    englishName: "Warm Terracotta",
    tagline: "گرم، دوستانه و ارگانیک؛ یادآور خاک و آجر در سازه‌های اصیل",
    sentBubbleBg: "#5C2818",
    sentBubbleFg: "#FFFFFF",
    sentBubbleSecondary: "#7E3B26",
    bgLight: "#FAF5F1",
    bgDark: "#1A0C07",
    doodleColorLight: "#5C2818",
    doodleColorDark: "#EBA18A",
    previewPrimary: "#5C2818",
    previewSecondary: "#7E3B26",
  },
  amethyst: {
    id: "amethyst",
    name: "ارغوانی ارکیده",
    englishName: "Deep Amethyst",
    tagline: "مدرن، خلاقانه و متمایز؛ زیبایی مخملی در مکالمات تیمی",
    sentBubbleBg: "#381647",
    sentBubbleFg: "#FFFFFF",
    sentBubbleSecondary: "#55236C",
    bgLight: "#F7F3FA",
    bgDark: "#15081C",
    doodleColorLight: "#381647",
    doodleColorDark: "#C793DD",
    previewPrimary: "#381647",
    previewSecondary: "#55236C",
  },
};

export const DEFAULT_CHAT_THEME_ID: ChatThemeId = "burgundy";
export const DEFAULT_DOODLE_OPACITY = 6; // 6%

export function getChatTheme(id?: string | null): ChatTheme {
  if (id && id in CHAT_THEMES) {
    return CHAT_THEMES[id as ChatThemeId];
  }
  return CHAT_THEMES[DEFAULT_CHAT_THEME_ID];
}
