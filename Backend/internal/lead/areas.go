package lead

import (
	"regexp"
	"strings"
)

var areaDelimiterRegex = regexp.MustCompile(`[/\\,،;\-–—|]+`)

// NormalizePreferredAreas splits compound area strings (e.g. "نادری/عطایی/رضوان" or
// "حافظ،رضوان،شهرک آزادی"), trims whitespace, and deduplicates while preserving order.
func NormalizePreferredAreas(areas []string) []string {
	if len(areas) == 0 {
		return []string{}
	}
	out := make([]string, 0, len(areas))
	seen := make(map[string]struct{})
	for _, a := range areas {
		parts := areaDelimiterRegex.Split(a, -1)
		for _, part := range parts {
			clean := strings.TrimSpace(part)
			if clean == "" {
				continue
			}
			key := strings.ToLower(clean)
			if _, ok := seen[key]; ok {
				continue
			}
			seen[key] = struct{}{}
			out = append(out, clean)
		}
	}
	return out
}
