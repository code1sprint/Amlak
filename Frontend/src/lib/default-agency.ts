/**
 * Default Paliz agency profile — used before API loads / on fetch failure.
 */

import type { AgencyProfile } from "@/types";

export const DEFAULT_AGENCY: AgencyProfile = {
  id: "",
  name: "املاک پالیز",
  shortName: "پالیز",
  englishName: "PALIZ",
  suffix: "REAL ESTATE",
  tagline: "خرید، فروش و اجارهٔ املاک با استانداردی لوکس و حرفه‌ای",
  logoLightUrl: "/images/light.png",
  logoDarkUrl: "/images/dark.png",
  primaryColor: "#480010",
  phone: "021-91002030",
  mobile: "",
  whatsapp: "",
  email: "info@paliz.ir",
  supportEmail: "info@paliz.ir",
  address: "تهران، سعادت‌آباد، خیابان بیست‌ویک، پلاک ۱۲۰",
  website: "",
  instagram: "",
  telegram: "",
  linkedin: "",
  welcomeMessage:
    "مشتریان، املاک، پیگیری‌ها و گزارش‌های خود را در یک سامانهٔ یکپارچه و قدرتمند مدیریت کنید.",
  createdAt: "",
  updatedAt: "",
};

/** Gold seal used when neither light/dark override fits (fallback mark). */
export const DEFAULT_LOGO_GOLD = "/images/paliz-logo.png";
