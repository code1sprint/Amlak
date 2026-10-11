package match

import (
	_ "embed"
	"encoding/json"
	"strings"
	"sync"
)

//go:embed area_synonyms.json
var areaSynonymsJSON []byte

// areaSynonymsFile is the on-disk JSON shape for synonym groups.
type areaSynonymsFile struct {
	Version int        `json:"version"`
	Groups  [][]string `json:"groups"`
}

// AreaSynonymIndex maps a normalized area label → all labels in its group (including itself).
type AreaSynonymIndex struct {
	// groupByKey: normalized key → display labels in the mutual group
	groupByKey map[string][]string
}

var (
	defaultAreaIndex     *AreaSynonymIndex
	defaultAreaIndexOnce sync.Once
	defaultAreaIndexErr  error
)

// DefaultAreaSynonyms returns the embedded synonym dictionary (lazy, thread-safe).
func DefaultAreaSynonyms() *AreaSynonymIndex {
	defaultAreaIndexOnce.Do(func() {
		defaultAreaIndex, defaultAreaIndexErr = ParseAreaSynonyms(areaSynonymsJSON)
	})
	if defaultAreaIndexErr != nil {
		return &AreaSynonymIndex{groupByKey: map[string][]string{}}
	}
	return defaultAreaIndex
}

// ParseAreaSynonyms builds an index from JSON bytes (for tests / overrides).
func ParseAreaSynonyms(raw []byte) (*AreaSynonymIndex, error) {
	var file areaSynonymsFile
	if err := json.Unmarshal(raw, &file); err != nil {
		return nil, err
	}
	idx := &AreaSynonymIndex{groupByKey: make(map[string][]string)}
	for _, group := range file.Groups {
		var labels []string
		seen := make(map[string]struct{})
		for _, label := range group {
			label = strings.TrimSpace(label)
			if label == "" {
				continue
			}
			key := areaMatchKey(label)
			if key == "" {
				key = normalizeArea(label)
			}
			if key == "" {
				continue
			}
			if _, ok := seen[key]; ok {
				continue
			}
			seen[key] = struct{}{}
			labels = append(labels, label)
		}
		if len(labels) == 0 {
			continue
		}
		for _, label := range labels {
			key := areaMatchKey(label)
			if key == "" {
				key = normalizeArea(label)
			}
			idx.groupByKey[key] = labels
		}
	}
	return idx, nil
}

// ExpandPreferredAreas returns the input areas plus every synonym in the same groups.
// Order: originals first (deduped), then newly expanded labels. Nil index = no expand.
func ExpandPreferredAreas(areas []string, idx *AreaSynonymIndex) []string {
	if len(areas) == 0 {
		return nil
	}
	var out []string
	seen := make(map[string]struct{})
	add := func(label string) {
		label = strings.TrimSpace(label)
		if label == "" {
			return
		}
		key := areaMatchKey(label)
		if key == "" {
			key = normalizeArea(label)
		}
		if key == "" {
			return
		}
		if _, ok := seen[key]; ok {
			return
		}
		seen[key] = struct{}{}
		out = append(out, label)
	}
	for _, a := range areas {
		add(a)
	}
	if idx == nil || len(idx.groupByKey) == 0 {
		return out
	}
	for _, a := range areas {
		key := areaMatchKey(a)
		if key == "" {
			key = normalizeArea(a)
		}
		group := idx.groupByKey[key]
		for _, syn := range group {
			add(syn)
		}
	}
	return out
}

// AreaMatchKind distinguishes exact preferred label vs synonym-group hit.
type AreaMatchKind int

const (
	AreaMatchNone AreaMatchKind = iota
	AreaMatchExact
	AreaMatchSynonym
)

// ClassifyAreaMatch reports how district/city relates to original vs expanded preferred areas.
func ClassifyAreaMatch(original, expanded []string, district, city string) AreaMatchKind {
	if AreaMatches(original, district, city) {
		return AreaMatchExact
	}
	if len(expanded) > 0 && AreaMatches(expanded, district, city) {
		return AreaMatchSynonym
	}
	return AreaMatchNone
}

// ExpandAreaQueryLabels adds Mongo-friendly spelling variants (prefix, ZWNJ/space)
// for each preferred area so ListForMatch OR clauses can hit seeded districts.
func ExpandAreaQueryLabels(areas []string) []string {
	var out []string
	seen := make(map[string]struct{})
	add := func(label string) {
		label = strings.TrimSpace(label)
		if label == "" {
			return
		}
		// Dedupe on literal string (keep both «عالی قاپو» and «عالی‌قاپو» for regex).
		if _, ok := seen[label]; ok {
			return
		}
		seen[label] = struct{}{}
		out = append(out, label)
	}
	for _, a := range areas {
		add(a)
		n := normalizeArea(a)
		add(n)
		if n != "" {
			nospace := strings.ReplaceAll(n, " ", "")
			add(nospace)
			if strings.Contains(n, " ") {
				add(strings.ReplaceAll(n, " ", "\u200c"))
			}
		}
		core := areaMatchKey(a)
		if core == "" {
			continue
		}
		add(core)
		add("شهرک " + core)
		if n != "" && !strings.HasPrefix(strings.ReplaceAll(n, " ", ""), "شهرک") {
			add("شهرک " + n)
		}
	}
	return out
}
