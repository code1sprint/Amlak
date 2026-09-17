package agency

import "time"

// SingletonKey identifies the single agency profile document.
const SingletonKey = "default"

// Agency is the brand / identity profile for the real-estate office (one doc).
type Agency struct {
	ID              string
	Key             string
	Name            string
	ShortName       string
	EnglishName     string
	Suffix          string
	Tagline         string
	LogoLightURL    string
	LogoDarkURL     string
	FaviconURL      string // 32×32 browser favicon
	FaviconAppleURL string // 180×180 apple-touch-icon
	PrimaryColor    string
	Phone           string
	Mobile          string
	WhatsApp        string
	Email           string
	SupportEmail    string
	Address         string
	Website         string
	Instagram       string
	Telegram        string
	LinkedIn        string
	WelcomeMessage  string
	CreatedAt       time.Time
	UpdatedAt       time.Time
}

// DefaultPaliz returns seed defaults matching current frontend Paliz branding.
func DefaultPaliz() *Agency {
	now := time.Now().UTC()
	return &Agency{
		Key:             SingletonKey,
		Name:            "املاک پالیز",
		ShortName:       "پالیز",
		EnglishName:     "PALIZ",
		Suffix:          "REAL ESTATE",
		Tagline:         "خرید، فروش و اجارهٔ املاک با استانداردی لوکس و حرفه‌ای",
		LogoLightURL:    "/images/light.png",
		LogoDarkURL:     "/images/dark.png",
		FaviconURL:      "/favicon-dark-32.ico",
		FaviconAppleURL: "/apple-touch-icon.png",
		PrimaryColor:    "#480010",
		Phone:           "021-91002030",
		Mobile:          "",
		WhatsApp:        "",
		Email:           "info@paliz.ir",
		SupportEmail:    "info@paliz.ir",
		Address:         "تهران، سعادت‌آباد، خیابان بیست‌ویک، پلاک ۱۲۰",
		Website:         "",
		Instagram:       "",
		Telegram:        "",
		LinkedIn:        "",
		WelcomeMessage:  "مشتریان، املاک، پیگیری‌ها و گزارش‌های خود را در یک سامانهٔ یکپارچه و قدرتمند مدیریت کنید.",
		CreatedAt:       now,
		UpdatedAt:       now,
	}
}
