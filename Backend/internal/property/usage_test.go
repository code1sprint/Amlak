package property

import (
	"fmt"
	"testing"
)

func TestNormalizeApartmentResidential(t *testing.T) {
	n, err := NormalizeUsageInput(UsageResidential, nil, nil)
	if err != nil {
		t.Fatalf("normalize: %v", err)
	}
	if err := ValidateNormalizedUsage(TypeApartment, n, true); err != nil {
		t.Fatalf("validate: %v", err)
	}
	if n.Primary != UsageResidential {
		t.Fatalf("primary=%q", n.Primary)
	}
	if len(n.Usages) != 1 || n.Usages[0] != UsageResidential {
		t.Fatalf("usages=%v", n.Usages)
	}
}

func TestNormalizeApartmentResidentialAndCommercial(t *testing.T) {
	n, err := NormalizeUsageInput(UsageResidential, []string{UsageResidential, UsageCommercial}, nil)
	if err != nil {
		t.Fatalf("normalize: %v", err)
	}
	if err := ValidateNormalizedUsage(TypeApartment, n, true); err != nil {
		t.Fatalf("validate: %v", err)
	}
	if n.Primary != UsageResidential {
		t.Fatalf("primary=%q", n.Primary)
	}
	if len(n.Usages) != 2 || n.Usages[0] != UsageResidential || n.Usages[1] != UsageCommercial {
		t.Fatalf("usages=%v", n.Usages)
	}
}

func TestNormalizeApartmentFloorSections(t *testing.T) {
	n, err := NormalizeUsageInput(UsageResidential, []string{UsageResidential}, []UsageSection{
		{Name: "همکف", Usage: UsageCommercial},
		{Name: "طبقه اول", Usage: UsageResidential},
		{Name: "طبقه دوم", Usage: UsageResidential},
	})
	if err != nil {
		t.Fatalf("normalize: %v", err)
	}
	if err := ValidateNormalizedUsage(TypeApartment, n, true); err != nil {
		t.Fatalf("validate: %v", err)
	}
	if n.Primary != UsageResidential {
		t.Fatalf("primary=%q", n.Primary)
	}
	if !containsUsage(n.Usages, UsageResidential) || !containsUsage(n.Usages, UsageCommercial) {
		t.Fatalf("usages=%v", n.Usages)
	}
	if len(n.Sections) != 3 {
		t.Fatalf("sections=%d", len(n.Sections))
	}
	if n.Sections[0].Usage != UsageCommercial {
		t.Fatalf("ground usage=%q", n.Sections[0].Usage)
	}
}

func TestNormalizeVillaResidentialAndGarden(t *testing.T) {
	n, err := NormalizeUsageInput(UsageResidential, []string{UsageGarden}, []UsageSection{
		{Name: "ساختمان", Usage: UsageResidential},
		{Name: "محوطه", Usage: UsageGarden},
	})
	if err != nil {
		t.Fatalf("normalize: %v", err)
	}
	if err := ValidateNormalizedUsage(TypeVilla, n, true); err != nil {
		t.Fatalf("validate: %v", err)
	}
	if n.Primary != UsageResidential {
		t.Fatalf("primary=%q", n.Primary)
	}
	if !containsUsage(n.Usages, UsageGarden) {
		t.Fatalf("usages=%v", n.Usages)
	}
}

func TestInvalidUsageRejected(t *testing.T) {
	n, err := NormalizeUsageInput("NOT_A_USAGE", nil, nil)
	if err != nil {
		t.Fatalf("normalize should accept raw then validate: %v", err)
	}
	if err := ValidateNormalizedUsage(TypeApartment, n, true); err == nil {
		t.Fatal("expected invalid usage")
	}
}

func TestUsageNotAllowedForType(t *testing.T) {
	n, err := NormalizeUsageInput(UsageAgricultural, nil, nil)
	if err != nil {
		t.Fatalf("normalize: %v", err)
	}
	if err := ValidateNormalizedUsage(TypeApartment, n, true); err == nil {
		t.Fatal("expected agricultural apartment to be rejected")
	}
}

func TestDuplicateUsagesCollapsed(t *testing.T) {
	n, err := NormalizeUsageInput(UsageResidential, []string{UsageResidential, UsageResidential, UsageCommercial, UsageCommercial}, nil)
	if err != nil {
		t.Fatalf("normalize: %v", err)
	}
	if err := ValidateNormalizedUsage(TypeApartment, n, true); err != nil {
		t.Fatalf("validate: %v", err)
	}
	if len(n.Usages) != 2 {
		t.Fatalf("usages=%v", n.Usages)
	}
}

