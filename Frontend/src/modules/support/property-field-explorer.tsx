"use client";

/**
 * AMLAK CRM — Property Field Explorer & Wizard Step Directory
 * -------------------------------------------------------------
 * Interactive field dictionary for property registration:
 * - Grouped by wizard steps (Steps 1 to 6 + Participation branch)
 * - Live search across 50+ fields by title, system name or keyword
 * - Filter by deal type and property type scope
 * - Comprehensive rules, data types, and real estate consultant tips
 */

import * as React from "react";
import {
  Building2Icon,
  ChevronDownIcon,
  CoinsIcon,
  FileSpreadsheetIcon,
  LayersIcon,
  MapPinIcon,
  SearchIcon,
  SparklesIcon,
  UserCheckIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface FieldItem {
  name: string;
  label: string;
  required: boolean;
  type: string;
  dealScope?: "all" | "sale" | "rent" | "presale" | "participation";
  propertyScope?: "all" | "apartment" | "villa" | "shop" | "land";
  rules: string;
  consultantGuide: string;
}

export interface StepGroup {
  id: string;
  stepNumber: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
  fields: FieldItem[];
}

export const ALL_PROPERTY_STEPS: StepGroup[] = [
  {
    id: "step-1-basic",
    stepNumber: "گام ۱",
    title: "اطلاعات پایه و ماهیت ملک",
    icon: Building2Icon,
    description: "تعیین نوع معامله، دسته‌بندی فایلینگ، نوع ملک، متراژ، کاربری و خواب‌ها",
    fields: [
      {
        name: "dealType",
        label: "نوع معامله",
        required: true,
        type: "انتخابی (enum)",
        dealScope: "all",
        rules: "الزامی - فروش (SALE)، رهن و اجاره (RENT)، پیش‌فروش (PRE_SALE)، مشارکت (PARTICIPATION)",
        consultantGuide: "ستون فقرات فایلینگ؛ نوع معامله تعیین‌کننده کل ساختار ویزارد و مراحل بعدی است.",
      },
      {
        name: "listingMode",
        label: "وضعیت فایلینگ",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        rules: "الزامی - عمومی (PUBLIC)، شخصی مشاور (PRIVATE)، انحصاری (EXCLUSIVE)",
        consultantGuide: "فایل شخصی فقط برای خودتان و فایل انحصاری دارای قرارداد کلید نزد املاک است.",
      },
      {
        name: "title",
        label: "عنوان ملک (تیتر آگهی)",
        required: true,
        type: "متنی (حداقل ۴ کاراکتر)",
        dealScope: "all",
        rules: "الزامی - بدون کاراکترهای نامعتبر",
        consultantGuide: "ویترین فایل شما در سایت و سامانه؛ ذکر متراژ، خواب و محله در عنوان کلیک‌خور را بالا می‌برد.",
      },
      {
        name: "code",
        label: "کد یکتای فایل",
        required: true,
        type: "رشته‌ای یکتا",
        dealScope: "all",
        rules: "الزامی - کاملاً یکتا (Unique) در کل پایگاه داده",
        consultantGuide: "شناسه رهگیری فایل در تماس‌های تلفنی و جلسات با همکاران و مالکین.",
      },
      {
        name: "propertyType",
        label: "نوع ملک",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        rules: "الزامی - آپارتمان، ویلا، خانه، اداری، مغازه، زمین",
        consultantGuide: "تعیین‌کننده فیلدهای گام‌های بعدی؛ انتخاب زمین یا مغازه فیلدهای فرم را دگرگون می‌کند.",
      },
      {
        name: "usageType",
        label: "نوع کاربری اصلی",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "all",
        rules: "الزامی برای کلیه املاک به جز زمین خام",
        consultantGuide: "مسکونی، موقعیت اداری، سند اداری یا تجاری؛ اثر مستقیم بر قیمت و نوع مشتریان هدف دارد.",
      },
      {
        name: "area",
        label: "متراژ مفید زیربنا",
        required: true,
        type: "عددی (متر مربع)",
        dealScope: "all",
        rules: "الزامی - بزرگتر از صفر",
        consultantGuide: "مساحت مفید اعیان قیدشده در صورت‌مجلس تفکیکی یا پروانه ساخت بدون محاسبه مشاعات.",
      },
      {
        name: "buildingAge",
        label: "سن بنا / سال ساخت",
        required: true,
        type: "سال ۴ رقمی خورشیدی",
        dealScope: "sale",
        propertyScope: "apartment",
        rules: "الزامی برای املاک ساخته‌شده در ۲۰ سال اخیر",
        consultantGuide: "مبنای استهلاک ساختمان و بررسی شرایط دریافت وام مسکن اوراق یا بانکی برای خریدار.",
      },
      {
        name: "rooms",
        label: "تعداد خواب / اتاق",
        required: true,
        type: "عددی (صحیح)",
        dealScope: "all",
        propertyScope: "apartment",
        rules: "الزامی برای آپارتمان و ویلا (برای مغازه و زمین حذف می‌شود)",
        consultantGuide: "معیار اصلی تناسب خانواده؛ آپارتمان بالای ۱۲۰ متر حداقل به ۳ خواب نیاز دارد.",
      },
      {
        name: "masterRooms",
        label: "تعداد خواب مستر",
        required: true,
        type: "عددی",
        dealScope: "all",
        propertyScope: "apartment",
        rules: "الزامی در صورت داشتن اتاق خواب - نمی‌تواند بیشتر از تعداد کل خواب‌ها باشد",
        consultantGuide: "خواب دارای حمام و سرویس اختصاصی؛ یکی از فاکتورهای کلیدی در املاک لوکس و مدرن.",
      },
      {
        name: "propertyCondition",
        label: "وضعیت کلی و سکونت ملک",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "apartment",
        rules: "الزامی - تخلیه، سکونت مستاجر، سکونت مالک، در حال بازسازی، نوساز کلید نخورده",
        consultantGuide: "تعیین‌کننده امکان هماهنگی بازدید؛ ملک تخلیه سریع‌ترین پتانسیل فروش یا اجاره را دارد.",
      },
    ],
  },
  {
    id: "step-1-variants",
    stepNumber: "فیلدهای اختصاصی",
    title: "فیلدهای اختصاصی مغازه، ویلا و زمین (پویا)",
    icon: LayersIcon,
    description: "فیلدهایی که فقط با انتخاب نوع ملک مغازه، ویلایی یا زمین فعال و الزامی می‌شوند",
    fields: [
      {
        name: "shopFrontage",
        label: "عرض دهنه مغازه (ویترین)",
        required: true,
        type: "اعشاری به متر",
        dealScope: "all",
        propertyScope: "shop",
        rules: "الزامی فقط برای مغازه",
        consultantGuide: "حیاتی‌ترین فاکتور قیمت‌گذاری تجاری؛ هرچه بر مغازه بیشتر باشد، دید و ارزش تابلوخور بالاتر است.",
      },
      {
        name: "shopFloor",
        label: "طبقه مغازه",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "shop",
        rules: "الزامی برای مغازه - همکف، زیرزمین، بالکن‌دار، طبقه اول",
        consultantGuide: "مغازه همکف بر خیابان باارزش‌ترین واحد تجاری است؛ مغازه طبقات منفی معمولاً ۳۰ تا ۵۰ درصد ارزان‌تر است.",
      },
      {
        name: "shopTenure",
        label: "نوع حق مالکیت تجاری",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "shop",
        rules: "الزامی برای مغازه - ملکیت، سرقفلی، حق کسب و پیشه",
        consultantGuide: "تفاوت حقوقی بنیادین؛ در سرقفلی خریدار فقط حق کسب دارد و مالکیت زمین متعلق به دیگری است.",
      },
      {
        name: "landArea",
        label: "متراژ عرصه زمین",
        required: true,
        type: "عددی به متر مربع",
        dealScope: "all",
        propertyScope: "villa",
        rules: "الزامی برای خانه، ویلایی و کلنگی",
        consultantGuide: "مساحت سند کل زمین؛ در ویلاها ارزش زمین زیربنا بیش از ۶۰ درصد ارزش کل فایل را تشکیل می‌دهد.",
      },
      {
        name: "villaStructureType",
        label: "نوع سازه ویلا",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "villa",
        rules: "الزامی برای ویلا - فلت، دوبلکس، تریپلکس، فورپلکس",
        consultantGuide: "تعیین سبک زندگی خریدار؛ سازه‌های دوبلکس و بالاتر امکان نمایش آسانسور داخلی دارند.",
      },
      {
        name: "villaPosition",
        label: "موقعیت قرارگیری ویلا",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "villa",
        rules: "الزامی برای ویلا - مستقل، شهرکی با گیت، باغ‌ویلا",
        consultantGuide: "ویلاهای شهرکی به دلیل امنیت و نگهبانی ۲۴ ساعته خواهان بسیار بیشتری در میان خریداران پایتخت دارند.",
      },
      {
        name: "landWidth & landDepth",
        label: "عرض بر و طول/عمق زمین",
        required: true,
        type: "عددی به متر",
        dealScope: "all",
        propertyScope: "land",
        rules: "الزامی برای زمین و کلنگی",
        consultantGuide: "تعیین خوش‌قوارگی زمین و تأمین حداکثری پارکینگ در رمپ زیرزمین برای سازندگان مسکونی.",
      },
      {
        name: "passageWidth",
        label: "عرض گذر و کوچه",
        required: true,
        type: "عددی به متر",
        dealScope: "all",
        propertyScope: "land",
        rules: "الزامی برای زمین و کلنگی",
        consultantGuide: "تعیین تعداد طبقات مجاز؛ گذرهای عریض‌تر در شهرداری مجوز احداث طبقات تشویقی مازاد دریافت می‌کنند.",
      },
      {
        name: "buildingDensity",
        label: "تراکم ساخت مجاز",
        required: true,
        type: "درصد (تا ۱۰۰۰٪)",
        dealScope: "all",
        propertyScope: "land",
        rules: "الزامی برای زمین طبق ضوابط طرح تفصیلی شهرداری",
        consultantGuide: "مشخص می‌کند سازنده چه مساحت مفیدی از آپارتمان می‌تواند بسازد؛ فرمول اصلی سود سازنده است.",
      },
      {
        name: "occupancyRatio",
        label: "سطح اشغال مجاز",
        required: true,
        type: "درصد (حداکثر ۱۰۰٪)",
        dealScope: "all",
        propertyScope: "land",
        rules: "الزامی برای زمین - معمولاً ۶۰٪ به علاوه ۲ متر مازاد",
        consultantGuide: "درصد پوشش زیربنا در کف زمین نسبت به کل مساحت پلاک ثبتی.",
      },
      {
        name: "allowedFloors",
        label: "تعداد طبقات مجاز ساخت",
        required: true,
        type: "عددی (حداقل ۱)",
        dealScope: "all",
        propertyScope: "land",
        rules: "الزامی برای زمین طبق پهنه‌بندی طرح تفصیلی",
        consultantGuide: "مشخص‌کننده ارتفاع نهایی سازه و تعداد واحدهای آپارتمانی قابل احداث.",
      },
      {
        name: "municipalCorrectionArea",
        label: "متراژ اصلاحی عقب‌نشینی شهرداری",
        required: false,
        type: "عددی به متر مربع",
        dealScope: "all",
        propertyScope: "land",
        rules: "الزامی در صورت فعال بودن تیک اصلاحی شهرداری",
        consultantGuide: "میزان مساحتی که در زمان نوسازی باید به معبر کوچه واگذار شود؛ از متراژ مفید سند کسر می‌گردد.",
      },
    ],
  },
  {
    id: "step-2-location",
    stepNumber: "گام ۲",
    title: "موقعیت جغرافیایی، نشانی و نقشه",
    icon: MapPinIcon,
    description: "ثبت آدرس دقیق، طبقات ساختمان، موقعیت نورگیری و هماهنگی با نگهبان",
    fields: [
      {
        name: "province & city",
        label: "استان و شهر",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        rules: "الزامی",
        consultantGuide: "تعیین محدوده اختیارات مشاور و تفکیک پرونده‌های استانی.",
      },
      {
        name: "district",
        label: "محدوده / محله",
        required: true,
        type: "متنی",
        dealScope: "all",
        rules: "الزامی",
        consultantGuide: "کلیدی‌ترین فیلتر سرچ خریداران (مثلاً: نیاوران، فرشته، سعادت‌آباد، معالی‌آباد).",
      },
      {
        name: "street, alley, plaque",
        label: "خیابان، کوچه و پلاک",
        required: true,
        type: "متنی",
        dealScope: "all",
        rules: "الزامی",
        consultantGuide: "ثبت دقیق محل جهت ارجاع به کارشناسی و تهیه نقشه دسترسی.",
      },
      {
        name: "floor & buildingFloors",
        label: "طبقه این واحد و کل طبقات",
        required: true,
        type: "عددی",
        dealScope: "all",
        propertyScope: "apartment",
        rules: "الزامی برای آپارتمان",
        consultantGuide: "تعیین‌کننده اختلاف قیمت طبقات؛ طبقات بالاتر به دلیل دید و نورگیری قیمت متری بالاتری دارند.",
      },
      {
        name: "unitPosition",
        label: "موقعیت و جهت واحد",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "apartment",
        rules: "الزامی برای آپارتمان - شمالی، جنوبی، روبه‌نما، پشت‌به‌نما، نبش، دوکله",
        consultantGuide: "واحدهای جنوبی و روبه‌نما به دلیل غرق در نور بودن و دید مستقیم کوچه سریع‌تر معامله می‌شوند.",
      },
      {
        name: "fullAddress",
        label: "نشانی کامل پستی (محرمانه)",
        required: true,
        type: "متن کامل",
        dealScope: "all",
        rules: "الزامی - کاملاً محفوظ در سیستم",
        consultantGuide: "این آدرس در وب‌سایت عمومی و آگهی دیوار پنهان است و فقط مشاور مسئول آن را می‌بیند.",
      },
      {
        name: "coordinates",
        label: "مختصات جغرافیایی نقشه",
        required: true,
        type: "مختصات lat/lng",
        dealScope: "all",
        rules: "الزامی - پین روی نقشه ماهواره‌ای",
        consultantGuide: "سیستم تطبیق هوشمند با این مختصات، املاک را در شعاع بودجه خریداران پیدا می‌کند.",
      },
      {
        name: "guardName & guardPhone",
        label: "نام و تلفن سرایدار/نگهبان",
        required: false,
        type: "شماره ۱۱ رقمی",
        dealScope: "all",
        rules: "اختیاری اما بسیار کاربردی",
        consultantGuide: "برای هماهنگی سروقت بازدیدها بدون ایجاد مزاحمت مداوم برای مالک محترم.",
      },
    ],
  },
  {
    id: "step-3-pricing",
    stepNumber: "گام ۳",
    title: "قیمت‌گذاری و شرایط مالی معاملات",
    icon: CoinsIcon,
    description: "محاسبات مالی متناسب با فروش، رهن و اجاره، پیش‌فروش یا مشارکت در ساخت",
    fields: [
      {
        name: "price",
        label: "قیمت کل معامله (فروش)",
        required: true,
        type: "عددی (تومان)",
        dealScope: "sale",
        rules: "الزامی برای فروش - محاسبه خودکار از روی قیمت متری",
        consultantGuide: "مبلغ نهایی مبایعه‌نامه؛ دقت در ورود صفرها بسیار حیاتی است.",
      },
      {
        name: "pricePerMeter",
        label: "قیمت هر متر مربع",
        required: true,
        type: "عددی (تومان)",
        dealScope: "sale",
        rules: "الزامی برای فروش",
        consultantGuide: "مبنای چانه‌زنی و سنجش قیمت منطقه؛ مقایسه با فایل‌های مشابه در کارشناسی.",
      },
      {
        name: "paymentCash",
        label: "روش پرداخت نقد پای قرارداد",
        required: true,
        type: "چک‌باکس",
        dealScope: "sale",
        rules: "الزامی - حداقل یک روش پرداخت باید انتخاب شود",
        consultantGuide: "درصد نقدینگی که خریدار پای امضای مبایعه‌نامه به صورت چک تضمینی تسلیم می‌کند.",
      },
      {
        name: "paymentBarter",
        label: "قابلیت تهاتر و معاوضه (Barter)",
        required: false,
        type: "چک‌باکس",
        dealScope: "sale",
        rules: "اختیاری",
        consultantGuide: "فعال‌سازی این گزینه فایل شما را به صدها متقاضی معاوضه خودرو یا ملک متصل می‌کند.",
      },
      {
        name: "mortgage",
        label: "مبلغ ودیعه (رهن)",
        required: true,
        type: "عددی (تومان)",
        dealScope: "rent",
        rules: "الزامی برای رهن کامل و رهن/اجاره",
        consultantGuide: "مبلغ قرض‌الحسنه امانت نزد موجر؛ مبنای صدور چک تخلیه.",
      },
      {
        name: "rent",
        label: "اجاره ماهیانه",
        required: true,
        type: "عددی (تومان)",
        dealScope: "rent",
        rules: "الزامی برای رهن و اجاره - در رهن کامل باید صفر باشد",
        consultantGuide: "جریان درآمدی موجر؛ وصول از طریق چک‌های صیادی ماهانه مستأجر.",
      },
      {
        name: "rentConvertible",
        label: "قابلیت تبدیل رهن و اجاره",
        required: false,
        type: "کلید روشن/خاموش",
        dealScope: "rent",
        rules: "اختیاری",
        consultantGuide: "اعلام انعطاف مالک برای تبدیل رهن به اجاره یا برعکس جهت تسریع در اجاره رفتن فایل.",
      },
      {
        name: "conversionRate",
        label: "نرخ تبدیل رهن و اجاره",
        required: true,
        type: "درصد (پیش‌فرض ۳٪)",
        dealScope: "rent",
        rules: "الزامی در صورت فعال بودن تبدیل رهن و اجاره",
        consultantGuide: "عرف بازار ۳ درصد است (هر ۱۰۰ میلیون ودیعه = ۳ میلیون اجاره ماهیانه).",
      },
      {
        name: "vacancyStatus",
        label: "وضعیت تخلیه ملک",
        required: true,
        type: "انتخابی",
        dealScope: "rent",
        rules: "الزامی برای اجاره - تخلیه فوری، سکونت مستاجر فعلی، سکونت مالک",
        consultantGuide: "تعیین زمان انتقال کلید و امکان عقد قرارداد سریع.",
      },
      {
        name: "petsAllowed",
        label: "اجازه نگهداری حیوان خانگی",
        required: false,
        type: "انتخابی (مجاز / ممنوع)",
        dealScope: "rent",
        rules: "اختیاری برای اجاره مسکونی",
        consultantGuide: "پیشگیری قطعی از بروز دعوای همسایگان و هیئت مدیره ساختمان با مستأجر.",
      },
      {
        name: "commercialRentSubject",
        label: "موضوع اجاره تجاری",
        required: true,
        type: "انتخابی (ملکیت / سرقفلی)",
        dealScope: "rent",
        propertyScope: "shop",
        rules: "الزامی در اجاره مغازه و اداری",
        consultantGuide: "مشخص‌کننده طرف حساب قرارداد؛ آیا اجاره به مالک عرصه پرداخت می‌شود یا دارنده سرقفلی.",
      },
      {
        name: "projectName & developerName",
        label: "نام پروژه و برند سازنده",
        required: true,
        type: "متنی",
        dealScope: "presale",
        rules: "الزامی برای پیش‌فروش",
        consultantGuide: "اصلی‌ترین فاکتور اعتمادسازی در پیش‌فروش؛ رزومه پروژه‌های قبلی سازنده.",
      },
      {
        name: "constructionProgress",
        label: "مرحله فیزیکی ساخت",
        required: true,
        type: "انتخابی",
        dealScope: "presale",
        rules: "الزامی - فونداسیون، اسکلت، سفت‌کاری، نازک‌کاری، نصبیات",
        consultantGuide: "مبنای راستی‌آزمایی پیشرفت کار عمرانی و اقساط باقیمانده.",
      },
      {
        name: "downPayment",
        label: "پیش‌پرداخت نقد اولیه",
        required: true,
        type: "عددی (تومان)",
        dealScope: "presale",
        rules: "الزامی برای پیش‌فروش",
        consultantGuide: "وجه ورودی اولیه پای امضای قرارداد رسمی پیش‌فروش (معمولاً ۳۰ تا ۵۰ درصد).",
      },
      {
        name: "installmentCount",
        label: "تعداد اقساط ساختمانی",
        required: true,
        type: "عددی (صحیح)",
        dealScope: "presale",
        rules: "الزامی برای پیش‌فروش",
        consultantGuide: "تعداد دفعات و چک‌های اقساط متصل به تقویم یا پیشرفت مراحل فیزیکی پروژه.",
      },
      {
        name: "builderShareRatio & ownerShareRatio",
        label: "درصد سهم سازنده و مالک",
        required: true,
        type: "درصد (مجموع ۱۰۰٪)",
        dealScope: "participation",
        rules: "الزامی برای مشارکت در ساخت (مثلاً ۶۰٪ مالک / ۴۰٪ سازنده)",
        consultantGuide: "ستون فقرات قرارداد مشارکت؛ تعیین مساحت نهایی آپارتمان‌های هر طرف.",
      },
      {
        name: "evacuationCompensation",
        label: "مبلغ بلاعوض اسکان",
        required: false,
        type: "عددی (تومان)",
        dealScope: "participation",
        rules: "اختیاری در مشارکت در ساخت",
        consultantGuide: "وجه نقد پرداختی سازنده به مالکان کلنگی جهت اجاره مسکن موقت در طول ۲ سال ساخت.",
      },
    ],
  },
  {
    id: "step-4-technical",
    stepNumber: "گام ۴",
    title: "اسناد ثبتی، معماری و مشخصات سازه",
    icon: FileSpreadsheetIcon,
    description: "کارشناسی اصالت سند، متریال نما، کفپوش، کابینت، پارکینگ و آسانسور",
    fields: [
      {
        name: "deedStatuses",
        label: "وضعیت سند مالکیت",
        required: true,
        type: "انتخاب چندگانه",
        dealScope: "all",
        rules: "الزامی - تک‌برگ شخصی، اوقاف، وکالتی، بنچاق، قولنامه‌ای با کد رهگیری، در دست اقدام",
        consultantGuide: "شناسنامه حقوقی ملک؛ سند تک‌برگ عرصه و اعیان بالاترین قیمت و سریع‌ترین معامله را دارد.",
      },
      {
        name: "architectureStyle",
        label: "سبک معماری و دیزاین",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "apartment",
        rules: "الزامی - مدرن، کلاسیک، نئوکلاسیک، مینیمال، صنعتی، خام، سایر",
        consultantGuide: "تطابق با سلیقه خریدار؛ سبک نئوکلاسیک در بازار فعلی بیشترین متقاضی را دارد.",
      },
      {
        name: "facadeMaterial",
        label: "متریال نمای ساختمان",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "apartment",
        rules: "الزامی - سنگ تراورتن، سنگ رومی، آجرنما، شیشه کرتین‌وال، ترکیبی",
        consultantGuide: "ارزیابی کیفیت ساختمانی از بیرون؛ سنگ تراورتن عباس‌آباد و نماهای مدرن ارزش‌افزا هستند.",
      },
      {
        name: "flooringType",
        label: "نوع کفپوش واحد",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "apartment",
        rules: "الزامی - سنگ اسلب، سنگ دهبید، سرامیک پرسلان، پارکت، لمینت",
        consultantGuide: "سنگ‌های اسلب سوپر و دهبید حس لوکس بودن واحد را در نگاه اول به خریدار القا می‌کنند.",
      },
      {
        name: "cabinetType",
        label: "نوع کابینت آشپزخانه",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "apartment",
        rules: "الزامی - های‌گلاس، انزو، ممبران، چوب طبیعی، پلی‌اورتان",
        consultantGuide: "قلب خانه در تصمیم‌گیری بانوان؛ کابینت‌های انزو و پلی‌اورتان ضدخش از آیتم‌های متمایزکننده هستند.",
      },
      {
        name: "parkingType",
        label: "وضعیت پارکینگ",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "apartment",
        rules: "الزامی - سندی اختصاصی، بدون مزاحم، مزاحم، بدون پارکینگ",
        consultantGuide: "پارکینگ سندی بدون مزاحم در پایتخت بین ۳۰۰ تا ۸۰۰ میلیون تومان تفاوت قیمت ایجاد می‌کند.",
      },
      {
        name: "elevatorType",
        label: "نوع و مشخصات آسانسور",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        propertyScope: "apartment",
        rules: "الزامی در صورت داشتن آسانسور - مسافربر، باربر، موتور ایتالیایی",
        consultantGuide: "آسانسورهای برانکاردبر و دارای موتور گرلس ایتالیایی نشانگر کیفیت ساخت بالای مجتمع هستند.",
      },
    ],
  },
  {
    id: "step-5-amenities",
    stepNumber: "گام ۵",
    title: "امکانات رفاهی و مشاعات هتلینگ",
    icon: SparklesIcon,
    description: "چک‌لیست سرمایش و گرمایش، مشاعات آبی، روف‌گاردن و سیستم‌های هوشمند",
    fields: [
      {
        name: "amenities (HVAC)",
        label: "تأسیسات سرمایش و گرمایش",
        required: true,
        type: "چک‌لیست انتخابی",
        dealScope: "all",
        rules: "الزامی - داکت اسپلیت اینورتر، چیلر مرکزی، پکیج، گرمایش از کف",
        consultantGuide: "سیستم‌های چیلر و داکت اسپلیت اینورتر کم‌مصرف، هزینه انرژی و صدای موتور را کاهش می‌دهند.",
      },
      {
        name: "amenities (Luxury)",
        label: "مشاعات لوکس هتلینگ",
        required: false,
        type: "چک‌لیست انتخابی",
        dealScope: "all",
        rules: "اختیاری - استخر، سونا، جکوزی، روف‌گاردن، سالن اجتماعات، جیم، لابی‌من ۲۴ ساعته",
        consultantGuide: "مشاعات فعال با لابی‌من یونیفرم‌پوش ارزش افزوده چشمگیری برای خریداران ثروتمند به همراه دارد.",
      },
      {
        name: "amenities (Unit)",
        label: "امکانات اختصاصی داخل واحد",
        required: false,
        type: "چک‌لیست انتخابی",
        dealScope: "all",
        rules: "اختیاری - تراس قابل چیدمان، لاندری روم، کلوزت روم، سیستم هوشمند BMS، پنجره ترمال بریک",
        consultantGuide: "تراس رو به ویو و کلوزت روم مجزا، نرخ تصمیم‌گیری مثبت خریدار در بازدید اول را دو برابر می‌کند.",
      },
    ],
  },
  {
    id: "step-6-owner",
    stepNumber: "گام ۶",
    title: "مالک، گالری تصاویر و ثبت نهایی",
    icon: UserCheckIcon,
    description: "انتساب مالک از مشتریان، آپلود تصاویر باکیفیت و ذخیره خودکار پیش‌نویس",
    fields: [
      {
        name: "ownerName & ownerMobile",
        label: "نام و شماره موبایل مالک",
        required: true,
        type: "موبایل ۱۱ رقمی معتبر",
        dealScope: "all",
        rules: "الزامی - پیوند مستقیم به پرونده مشتری یا تعریف مالک جدید",
        consultantGuide: "پل ارتباطی شما با مالک؛ این شماره با مکانیزم Contact Privacy از سایر همکاران محافظت می‌شود.",
      },
      {
        name: "teamCollaborators",
        label: "مشاوران همکار در کمیسیون",
        required: false,
        type: "انتخاب چندگانه مشاوران",
        dealScope: "all",
        rules: "اختیاری",
        consultantGuide: "مشخص کردن مشاور جذب‌کننده فایل و مشاور بازاریاب جهت تسهیم دقیق پورسانت اتاق قرارداد.",
      },
      {
        name: "introductionMethod",
        label: "طریقه معرفی و جذب فایل",
        required: true,
        type: "انتخابی",
        dealScope: "all",
        rules: "الزامی - آگهی، دیوار، شیپور، مراجعه حضوری، تماس سرد، معرف",
        consultantGuide: "تحلیل مسیرهای ورودی فایلینگ دفتر جهت تخصیص بهینه بودجه‌های تبلیغاتی آژانس.",
      },
      {
        name: "publicNotes",
        label: "توضیحات عمومی ملک",
        required: true,
        type: "متن چندخطی",
        dealScope: "all",
        rules: "الزامی",
        consultantGuide: "نوشتن ویژگی‌های متمایزکننده محله، دسترسی به اتوبان‌ها و مراکز رفاهی به دور از حاشیه‌گویی.",
      },
      {
        name: "images",
        label: "آلبوم تصاویر واقعی ملک",
        required: true,
        type: "آپلود فایل‌های تصویری",
        dealScope: "all",
        rules: "الزامی - حداقل یک تصویر باکیفیت به همراه انتخاب عکس کاور",
        consultantGuide: "تصویر کاور سالن با نور طبیعی، جذاب‌ترین عکس برای خریداران اینترنتی در اولین نگاه است.",
      },
    ],
  },
];

export function PropertyFieldExplorer() {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedFilter, setSelectedFilter] = React.useState<
    "all" | "sale" | "rent" | "presale" | "participation" | "land" | "shop"
  >("all");
  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>({
    "step-1-basic": true,
    "step-1-variants": true,
    "step-3-pricing": true,
  });

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const all: Record<string, boolean> = {};
    ALL_PROPERTY_STEPS.forEach((g) => {
      all[g.id] = true;
    });
    setOpenGroups(all);
  };

  const collapseAll = () => {
    setOpenGroups({});
  };

  // Filter groups and fields based on search & filter chips
  const filteredGroups = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return ALL_PROPERTY_STEPS.map((group) => {
      const filteredFields = group.fields.filter((field) => {
        // Filter by deal/property scope if selected
        if (selectedFilter === "sale" && field.dealScope !== "all" && field.dealScope !== "sale") return false;
        if (selectedFilter === "rent" && field.dealScope !== "all" && field.dealScope !== "rent") return false;
        if (selectedFilter === "presale" && field.dealScope !== "all" && field.dealScope !== "presale") return false;
        if (selectedFilter === "participation" && field.dealScope !== "all" && field.dealScope !== "participation") return false;
        if (selectedFilter === "land" && field.propertyScope !== "all" && field.propertyScope !== "land") return false;
        if (selectedFilter === "shop" && field.propertyScope !== "all" && field.propertyScope !== "shop") return false;

        // Search match
        if (!q) return true;
        return (
          field.label.toLowerCase().includes(q) ||
          field.name.toLowerCase().includes(q) ||
          field.consultantGuide.toLowerCase().includes(q) ||
          field.rules.toLowerCase().includes(q)
        );
      });

      return {
        ...group,
        fields: filteredFields,
      };
    }).filter((group) => group.fields.length > 0);
  }, [searchQuery, selectedFilter]);

  const totalFieldsCount = React.useMemo(() => {
    return filteredGroups.reduce((acc, g) => acc + g.fields.length, 0);
  }, [filteredGroups]);

  return (
    <Card className="overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/[0.08] via-primary/[0.03] to-background p-4 sm:p-5 text-right shadow-xs">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-primary/15 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-inner">
            <SparklesIcon className="size-5" />
          </div>
          <div>
            <h3 className="font-heading text-sm font-semibold sm:text-base text-foreground">
              جعبه‌ابزار و دانشنامه جامع فیلدهای ویزارد ملک
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              فهرست تفصیلی و تعاملی بیش از ۵۰ فیلد کارشناسی با تفکیک نوع معامله، نوع ملک و قواعد اعتبارسنجی
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-xs border-primary/30 text-primary">
            {totalFieldsCount} فیلد منطبق
          </Badge>
          <button
            type="button"
            onClick={expandAll}
            className="text-[11px] text-primary hover:underline"
          >
            باز کردن همه
          </button>
          <span className="text-muted-foreground text-xs">·</span>
          <button
            type="button"
            onClick={collapseAll}
            className="text-[11px] text-muted-foreground hover:underline"
          >
            بستن همه
          </button>
        </div>
      </div>

      {/* Search and Scope Filter Bar */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <SearchIcon className="absolute right-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجوی عنوان یا نام فیلد (مثلاً: رهن، گذر، تراکم)…"
            className="pr-9 text-xs"
          />
        </div>

        {/* Filter chips */}
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {[
            { id: "all", label: "همه فیلدها" },
            { id: "sale", label: "فروش نقدی" },
            { id: "rent", label: "رهن و اجاره" },
            { id: "presale", label: "پیش‌فروش" },
            { id: "participation", label: "مشارکت" },
            { id: "land", label: "زمین و کلنگی" },
            { id: "shop", label: "مغازه تجاری" },
          ].map((chip) => (
            <button
              key={chip.id}
              onClick={() => setSelectedFilter(chip.id as typeof selectedFilter)}
              className={cn(
                "rounded-full px-3 py-1 transition-colors text-[11px]",
                selectedFilter === chip.id
                  ? "bg-primary font-bold text-primary-foreground shadow-xs"
                  : "bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Accordion Groups */}
      <div className="mt-5 space-y-3.5">
        {filteredGroups.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center text-xs text-muted-foreground">
            فیلدی با این عبارت جستجو یافت نشد. لطفاً عبارت دیگری تایپ کنید.
          </div>
        ) : (
          filteredGroups.map((group) => {
            const isOpen = Boolean(openGroups[group.id]);
            const Icon = group.icon;

            return (
              <div
                key={group.id}
                className="overflow-hidden rounded-xl border border-border/80 bg-muted/15 transition-all"
              >
                {/* Accordion Trigger */}
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center justify-between p-3.5 text-right transition-colors hover:bg-muted/40"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-[10px] font-mono">
                          {group.stepNumber}
                        </Badge>
                        <span className="font-bold text-xs sm:text-sm text-foreground">
                          {group.title}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          ({group.fields.length} فیلد)
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {group.description}
                      </p>
                    </div>
                  </div>

                  <ChevronDownIcon
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                      isOpen && "rotate-180",
                    )}
                  />
                </button>

                {/* Table Content */}
                {isOpen && (
                  <div className="border-t border-border/60 bg-card p-3 sm:p-4">
                    <div className="overflow-x-auto rounded-lg border border-border/70">
                      <table className="w-full text-right text-xs">
                        <thead className="border-b bg-muted/50 font-semibold text-muted-foreground">
                          <tr>
                            <th className="p-2.5 whitespace-nowrap">عنوان فیلد</th>
                            <th className="p-2.5 whitespace-nowrap">الزام</th>
                            <th className="p-2.5 whitespace-nowrap">نوع و فرمت</th>
                            <th className="p-2.5 min-w-[200px]">قواعد و اعتبارسنجی</th>
                            <th className="p-2.5 min-w-[260px]">کاربرد و راهنمای مشاور</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                          {group.fields.map((f) => (
                            <tr key={f.name} className="hover:bg-muted/20">
                              <td className="p-2.5 font-semibold text-foreground whitespace-nowrap">
                                {f.label}
                                <span className="block font-mono text-[10px] text-muted-foreground">
                                  {f.name}
                                </span>
                              </td>
                              <td className="p-2.5">
                                {f.required ? (
                                  <Badge variant="destructive" className="text-[10px]">
                                    الزامی
                                  </Badge>
                                ) : (
                                  <Badge variant="secondary" className="text-[10px]">
                                    اختیاری
                                  </Badge>
                                )}
                              </td>
                              <td className="p-2.5 text-muted-foreground whitespace-nowrap font-mono text-[11px]">
                                {f.type}
                              </td>
                              <td className="p-2.5 text-muted-foreground text-[11px] leading-relaxed">
                                {f.rules}
                              </td>
                              <td className="p-2.5 text-foreground/90 text-[11px] leading-relaxed">
                                {f.consultantGuide}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
