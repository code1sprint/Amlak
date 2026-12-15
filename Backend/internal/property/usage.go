package property

import (
	"math"
	"strings"

	"github.com/soheil/amlak/backend/pkg/errormap"
	"go.mongodb.org/mongo-driver/bson"
)

const (
	UsageResidential  = "RESIDENTIAL"
	UsageCommercial   = "COMMERCIAL"
	UsageOffice       = "OFFICE"
	UsageMixed        = "MIXED" // legacy sole-usage only; UI derives mixed from usageTypes
	UsageIndustrial   = "INDUSTRIAL"
	UsageAgricultural = "AGRICULTURAL"
	UsageService      = "SERVICE"
	UsageGarden       = "GARDEN"
	UsageConstruction = "CONSTRUCTION"
	UsageTourism      = "TOURISM"
	UsageEducational  = "EDUCATIONAL"
	UsageMedical      = "MEDICAL"
	UsageReligious    = "RELIGIOUS"
	UsageParking      = "PARKING"
	UsageWarehouse    = "WAREHOUSE"
)

var ValidUsageTypes = []string{
	UsageResidential,
	UsageCommercial,
	UsageOffice,
	UsageMixed,
	UsageIndustrial,
	UsageAgricultural,
	UsageService,
	UsageGarden,
	UsageConstruction,
	UsageTourism,
	UsageEducational,
	UsageMedical,
	UsageReligious,
	UsageParking,
	UsageWarehouse,
}

const maxUsageSections = 20

// UsageSection is a named part of a listing (floor, garden, shop, …) with its own usage and optional area.
type UsageSection struct {
	Name  string  `json:"name" bson:"name"`
	Usage string  `json:"usage" bson:"usage"`
	Area  float64 `json:"area,omitempty" bson:"area,omitempty"`
}

type usageNormalization struct {
	Primary  string
	Usages   []string
	Sections []UsageSection
}

var usagesAllowedByType = map[string][]string{
	TypeApartment: {
		UsageResidential, UsageCommercial, UsageOffice, UsageService,
		UsageEducational, UsageMedical, UsageReligious, UsageParking, UsageWarehouse,
	},
	TypeHouse: {
		UsageResidential, UsageCommercial, UsageOffice, UsageService,
		UsageEducational, UsageMedical, UsageReligious, UsageParking, UsageWarehouse,
	},
	TypeVilla: {
		UsageResidential, UsageCommercial, UsageGarden, UsageAgricultural,
		UsageTourism, UsageOffice, UsageService,
	},
	TypeOffice: {
		UsageOffice, UsageCommercial, UsageService, UsageEducational, UsageMedical,
	},
	TypeShop: {
		UsageCommercial, UsageService, UsageWarehouse, UsageOffice,
	},
	TypeLand: {
		UsageResidential, UsageCommercial, UsageIndustrial, UsageAgricultural,
		UsageGarden, UsageConstruction, UsageTourism, UsageParking, UsageWarehouse,
		UsageEducational, UsageMedical, UsageReligious,
	},
	TypeOldBuilding: {
		UsageResidential, UsageCommercial, UsageOffice, UsageConstruction, UsageWarehouse,
	},
	TypeCommercialResidential: {
		UsageResidential, UsageCommercial, UsageOffice, UsageService,
	},
	TypeWholeBuilding: {
		UsageResidential, UsageCommercial, UsageOffice, UsageService,
		UsageEducational, UsageMedical, UsageReligious, UsageParking, UsageWarehouse,
	},
	TypeIndustrial: {
		UsageIndustrial, UsageWarehouse, UsageService, UsageCommercial, UsageOffice,
	},
}

func IsValidUsageType(v string) bool {
	for _, x := range ValidUsageTypes {
		if x == v {
			return true
		}
	}
	return false
}

func AllowedUsagesForType(propertyType string) []string {
	if allowed, ok := usagesAllowedByType[propertyType]; ok {
		out := make([]string, len(allowed))
		copy(out, allowed)
		return out
	}
	return nil
}

