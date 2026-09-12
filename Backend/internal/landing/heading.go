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

// mergeSectionHeadings applies merge-on-read for every CMS section H2 block.
func mergeSectionHeadings(l *Landing) {
	if l == nil {
		return
	}
	def := DefaultPalizLanding()
	mergeHeading(&l.SmartSearch.SectionHeading, def.SmartSearch.SectionHeading)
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
}
