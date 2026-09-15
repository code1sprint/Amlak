package landing

import "time"

// DefaultPalizLanding returns seed defaults matching current frontend landing content.
func DefaultPalizLanding() *Landing {
	now := time.Now().UTC()
	return &Landing{
		Key: SingletonKey,
		SEO: SEO{
			Title:       "املاک پالیز | خرید، فروش و اجاره املاک",
			Description: "جستجوی هوشمند املاک، نقشهٔ تعاملی و مشاوران حرفه‌ای در املاک پالیز — خرید، فروش و اجاره با استانداردی لوکس.",
			Keywords:    []string{"املاک پالیز", "املاک", "خرید خانه", "اجاره آپارتمان", "ویلا", "مشاور املاک", "پالیز"},
			OgImage:     "https://picsum.photos/seed/amlak-hero-skyline/1200/630",
		},
		NavLinks: []NavLink{
			{Label: "املاک ویژه", Href: "#featured", Section: "featured"},
			{Label: "دسته‌بندی", Href: "#categories", Section: "categories"},
			{Label: "مشاوران", Href: "#agents", Section: "agents"},
			{Label: "وبلاگ", Href: "#blog", Section: "blog"},
			{Label: "سؤالات", Href: "#faq", Section: "faq"},
		},
		Visibility: SectionVisibility{
			Hero: true, TrustedBy: true, SmartSearch: true, Featured: true, Map: false,
			Categories: true, Why: true, Workflow: true, Analytics: true, Testimonials: true,
			Agents: true, Mobile: true, Blog: true, FAQ: true, CTA: true,
		},
		Hero: HeroContent{
			Eyebrow:            "پلتفرم هوشمند خرید، فروش و اجاره املاک",
			TitleLine1:         "خانهٔ رویایی‌تان،",
			TitleHighlight:     "اینجا پیدا می‌شود",
			Subtitle:           "هزاران ملک تأییدشده، نقشهٔ تعاملی و مشاوران حرفه‌ای؛ املاک پالیز تجربه‌ای شفاف، سریع و امن از اولین جستجو تا تحویل کلید را برایتان رقم می‌زند.",
			TrustLabel:         "مورد اعتماد بیش از ۱۲٬۵۰۰ مشتری",
			BackgroundImage:    "https://picsum.photos/seed/amlak-hero-skyline/1600/900",
			LiveBadge:          "به‌روزرسانی لحظه‌ای املاک",
			BannerTitle:        "ملک دلخواهتان را پیدا نکردید؟",
			BannerSubtitle:     "مشاوران املاک پالیز رایگان شما را همراهی می‌کنند.",
			BannerCtaLabel:     "مشاوره رایگان",
			BannerCtaHref:      "#cta",
			PopularLabel:       "پرجستجو:",
			PopularSearches:    []string{"آپارتمان سعادت‌آباد", "ویلا نیاوران", "اجاره الهیه", "دفتر کار میرداماد"},
			SearchPlaceholder1: "شهر یا محله موردنظر…",
			SearchPlaceholder2: "نوع ملک (آپارتمان، ویلا…)",
			SearchButtonLabel:  "جستجو",
			Stats: []StatItem{
				{Value: 8920, Label: "ملک فعال", Color: "var(--brand-primary)"},
				{Value: 3240, Label: "معامله موفق", Color: "var(--chart-emerald)"},
				{Value: 12500, Label: "مشتری راضی", Color: "var(--brand-secondary)"},
				{Value: 180, Label: "مشاور حرفه‌ای", Color: "var(--chart-amber)"},
			},
			FloatingCards: []HeroFloatingCard{
				{Title: "ویلا دوبلکس نیاوران", Place: "نیاوران، تهران", Price: "۲۵ میلیارد", Tag: "فروش", Color: "var(--chart-amber)", Img: "https://picsum.photos/seed/amlak-hero-villa/400/300"},
				{Title: "آپارتمان لوکس سعادت‌آباد", Place: "سعادت‌آباد، تهران", Price: "۸٫۲ میلیارد", Tag: "فروش", Color: "var(--brand-secondary)", Img: "https://picsum.photos/seed/amlak-hero-apt/400/300"},
			},
		},
		TrustedBy: TrustedByContent{
			Label: "همکاری با معتبرترین بانک‌ها، توسعه‌دهندگان و سرمایه‌گذاران",
			Partners: []string{
				"بانک مسکن", "گروه ساختمانی پارسیان", "سرمایه‌گذاری دلتا", "بانک ملّی",
				"گروه رویال‌هاوس", "بازرگانی آرمان", "ساختمان هخامنش", "سرمایه‌گذاری پاسارگاد",
			},
		},
		SmartSearch: SmartSearchContent{
			SectionHeading: SectionHeading{
				Eyebrow: "جستجوی هوشمند", Title: "ملک ایده‌آل را دقیق پیدا کنید", TitleHighlight: "دقیق پیدا کنید",
				Description: "با فیلترهای پیشرفته، پیشنهادهای هوشمند و جستجوی روی نقشه، در میان هزاران ملک تأییدشده جستجو کنید.",
			},
			Tabs: []SearchTab{{ID: "buy", Label: "خرید"}, {ID: "rent", Label: "اجاره"}},
			Fields: []SearchField{
				{ID: "city", Label: "شهر", Icon: "MapPin", Placeholder: "انتخاب شهر", Options: []string{"تهران", "کرج", "اصفهان", "مشهد", "شیراز", "کیسار"}},
				{ID: "neighborhood", Label: "محله", Icon: "Compass", Placeholder: "انتخاب محله", Options: []string{"سعادت‌آباد", "نیاوران", "الهیه", "میرداماد", "فرمانیه", "شهرک غرب"}},
				{ID: "type", Label: "نوع ملک", Icon: "Building2", Placeholder: "همه نوع", Options: []string{"آپارتمان", "ویلا", "دفتر کار", "مغازه", "زمین"}},
				{ID: "price", Label: "بازه قیمت", Icon: "CreditCard", Placeholder: "هر مبلغی", Options: []string{"تا ۵ میلیارد", "۵ تا ۱۵ میلیارد", "۱۵ تا ۳۰ میلیارد", "بیش از ۳۰ میلیارد"}},
				{ID: "area", Label: "متراژ", Icon: "Ruler", Placeholder: "هر متراژی", Options: []string{"تا ۱۰۰ متر", "۱۰۰ تا ۲۰۰ متر", "۲۰۰ تا ۴۰۰ متر", "بیش از ۴۰۰ متر"}},
				{ID: "rooms", Label: "تعداد خواب", Icon: "Home", Placeholder: "هر تعداد", Options: []string{"۱ خواب", "۲ خواب", "۳ خواب", "۴ خواب و بیشتر"}},
			},
			Facilities:      []string{"پارکینگ", "آسانسور", "انباری", "بالکن", "استخر", "نگهبان", "پکیج", "تهویه"},
			FacilitiesLabel: "امکانات",
			RecentLabel:     "جستجوهای اخیر",
			RecentSearches:  []string{"ویلا نیاوران — خرید", "آپارتمان الهیه — اجاره", "دفتر میرداماد"},
			SubmitLabel:     "نمایش نتایج",
		},
		Featured: FeaturedContent{
			SectionHeading: SectionHeading{
				Eyebrow: "املاک ویژه", Title: "انتخاب‌های برگزیده برای شما", TitleHighlight: "برگزیده",
				Description: "هر ملک توسط کارشناسان املاک پالیز تأیید شده است؛ از املاک لوکس تا فرصت‌های سرمایه‌گذاری.",
			},
			Filters: []FeaturedFilter{
				{ID: "all", Label: "همه"},
				{ID: "buy", Label: "فروش"},
				{ID: "rent", Label: "اجاره"},
			},
			CtaLabel:    "مشاهدهٔ همهٔ املاک",
			CtaHref:     "/listings",
			PropertyIDs: []string{},
			Items:       []FeaturedPropertyItem{},
		},
		Map: MapContent{},
		Categories: CategoriesContent{
			SectionHeading: SectionHeading{
				Eyebrow: "دسته‌بندی املاک", Title: "بر اساس نیاز شما انتخاب کنید", TitleHighlight: "نیاز شما",
				Description: "از آپارتمان‌های مدرن تا ویلاهای لوکس و فرصت‌های سرمایه‌گذاری؛ دسته‌بندی هوشمند، جستجو را آسان می‌کند.",
			},
			Items: []CategoryItem{
				{Label: "آپارتمان", Count: "۴٬۲۰۰ ملک", Icon: "Building2", Accent: "var(--chart-blue)"},
				{Label: "ویلا و خانه", Count: "۱٬۸۵۰ ملک", Icon: "Home", Accent: "var(--chart-emerald)"},
				{Label: "اداری و دفتر", Count: "۹۸۰ ملک", Icon: "Briefcase", Accent: "var(--chart-violet)"},
				{Label: "تجاری و مغازه", Count: "۶۴۰ ملک", Icon: "Store", Accent: "var(--chart-amber)"},
				{Label: "زمین و کلنگی", Count: "۵۲۰ ملک", Icon: "LandPlot", Accent: "var(--chart-cyan)"},
				{Label: "لوکس و ویژه", Count: "۳۱۰ ملک", Icon: "Crown", Accent: "var(--chart-rose)"},
				{Label: "سرمایه‌گذاری", Count: "۴۳۰ ملک", Icon: "TrendingUp", Accent: "var(--chart-indigo)"},
				{Label: "اجاره و رهن", Count: "۲٬۶۰۰ ملک", Icon: "KeyRound", Accent: "var(--chart-blue)"},
			},
		},
		Why: WhyContent{
			SectionHeading: SectionHeading{
				Eyebrow: "چرا املاک پالیز؟", Title: "خرید و اجاره با اطمینان کامل", TitleHighlight: "اطمینان کامل",
				Description: "از تأیید اسناد تا پشتیبانی حقوقی و معاملهٔ امن؛ هر آنچه برای یک تجربهٔ بی‌دردسر املاک نیاز دارید، کنار شماست.",
			},
			Items: []WhyItem{
				{Title: "املاک تأییدشده", Desc: "هر ملک پس از بررسی سندی، حقوقی و فنی توسط کارشناسان، تأیید می‌شود تا با خیال راحت انتخاب کنید.", Icon: "ShieldCheck", Accent: "var(--chart-blue)"},
				{Title: "مشاوران حرفه‌ای", Desc: "تیمی از باتجربه‌ترین مشاوران املاک همراه شماست؛ از اولین بازدید تا تحویل کلید.", Icon: "UserCheck", Accent: "var(--chart-violet)"},
				{Title: "معاملات سریع", Desc: "با ابزار هوشمند تطبیق و فرایند روان، ملک دلخواه را در کمترین زمان پیدا و معامله کنید.", Icon: "Zap", Accent: "var(--chart-emerald)"},
				{Title: "پشتیبانی حقوقی", Desc: "کارشناسان حقوقی املاک پالیز در تنظیم قرارداد و انتقال سند کنار شما هستند؛ امنیت کامل معامله.", Icon: "Scale", Accent: "var(--chart-amber)"},
				{Title: "سرمایه‌گذاری امن", Desc: "تحلیل بازار و مناطق پررشد، تصمیم سرمایه‌گذاری شما را داده‌محور و مطمئن می‌کند.", Icon: "PieChart", Accent: "var(--chart-rose)"},
				{Title: "پشتیبانی ۲۴/۷", Desc: "هر ساعت از شبانه‌روز، تیم پشتیبانی املاک پالیز از طریق چت، تماس و اپلیکیشن پاسخگوی شماست.", Icon: "Headphones", Accent: "var(--chart-cyan)"},
			},
			Secondary: []WhySecondaryItem{
				{Icon: "FileCheck2", Title: "اسناد شفاف", Desc: "بررسی کامل مدارک"},
				{Icon: "CreditCard", Title: "پرداخت امن", Desc: "اسکرو و تضمین معامله"},
				{Icon: "Globe2", Title: "پوشش سراسری", Desc: "املاک کل کشور"},
				{Icon: "Smartphone", Title: "همه‌جا در دسترس", Desc: "تجربه موبایل بی‌نقص"},
			},
		},
		Workflow: WorkflowContent{
			SectionHeading: SectionHeading{
				Eyebrow: "فرایند خرید", Title: "از جستجو تا مالکیت در ۵ گام", TitleHighlight: "مالکیت",
				Description: "مسیر شفاف و حرفه‌ای خرید ملک با همراهی مشاوران املاک پالیز.",
			},
			Steps: []WorkflowStep{
				{Step: "۰۱", Title: "جستجو", Desc: "با فیلترهای هوشمند و نقشه، ملک منطبق با نیاز خود را پیدا کنید.", Icon: "Search", Accent: "var(--chart-blue)"},
				{Step: "۰۲", Title: "بازدید", Desc: "بازدید حضوری ملک را با هماهنگی مشاور، آنلاین و سریع رزرو کنید.", Icon: "Eye", Accent: "var(--chart-violet)"},
				{Step: "۰۳", Title: "مذاکره", Desc: "مشاور املاک پالیز برای بهترین قیمت و شرایط، طرف شما وارد مذاکره می‌شود.", Icon: "Handshake", Accent: "var(--chart-emerald)"},
				{Step: "۰۴", Title: "قرارداد", Desc: "تدوین قرارداد شفاف و امن با نظارت کارشناسان حقوقی املاک پالیز.", Icon: "FileSignature", Accent: "var(--chart-amber)"},
				{Step: "۰۵", Title: "مالکیت", Desc: "انتقال سند و تحویل کلید؛ شما رسماً مالک ملک جدیدتان می‌شوید.", Icon: "HandCoins", Accent: "var(--chart-rose)"},
			},
		},
		Analytics: AnalyticsContent{
			SectionHeading: SectionHeading{
				Eyebrow: "اعداد پالیز", Title: "اعتماد، در اعداد دیده می‌شود", TitleHighlight: "اعداد",
				Description: "هر روز هزاران نفر به املاک پالیز اعتماد می‌کنند تا مهم‌ترین تصمیم مالی زندگی‌شان را بگیرند.",
			},
			Stats: []StatItem{
				{Value: 5000, Suffix: "+", Label: "ملک فعال", Color: "var(--chart-blue)"},
				{Value: 1500, Suffix: "+", Label: "مشتری راضی", Color: "var(--chart-violet)"},
				{Value: 320, Suffix: "+", Label: "معامله موفق", Color: "var(--chart-emerald)"},
				{Value: 98, Suffix: "٪", Label: "رضایت مشتریان", Color: "var(--chart-amber)"},
			},
			ChartTitle: "روند معاملات", ChartSubtitle: "مقایسهٔ ۸ ماه اخیر", ChartTrend: "+۳۲٪",
			BarTitle: "املاک به تفکیک نوع", BarSubtitle: "توزیع موجودی",
		},
		Testimonials: TestimonialsContent{
			SectionHeading: SectionHeading{
				Eyebrow: "نظر مشتریان", Title: "تجربهٔ واقعی مشتریان ما", TitleHighlight: "مشتریان ما",
				Description: "صدای کسانی که خانهٔ رویایی‌شان را با املاک پالیز پیدا کردند.",
			},
			Items: []TestimonialItem{
				{Quote: "تجربه خرید آپارتمان از املاک پالیز فوق‌العاده بود. از بازدید آنلاین تا تحویل سند، همه‌چیز شفاف و سریع پیش رفت.", Name: "سارا محمدی", Role: "خریدار آپارتمان", Rating: 5, City: "سعادت‌آباد"},
				{Quote: "مشاور اختصاصی املاک پالیز دقیقاً ملکی که می‌خواستم را پیدا کرد. صبور، حرفه‌ای و در تمام مراحل همراه من بود.", Name: "امیر حسینی", Role: "سرمایه‌گذار املاک", Rating: 5, City: "نیاوران"},
				{Quote: "نقشه هوشمند و فیلترهای پیشرفته وقت زیادی را برای من صرفه‌جویی کرد. خانه رویایی‌ام را در یک هفته پیدا کردم.", Name: "مریم رضایی", Role: "خریدار ویلایی", Rating: 5, City: "فرمانیه"},
				{Quote: "پشتیبانی حقوقی املاک پالیز خیالم را راحت کرد. قرارداد کاملاً شفاف بود و نگران هیچ چیزی نبودم.", Name: "رضا کریمی", Role: "مستأجر دفتر کار", Rating: 5, City: "میرداماد"},
				{Quote: "به‌عنوان فروشنده، فرایند فروش ملکم در املاک پالیز بسیار حرفه‌ای مدیریت شد و خیلی زودتر از انتظار به نتیجه رسید.", Name: "الهام احمدی", Role: "فروشنده ملک", Rating: 5, City: "الهیه"},
			},
		},
		Agents: AgentsContent{
			SectionHeading: SectionHeading{
				Eyebrow: "مشاوران حرفه‌ای", Title: "تیمی که کنار شماست", TitleHighlight: "کنار شماست",
				Description: "مشاوران باتجربهٔ املاک پالیز در مناطق مختلف تهران آمادهٔ همراهی شما هستند.",
			},
			CtaLabel: "مشاوره رایگان", CtaHref: "#cta",
			Items: []AgentItem{
				{ID: "a-1", Name: "حبیب نوری", Role: "مدیر تیم فروش", Specialty: "مناطق شمال تهران", Experience: "۱۵ سال تجربه", Languages: []string{"فارسی", "انگلیسی"}, Deals: 420, Rating: 5.0, Avatar: "/images/Users/01-حبیب نوری.jpeg", Accent: "var(--chart-blue)"},
				{ID: "a-2", Name: "آراز قلی‌وند", Role: "مشاور ارشد فروش", Specialty: "سعادت‌آباد و نیاوران", Experience: "۱۰ سال تجربه", Languages: []string{"فارسی", "انگلیسی"}, Deals: 310, Rating: 4.9, Avatar: "/images/Users/02-آراز قلی وند.jpeg", Accent: "var(--chart-emerald)"},
				{ID: "a-3", Name: "افشین نخجری", Role: "مشاور تخصصی ویلا", Specialty: "ویلا و خانه‌های لوکس", Experience: "۹ سال تجربه", Languages: []string{"فارسی", "ترکی"}, Deals: 240, Rating: 4.8, Avatar: "/images/Users/03-افشین نخجری.jpeg", Accent: "var(--chart-violet)"},
				{ID: "a-4", Name: "آیناز غیائی مقدم", Role: "مشاور فروش مسکونی", Specialty: "آپارتمان و واحدهای نوساز", Experience: "۷ سال تجربه", Languages: []string{"فارسی", "انگلیسی"}, Deals: 265, Rating: 4.9, Avatar: "/images/Users/04-آیناز غیائی مقدم.jpeg", Accent: "var(--chart-amber)"},
				{ID: "a-5", Name: "رضا عبداللهی", Role: "مشاور سرمایه‌گذاری", Specialty: "تحلیل بازار و مناطق رشد", Experience: "۱۱ سال تجربه", Languages: []string{"فارسی", "انگلیسی"}, Deals: 290, Rating: 4.9, Avatar: "/images/Users/05-رضا عبداللهی.jpeg", Accent: "var(--chart-rose)"},
				{ID: "a-6", Name: "محمد مکمل", Role: "مشاور فروش", Specialty: "غرب تهران", Experience: "۸ سال تجربه", Languages: []string{"فارسی"}, Deals: 220, Rating: 4.8, Avatar: "/images/Users/06-محمد مکمل.jpeg", Accent: "var(--chart-cyan)"},
				{ID: "a-7", Name: "نازنین پرنیان", Role: "مشاور اجاره و رهن", Specialty: "اداری و مسکونی", Experience: "۶ سال تجربه", Languages: []string{"فارسی", "انگلیسی"}, Deals: 275, Rating: 4.9, Avatar: "/images/Users/07-نازنین پرنیان.jpeg", Accent: "var(--chart-indigo)"},
				{ID: "a-8", Name: "مهران عابد", Role: "مشاور فروش", Specialty: "الهیه و فرمانیه", Experience: "۹ سال تجربه", Languages: []string{"فارسی", "انگلیسی"}, Deals: 255, Rating: 4.8, Avatar: "/images/Users/08-مهران عابد.jpeg", Accent: "var(--chart-blue)"},
				{ID: "a-9", Name: "مهیار قلی‌وند", Role: "مشاور فروش", Specialty: "شرق و مرکز تهران", Experience: "۵ سال تجربه", Languages: []string{"فارسی"}, Deals: 180, Rating: 4.7, Avatar: "/images/Users/09-مهیار قلی وند.jpeg", Accent: "var(--chart-emerald)"},
			},
		},
		Mobile: MobileContent{
			SectionHeading: SectionHeading{
				Eyebrow: "اپلیکیشن موبایل", Title: "خانهٔ رویایی‌تان، در جیب شما", TitleHighlight: "در جیب شما",
				Description: "جستجو، بازدید و پیگیری املاک را هر زمان و هر کجا انجام دهید. اپلیکیشن املاک پالیز برای اندروید و iOS آمادهٔ دانلود است.",
			},
			Features:      []string{"جستجوی سریع", "بازدید مجازی", "اعلان لحظه‌ای", "ذخیرهٔ علاقه‌مندی‌ها"},
			AppStoreLabel: "App Store", AppStoreHref: "#",
			PlayStoreLabel: "Google Play", PlayStoreHref: "#",
			QrHint: "با دوربین گوشی اسکن کنید",
		},
		Blog: BlogContent{
			SectionHeading: SectionHeading{
				Eyebrow: "وبلاگ و راهنما", Title: "دانستنی‌های بازار املاک", TitleHighlight: "بازار املاک",
				Description: "راهنماها و تحلیل‌هایی برای خرید، فروش و سرمایه‌گذاری هوشمندانه‌تر.",
			},
			CtaLabel: "مشاهده همه مقالات", CtaHref: "#blog",
			Posts: []BlogPost{
				{ID: "b-1", Title: "راهنمای کامل خرید اولین خانه در تهران", Excerpt: "از تعیین بودجه تا انتخاب محله و بررسی سند؛ هرآنچه پیش از خرید باید بدانید.", Category: "راهنمای خرید", Date: "۱۲ تیر ۱۴۰۴", ReadTime: "۸ دقیقه", Img: "https://picsum.photos/seed/amlak-blog-buy/800/520", Accent: "var(--chart-blue)"},
				{ID: "b-2", Title: "بهترین مناطق سرمایه‌گذاری املاک در سال ۱۴۰۴", Excerpt: "تحلیل مناطق دارای پتانسیل رشد و نکات کلیدی برای سرمایه‌گذاری هوشمند.", Category: "سرمایه‌گذاری", Date: "۸ تیر ۱۴۰۴", ReadTime: "۶ دقیقه", Img: "https://picsum.photos/seed/amlak-blog-invest/800/520", Accent: "var(--chart-emerald)"},
				{ID: "b-3", Title: "نکات حقوقی که پیش از امضای قرارداد باید بدانید", Excerpt: "مواد مهم قرارداد، نکات امنیتی و هزینه‌های انتقال سند را ساده توضیح داده‌ایم.", Category: "مشاوره حقوقی", Date: "۳ تیر ۱۴۰۴", ReadTime: "۵ دقیقه", Img: "https://picsum.photos/seed/amlak-blog-legal/800/520", Accent: "var(--chart-amber)"},
			},
		},
		FAQ: FAQContent{
			SectionHeading: SectionHeading{
				Eyebrow: "سؤالات متداول", Title: "پاسخ پرسش‌های شما", TitleHighlight: "شما",
				Description: "اگر پاسخ خود را پیدا نکردید، با پشتیبانی املاک پالیز در تماس باشید.",
			},
			Items: []FAQItem{
				{Q: "چگونه می‌توانم ملک موردنظرم را در املاک پالیز پیدا کنم؟", A: "کافی است از نوار جستجوی هوشمند یا نقشه تعاملی استفاده کنید. با اعمال فیلترهای شهر، محله، نوع ملک، قیمت و متراژ، دقیق‌ترین نتایج را در چند ثانیه دریافت می‌کنید."},
				{Q: "آیا بازدید آنلاین و حضوری ملک امکان‌پذیر است؟", A: "بله. برای هر ملک می‌توانید بازدید مجازی و گالری تصاویر را ببینید و سپس بازدید حضوری را به‌صورت آنلاین با هماهنگی مشاور رزرو کنید."},
				{Q: "هزینه خدمات املاک پالیز برای خریدار و فروشنده چقدر است؟", A: "مشاوره اولیه و جستجوی املاک کاملاً رایگان است. کارمزد معامله مطابق تعرفه رسمی سازمان نظام املاک محاسبه و پیش از عقد قرارداد شفاف اعلام می‌شود."},
				{Q: "آیا املاک پالیز از نظر سندی و حقوقی تأییدشده هستند؟", A: "بله. تمام املاک پیش از انتشار، از نظر سندی و حقوقی توسط کارشناسان املاک پالیز بررسی می‌شوند و در تنظیم قرارداد نیز تیم حقوقی همراه شماست."},
				{Q: "چگونه ملک خودم را برای فروش یا اجاره ثبت کنم؟", A: "با ثبت‌نام در پنل کاربری، ملک خود را همراه با تصاویر و مشخصات ثبت کنید. کارشناسان املاک پالیز پس از تأیید، ملک شما را در معرض دید هزاران خریدار قرار می‌دهند."},
				{Q: "آیا اپلیکیشن موبایل املاک پالیز در دسترس است؟", A: "بله. اپلیکیشن املاک پالیز برای اندروید و iOS در دسترس است تا جستجو، بازدید و پیگیری املاک را هر زمان و هر کجا انجام دهید."},
			},
		},
		CTA: CTAContent{
			SectionHeading: SectionHeading{
				Title: "آماده‌اید ملک رویایی‌تان را پیدا کنید؟", TitleHighlight: "رویایی‌تان",
				Description: "همین حالا جستجو را آغاز کنید یا ملک خود را برای فروش و اجاره ثبت نمایید. مشاوران املاک پالیز رایگان همراه شما هستند.",
			},
			PrimaryLabel: "جستجوی املاک", PrimaryHref: "#featured",
			SecondaryLabel: "ثبت ملک من", SecondaryHref: "#agents",
			Footnote: "بدون هزینهٔ پنهان · مشاورهٔ رایگان · پشتیبانی ۲۴/۷",
			Cards: []CTACard{
				{Title: "جستجوی ملک", Desc: "هزاران ملک تأییدشده", Href: "#featured", Icon: "Search", Accent: "var(--chart-blue)"},
				{Title: "مشاوره تخصصی", Desc: "گفتگو با مشاور املاک پالیز", Href: "#agents", Icon: "Headphones", Accent: "var(--chart-violet)"},
				{Title: "ثبت ملک شما", Desc: "ملک خود را منتشر کنید", Href: "#cta", Icon: "Building2", Accent: "var(--chart-emerald)"},
				{Title: "رزرو بازدید", Desc: "هماهنگی بازدید حضوری", Href: "#cta", Icon: "CalendarCheck", Accent: "var(--chart-amber)"},
			},
		},
		Footer: FooterContent{
			ExtraBlurb:            "املاک تأییدشده، مشاوران حرفه‌ای و معامله‌ای شفاف و امن از جستجو تا تحویل کلید.",
			NewsletterPlaceholder: "ایمیل خود را وارد کنید",
			NewsletterButton:      "عضویت",
			Copyright:             "© ۱۴۰۴ املاک پالیز. تمامی حقوق محفوظ است.",
			Columns: []FooterColumn{
				{Title: "املاک", Links: []FooterLink{
					{Label: "املاک ویژه", Href: "#featured"},
					{Label: "دسته‌بندی املاک", Href: "#categories"},
					{Label: "ثبت ملک", Href: "#cta"},
				}},
				{Title: "شرکت", Links: []FooterLink{
					{Label: "درباره املاک پالیز", Href: "#"},
					{Label: "مشاوران ما", Href: "#agents"},
					{Label: "وبلاگ", Href: "#blog"},
					{Label: "تماس با ما", Href: "#"},
				}},
				{Title: "پشتیبانی", Links: []FooterLink{
					{Label: "مرکز راهنما", Href: "#faq"},
					{Label: "راهنمای خرید", Href: "#"},
					{Label: "سؤالات متداول", Href: "#faq"},
					{Label: "قوانین و مقررات", Href: "#"},
				}},
			},
		},
		CreatedAt: now,
		UpdatedAt: now,
	}
}
