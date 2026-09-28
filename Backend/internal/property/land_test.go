package property

import "testing"

func validResidentialLand() urbanLandFields {
	return urbanLandFields{
		LandWidth:          12,
		LandDepth:          20,
		PassageWidth:       10,
		BuildingDensity:    240,
		OccupancyRatio:     60,
		AllowedFloors:      5,
		LandPlacement:      LandPlacementTwoCorner,
		LandUseType:        LandUseResidential,
		ConstructionPermit: PermitBuilding,
		LandSuitabilities:  []string{LandSuitabilityApartment},
	}
}

func TestValidateUrbanLand(t *testing.T) {
	if err := validateUrbanLand(TypeApartment, urbanLandFields{}); err != nil {
		t.Fatalf("non-land should skip: %v", err)
	}
	if err := validateUrbanLand(TypeLand, validResidentialLand()); err != nil {
		t.Fatalf("valid urban land: %v", err)
	}
	bad := validResidentialLand()
	bad.LandWidth = 0
	if err := validateUrbanLand(TypeLand, bad); err == nil {
		t.Fatal("missing width should fail")
	}
	bad = validResidentialLand()
	bad.LandDepth = 0
	if err := validateUrbanLand(TypeLand, bad); err == nil {
		t.Fatal("missing depth should fail")
	}
	bad = validResidentialLand()
	bad.LandPlacement = ""
	if err := validateUrbanLand(TypeLand, bad); err == nil {
		t.Fatal("missing placement should fail")
	}
	bad = validResidentialLand()
	bad.LandPlacement = LandPlacementOneSide
	if err := validateUrbanLand(TypeLand, bad); err != nil {
		t.Fatalf("ONE_SIDE placement should be valid: %v", err)
	}
	if IsValidVillaPosition(LandPlacementOneSide) {
		t.Fatal("ONE_SIDE must not be valid for villa")
	}
}

func TestValidateUrbanLandUseAndSuitabilities(t *testing.T) {
	bad := validResidentialLand()
	bad.LandUseType = ""
	if err := validateUrbanLand(TypeLand, bad); err == nil {
		t.Fatal("missing landUseType should fail")
	}

	bad = validResidentialLand()
	bad.LandUseType = LandUseCommercial
	bad.LandSuitabilities = []string{LandSuitabilityApartment}
	if err := validateUrbanLand(TypeLand, bad); err == nil {
		t.Fatal("residential suitability on commercial use should fail")
	}

	ok := validResidentialLand()
	ok.LandUseType = LandUseCommercial
	ok.LandSuitabilities = []string{LandSuitabilityShopBuild, LandSuitabilityInvestment}
	if err := validateUrbanLand(TypeLand, ok); err != nil {
		t.Fatalf("commercial suitabilities: %v", err)
	}

	ok = validResidentialLand()
	ok.LandUseType = LandUseGardenResidential
	ok.LandSuitabilities = []string{LandSuitabilityGardenKeep}
	if err := validateUrbanLand(TypeLand, ok); err != nil {
		t.Fatalf("garden suitabilities: %v", err)
	}

	ok = validResidentialLand()
	ok.LandUseType = LandUseOffice
	ok.LandSuitabilities = []string{LandSuitabilityClinic}
	ok.RequiredParkingCount = 4
	if err := validateUrbanLand(TypeLand, ok); err != nil {
		t.Fatalf("office with parking: %v", err)
	}

	bad = ok
	bad.RequiredParkingCount = -1
	if err := validateUrbanLand(TypeLand, bad); err == nil {
		t.Fatal("negative parking should fail")
	}
}

func TestValidateUrbanLandConditionalFields(t *testing.T) {
	bad := validResidentialLand()
	bad.HasMunicipalCorrection = true
	bad.MunicipalCorrectionArea = 0
	if err := validateUrbanLand(TypeLand, bad); err == nil {
		t.Fatal("municipal correction area required when flagged")
	}
	ok := bad
	ok.MunicipalCorrectionArea = 12
	if err := validateUrbanLand(TypeLand, ok); err != nil {
		t.Fatalf("municipal correction: %v", err)
	}

	bad = validResidentialLand()
	bad.HasDilapidatedBuilding = true
	bad.ExistingBuildingArea = 0
	if err := validateUrbanLand(TypeLand, bad); err == nil {
		t.Fatal("existing building area required when dilapidated")
	}
	ok = bad
	ok.ExistingBuildingArea = 80
	if err := validateUrbanLand(TypeLand, ok); err != nil {
		t.Fatalf("dilapidated with area: %v", err)
	}

	bad = validResidentialLand()
	bad.OccupancyRatio = 0
	if err := validateUrbanLand(TypeLand, bad); err == nil {
		t.Fatal("occupancy ratio required")
	}
	bad.OccupancyRatio = 120
	if err := validateUrbanLand(TypeLand, bad); err == nil {
		t.Fatal("occupancy ratio over 100 should fail")
	}
	bad = validResidentialLand()
	bad.AllowedFloors = 0
	if err := validateUrbanLand(TypeLand, bad); err == nil {
		t.Fatal("allowedFloors required")
	}
}

func TestNormalizeLandFields(t *testing.T) {
	p := &Property{
		PropertyType:          TypeApartment,
		LandWidth:             10,
		LandDepth:             20,
		LandUseType:           LandUseCommercial,
		HasThreePhasePower:    true,
		CommercialGroundFloor: true,
		RequiredParkingCount:  2,
		LandSuitabilities:     []string{LandSuitabilityShopBuild},
	}
	normalizeLandFields(p)
	if p.LandWidth != 0 || p.LandDepth != 0 || p.LandUseType != "" || p.HasThreePhasePower {
		t.Fatalf("non-land should clear land fields: %+v", p)
	}

	land := &Property{
		PropertyType:            TypeLand,
		LandUseType:             LandUseResidential,
		HasThreePhasePower:      true,
		CommercialGroundFloor:   true,
		RequiredParkingCount:    3,
		HasMunicipalCorrection:  true,
		MunicipalCorrectionArea: 5,
		HasDilapidatedBuilding:  false,
		ExistingBuildingArea:    40,
		UsageType:               UsageResidential,
		UsageTypes:              []string{UsageResidential, UsageCommercial},
		UsageSections:           []UsageSection{{Name: "همکف", Usage: UsageCommercial}},
	}
	normalizeLandFields(land)
	if land.HasThreePhasePower || land.CommercialGroundFloor || land.RequiredParkingCount != 0 {
		t.Fatalf("residential should clear commercial extras: %+v", land)
	}
	if land.ExistingBuildingArea != 0 {
		t.Fatal("existing building area should clear when not dilapidated")
	}
	if land.UsageType != "" || len(land.UsageTypes) != 0 || len(land.UsageSections) != 0 {
		t.Fatalf("land should clear primary/secondary usage: %+v", land)
	}
	if land.MunicipalCorrectionArea != 5 {
		t.Fatal("municipal correction area should keep when flagged")
	}

	mixed := &Property{
		PropertyType:          TypeLand,
		LandUseType:           LandUseMixed,
		HasThreePhasePower:    true,
		CommercialGroundFloor: true,
		RequiredParkingCount:  2,
	}
	normalizeLandFields(mixed)
	if !mixed.HasThreePhasePower || !mixed.CommercialGroundFloor || mixed.RequiredParkingCount != 0 {
		t.Fatalf("mixed should keep GF and three-phase, clear parking: %+v", mixed)
	}
}
