package landing

import "time"

// SingletonKey identifies the single landing CMS document.
const SingletonKey = "default"

// Landing is the marketing site content document (one doc).
type Landing struct {
	ID           string              `json:"id"`
	Key          string              `json:"key"`
	SEO          SEO                 `json:"seo"`
	NavLinks     []NavLink           `json:"navLinks"`
	Visibility   SectionVisibility   `json:"visibility"`
	Hero         HeroContent         `json:"hero"`
	TrustedBy    TrustedByContent    `json:"trustedBy"`
	SmartSearch  SmartSearchContent  `json:"smartSearch"`
	Featured     FeaturedContent     `json:"featured"`
	Map          MapContent          `json:"map"`
	Categories   CategoriesContent   `json:"categories"`
	Why          WhyContent          `json:"why"`
	Workflow     WorkflowContent     `json:"workflow"`
	Analytics    AnalyticsContent    `json:"analytics"`
	Testimonials TestimonialsContent `json:"testimonials"`
	Agents       AgentsContent       `json:"agents"`
	Mobile       MobileContent       `json:"mobile"`
	Blog         BlogContent         `json:"blog"`
	FAQ          FAQContent          `json:"faq"`
	CTA          CTAContent          `json:"cta"`
	Footer       FooterContent       `json:"footer"`
	CreatedAt    time.Time           `json:"createdAt"`
	UpdatedAt    time.Time           `json:"updatedAt"`
}

type SEO struct {
	Title       string   `json:"title"`
	Description string   `json:"description"`
	Keywords    []string `json:"keywords"`
	OgImage     string   `json:"ogImage"`
}

type NavLink struct {
	Label string `json:"label"`
	Href  string `json:"href"`
	// Section is the visibility key (e.g. featured, map, categories).
	Section string `json:"section"`
}

type SectionVisibility struct {
	Hero         bool `json:"hero"`
	TrustedBy    bool `json:"trustedBy"`
	SmartSearch  bool `json:"smartSearch"`
	Featured     bool `json:"featured"`
	Map          bool `json:"map"`
	Categories   bool `json:"categories"`
	Why          bool `json:"why"`
	Workflow     bool `json:"workflow"`
	Analytics    bool `json:"analytics"`
	Testimonials bool `json:"testimonials"`
	Agents       bool `json:"agents"`
	Mobile       bool `json:"mobile"`
	Blog         bool `json:"blog"`
	FAQ          bool `json:"faq"`
	CTA          bool `json:"cta"`
}

type StatItem struct {
	Value  int    `json:"value"`
	Suffix string `json:"suffix"`
	Label  string `json:"label"`
	Color  string `json:"color"`
}

type HeroFloatingCard struct {
	Title string `json:"title"`
	Place string `json:"place"`
	Price string `json:"price"`
	Tag   string `json:"tag"`
	Color string `json:"color"`
	Img   string `json:"img"`
}

type HeroContent struct {
	Eyebrow            string             `json:"eyebrow"`
	TitleLine1         string             `json:"titleLine1"`
	TitleHighlight     string             `json:"titleHighlight"`
	Subtitle           string             `json:"subtitle"`
	TrustLabel         string             `json:"trustLabel"`
	BackgroundImage    string             `json:"backgroundImage"`
	LiveBadge          string             `json:"liveBadge"`
	BannerTitle        string             `json:"bannerTitle"`
	BannerSubtitle     string             `json:"bannerSubtitle"`
	BannerCtaLabel     string             `json:"bannerCtaLabel"`
	BannerCtaHref      string             `json:"bannerCtaHref"`
	PopularLabel       string             `json:"popularLabel"`
	PopularSearches    []string           `json:"popularSearches"`
	SearchPlaceholder1 string             `json:"searchPlaceholder1"`
	SearchPlaceholder2 string             `json:"searchPlaceholder2"`
	SearchButtonLabel  string             `json:"searchButtonLabel"`
	Stats              []StatItem         `json:"stats"`
	FloatingCards      []HeroFloatingCard `json:"floatingCards"`
}

type TrustedByContent struct {
	Label    string   `json:"label"`
	Partners []string `json:"partners"`
}

