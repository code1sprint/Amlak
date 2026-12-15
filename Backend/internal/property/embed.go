package property

import (
	"context"
	"fmt"
	"strings"
)

// DefaultEmbeddingModel is the default AvalAI embedding model.
const DefaultEmbeddingModel = "text-embedding-3-small"

// Embedder computes float embeddings via the AI sidecar (no provider key in Go).
type Embedder interface {
	Embed(ctx context.Context, texts []string) (vectors [][]float64, model string, err error)
}

// BuildEmbedText builds the canonical Property embedding string.
// Never includes privateNotes or owner contact.
func BuildEmbedText(p *Property) string {
	if p == nil {
		return ""
	}
	parts := []string{
		strings.TrimSpace(p.Title),
		strings.TrimSpace(p.District),
		strings.TrimSpace(p.City),
		strings.TrimSpace(p.PropertyType),
	}
	if p.Area > 0 {
		parts = append(parts, fmt.Sprintf("%.0f متر", p.Area))
	}
	if p.Rooms > 0 {
		parts = append(parts, fmt.Sprintf("%d خواب", p.Rooms))
	}
	if IsIndustrial(p.PropertyType) {
		if st := strings.TrimSpace(p.IndustrialStructureType); st != "" {
			parts = append(parts, st)
		}
		if p.CeilingHeight > 0 {
			parts = append(parts, fmt.Sprintf("ارتفاع سقف %g متر", p.CeilingHeight))
		}
		if p.HasThreePhasePower {
			if p.PowerAmperage > 0 {
				parts = append(parts, fmt.Sprintf("برق سه‌فاز %d آمپر", p.PowerAmperage))
			} else {
				parts = append(parts, "برق سه‌فاز")
			}
		}
	}
	for _, sec := range p.UsageSections {
		name := strings.TrimSpace(sec.Name)
		usage := strings.TrimSpace(sec.Usage)
		if name == "" && usage == "" {
			continue
		}
		if sec.Area > 0 {
			parts = append(parts, fmt.Sprintf("%s %s %.0f متر", name, usage, sec.Area))
		} else {
			parts = append(parts, strings.TrimSpace(name+" "+usage))
		}
	}
	parts = append(parts, strings.TrimSpace(p.PublicNotes))
	var b strings.Builder
	for _, part := range parts {
		part = strings.TrimSpace(part)
		if part == "" {
			continue
		}
		if b.Len() > 0 {
			b.WriteString(" · ")
		}
		b.WriteString(part)
	}
	return b.String()
}

// EmbedTextChanged reports whether fields that feed BuildEmbedText differ.
func EmbedTextChanged(before, after *Property) bool {
	if before == nil || after == nil {
		return true
	}
	return BuildEmbedText(before) != BuildEmbedText(after)
}