func IsUsageAllowedForType(propertyType, usage string) bool {
	if usage == UsageMixed {
		return true
	}
	allowed := usagesAllowedByType[propertyType]
	if allowed == nil {
		return IsValidUsageType(usage)
	}
	for _, x := range allowed {
		if x == usage {
			return true
		}
	}
	return false
}

func cloneUsageSections(in []UsageSection) []UsageSection {
	if in == nil {
		return []UsageSection{}
	}
	out := make([]UsageSection, len(in))
	copy(out, in)
	return out
}

func uniqueUsageList(values ...string) []string {
	out := make([]string, 0, len(values))
	seen := make(map[string]struct{}, len(values))
	for _, raw := range values {
		v := strings.TrimSpace(raw)
		if v == "" {
			continue
		}
		if _, ok := seen[v]; ok {
			continue
		}
		seen[v] = struct{}{}
		out = append(out, v)
	}
	return out
}

// HydrateUsage fills usageTypes from a legacy usageType so old documents stay readable.
func HydrateUsage(primary string, usages []string, sections []UsageSection) (string, []string, []UsageSection) {
	primary = strings.TrimSpace(primary)
	usages = uniqueUsageList(append([]string{primary}, usages...)...)
	if len(usages) == 0 {
		usages = []string{}
	} else if primary == "" {
		primary = usages[0]
	}
	if sections == nil {
		sections = []UsageSection{}
	}
	return primary, usages, sections
}

func NormalizeUsageInput(primary string, usages []string, sections []UsageSection) (usageNormalization, error) {
	primary = strings.TrimSpace(primary)
	cleanedSections := make([]UsageSection, 0, len(sections))
	seenNames := make(map[string]struct{}, len(sections))
	sectionUsages := make([]string, 0, len(sections))

	for _, sec := range sections {
		name := strings.TrimSpace(sec.Name)
		usage := strings.TrimSpace(sec.Usage)
		if math.IsNaN(sec.Area) || math.IsInf(sec.Area, 0) || sec.Area < 0 {
			return usageNormalization{}, errormap.New(400, "usage section area cannot be negative", errormap.ErrValidation)
		}
		if name == "" && usage == "" && sec.Area == 0 {
			continue
		}
		if name == "" {
			return usageNormalization{}, errormap.New(400, "usage section name is required", errormap.ErrValidation)
		}
		if usage == "" {
			return usageNormalization{}, errormap.New(400, "usage section usage is required", errormap.ErrValidation)
		}
		nameKey := strings.ToLower(name)
		if _, ok := seenNames[nameKey]; ok {
			return usageNormalization{}, errormap.New(400, "duplicate usage section name", errormap.ErrValidation)
		}
		seenNames[nameKey] = struct{}{}
		cleanedSections = append(cleanedSections, UsageSection{Name: name, Usage: usage, Area: sec.Area})
		sectionUsages = append(sectionUsages, usage)
	}
	if len(cleanedSections) > maxUsageSections {
		return usageNormalization{}, errormap.New(400, "too many usage sections", errormap.ErrValidation)
	}

	all := uniqueUsageList(append(append([]string{primary}, usages...), sectionUsages...)...)
	real := make([]string, 0, len(all))
	hasMixed := false
	for _, u := range all {
		if u == UsageMixed {
			hasMixed = true
			continue
		}
		real = append(real, u)
	}
	if len(real) == 0 && hasMixed {
		real = []string{UsageMixed}
	}

	if primary == UsageMixed && len(real) > 0 && real[0] != UsageMixed {
		primary = real[0]
	} else if primary == "" && len(real) > 0 {
		primary = real[0]
	} else if primary != "" {
		// Keep caller-selected primary first when it is part of the set.
		reordered := uniqueUsageList(append([]string{primary}, real...)...)
		real = reordered
	}

	if primary != "" && !containsUsage(real, primary) {
		return usageNormalization{}, errormap.New(400, "primary usage must be one of the property usages", errormap.ErrValidation)
	}

	return usageNormalization{
		Primary:  primary,
		Usages:   real,
		Sections: cleanedSections,
	}, nil
}

