/**
 * Default landing CMS payload — used before API loads / on fetch failure.
 * Mirrors Backend/internal/landing DefaultPalizLanding.
 */

import type { LandingContent } from "@/types";

export const DEFAULT_LANDING: LandingContent = {
  "id": "",
  "seo": {
    "title": "املاک پالیز | خرید، فروش و اجاره املاک",
    "description": "جستجوی هوشمند املاک، نقشهٔ تعاملی و مشاوران حرفه‌ای در املاک پالیز — خرید، فروش و اجاره با استانداردی لوکس.",
    "keywords": [
      "املاک پالیز",
      "املاک",
      "خرید خانه",
      "اجاره آپارتمان",
      "ویلا",
      "مشاور املاک",
      "پالیز"
    ],
    "ogImage": "https://picsum.photos/seed/amlak-hero-skyline/1200/630"
  },
  "navLinks": [
    {
      "label": "املاک ویژه",
      "href": "#featured",
      "section": "featured"
    },
    {
      "label": "دسته‌بندی",
      "href": "#categories",
      "section": "categories"
    },
    {
      "label": "مشاوران",
      "href": "#agents",
      "section": "agents"
    },
    {
      "label": "وبلاگ",
      "href": "#blog",
      "section": "blog"
    },
    {
      "label": "سؤالات",
      "href": "#faq",
      "section": "faq"
    }
  ],
  "visibility": {
    "hero": true,
    "trustedBy": true,
    "smartSearch": true,
    "categories": true,
    "why": true,
    "workflow": true,
    "analytics": true,
    "testimonials": true,
    "agents": true,
    "mobile": true,
    "blog": true,
    "faq": true,
    "cta": true,
    "featured": true,
    "map": false
  },
  "hero": {
    "eyebrow": "پلتفرم هوشمند خرید، فروش و اجاره املاک",
    "titleLine1": "خانهٔ رویایی‌تان،",
    "titleHighlight": "اینجا پیدا می‌شود",
    "subtitle": "هزاران ملک تأییدشده، نقشهٔ تعاملی و مشاوران حرفه‌ای؛ املاک پالیز تجربه‌ای شفاف، سریع و امن از اولین جستجو تا تحویل کلید را برایتان رقم می‌زند.",
    "trustLabel": "مورد اعتماد بیش از ۱۲٬۵۰۰ مشتری",
    "backgroundImage": "https://picsum.photos/seed/amlak-hero-skyline/1600/900",
    "liveBadge": "به‌روزرسانی لحظه‌ای املاک",
    "bannerTitle": "ملک دلخواهتان را پیدا نکردید؟",
    "bannerSubtitle": "مشاوران املاک پالیز رایگان شما را همراهی می‌کنند.",
    "bannerCtaLabel": "مشاوره رایگان",
    "bannerCtaHref": "#cta",
    "popularLabel": "پرجستجو:",
    "popularSearches": [
      "آپارتمان سعادت‌آباد",
      "ویلا نیاوران",
      "اجاره الهیه",
      "دفتر کار میرداماد"
    ],
    "searchPlaceholder1": "شهر یا محله موردنظر…",
    "searchPlaceholder2": "نوع ملک (آپارتمان، ویلا…)",
    "searchButtonLabel": "جستجو",
    "stats": [
      {
        "value": 8920,
        "suffix": "",
        "label": "ملک فعال",
        "color": "var(--brand-primary)"
      },
      {
        "value": 3240,
        "suffix": "",
        "label": "معامله موفق",
        "color": "var(--chart-emerald)"
      },
      {
        "value": 12500,
        "suffix": "",
        "label": "مشتری راضی",
        "color": "var(--brand-secondary)"
      },
      {
        "value": 180,
        "suffix": "",
        "label": "مشاور حرفه‌ای",
        "color": "var(--chart-amber)"
      }
    ],
    "floatingCards": [
      {
        "title": "ویلا دوبلکس نیاوران",
        "place": "نیاوران، تهران",
        "price": "۲۵ میلیارد",
        "tag": "فروش",
        "color": "var(--chart-amber)",
        "img": "https://picsum.photos/seed/amlak-hero-villa/400/300"
      },
      {
        "title": "آپارتمان لوکس سعادت‌آباد",
        "place": "سعادت‌آباد، تهران",
        "price": "۸٫۲ میلیارد",
        "tag": "فروش",
        "color": "var(--brand-secondary)",
        "img": "https://picsum.photos/seed/amlak-hero-apt/400/300"
      }
    ]
  },
  "trustedBy": {
    "label": "همکاری با معتبرترین بانک‌ها، توسعه‌دهندگان و سرمایه‌گذاران",
    "partners": [
      "بانک مسکن",
      "گروه ساختمانی پارسیان",
      "سرمایه‌گذاری دلتا",
      "بانک ملّی",
      "گروه رویال‌هاوس",
      "بازرگانی آرمان",
      "ساختمان هخامنش",
      "سرمایه‌گذاری پاسارگاد"
    ]
  },
  "smartSearch": {
    "eyebrow": "جستجوی هوشمند",
    "title": "ملک ایده‌آل را دقیق پیدا کنید",
    "titleHighlight": "دقیق پیدا کنید",
    "description": "با فیلترهای پیشرفته، پیشنهادهای هوشمند و جستجوی روی نقشه، در میان هزاران ملک تأییدشده جستجو کنید.",
    "tabs": [
      {
        "id": "buy",
        "label": "خرید"
      },
      {
        "id": "rent",
        "label": "اجاره"
      }
    ],
    "fields": [
      {
        "id": "city",
        "label": "شهر",
        "icon": "MapPin",
        "placeholder": "انتخاب شهر",
        "options": [
          "تهران",
          "کرج",
          "اصفهان",
          "مشهد",
          "شیراز",
          "کیسار"
        ]
      },
      {
        "id": "neighborhood",
        "label": "محله",
        "icon": "Compass",
        "placeholder": "انتخاب محله",
        "options": [
          "سعادت‌آباد",
          "نیاوران",
          "الهیه",
          "میرداماد",
          "فرمانیه",
          "شهرک غرب"
        ]
      },
      {
        "id": "type",
        "label": "نوع ملک",
        "icon": "Building2",
        "placeholder": "همه نوع",
        "options": [
          "آپارتمان",
          "ویلا",
          "دفتر کار",
          "مغازه",
          "زمین"
        ]
      },
      {
        "id": "price",
        "label": "بازه قیمت",
        "icon": "CreditCard",
        "placeholder": "هر مبلغی",
        "options": [
          "تا ۵ میلیارد",
          "۵ تا ۱۵ میلیارد",
          "۱۵ تا ۳۰ میلیارد",
          "بیش از ۳۰ میلیارد"
        ]
      },
      {
        "id": "area",
        "label": "متراژ",
        "icon": "Ruler",
        "placeholder": "هر متراژی",
        "options": [
          "تا ۱۰۰ متر",
          "۱۰۰ تا ۲۰۰ متر",
          "۲۰۰ تا ۴۰۰ متر",
          "بیش از ۴۰۰ متر"
        ]
      },
      {
        "id": "rooms",
        "label": "تعداد خواب",
        "icon": "Home",
        "placeholder": "هر تعداد",
        "options": [
          "۱ خواب",
          "۲ خواب",
          "۳ خواب",
          "۴ خواب و بیشتر"
        ]
      }
    ],
    "facilities": [
      "پارکینگ",
      "آسانسور",
      "انباری",
      "بالکن",
      "استخر",
      "نگهبان",
      "پکیج",
      "تهویه"
    ],
    "facilitiesLabel": "امکانات",
    "recentLabel": "جستجوهای اخیر",
    "recentSearches": [
      "ویلا نیاوران — خرید",
      "آپارتمان الهیه — اجاره",
      "دفتر میرداماد"
    ],
    "submitLabel": "نمایش نتایج"
  },
  "categories": {
    "eyebrow": "دسته‌بندی املاک",
    "title": "بر اساس نیاز شما انتخاب کنید",
    "titleHighlight": "نیاز شما",
    "description": "از آپارتمان‌های مدرن تا ویلاهای لوکس و فرصت‌های سرمایه‌گذاری؛ دسته‌بندی هوشمند، جستجو را آسان می‌کند.",
    "items": [
      {
        "label": "آپارتمان",
        "count": "۴٬۲۰۰ ملک",
        "icon": "Building2",
        "accent": "var(--chart-blue)"
      },
      {
        "label": "ویلا و خانه",
        "count": "۱٬۸۵۰ ملک",
        "icon": "Home",
        "accent": "var(--chart-emerald)"
      },
      {
        "label": "اداری و دفتر",
        "count": "۹۸۰ ملک",
        "icon": "Briefcase",
        "accent": "var(--chart-violet)"
      },
      {
        "label": "تجاری و مغازه",
        "count": "۶۴۰ ملک",
        "icon": "Store",
        "accent": "var(--chart-amber)"
      },
      {
        "label": "زمین و کلنگی",
        "count": "۵۲۰ ملک",
        "icon": "LandPlot",
        "accent": "var(--chart-cyan)"
      },
      {
        "label": "لوکس و ویژه",
        "count": "۳۱۰ ملک",
        "icon": "Crown",
        "accent": "var(--chart-rose)"
      },
      {
        "label": "سرمایه‌گذاری",
        "count": "۴۳۰ ملک",
        "icon": "TrendingUp",
        "accent": "var(--chart-indigo)"
      },
      {
        "label": "اجاره و رهن",
        "count": "۲٬۶۰۰ ملک",
        "icon": "KeyRound",
        "accent": "var(--chart-blue)"
      }
    ]
  },
  "why": {
    "eyebrow": "چرا املاک پالیز؟",
    "title": "خرید و اجاره با اطمینان کامل",
    "titleHighlight": "اطمینان کامل",
    "description": "از تأیید اسناد تا پشتیبانی حقوقی و معاملهٔ امن؛ هر آنچه برای یک تجربهٔ بی‌دردسر املاک نیاز دارید، کنار شماست.",
    "items": [
      {
        "title": "املاک تأییدشده",
        "desc": "هر ملک پس از بررسی سندی، حقوقی و فنی توسط کارشناسان، تأیید می‌شود تا با خیال راحت انتخاب کنید.",
        "icon": "ShieldCheck",
        "accent": "var(--chart-blue)"
      },
      {
        "title": "مشاوران حرفه‌ای",
        "desc": "تیمی از باتجربه‌ترین مشاوران املاک همراه شماست؛ از اولین بازدید تا تحویل کلید.",
        "icon": "UserCheck",
        "accent": "var(--chart-violet)"
      },
      {
        "title": "معاملات سریع",
        "desc": "با ابزار هوشمند تطبیق و فرایند روان، ملک دلخواه را در کمترین زمان پیدا و معامله کنید.",
        "icon": "Zap",
        "accent": "var(--chart-emerald)"
      },
      {
        "title": "پشتیبانی حقوقی",
        "desc": "کارشناسان حقوقی املاک پالیز در تنظیم قرارداد و انتقال سند کنار شما هستند؛ امنیت کامل معامله.",
        "icon": "Scale",
        "accent": "var(--chart-amber)"
      },
      {
        "title": "سرمایه‌گذاری امن",
        "desc": "تحلیل بازار و مناطق پررشد، تصمیم سرمایه‌گذاری شما را داده‌محور و مطمئن می‌کند.",
        "icon": "PieChart",
        "accent": "var(--chart-rose)"
      },
      {
        "title": "پشتیبانی ۲۴/۷",
        "desc": "هر ساعت از شبانه‌روز، تیم پشتیبانی املاک پالیز از طریق چت، تماس و اپلیکیشن پاسخگوی شماست.",
        "icon": "Headphones",
        "accent": "var(--chart-cyan)"
      }
    ],
    "secondary": [
      {
        "icon": "FileCheck2",
        "title": "اسناد شفاف",
        "desc": "بررسی کامل مدارک"
      },
      {
        "icon": "CreditCard",
        "title": "پرداخت امن",
        "desc": "اسکرو و تضمین معامله"
      },
      {
        "icon": "Globe2",
        "title": "پوشش سراسری",
        "desc": "املاک کل کشور"
      },
      {
        "icon": "Smartphone",
        "title": "همه‌جا در دسترس",
        "desc": "تجربه موبایل بی‌نقص"
      }
    ]
  },
  "workflow": {
    "eyebrow": "فرایند خرید",
    "title": "از جستجو تا مالکیت در ۵ گام",
    "titleHighlight": "مالکیت",
    "description": "مسیر شفاف و حرفه‌ای خرید ملک با همراهی مشاوران املاک پالیز.",
    "steps": [
      {
        "step": "۰۱",
        "title": "جستجو",
        "desc": "با فیلترهای هوشمند و نقشه، ملک منطبق با نیاز خود را پیدا کنید.",
        "icon": "Search",
        "accent": "var(--chart-blue)"
      },
      {
        "step": "۰۲",
        "title": "بازدید",
        "desc": "بازدید حضوری ملک را با هماهنگی مشاور، آنلاین و سریع رزرو کنید.",
        "icon": "Eye",
        "accent": "var(--chart-violet)"
      },
      {
        "step": "۰۳",
        "title": "مذاکره",
        "desc": "مشاور املاک پالیز برای بهترین قیمت و شرایط، طرف شما وارد مذاکره می‌شود.",
        "icon": "Handshake",
        "accent": "var(--chart-emerald)"
      },
      {
        "step": "۰۴",
        "title": "قرارداد",
        "desc": "تدوین قرارداد شفاف و امن با نظارت کارشناسان حقوقی املاک پالیز.",
        "icon": "FileSignature",
        "accent": "var(--chart-amber)"
      },
      {
        "step": "۰۵",
        "title": "مالکیت",
        "desc": "انتقال سند و تحویل کلید؛ شما رسماً مالک ملک جدیدتان می‌شوید.",
        "icon": "HandCoins",
        "accent": "var(--chart-rose)"
      }
    ]
  },
  "analytics": {
    "eyebrow": "اعداد پالیز",
    "title": "اعتماد، در اعداد دیده می‌شود",
    "titleHighlight": "اعداد",
    "description": "هر روز هزاران نفر به املاک پالیز اعتماد می‌کنند تا مهم‌ترین تصمیم مالی زندگی‌شان را بگیرند.",
    "stats": [
      {
        "value": 5000,
        "suffix": "+",
        "label": "ملک فعال",
        "color": "var(--chart-blue)"
      },
      {
        "value": 1500,
        "suffix": "+",
        "label": "مشتری راضی",
        "color": "var(--chart-violet)"
      },
      {
        "value": 320,
        "suffix": "+",
        "label": "معامله موفق",
        "color": "var(--chart-emerald)"
      },
      {
        "value": 98,
        "suffix": "٪",
        "label": "رضایت مشتریان",
        "color": "var(--chart-amber)"
      }
    ],
    "chartTitle": "روند معاملات",
    "chartSubtitle": "مقایسهٔ ۸ ماه اخیر",
    "chartTrend": "+۳۲٪",
    "barTitle": "املاک به تفکیک نوع",
    "barSubtitle": "توزیع موجودی"
  },
  "testimonials": {
    "eyebrow": "نظر مشتریان",
    "title": "تجربهٔ واقعی مشتریان ما",
    "titleHighlight": "مشتریان ما",
    "description": "صدای کسانی که خانهٔ رویایی‌شان را با املاک پالیز پیدا کردند.",
    "items": [
      {
        "quote": "تجربه خرید آپارتمان از املاک پالیز فوق‌العاده بود. از بازدید آنلاین تا تحویل سند، همه‌چیز شفاف و سریع پیش رفت.",
        "name": "سارا محمدی",
        "role": "خریدار آپارتمان",
        "rating": 5,
        "city": "سعادت‌آباد"
      },
      {
        "quote": "مشاور اختصاصی املاک پالیز دقیقاً ملکی که می‌خواستم را پیدا کرد. صبور، حرفه‌ای و در تمام مراحل همراه من بود.",
        "name": "امیر حسینی",
        "role": "سرمایه‌گذار املاک",
        "rating": 5,
        "city": "نیاوران"
      },
      {
        "quote": "نقشه هوشمند و فیلترهای پیشرفته وقت زیادی را برای من صرفه‌جویی کرد. خانه رویایی‌ام را در یک هفته پیدا کردم.",
        "name": "مریم رضایی",
        "role": "خریدار ویلایی",
        "rating": 5,
        "city": "فرمانیه"
      },
      {
        "quote": "پشتیبانی حقوقی املاک پالیز خیالم را راحت کرد. قرارداد کاملاً شفاف بود و نگران هیچ چیزی نبودم.",
        "name": "رضا کریمی",
        "role": "مستأجر دفتر کار",
        "rating": 5,
        "city": "میرداماد"
      },
      {
        "quote": "به‌عنوان فروشنده، فرایند فروش ملکم در املاک پالیز بسیار حرفه‌ای مدیریت شد و خیلی زودتر از انتظار به نتیجه رسید.",
        "name": "الهام احمدی",
        "role": "فروشنده ملک",
        "rating": 5,
        "city": "الهیه"
      }
    ]
  },
  "agents": {
    "eyebrow": "مشاوران حرفه‌ای",
    "title": "تیمی که کنار شماست",
    "titleHighlight": "کنار شماست",
    "description": "مشاوران باتجربهٔ املاک پالیز در مناطق مختلف تهران آمادهٔ همراهی شما هستند.",
    "ctaLabel": "مشاوره رایگان",
    "ctaHref": "#cta",
    "items": [
      {
        "id": "a-1",
        "name": "حبیب نوری",
        "role": "مدیر تیم فروش",
        "specialty": "مناطق شمال تهران",
        "experience": "۱۵ سال تجربه",
        "languages": [
          "فارسی",
          "انگلیسی"
        ],
        "deals": 420,
        "rating": 5.0,
        "avatar": "/images/Users/01-حبیب نوری.jpeg",
        "accent": "var(--chart-blue)"
      },
      {
        "id": "a-2",
        "name": "آراز قلی‌وند",
        "role": "مشاور ارشد فروش",
        "specialty": "سعادت‌آباد و نیاوران",
        "experience": "۱۰ سال تجربه",
        "languages": [
          "فارسی",
          "انگلیسی"
        ],
        "deals": 310,
        "rating": 4.9,
        "avatar": "/images/Users/02-آراز قلی وند.jpeg",
        "accent": "var(--chart-emerald)"
      },
      {
        "id": "a-3",
        "name": "افشین نخجری",
        "role": "مشاور تخصصی ویلا",
        "specialty": "ویلا و خانه‌های لوکس",
        "experience": "۹ سال تجربه",
        "languages": [
          "فارسی",
          "ترکی"
        ],
        "deals": 240,
        "rating": 4.8,
        "avatar": "/images/Users/03-افشین نخجری.jpeg",
        "accent": "var(--chart-violet)"
      },
      {
        "id": "a-4",
        "name": "آیناز غیائی مقدم",
        "role": "مشاور فروش مسکونی",
        "specialty": "آپارتمان و واحدهای نوساز",
        "experience": "۷ سال تجربه",
        "languages": [
          "فارسی",
          "انگلیسی"
        ],
        "deals": 265,
        "rating": 4.9,
        "avatar": "/images/Users/04-آیناز غیائی مقدم.jpeg",
        "accent": "var(--chart-amber)"
      },
      {
        "id": "a-5",
        "name": "رضا عبداللهی",
        "role": "مشاور سرمایه‌گذاری",
        "specialty": "تحلیل بازار و مناطق رشد",
        "experience": "۱۱ سال تجربه",
        "languages": [
          "فارسی",
          "انگلیسی"
        ],
        "deals": 290,
        "rating": 4.9,
        "avatar": "/images/Users/05-رضا عبداللهی.jpeg",
        "accent": "var(--chart-rose)"
      },
      {
        "id": "a-6",
        "name": "محمد مکمل",
        "role": "مشاور فروش",
        "specialty": "غرب تهران",
        "experience": "۸ سال تجربه",
        "languages": [
          "فارسی"
        ],
        "deals": 220,
        "rating": 4.8,
        "avatar": "/images/Users/06-محمد مکمل.jpeg",
        "accent": "var(--chart-cyan)"
      },
      {
        "id": "a-7",
        "name": "نازنین پرنیان",
        "role": "مشاور اجاره و رهن",
        "specialty": "اداری و مسکونی",
        "experience": "۶ سال تجربه",
        "languages": [
          "فارسی",
          "انگلیسی"
        ],
        "deals": 275,
        "rating": 4.9,
        "avatar": "/images/Users/07-نازنین پرنیان.jpeg",
        "accent": "var(--chart-indigo)"
      },
      {
        "id": "a-8",
        "name": "مهران عابد",
        "role": "مشاور فروش",
        "specialty": "الهیه و فرمانیه",
        "experience": "۹ سال تجربه",
        "languages": [
          "فارسی",
          "انگلیسی"
        ],
        "deals": 255,
        "rating": 4.8,
        "avatar": "/images/Users/08-مهران عابد.jpeg",
        "accent": "var(--chart-blue)"
      },
      {
        "id": "a-9",
        "name": "مهیار قلی‌وند",
        "role": "مشاور فروش",
        "specialty": "شرق و مرکز تهران",
        "experience": "۵ سال تجربه",
        "languages": [
          "فارسی"
        ],
        "deals": 180,
        "rating": 4.7,
        "avatar": "/images/Users/09-مهیار قلی وند.jpeg",
        "accent": "var(--chart-emerald)"
      }
    ]
  },
  "mobile": {
    "eyebrow": "اپلیکیشن موبایل",
    "title": "خانهٔ رویایی‌تان، در جیب شما",
    "titleHighlight": "در جیب شما",
    "description": "جستجو، بازدید و پیگیری املاک را هر زمان و هر کجا انجام دهید. اپلیکیشن املاک پالیز برای اندروید و iOS آمادهٔ دانلود است.",
    "features": [
      "جستجوی سریع",
      "بازدید مجازی",
      "اعلان لحظه‌ای",
      "ذخیرهٔ علاقه‌مندی‌ها"
    ],
    "appStoreLabel": "App Store",
    "appStoreHref": "#",
    "playStoreLabel": "Google Play",
    "playStoreHref": "#",
    "qrHint": "با دوربین گوشی اسکن کنید"
  },
  "blog": {
    "eyebrow": "وبلاگ و راهنما",
    "title": "دانستنی‌های بازار املاک",
    "titleHighlight": "بازار املاک",
    "description": "راهنماها و تحلیل‌هایی برای خرید، فروش و سرمایه‌گذاری هوشمندانه‌تر.",
    "ctaLabel": "مشاهده همه مقالات",
    "ctaHref": "#blog",
    "posts": [
      {
        "id": "b-1",
        "title": "راهنمای کامل خرید اولین خانه در تهران",
        "excerpt": "از تعیین بودجه تا انتخاب محله و بررسی سند؛ هرآنچه پیش از خرید باید بدانید.",
        "category": "راهنمای خرید",
        "date": "۱۲ تیر ۱۴۰۴",
        "readTime": "۸ دقیقه",
        "img": "https://picsum.photos/seed/amlak-blog-buy/800/520",
        "accent": "var(--chart-blue)"
      },
      {
        "id": "b-2",
        "title": "بهترین مناطق سرمایه‌گذاری املاک در سال ۱۴۰۴",
        "excerpt": "تحلیل مناطق دارای پتانسیل رشد و نکات کلیدی برای سرمایه‌گذاری هوشمند.",
        "category": "سرمایه‌گذاری",
        "date": "۸ تیر ۱۴۰۴",
        "readTime": "۶ دقیقه",
        "img": "https://picsum.photos/seed/amlak-blog-invest/800/520",
        "accent": "var(--chart-emerald)"
      },
      {
        "id": "b-3",
        "title": "نکات حقوقی که پیش از امضای قرارداد باید بدانید",
        "excerpt": "مواد مهم قرارداد، نکات امنیتی و هزینه‌های انتقال سند را ساده توضیح داده‌ایم.",
        "category": "مشاوره حقوقی",
        "date": "۳ تیر ۱۴۰۴",
        "readTime": "۵ دقیقه",
        "img": "https://picsum.photos/seed/amlak-blog-legal/800/520",
        "accent": "var(--chart-amber)"
      }
    ]
  },
  "faq": {
    "eyebrow": "سؤالات متداول",
    "title": "پاسخ پرسش‌های شما",
    "titleHighlight": "شما",
    "description": "اگر پاسخ خود را پیدا نکردید، با پشتیبانی املاک پالیز در تماس باشید.",
    "items": [
      {
        "q": "چگونه می‌توانم ملک موردنظرم را در املاک پالیز پیدا کنم؟",
        "a": "کافی است از نوار جستجوی هوشمند یا نقشه تعاملی استفاده کنید. با اعمال فیلترهای شهر، محله، نوع ملک، قیمت و متراژ، دقیق‌ترین نتایج را در چند ثانیه دریافت می‌کنید."
      },
      {
        "q": "آیا بازدید آنلاین و حضوری ملک امکان‌پذیر است؟",
        "a": "بله. برای هر ملک می‌توانید بازدید مجازی و گالری تصاویر را ببینید و سپس بازدید حضوری را به‌صورت آنلاین با هماهنگی مشاور رزرو کنید."
      },
      {
        "q": "هزینه خدمات املاک پالیز برای خریدار و فروشنده چقدر است؟",
        "a": "مشاوره اولیه و جستجوی املاک کاملاً رایگان است. کارمزد معامله مطابق تعرفه رسمی سازمان نظام املاک محاسبه و پیش از عقد قرارداد شفاف اعلام می‌شود."
      },
      {
        "q": "آیا املاک پالیز از نظر سندی و حقوقی تأییدشده هستند؟",
        "a": "بله. تمام املاک پیش از انتشار، از نظر سندی و حقوقی توسط کارشناسان املاک پالیز بررسی می‌شوند و در تنظیم قرارداد نیز تیم حقوقی همراه شماست."
      },
      {
        "q": "چگونه ملک خودم را برای فروش یا اجاره ثبت کنم؟",
        "a": "با ثبت‌نام در پنل کاربری، ملک خود را همراه با تصاویر و مشخصات ثبت کنید. کارشناسان املاک پالیز پس از تأیید، ملک شما را در معرض دید هزاران خریدار قرار می‌دهند."
      },
      {
        "q": "آیا اپلیکیشن موبایل املاک پالیز در دسترس است؟",
        "a": "بله. اپلیکیشن املاک پالیز برای اندروید و iOS در دسترس است تا جستجو، بازدید و پیگیری املاک را هر زمان و هر کجا انجام دهید."
      }
    ]
  },
  "cta": {
    "eyebrow": "",
    "title": "آماده‌اید ملک رویایی‌تان را پیدا کنید؟",
    "titleHighlight": "رویایی‌تان",
    "description": "همین حالا جستجو را آغاز کنید یا ملک خود را برای فروش و اجاره ثبت نمایید. مشاوران املاک پالیز رایگان همراه شما هستند.",
    "primaryLabel": "جستجوی املاک",
    "primaryHref": "#featured",
    "secondaryLabel": "ثبت ملک من",
    "secondaryHref": "#agents",
    "footnote": "بدون هزینهٔ پنهان · مشاورهٔ رایگان · پشتیبانی ۲۴/۷",
    "cards": [
      {
        "title": "جستجوی ملک",
        "desc": "هزاران ملک تأییدشده",
        "href": "#featured",
        "icon": "Search",
        "accent": "var(--chart-blue)"
      },
      {
        "title": "مشاوره تخصصی",
        "desc": "گفتگو با مشاور املاک پالیز",
        "href": "#agents",
        "icon": "Headphones",
        "accent": "var(--chart-violet)"
      },
      {
        "title": "ثبت ملک شما",
        "desc": "ملک خود را منتشر کنید",
        "href": "#cta",
        "icon": "Building2",
        "accent": "var(--chart-emerald)"
      },
      {
        "title": "رزرو بازدید",
        "desc": "هماهنگی بازدید حضوری",
        "href": "#cta",
        "icon": "CalendarCheck",
        "accent": "var(--chart-amber)"
      }
    ]
  },
  "footer": {
    "extraBlurb": "املاک تأییدشده، مشاوران حرفه‌ای و معامله‌ای شفاف و امن از جستجو تا تحویل کلید.",
    "newsletterPlaceholder": "ایمیل خود را وارد کنید",
    "newsletterButton": "عضویت",
    "copyright": "© ۱۴۰۴ املاک پالیز. تمامی حقوق محفوظ است.",
    "columns": [
      {
        "title": "املاک",
        "links": [
          {
            "label": "املاک ویژه",
            "href": "#featured"
          },
          {
            "label": "دسته‌بندی املاک",
            "href": "#categories"
          },
          {
            "label": "ثبت ملک",
            "href": "#cta"
          }
        ]
      },
      {
        "title": "شرکت",
        "links": [
          {
            "label": "درباره املاک پالیز",
            "href": "#"
          },
          {
            "label": "مشاوران ما",
            "href": "#agents"
          },
          {
            "label": "وبلاگ",
            "href": "#blog"
          },
          {
            "label": "تماس با ما",
            "href": "#"
          }
        ]
      },
      {
        "title": "پشتیبانی",
        "links": [
          {
            "label": "مرکز راهنما",
            "href": "#faq"
          },
          {
            "label": "راهنمای خرید",
            "href": "#"
          },
          {
            "label": "سؤالات متداول",
            "href": "#faq"
          },
          {
            "label": "قوانین و مقررات",
            "href": "#"
          }
        ]
      }
    ]
  },
  "createdAt": "",
  "updatedAt": "",
  "featured": {
    "eyebrow": "املاک ویژه",
    "title": "انتخاب‌های برگزیده برای شما",
    "titleHighlight": "برگزیده",
    "description": "هر ملک توسط کارشناسان املاک پالیز تأیید شده است؛ از املاک لوکس تا فرصت‌های سرمایه‌گذاری.",
    "filters": [
      {
        "id": "all",
        "label": "همه"
      },
      {
        "id": "buy",
        "label": "فروش"
      },
      {
        "id": "rent",
        "label": "اجاره"
      }
    ],
    "ctaLabel": "مشاهدهٔ همهٔ املاک",
    "ctaHref": "/listings",
    "items": [],
    "propertyIds": []
  },
  "map": {
    "eyebrow": "",
    "title": "",
    "titleHighlight": "",
    "description": "",
    "stats": [],
    "tags": [],
    "ctaLabel": "",
    "ctaHref": "",
    "canvasTitle": "",
    "canvasBadge": "",
    "clusterLabel": "",
    "legendTitle": "",
    "legendLow": "",
    "legendHigh": "",
    "hotspots": [],
    "heat": []
  }
};