func TestDuplicateSectionNameRejected(t *testing.T) {
	_, err := NormalizeUsageInput(UsageResidential, nil, []UsageSection{
		{Name: "همکف", Usage: UsageCommercial},
		{Name: "همکف", Usage: UsageResidential},
	})
	if err == nil {
		t.Fatal("expected duplicate section name to be rejected")
	}
}

func TestLegacyMixedSoleUsageAccepted(t *testing.T) {
	n, err := NormalizeUsageInput(UsageMixed, nil, nil)
	if err != nil {
		t.Fatalf("normalize: %v", err)
	}
	if err := ValidateNormalizedUsage(TypeApartment, n, true); err != nil {
		t.Fatalf("legacy MIXED sole usage should be accepted: %v", err)
	}
	if n.Primary != UsageMixed || len(n.Usages) != 1 {
		t.Fatalf("normalized=%+v", n)
	}
}

func TestMixedStrippedWhenRealUsagesPresent(t *testing.T) {
	n, err := NormalizeUsageInput(UsageMixed, []string{UsageMixed, UsageResidential, UsageCommercial}, nil)
	if err != nil {
		t.Fatalf("normalize: %v", err)
	}
	if containsUsage(n.Usages, UsageMixed) {
		t.Fatalf("MIXED should be derived, not stored with real usages: %v", n.Usages)
	}
	if n.Primary != UsageResidential {
		t.Fatalf("primary=%q", n.Primary)
	}
	if err := ValidateNormalizedUsage(TypeApartment, n, true); err != nil {
		t.Fatalf("validate: %v", err)
	}
}

func TestMixedSectionRejected(t *testing.T) {
	n, err := NormalizeUsageInput(UsageResidential, nil, []UsageSection{
		{Name: "همکف", Usage: UsageMixed},
	})
	if err != nil {
		t.Fatalf("normalize: %v", err)
	}
	if err := ValidateNormalizedUsage(TypeApartment, n, true); err == nil {
		t.Fatal("expected MIXED section to be rejected")
	}
}

func TestPrimaryMustBelongToUsages(t *testing.T) {
	n, err := NormalizeUsageInput(UsageIndustrial, []string{UsageResidential}, nil)
	if err != nil {
		t.Fatalf("normalize: %v", err)
	}
	// Industrial is merged into usages; apartment rejects industrial.
	if !containsUsage(n.Usages, UsageIndustrial) {
		t.Fatalf("primary should be included in usages: %v", n.Usages)
	}
	if err := ValidateNormalizedUsage(TypeApartment, n, true); err == nil {
		t.Fatal("expected industrial+residential apartment to fail type mapping")
	}
}

func TestHydrateLegacyRecordWithoutUsageTypes(t *testing.T) {
	primary, usages, sections := HydrateUsage(UsageResidential, nil, nil)
	if primary != UsageResidential {
		t.Fatalf("primary=%q", primary)
	}
	if len(usages) != 1 || usages[0] != UsageResidential {
		t.Fatalf("usages=%v", usages)
	}
	if sections == nil {
		t.Fatal("sections should be empty slice")
	}
}

func TestHydrateEmptyLegacyRecord(t *testing.T) {
	primary, usages, sections := HydrateUsage("", nil, nil)
	if primary != "" {
		t.Fatalf("primary=%q", primary)
	}
	if usages == nil || len(usages) != 0 {
		t.Fatalf("usages=%v", usages)
	}
	if sections == nil {
		t.Fatal("sections should be empty slice")
	}
}

func TestRequiredUsageMissing(t *testing.T) {
	n, err := NormalizeUsageInput("", nil, nil)
	if err != nil {
		t.Fatalf("normalize: %v", err)
	}
	if err := ValidateNormalizedUsage(TypeApartment, n, true); err == nil {
		t.Fatal("expected required usage to fail")
	}
}

func TestParticipationUsageOptional(t *testing.T) {
	n, err := NormalizeUsageInput("", nil, nil)
	if err != nil {
		t.Fatalf("normalize: %v", err)
	}
	if err := ValidateNormalizedUsage(TypeLand, n, false); err != nil {
		t.Fatalf("participation should allow empty usage: %v", err)
	}
}

func TestApplyUsageFieldsClearsLand(t *testing.T) {
	primary, usages, sections, err := applyUsageFields(
		TypeLand,
		UsageResidential,
		[]string{UsageCommercial},
		[]UsageSection{{Name: "همکف", Usage: UsageCommercial}},
		true,
	)
	if err != nil {
		t.Fatalf("land should ignore usage input: %v", err)
	}
	if primary != "" || len(usages) != 0 || len(sections) != 0 {
		t.Fatalf("expected empty usage for land, got primary=%q usages=%v sections=%v", primary, usages, sections)
	}
}