func ValidateNormalizedUsage(propertyType string, n usageNormalization, required bool) error {
	if required && strings.TrimSpace(n.Primary) == "" {
		return errormap.New(400, "usageType is required", errormap.ErrValidation)
	}
	if n.Primary == "" && len(n.Usages) == 0 && len(n.Sections) == 0 {
		return nil
	}
	if n.Primary == UsageMixed && (len(n.Usages) != 1 || len(n.Sections) > 0) {
		return errormap.New(400, "MIXED cannot be combined with other usages; store the real usages instead", errormap.ErrValidation)
	}
	for _, u := range n.Usages {
		if !IsValidUsageType(u) {
			return errormap.New(400, "invalid usageType", errormap.ErrValidation)
		}
		if propertyType != "" && !IsUsageAllowedForType(propertyType, u) {
			return errormap.New(400, "usageType is not allowed for this propertyType", errormap.ErrValidation)
		}
	}
	for _, sec := range n.Sections {
		if !IsValidUsageType(sec.Usage) {
			return errormap.New(400, "invalid usage section usage", errormap.ErrValidation)
		}
		if sec.Usage == UsageMixed {
			return errormap.New(400, "usage section cannot be MIXED", errormap.ErrValidation)
		}
		if propertyType != "" && !IsUsageAllowedForType(propertyType, sec.Usage) {
			return errormap.New(400, "usage section usage is not allowed for this propertyType", errormap.ErrValidation)
		}
	}
	return nil
}

func PropertyHasUsage(primary string, usages []string, sections []UsageSection, want string) bool {
	want = strings.TrimSpace(want)
	if want == "" {
		return false
	}
	if strings.TrimSpace(primary) == want {
		return true
	}
	for _, u := range usages {
		if strings.TrimSpace(u) == want {
			return true
		}
	}
	for _, sec := range sections {
		if strings.TrimSpace(sec.Usage) == want {
			return true
		}
	}
	return false
}

func usageAnywhereClause(usage string) bson.M {
	return bson.M{"$or": []bson.M{
		{"usageType": usage},
		{"usageTypes": usage},
		{"usageSections.usage": usage},
	}}
}

func UsageFilterClauses(usageType string, usageAll []string, sectionUsage string) []bson.M {
	var clauses []bson.M
	usageType = strings.TrimSpace(usageType)
	if usageType != "" {
		clauses = append(clauses, usageAnywhereClause(usageType))
	}
	seen := map[string]struct{}{}
	if usageType != "" {
		seen[usageType] = struct{}{}
	}
	for _, u := range usageAll {
		u = strings.TrimSpace(u)
		if u == "" {
			continue
		}
		if _, ok := seen[u]; ok {
			continue
		}
		seen[u] = struct{}{}
		clauses = append(clauses, usageAnywhereClause(u))
	}
	sectionUsage = strings.TrimSpace(sectionUsage)
	if sectionUsage != "" {
		clauses = append(clauses, bson.M{"usageSections.usage": sectionUsage})
	}
	return clauses
}

func applyUsageFields(propertyType, primary string, usages []string, sections []UsageSection, required bool) (string, []string, []UsageSection, error) {
	// Land listings use landUseType only; never store primary/secondary usage or sections.
	if propertyType == TypeLand {
		return "", []string{}, []UsageSection{}, nil
	}
	n, err := NormalizeUsageInput(primary, usages, sections)
	if err != nil {
		return "", nil, nil, err
	}
	if err := ValidateNormalizedUsage(propertyType, n, required); err != nil {
		return "", nil, nil, err
	}
	return n.Primary, n.Usages, n.Sections, nil
}

func containsUsage(values []string, want string) bool {
	for _, v := range values {
		if v == want {
			return true
		}
	}
	return false
}
