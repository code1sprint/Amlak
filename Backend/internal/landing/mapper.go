package landing

import "time"

func ToResponse(l *Landing) *LandingResponse {
	if l == nil {
		return nil
	}
	nav := l.NavLinks
	if nav == nil {
		nav = []NavLink{}
	}
	return &LandingResponse{
		ID:           l.ID,
		SEO:          l.SEO,
		NavLinks:     nav,
		Visibility:   l.Visibility,
		Hero:         l.Hero,
		TrustedBy:    l.TrustedBy,
		SmartSearch:  l.SmartSearch,
		Featured:     l.Featured,
		Map:          l.Map,
		Categories:   l.Categories,
		Why:          l.Why,
		Workflow:     l.Workflow,
		Analytics:    l.Analytics,
		Testimonials: l.Testimonials,
		Agents:       l.Agents,
		Mobile:       l.Mobile,
		Blog:         l.Blog,
		FAQ:          l.FAQ,
		CTA:          l.CTA,
		Footer:       l.Footer,
		CreatedAt:    l.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:    l.UpdatedAt.UTC().Format(time.RFC3339),
	}
}