func TestPropertyHasUsageMatchesPrimaryTypesAndSections(t *testing.T) {
	if !PropertyHasUsage(UsageResidential, []string{UsageResidential, UsageCommercial}, nil, UsageCommercial) {
		t.Fatal("should match additional usage")
	}
	if !PropertyHasUsage(UsageResidential, []string{UsageResidential}, []UsageSection{{Name: "همکف", Usage: UsageCommercial}}, UsageCommercial) {
		t.Fatal("should match section usage")
	}
	if PropertyHasUsage(UsageResidential, []string{UsageResidential}, nil, UsageGarden) {
		t.Fatal("should not match missing usage")
	}
}

func TestUsageFilterClauses(t *testing.T) {
	clauses := UsageFilterClauses(UsageResidential, []string{UsageCommercial}, UsageCommercial)
	if len(clauses) != 3 {
		t.Fatalf("clauses=%d", len(clauses))
	}
	// usageType + remaining usageTypes + sectionUsage
	if _, ok := clauses[0]["$or"]; !ok {
		t.Fatalf("first clause should be $or anywhere-match: %#v", clauses[0])
	}
	if clauses[2]["usageSections.usage"] != UsageCommercial {
		t.Fatalf("section clause=%#v", clauses[2])
	}
}

func TestUsageFilterDedupsOverlap(t *testing.T) {
	clauses := UsageFilterClauses(UsageCommercial, []string{UsageCommercial}, "")
	if len(clauses) != 1 {
		t.Fatalf("expected single clause, got %d", len(clauses))
	}
}

func TestSectionPartialRejected(t *testing.T) {
	if _, err := NormalizeUsageInput(UsageResidential, nil, []UsageSection{{Name: "همکف"}}); err == nil {
		t.Fatal("expected missing section usage")
	}
	if _, err := NormalizeUsageInput(UsageResidential, nil, []UsageSection{{Usage: UsageCommercial}}); err == nil {
		t.Fatal("expected missing section name")
	}
}

func TestTooManySectionsRejected(t *testing.T) {
	secs := make([]UsageSection, maxUsageSections+1)
	for i := range secs {
		secs[i] = UsageSection{Name: fmt.Sprintf("بخش-%d", i), Usage: UsageResidential}
	}
	if _, err := NormalizeUsageInput(UsageResidential, nil, secs); err == nil {
		t.Fatal("expected too many sections")
	}
}

func TestNormalizeUsageSectionArea(t *testing.T) {
	n, err := NormalizeUsageInput(UsageCommercial, nil, []UsageSection{
		{Name: "طبقه اول", Usage: UsageCommercial, Area: 120.5},
		{Name: "طبقات بعدی", Usage: UsageService, Area: 240},
		{Name: "بهارخواب", Usage: UsageResidential, Area: 0},
		{Name: "", Usage: "", Area: 0},
	})
	if err != nil {
		t.Fatalf("normalize with area: %v", err)
	}
	if err := ValidateNormalizedUsage(TypeWholeBuilding, n, true); err != nil {
		t.Fatalf("validate whole building sections: %v", err)
	}
	if len(n.Sections) != 3 {
		t.Fatalf("sections=%d, want 3", len(n.Sections))
	}
	if n.Sections[0].Area != 120.5 || n.Sections[1].Area != 240 || n.Sections[2].Area != 0 {
		t.Fatalf("unexpected section areas: %+v", n.Sections)
	}

	if _, err := NormalizeUsageInput(UsageCommercial, nil, []UsageSection{
		{Name: "همکف", Usage: UsageCommercial, Area: -10},
	}); err == nil {
		t.Fatal("expected negative section area to fail")
	}

	if _, err := NormalizeUsageInput(UsageCommercial, nil, []UsageSection{
		{Name: "", Usage: "", Area: 50},
	}); err == nil {
		t.Fatal("expected area-only row without name/usage to fail")
	}
}

func TestIndustrialAllowedUsages(t *testing.T) {
	if !IsUsageAllowedForType(TypeIndustrial, UsageIndustrial) || !IsUsageAllowedForType(TypeIndustrial, UsageWarehouse) {
		t.Fatal("industrial should allow INDUSTRIAL and WAREHOUSE usages")
	}
	if IsUsageAllowedForType(TypeIndustrial, UsageAgricultural) {
		t.Fatal("industrial should not allow AGRICULTURAL usage")
	}
}
