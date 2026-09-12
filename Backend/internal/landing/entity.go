package landing

import "time"

// SingletonKey identifies the single landing CMS document.
const SingletonKey = "default"

// Landing is the marketing site content document (one doc).
type Landing struct {
	ID string `json:"id"`
	Key string `json:"key"`
	SEO SEO `json:"seo"`
	NavLinks []NavLink `json:"navLinks"`
	Visibility SectionVisibility `json:"visibility"`
	Hero HeroContent `json:"hero"`
	TrustedBy TrustedByContent `json:"trustedBy"`
	SmartSearch SmartSearchContent `json:"smartSearch"`
	Categories CategoriesContent `json:"categories"`
	Why WhyContent `json:"why"`
	Workflow WorkflowContent `json:"workflow"`
	Analytics AnalyticsContent `json:"analytics"`
	Testimonials TestimonialsContent `json:"testimonials"`
	Agents AgentsContent `json:"agents"`
	Mobile MobileContent `json:"mobile"`
	Blog BlogContent `json:"blog"`
	FAQ FAQContent `json:"faq"`
	CTA CTAContent `json:"cta"`
	Footer FooterContent `json:"footer"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type SEO struct {
	Title string `json:"title"`
	Description string `json:"description"`
	Keywords []string `json:"keywords"`
	OgImage string `json:"ogImage"`
}

type NavLink struct {
	Label string `json:"label"`
	Href  string `json:"href"`
	// Section is the visibility key; empty = always shown (featured/map).
	Section string `json:"section"`
}

type SectionVisibility struct {
	Hero bool `json:"hero"`
	TrustedBy bool `json:"trustedBy"`
	SmartSearch bool `json:"smartSearch"`
	Categories bool `json:"categories"`
	Why bool `json:"why"`
	Workflow bool `json:"workflow"`
	Analytics bool `json:"analytics"`
	Testimonials bool `json:"testimonials"`
	Agents bool `json:"agents"`
	Mobile bool `json:"mobile"`
	Blog bool `json:"blog"`
	FAQ bool `json:"faq"`
	CTA bool `json:"cta"`
}

type StatItem struct {
	Value int `json:"value"`
	Suffix string `json:"suffix"`
	Label string `json:"label"`
	Color string `json:"color"`
}

type HeroFloatingCard struct {
	Title string `json:"title"`
	Place string `json:"place"`
	Price string `json:"price"`
	Tag string `json:"tag"`
	Color string `json:"color"`
	Img string `json:"img"`
}

type HeroContent struct {
	Eyebrow string `json:"eyebrow"`
	TitleLine1 string `json:"titleLine1"`
	TitleHighlight string `json:"titleHighlight"`
	Subtitle string `json:"subtitle"`
	TrustLabel string `json:"trustLabel"`
	BackgroundImage string `json:"backgroundImage"`
	LiveBadge string `json:"liveBadge"`
	BannerTitle string `json:"bannerTitle"`
	BannerSubtitle string `json:"bannerSubtitle"`
	BannerCtaLabel string `json:"bannerCtaLabel"`
	BannerCtaHref string `json:"bannerCtaHref"`
	PopularLabel string `json:"popularLabel"`
	PopularSearches []string `json:"popularSearches"`
	SearchPlaceholder1 string `json:"searchPlaceholder1"`
	SearchPlaceholder2 string `json:"searchPlaceholder2"`
	SearchButtonLabel string `json:"searchButtonLabel"`
	Stats []StatItem `json:"stats"`
	FloatingCards []HeroFloatingCard `json:"floatingCards"`
}

type TrustedByContent struct {
	Label string `json:"label"`
	Partners []string `json:"partners"`
}

type SearchTab struct {
	ID string `json:"id"`
	Label string `json:"label"`
}

type SearchField struct {
	ID string `json:"id"`
	Label string `json:"label"`
	Icon string `json:"icon"`
	Placeholder string `json:"placeholder"`
	Options []string `json:"options"`
}

// SectionHeading is the shared H2 block for landing sections:
// eyebrow, title (full sentence), titleHighlight (accent fragment), description.
type SectionHeading struct {
	Eyebrow        string `json:"eyebrow" bson:"eyebrow"`
	Title          string `json:"title" bson:"title"`
	TitleHighlight string `json:"titleHighlight" bson:"titleHighlight"`
	Description    string `json:"description" bson:"description"`
	// Legacy fields kept for BSON decode / merge-on-read only.
	TitleBefore string `json:"-" bson:"titleBefore,omitempty"`
	TitleAfter  string `json:"-" bson:"titleAfter,omitempty"`
}

type SmartSearchContent struct {
	SectionHeading `bson:",inline"`
	Tabs []SearchTab `json:"tabs"`
	Fields []SearchField `json:"fields"`
	Facilities []string `json:"facilities"`
	FacilitiesLabel string `json:"facilitiesLabel"`
	RecentLabel string `json:"recentLabel"`
	RecentSearches []string `json:"recentSearches"`
	SubmitLabel string `json:"submitLabel"`
}

type CategoryItem struct {
	Label string `json:"label"`
	Count string `json:"count"`
	Icon string `json:"icon"`
	Accent string `json:"accent"`
}

type CategoriesContent struct {
	SectionHeading `bson:",inline"`
	Items []CategoryItem `json:"items"`
}

type WhyItem struct {
	Title string `json:"title"`
	Desc string `json:"desc"`
	Icon string `json:"icon"`
	Accent string `json:"accent"`
}

type WhySecondaryItem struct {
	Icon string `json:"icon"`
	Title string `json:"title"`
	Desc string `json:"desc"`
}

type WhyContent struct {
	SectionHeading `bson:",inline"`
	Items []WhyItem `json:"items"`
	Secondary []WhySecondaryItem `json:"secondary"`
}

type WorkflowStep struct {
	Step string `json:"step"`
	Title string `json:"title"`
	Desc string `json:"desc"`
	Icon string `json:"icon"`
	Accent string `json:"accent"`
}

type WorkflowContent struct {
	SectionHeading `bson:",inline"`
	Steps []WorkflowStep `json:"steps"`
}

type AnalyticsContent struct {
	SectionHeading `bson:",inline"`
	Stats []StatItem `json:"stats"`
	ChartTitle string `json:"chartTitle"`
	ChartSubtitle string `json:"chartSubtitle"`
	ChartTrend string `json:"chartTrend"`
	BarTitle string `json:"barTitle"`
	BarSubtitle string `json:"barSubtitle"`
}

type TestimonialItem struct {
	Quote string `json:"quote"`
	Name string `json:"name"`
	Role string `json:"role"`
	Rating int `json:"rating"`
	City string `json:"city"`
}

type TestimonialsContent struct {
	SectionHeading `bson:",inline"`
	Items []TestimonialItem `json:"items"`
}

type AgentItem struct {
	ID string `json:"id"`
	Name string `json:"name"`
	Role string `json:"role"`
	Specialty string `json:"specialty"`
	Experience string `json:"experience"`
	Languages []string `json:"languages"`
	Deals int `json:"deals"`
	Rating float64 `json:"rating"`
	Avatar string `json:"avatar"`
	Accent string `json:"accent"`
}

type AgentsContent struct {
	SectionHeading `bson:",inline"`
	CtaLabel string `json:"ctaLabel"`
	CtaHref string `json:"ctaHref"`
	Items []AgentItem `json:"items"`
}

type MobileContent struct {
	SectionHeading `bson:",inline"`
	Features []string `json:"features"`
	AppStoreLabel string `json:"appStoreLabel"`
	AppStoreHref string `json:"appStoreHref"`
	PlayStoreLabel string `json:"playStoreLabel"`
	PlayStoreHref string `json:"playStoreHref"`
	QrHint string `json:"qrHint"`
}

type BlogPost struct {
	ID string `json:"id"`
	Title string `json:"title"`
	Excerpt string `json:"excerpt"`
	Category string `json:"category"`
	Date string `json:"date"`
	ReadTime string `json:"readTime"`
	Img string `json:"img"`
	Accent string `json:"accent"`
}

type BlogContent struct {
	SectionHeading `bson:",inline"`
	CtaLabel string `json:"ctaLabel"`
	CtaHref string `json:"ctaHref"`
	Posts []BlogPost `json:"posts"`
}

type FAQItem struct {
	Q string `json:"q"`
	A string `json:"a"`
}

type FAQContent struct {
	SectionHeading `bson:",inline"`
	Items []FAQItem `json:"items"`
}

type CTACard struct {
	Title string `json:"title"`
	Desc string `json:"desc"`
	Href string `json:"href"`
	Icon string `json:"icon"`
	Accent string `json:"accent"`
}

type CTAContent struct {
	SectionHeading `bson:",inline"`
	PrimaryLabel string `json:"primaryLabel"`
	PrimaryHref string `json:"primaryHref"`
	SecondaryLabel string `json:"secondaryLabel"`
	SecondaryHref string `json:"secondaryHref"`
	Footnote string `json:"footnote"`
	Cards []CTACard `json:"cards"`
}

type FooterLink struct {
	Label string `json:"label"`
	Href string `json:"href"`
}

type FooterColumn struct {
	Title string `json:"title"`
	Links []FooterLink `json:"links"`
}

type FooterContent struct {
	ExtraBlurb string `json:"extraBlurb"`
	NewsletterPlaceholder string `json:"newsletterPlaceholder"`
	NewsletterButton string `json:"newsletterButton"`
	Copyright string `json:"copyright"`
	Columns []FooterColumn `json:"columns"`
}