type SearchTab struct {
	ID    string `json:"id"`
	Label string `json:"label"`
}

type SearchField struct {
	ID          string   `json:"id"`
	Label       string   `json:"label"`
	Icon        string   `json:"icon"`
	Placeholder string   `json:"placeholder"`
	Options     []string `json:"options"`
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
	SectionHeading  `bson:",inline"`
	Tabs            []SearchTab   `json:"tabs"`
	Fields          []SearchField `json:"fields"`
	Facilities      []string      `json:"facilities"`
	FacilitiesLabel string        `json:"facilitiesLabel"`
	RecentLabel     string        `json:"recentLabel"`
	RecentSearches  []string      `json:"recentSearches"`
	SubmitLabel     string        `json:"submitLabel"`
}

// FeaturedListingOverlay is landing-only copy. Empty fields fall back to
// the privacy defaults derived from the CRM file (never the raw file).
type FeaturedListingOverlay struct {
	Title        string   `json:"title,omitempty" bson:"title,omitempty"`
	Place        string   `json:"place,omitempty" bson:"place,omitempty"`
	PriceDisplay string   `json:"priceDisplay,omitempty" bson:"priceDisplay,omitempty"`
	SubPrice     string   `json:"subPrice,omitempty" bson:"subPrice,omitempty"`
	PriceValue   *float64 `json:"priceValue,omitempty" bson:"priceValue,omitempty"`
	Area         *int     `json:"area,omitempty" bson:"area,omitempty"`
	Rooms        *int     `json:"rooms,omitempty" bson:"rooms,omitempty"`
	HideImages     bool     `json:"hideImages,omitempty" bson:"hideImages,omitempty"`
	Image          string   `json:"image,omitempty" bson:"image,omitempty"`
	ConsultantName string   `json:"consultantName,omitempty" bson:"consultantName,omitempty"`
}

// FeaturedListing is a CRM file selected for the public site, plus optional
// landing-only overrides. The CRM property document is never mutated.
type FeaturedListing struct {
	PublicID   string                 `json:"publicId,omitempty" bson:"publicId,omitempty"`
	PropertyID string                 `json:"propertyId" bson:"propertyId"`
	Overlay    FeaturedListingOverlay `json:"overlay" bson:"overlay"`
}

type FeaturedPropertyItem struct {
	// ID is a stable public listing id (not the CRM property id).
	ID       string   `json:"id"`
	Title    string   `json:"title"`
	Place    string   `json:"place"`
	Type     string   `json:"type"`
	Status   string   `json:"status"` // فروش | اجاره
	Price    string   `json:"price"`
	SubPrice string   `json:"subPrice"`
	Area     int      `json:"area"`
	Rooms    int      `json:"rooms"`
	Baths    int      `json:"baths"`
	Img      string   `json:"img"`
	Images   []string `json:"images,omitempty"`
	Gallery  int      `json:"gallery"`
	Accent   string   `json:"accent"`
	Featured bool     `json:"featured"`

	ConsultantName string     `json:"consultantName,omitempty"`
	IsSold         bool       `json:"isSold"`
	IsRented       bool       `json:"isRented,omitempty"`
	SoldAt         *time.Time `json:"soldAt,omitempty"`

	// Filter fields for public landing search (sanitized / overlay, not raw CRM).
	City       string   `json:"city,omitempty"`
	District   string   `json:"district,omitempty"`
	Province   string   `json:"province,omitempty"`
	DealType   string   `json:"dealType,omitempty"`
	PriceValue float64  `json:"priceValue,omitempty"`
	Parking    bool     `json:"parking,omitempty"`
	Elevator   bool     `json:"elevator,omitempty"`
	Warehouse  bool     `json:"warehouse,omitempty"`
	HasGuard   bool     `json:"hasGuard,omitempty"`
	Amenities  []string `json:"amenities,omitempty"`

	// Safe CRM specs shown on the public detail page without overlay.
	MasterRooms        int      `json:"masterRooms,omitempty"`
	Floor              int      `json:"floor,omitempty"`
	BuildingFloors     int      `json:"buildingFloors,omitempty"`
	BuildingAge        string   `json:"buildingAge,omitempty"`
	Usage              string   `json:"usage,omitempty"`
	ParkingType        string   `json:"parkingType,omitempty"`
	ElevatorType       string   `json:"elevatorType,omitempty"`
	ArchitectureStyle  string   `json:"architectureStyle,omitempty"`
	FacadeMaterial     string   `json:"facadeMaterial,omitempty"`
	FlooringType       string   `json:"flooringType,omitempty"`
	CabinetType        string   `json:"cabinetType,omitempty"`
	PropertyCondition  string   `json:"propertyCondition,omitempty"`
	UnitPosition       string   `json:"unitPosition,omitempty"`
	LandArea           int      `json:"landArea,omitempty"`
	VillaStructureType string   `json:"villaStructureType,omitempty"`
	VillaPosition      string   `json:"villaPosition,omitempty"`
	DeliveryStatus     string   `json:"deliveryStatus,omitempty"`
	DeedStatuses       []string `json:"deedStatuses,omitempty"`
	PriceNegotiable    bool     `json:"priceNegotiable,omitempty"`
	PaymentCash        bool     `json:"paymentCash,omitempty"`
	PaymentInstallment bool     `json:"paymentInstallment,omitempty"`
	PaymentBarter      bool     `json:"paymentBarter,omitempty"`
}

