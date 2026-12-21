package landing

import "testing"

func TestResolvePlaceholders_ReplacesNameAndShortName(t *testing.T) {
	l := &Landing{
		SEO: SEO{
			Title:       "{{agencyName}} | خرید و فروش",
			Description: "مشاوران {{agencyShortName}} کنار شما هستند.",
			Keywords:    []string{"{{agencyName}}", "{{agencyShortName}}"},
		},
		Hero: HeroContent{
			Subtitle:       "تجربه‌ای شفاف در {{agencyName}}",
			BannerSubtitle: "مشاوران {{agencyName}} رایگان همراه شما هستند.",
		},
		Why: WhyContent{
			SectionHeading: SectionHeading{
				Eyebrow: "چرا {{agencyName}}؟",
			},
			Items: []WhyItem{
				{Title: "پشتیبانی", Desc: "تیم {{agencyName}} پاسخگوی شماست."},
			},
		},
		Testimonials: TestimonialsContent{
			Items: []TestimonialItem{
				{Quote: "خرید از {{agencyName}} عالی بود.", Name: "سارا"},
			},
		},
		FAQ: FAQContent{
			Items: []FAQItem{
				{Q: "چرا {{agencyName}}؟", A: "کارشناسان {{agencyName}} بررسی می‌کنند."},
			},
		},
		Footer: FooterContent{
			Copyright: "© ۱۴۰۵ {{agencyName}}.",
			Columns: []FooterColumn{
				{
					Title: "پشتیبانی",
					Links: []FooterLink{
						{Label: "درباره {{agencyName}}", Href: "/about"},
					},
				},
			},
		},
	}

	resolveLandingPlaceholders(l, "املاک البرز", "البرز")

	if l.SEO.Title != "املاک البرز | خرید و فروش" {
		t.Fatalf("unexpected SEO.Title: %q", l.SEO.Title)
	}
	if l.SEO.Description != "مشاوران البرز کنار شما هستند." {
		t.Fatalf("unexpected SEO.Description: %q", l.SEO.Description)
	}
	if l.SEO.Keywords[0] != "املاک البرز" || l.SEO.Keywords[1] != "البرز" {
		t.Fatalf("unexpected SEO.Keywords: %#v", l.SEO.Keywords)
	}
	if l.Hero.Subtitle != "تجربه‌ای شفاف در املاک البرز" {
		t.Fatalf("unexpected Hero.Subtitle: %q", l.Hero.Subtitle)
	}
	if l.Why.Eyebrow != "چرا املاک البرز؟" {
		t.Fatalf("unexpected Why.Eyebrow: %q", l.Why.Eyebrow)
	}
	if l.Why.Items[0].Desc != "تیم املاک البرز پاسخگوی شماست." {
		t.Fatalf("unexpected Why.Items[0].Desc: %q", l.Why.Items[0].Desc)
	}
	if l.Testimonials.Items[0].Quote != "خرید از املاک البرز عالی بود." {
		t.Fatalf("unexpected Testimonial.Quote: %q", l.Testimonials.Items[0].Quote)
	}
	if l.FAQ.Items[0].Q != "چرا املاک البرز؟" {
		t.Fatalf("unexpected FAQ.Q: %q", l.FAQ.Items[0].Q)
	}
	if l.Footer.Copyright != "© ۱۴۰۵ املاک البرز." || l.Footer.Columns[0].Links[0].Label != "درباره املاک البرز" {
		t.Fatalf("unexpected Footer: %#v", l.Footer)
	}
}

func TestResolvePlaceholders_ShortNameFallsBackToName(t *testing.T) {
	l := &Landing{
		SEO: SEO{
			Title:       "{{agencyName}}",
			Description: "درباره {{agencyShortName}}",
		},
	}

	resolveLandingPlaceholders(l, "املاک البرز", "")

	if l.SEO.Title != "املاک البرز" {
		t.Fatalf("unexpected SEO.Title: %q", l.SEO.Title)
	}
	if l.SEO.Description != "درباره املاک البرز" {
		t.Fatalf("expected shortName fallback to name, got %q", l.SEO.Description)
	}
}

func TestMigrateLegacyBranding_Idempotent(t *testing.T) {
	l := &Landing{
		SEO: SEO{
			Title:    "املاک پالیز | خرید و فروش",
			Keywords: []string{"املاک پالیز", "پالیز"},
		},
		Analytics: AnalyticsContent{
			SectionHeading: SectionHeading{
				Eyebrow: "اعداد پالیز",
			},
		},
		Footer: FooterContent{
			Columns: []FooterColumn{
				{
					Title: "پشتیبانی",
					Links: []FooterLink{
						{Label: "درباره پالیز", Href: "/about"},
					},
				},
			},
		},
	}

	if changed := migrateLegacyBranding(l); !changed {
		t.Fatalf("expected first migration to report changed=true")
	}
	if l.SEO.Title != "{{agencyName}} | خرید و فروش" {
		t.Fatalf("unexpected migrated SEO.Title: %q", l.SEO.Title)
	}
	if l.SEO.Keywords[0] != "{{agencyName}}" || l.SEO.Keywords[1] != "{{agencyShortName}}" {
		t.Fatalf("unexpected migrated SEO.Keywords: %#v", l.SEO.Keywords)
	}
	if l.Analytics.Eyebrow != "اعداد {{agencyShortName}}" {
		t.Fatalf("unexpected migrated Analytics.Eyebrow: %q", l.Analytics.Eyebrow)
	}
	if l.Footer.Columns[0].Links[0].Label != "درباره {{agencyShortName}}" {
		t.Fatalf("unexpected migrated Columns[0].Links[0].Label: %q", l.Footer.Columns[0].Links[0].Label)
	}

	if changed := migrateLegacyBranding(l); changed {
		t.Fatalf("expected second migration to be idempotent (changed=false)")
	}
}

func TestMigrateLegacyBranding_PreservesCompoundPersianWords(t *testing.T) {
	l := &Landing{
		SEO: SEO{
			Title:       "برج پالیز و مهندس پالیزی در املاک پالیز",
			Description: "آقای پالیزبان مشاور است.",
		},
	}

	migrateLegacyBranding(l)

	if l.SEO.Title != "برج {{agencyShortName}} و مهندس پالیزی در {{agencyName}}" {
		t.Fatalf("compound word corrupted in Title: %q", l.SEO.Title)
	}
	if l.SEO.Description != "آقای پالیزبان مشاور است." {
		t.Fatalf("compound word corrupted in Description: %q", l.SEO.Description)
	}
}
