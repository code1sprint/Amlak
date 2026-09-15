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
	for i := range l.Footer.Columns {
		links := l.Footer.Columns[i].Links[:0]
		for _, link := range l.Footer.Columns[i].Links {
			if strings.TrimSpace(link.Href) == "#map" {
				continue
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
}