type FeaturedFilter struct {
	ID    string `json:"id"`
	Label string `json:"label"`
}

type FeaturedContent struct {
	SectionHeading `bson:",inline"`
	Filters        []FeaturedFilter `json:"filters"`
	// PropertyIDs is kept in sync with Listings for older CMS clients.
	PropertyIDs []string `json:"propertyIds"`
	// Listings are the source of truth: CRM file + landing-only overlay.
	Listings []FeaturedListing `json:"listings"`
	// Items are resolved on read for the public landing (not persisted as CMS copy).
	Items    []FeaturedPropertyItem `json:"items"`
	CtaLabel string                 `json:"ctaLabel"`
	CtaHref  string                 `json:"ctaHref"`
}

type MapStatItem struct {
	Label string `json:"label"`
	Value int    `json:"value"`
	Color string `json:"color"`
}

type MapHotspot struct {
	X     string `json:"x"`
	Y     string `json:"y"`
	Color string `json:"color"`
	Label string `json:"label"`
	Count string `json:"count"`
}

type MapHeatBlob struct {
	X     string `json:"x"`
	Y     string `json:"y"`
	Color string `json:"color"`
	Size  int    `json:"size"`
}

type MapContent struct {
	SectionHeading `bson:",inline"`
	Stats          []MapStatItem `json:"stats"`
	Tags           []string      `json:"tags"`
	CtaLabel       string        `json:"ctaLabel"`
	CtaHref        string        `json:"ctaHref"`
	CanvasTitle    string        `json:"canvasTitle"`
	CanvasBadge    string        `json:"canvasBadge"`
	ClusterLabel   string        `json:"clusterLabel"`
	LegendTitle    string        `json:"legendTitle"`
	LegendLow      string        `json:"legendLow"`
	LegendHigh     string        `json:"legendHigh"`
	Hotspots       []MapHotspot  `json:"hotspots"`
	Heat           []MapHeatBlob `json:"heat"`
}

type CategoryItem struct {
	Label  string `json:"label"`
	Count  string `json:"count"`
	Icon   string `json:"icon"`
	Accent string `json:"accent"`
}

type CategoriesContent struct {
	SectionHeading `bson:",inline"`
	Items          []CategoryItem `json:"items"`
}

type WhyItem struct {
	Title  string `json:"title"`
	Desc   string `json:"desc"`
	Icon   string `json:"icon"`
	Accent string `json:"accent"`
}

type WhySecondaryItem struct {
	Icon  string `json:"icon"`
	Title string `json:"title"`
	Desc  string `json:"desc"`
}

type WhyContent struct {
	SectionHeading `bson:",inline"`
	Items          []WhyItem          `json:"items"`
	Secondary      []WhySecondaryItem `json:"secondary"`
}

type WorkflowStep struct {
	Step   string `json:"step"`
	Title  string `json:"title"`
	Desc   string `json:"desc"`
	Icon   string `json:"icon"`
	Accent string `json:"accent"`
}

