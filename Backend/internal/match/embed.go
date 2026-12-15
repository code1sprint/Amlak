package match

import (
	"fmt"
	"math"
	"strings"

	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/property"
)

const (
	// MaxEmbedBonus is the soft score points added for cosine similarity (M3).
	MaxEmbedBonus = 15
)

func propertyTypeLabelFa(t string) string {
	switch strings.TrimSpace(t) {
	case property.TypeApartment:
		return "آپارتمان"
	case property.TypeHouse, property.TypeVilla:
		return "ویلایی"
	case property.TypeOffice:
		return "اداری"
	case property.TypeShop:
		return "مغازه تجاری"
	case property.TypeLand:
		return "زمین"
	case property.TypeOldBuilding:
		return "کلنگی"
	case property.TypeCommercialResidential:
		return "تجاری مسکونی"
	case property.TypeWholeBuilding:
		return "یکجا"
	case property.TypeIndustrial:
		return "صنعتی"
	default:
		return strings.TrimSpace(t)
	}
}

func intentLabelFa(intent string) string {
	switch strings.TrimSpace(intent) {
	case lead.IntentBuy:
		return "خرید"
	case lead.IntentRent:
		return "رهن و اجاره"
	default:
		return strings.TrimSpace(intent)
	}
}

// BuildLeadEmbedText builds the query string for lead↔property cosine (never owner contact).
func BuildLeadEmbedText(l *lead.Lead) string {
	if l == nil {
		return ""
	}
	var typeLabels []string
	for _, pt := range l.PropertyTypes {
		lbl := propertyTypeLabelFa(pt)
		if lbl != "" {
			typeLabels = append(typeLabels, lbl)
		}
	}
	parts := []string{
		intentLabelFa(l.Intent),
		strings.Join(l.PreferredAreas, "، "),
		strings.Join(typeLabels, "، "),
	}
	if l.RoomsMin != nil {
		parts = append(parts, fmt.Sprintf("حداقل %d خواب", *l.RoomsMin))
	}
	if l.AreaMin != nil || l.AreaMax != nil {
		switch {
		case l.AreaMin != nil && l.AreaMax != nil:
			parts = append(parts, fmt.Sprintf("متراژ %.0f تا %.0f", *l.AreaMin, *l.AreaMax))
		case l.AreaMin != nil:
			parts = append(parts, fmt.Sprintf("متراژ از %.0f", *l.AreaMin))
		case l.AreaMax != nil:
			parts = append(parts, fmt.Sprintf("متراژ تا %.0f", *l.AreaMax))
		}
	}
	parts = append(parts, strings.TrimSpace(l.Notes))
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

// CosineSimilarity returns cosine of two vectors, or 0 if invalid.
func CosineSimilarity(a, b []float64) float64 {
	if len(a) == 0 || len(a) != len(b) {
		return 0
	}
	var dot, na, nb float64
	for i := range a {
		dot += a[i] * b[i]
		na += a[i] * a[i]
		nb += b[i] * b[i]
	}
	if na == 0 || nb == 0 {
		return 0
	}
	return dot / (math.Sqrt(na) * math.Sqrt(nb))
}

// EmbedBonusPoints maps cosine [-1,1] to [0, MaxEmbedBonus] using max(0, cosine).
func EmbedBonusPoints(cosine float64) int {
	if cosine <= 0 {
		return 0
	}
	if cosine > 1 {
		cosine = 1
	}
	return int(math.Round(cosine * float64(MaxEmbedBonus)))
}

// ApplyEmbedBonus adds soft cosine bonus to hard-filtered scored rows using precomputed property vectors.
// leadVec is the lead query embedding (computed once per request). Does not add/remove IDs.
func ApplyEmbedBonus(
	rows []scoredRow,
	leadVec []float64,
) (out []scoredRow, applied bool) {
	if len(rows) == 0 || len(leadVec) == 0 {
		return rows, false
	}
	out = make([]scoredRow, len(rows))
	copy(out, rows)
	any := false
	for i := range out {
		p := out[i].p
		if p == nil || len(p.Embedding) == 0 {
			continue
		}
		bonus := EmbedBonusPoints(CosineSimilarity(leadVec, p.Embedding))
		if bonus <= 0 {
			continue
		}
		any = true
		out[i].res.Score += bonus
		if out[i].res.Score > 100 {
			out[i].res.Score = 100
		}
		out[i].res.Reasons = append(out[i].res.Reasons, "شباهت معنایی")
	}
	return out, any
}

// scoredRow is shared between Suggest and embed bonus (same package).
type scoredRow struct {
	p   *property.Property
	res ScoreResult
}
