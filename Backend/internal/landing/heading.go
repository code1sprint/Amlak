package landing

import "strings"

// joinTitleParts rebuilds a full H2 title from legacy before/highlight/after fields.
func joinTitleParts(before, highlight, after string) string {
	parts := make([]string, 0, 3)
	for _, p := range []string{before, highlight, after} {
		p = strings.TrimSpace(p)
		if p != "" {
			parts = append(parts, p)
		}
	}
	return strings.Join(parts, " ")
}

// mergeHeading fills missing H2 fields from defaults and migrates legacy
// titleBefore/titleAfter into title when title is empty.
func mergeHeading(h *SectionHeading, def SectionHeading) {
	if h == nil {
		return
	}
	if strings.TrimSpace(h.Title) == "" {
		if joined := joinTitleParts(h.TitleBefore, h.TitleHighlight, h.TitleAfter); joined != "" {
			h.Title = joined
		} else {
			h.Title = def.Title
		}
	}
	if strings.TrimSpace(h.Eyebrow) == "" {
		h.Eyebrow = def.Eyebrow
	}
	if strings.TrimSpace(h.TitleHighlight) == "" {
		h.TitleHighlight = def.TitleHighlight
	}
	if strings.TrimSpace(h.Description) == "" {
		h.Description = def.Description
	}
	// Drop legacy fields so subsequent upserts persist the new shape only.
	h.TitleBefore = ""
	h.TitleAfter = ""
}

// mergeSectionHeadings applies merge-on-read for every CMS section H2 block
// and backfills featured content for documents seeded before that section.
func mergeSectionHeadings(l *Landing) {
	if l == nil {
		return
	}
	def := DefaultPalizLanding()
	mergeHeading(&l.SmartSearch.SectionHeading, def.SmartSearch.SectionHeading)
	mergeHeading(&l.Featured.SectionHeading, def.Featured.SectionHeading)
	mergeHeading(&l.Categories.SectionHeading, def.Categories.SectionHeading)
	mergeHeading(&l.Why.SectionHeading, def.Why.SectionHeading)
	mergeHeading(&l.Workflow.SectionHeading, def.Workflow.SectionHeading)
	mergeHeading(&l.Analytics.SectionHeading, def.Analytics.SectionHeading)
	mergeHeading(&l.Testimonials.SectionHeading, def.Testimonials.SectionHeading)
	mergeHeading(&l.Agents.SectionHeading, def.Agents.SectionHeading)
	mergeHeading(&l.Mobile.SectionHeading, def.Mobile.SectionHeading)
	mergeHeading(&l.Blog.SectionHeading, def.Blog.SectionHeading)
	mergeHeading(&l.FAQ.SectionHeading, def.FAQ.SectionHeading)
	mergeHeading(&l.CTA.SectionHeading, def.CTA.SectionHeading)

	// Map section retired — keep hidden and drop stale nav/footer anchors.
	l.Visibility.Map = false
	l.Map = MapContent{}
	filtered := l.NavLinks[:0]
	for _, link := range l.NavLinks {
		href := strings.TrimSpace(link.Href)
		section := strings.TrimSpace(link.Section)
		if section == "map" || href == "#map" {
			continue
		}
		filtered = append(filtered, link)
	}
	l.NavLinks = filtered
	ensureAboutNavLink(l)
	for i := range l.Footer.Columns {
		links := l.Footer.Columns[i].Links[:0]
		for _, link := range l.Footer.Columns[i].Links {
			href := strings.TrimSpace(link.Href)
			if href == "#map" {
				continue
			}
			label := strings.TrimSpace(link.Label)
			// Point legacy company placeholders at the About page.
			if href == "#" || href == "" {
				if strings.Contains(label, "درباره") {
					link.Href = "/about"
				} else if strings.Contains(label, "تماس") {
					link.Href = "/about#contact"
				}
			}
			links = append(links, link)
		}
		l.Footer.Columns[i].Links = links
	}

	// Old Mongo docs had no featured fields (empty + visibility false).
	if strings.TrimSpace(l.Featured.Eyebrow) == "" && strings.TrimSpace(l.Featured.Title) == "" {
		heading := def.Featured.SectionHeading
		filters := def.Featured.Filters
		ctaLabel := def.Featured.CtaLabel
		ctaHref := def.Featured.CtaHref
		l.Featured.SectionHeading = heading
		if len(l.Featured.Filters) == 0 {
			l.Featured.Filters = filters
		}
		if strings.TrimSpace(l.Featured.CtaLabel) == "" {
			l.Featured.CtaLabel = ctaLabel
		}
		if strings.TrimSpace(l.Featured.CtaHref) == "" {
			l.Featured.CtaHref = ctaHref
		}
		l.Visibility.Featured = true
	}
	for i := range l.NavLinks {
		href := strings.TrimSpace(l.NavLinks[i].Href)
		if strings.TrimSpace(l.NavLinks[i].Section) != "" {
			continue
		}
		switch href {
		case "#featured":
			l.NavLinks[i].Section = "featured"
		}
	}

	migrateHeroPlaceholderImages(l, def)
}

// ensureAboutNavLink inserts the About page into the navbar when missing
// (existing Mongo docs seeded before /about existed).
func ensureAboutNavLink(l *Landing) {
	if l == nil {
		return
	}
	for _, link := range l.NavLinks {
		href := strings.TrimSpace(link.Href)
		label := strings.TrimSpace(link.Label)
		if href == "/about" || strings.Contains(label, "درباره") {
			return
		}
	}
	about := NavLink{Label: "درباره ما", Href: "/about"}
	insertAt := len(l.NavLinks)
	for i, link := range l.NavLinks {
		if strings.TrimSpace(link.Href) == "#faq" || strings.TrimSpace(link.Section) == "faq" {
			insertAt = i
			break
		}
	}
	next := make([]NavLink, 0, len(l.NavLinks)+1)
	next = append(next, l.NavLinks[:insertAt]...)
	next = append(next, about)
	next = append(next, l.NavLinks[insertAt:]...)
	l.NavLinks = next
}

// migrateHeroPlaceholderImages replaces legacy picsum hero placeholders with local assets.
func migrateHeroPlaceholderImages(l *Landing, def *Landing) {
	if l == nil || def == nil {
		return
	}
	bg := strings.TrimSpace(l.Hero.BackgroundImage)
	if bg == "" || strings.Contains(bg, "picsum.photos/seed/amlak-hero-skyline") {
		l.Hero.BackgroundImage = def.Hero.BackgroundImage
	}
	og := strings.TrimSpace(l.SEO.OgImage)
	if og == "" || strings.Contains(og, "picsum.photos/seed/amlak-hero-skyline") {
		l.SEO.OgImage = def.SEO.OgImage
	}
	if len(l.Hero.FloatingCards) == 0 {
		l.Hero.FloatingCards = def.Hero.FloatingCards
		return
	}
	for i := range l.Hero.FloatingCards {
		img := strings.TrimSpace(l.Hero.FloatingCards[i].Img)
		switch {
		case img == "" || strings.Contains(img, "picsum.photos/seed/amlak-hero-villa"):
			if i < len(def.Hero.FloatingCards) {
				l.Hero.FloatingCards[i].Img = def.Hero.FloatingCards[i].Img
			}
		case strings.Contains(img, "picsum.photos/seed/amlak-hero-apt"):
			if i < len(def.Hero.FloatingCards) {
				l.Hero.FloatingCards[i].Img = def.Hero.FloatingCards[i].Img
			}
		}
	}
}
