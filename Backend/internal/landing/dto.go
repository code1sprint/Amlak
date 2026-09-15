package landing

// UpdateLandingRequest replaces the full CMS payload (structured sections).
// Identity/brand fields are not included — use /agency for those.
type UpdateLandingRequest struct {
	SEO          *SEO                `json:"seo"`
	NavLinks     []NavLink           `json:"navLinks"`
	Visibility   *SectionVisibility  `json:"visibility"`
	Hero         *HeroContent        `json:"hero"`
	TrustedBy    *TrustedByContent   `json:"trustedBy"`
	SmartSearch  *SmartSearchContent  `json:"smartSearch"`
	Featured     *FeaturedContent     `json:"featured"`
	Map          *MapContent          `json:"map"`
	Categories   *CategoriesContent   `json:"categories"`
	Why          *WhyContent         `json:"why"`
	Workflow     *WorkflowContent    `json:"workflow"`
	Analytics    *AnalyticsContent   `json:"analytics"`
	Testimonials *TestimonialsContent `json:"testimonials"`
	Agents       *AgentsContent      `json:"agents"`
	Mobile       *MobileContent      `json:"mobile"`
	Blog         *BlogContent        `json:"blog"`
	FAQ          *FAQContent         `json:"faq"`
	CTA          *CTAContent         `json:"cta"`
	Footer       *FooterContent      `json:"footer"`
}

type LandingResponse struct {
	ID           string               `json:"id"`
	SEO          SEO                  `json:"seo"`
	NavLinks     []NavLink            `json:"navLinks"`
	Visibility   SectionVisibility    `json:"visibility"`
	Hero         HeroContent          `json:"hero"`
	TrustedBy    TrustedByContent     `json:"trustedBy"`
	SmartSearch  SmartSearchContent   `json:"smartSearch"`
	Featured     FeaturedContent      `json:"featured"`
	Map          MapContent           `json:"map"`
	Categories   CategoriesContent    `json:"categories"`
	Why          WhyContent           `json:"why"`
	Workflow     WorkflowContent      `json:"workflow"`
	Analytics    AnalyticsContent     `json:"analytics"`
	Testimonials TestimonialsContent  `json:"testimonials"`
	Agents       AgentsContent        `json:"agents"`
	Mobile       MobileContent        `json:"mobile"`
	Blog         BlogContent          `json:"blog"`
	FAQ          FAQContent           `json:"faq"`
	CTA          CTAContent           `json:"cta"`
	Footer       FooterContent        `json:"footer"`
	CreatedAt    string               `json:"createdAt"`
	UpdatedAt    string               `json:"updatedAt"`
}

type MediaUploadResponse struct {
	URL string `json:"url"`
}