type WorkflowContent struct {
	SectionHeading `bson:",inline"`
	Steps          []WorkflowStep `json:"steps"`
}

type AnalyticsContent struct {
	SectionHeading `bson:",inline"`
	Stats          []StatItem `json:"stats"`
	ChartTitle     string     `json:"chartTitle"`
	ChartSubtitle  string     `json:"chartSubtitle"`
	ChartTrend     string     `json:"chartTrend"`
	BarTitle       string     `json:"barTitle"`
	BarSubtitle    string     `json:"barSubtitle"`
}

type TestimonialItem struct {
	Quote  string `json:"quote"`
	Name   string `json:"name"`
	Role   string `json:"role"`
	Rating int    `json:"rating"`
	City   string `json:"city"`
}

type TestimonialsContent struct {
	SectionHeading `bson:",inline"`
	Items          []TestimonialItem `json:"items"`
}

type AgentItem struct {
	ID         string   `json:"id"`
	Name       string   `json:"name"`
	Role       string   `json:"role"`
	Specialty  string   `json:"specialty"`
	Experience string   `json:"experience"`
	Languages  []string `json:"languages"`
	Deals      int      `json:"deals"`
	Rating     float64  `json:"rating"`
	Avatar     string   `json:"avatar"`
	Accent     string   `json:"accent"`
	Phone      string   `json:"phone"`
}

type AgentsContent struct {
	SectionHeading `bson:",inline"`
	CtaLabel       string `json:"ctaLabel"`
	CtaHref        string `json:"ctaHref"`
	// UserIDs are CRM staff public IDs shown in the agents section (source of truth).
	UserIDs []string `json:"userIds"`
	// Items are resolved from UserIDs on read for the public landing (not persisted as CMS copy).
	Items []AgentItem `json:"items"`
}

type MobileContent struct {
	SectionHeading `bson:",inline"`
	Features       []string `json:"features"`
	AppStoreLabel  string   `json:"appStoreLabel"`
	AppStoreHref   string   `json:"appStoreHref"`
	PlayStoreLabel string   `json:"playStoreLabel"`
	PlayStoreHref  string   `json:"playStoreHref"`
	QrHint         string   `json:"qrHint"`
}

type BlogPost struct {
	ID       string `json:"id"`
	Title    string `json:"title"`
	Excerpt  string `json:"excerpt"`
	Category string `json:"category"`
	Date     string `json:"date"`
	ReadTime string `json:"readTime"`
	Img      string `json:"img"`
	Accent   string `json:"accent"`
}

type BlogContent struct {
	SectionHeading `bson:",inline"`
	CtaLabel       string     `json:"ctaLabel"`
	CtaHref        string     `json:"ctaHref"`
	Posts          []BlogPost `json:"posts"`
}

type FAQItem struct {
	Q string `json:"q"`
	A string `json:"a"`
}

type FAQContent struct {
	SectionHeading `bson:",inline"`
	Items          []FAQItem `json:"items"`
}

type CTACard struct {
	Title  string `json:"title"`
	Desc   string `json:"desc"`
	Href   string `json:"href"`
	Icon   string `json:"icon"`
	Accent string `json:"accent"`
}

type CTAContent struct {
	SectionHeading `bson:",inline"`
	PrimaryLabel   string    `json:"primaryLabel"`
	PrimaryHref    string    `json:"primaryHref"`
	SecondaryLabel string    `json:"secondaryLabel"`
	SecondaryHref  string    `json:"secondaryHref"`
	Footnote       string    `json:"footnote"`
	Cards          []CTACard `json:"cards"`
}

type FooterLink struct {
	Label string `json:"label"`
	Href  string `json:"href"`
}

type FooterColumn struct {
	Title string       `json:"title"`
	Links []FooterLink `json:"links"`
}

type FooterContent struct {
	ExtraBlurb            string         `json:"extraBlurb"`
	NewsletterPlaceholder string         `json:"newsletterPlaceholder"`
	NewsletterButton      string         `json:"newsletterButton"`
	Copyright             string         `json:"copyright"`
	Columns               []FooterColumn `json:"columns"`
}
