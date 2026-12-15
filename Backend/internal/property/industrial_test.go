package property

import "testing"

func TestIsValidIndustrialStructureType(t *testing.T) {
	for _, valid := range []string{
		IndustrialStructureShed,
		IndustrialStructureWorkshop,
		IndustrialStructureFactory,
		IndustrialStructureWarehouse,
		IndustrialStructureColdStorage,
	} {
		if !IsValidIndustrialStructureType(valid) {
			t.Fatalf("expected valid industrial structure type %q", valid)
		}
	}
	if IsValidIndustrialStructureType("PENTHOUSE") {
		t.Fatal("unexpectedly accepted invalid industrial structure type")
	}
}

func TestValidateIndustrialFields(t *testing.T) {
	if err := validateIndustrialFields(TypeIndustrial, IndustrialStructureShed, 1200, 8.5, 100, true); err != nil {
		t.Fatalf("valid full industrial fields failed: %v", err)
	}
	if err := validateIndustrialFields(TypeIndustrial, "", 0, 0, 0, false); err != nil {
		t.Fatalf("quick-entry optional industrial fields failed: %v", err)
	}
	if err := validateIndustrialFields(TypeIndustrial, "", 0, 8.5, 100, true); err == nil {
		t.Fatal("expected error when industrialStructureType missing and required=true")
	}
	if err := validateIndustrialFields(TypeIndustrial, IndustrialStructureShed, -50, 8, 0, false); err == nil {
		t.Fatal("expected error for negative landArea")
	}
	if err := validateIndustrialFields(TypeIndustrial, IndustrialStructureShed, 0, -1, 0, false); err == nil {
		t.Fatal("expected error for negative ceilingHeight")
	}
	if err := validateIndustrialFields(TypeIndustrial, IndustrialStructureShed, 0, 8, -32, false); err == nil {
		t.Fatal("expected error for negative powerAmperage")
	}
}

func TestListForMatchNonRoomTypesIncludesIndustrial(t *testing.T) {
	found := false
	for _, pt := range nonRoomMatchPropertyTypes() {
		if pt == TypeIndustrial {
			found = true
			break
		}
	}
	if !found {
		t.Fatalf("expected TypeIndustrial in nonRoomMatchPropertyTypes, got %v", nonRoomMatchPropertyTypes())
	}
}

func TestNormalizeIndustrialFields(t *testing.T) {
	ind := &Property{
		PropertyType:            TypeIndustrial,
		IndustrialStructureType: IndustrialStructureFactory,
		CeilingHeight:           9,
		HasThreePhasePower:      false,
		PowerAmperage:           100,
		Rooms:                   3,
		MasterRooms:             1,
		Floor:                   2,
		UnitNumber:              "5",
		UnitsPerFloor:           "2",
		BuildingFloors:          4,
		CabinetType:             "MDF",
		ArchitectureStyle:       "MODERN",
		Elevator:                true,
		ElevatorType:            "AUTOMATIC",
		Warehouse:               true,
		UnitPosition:            "NORTH",
		FacadeMaterial:          "STONE",
		FlooringType:            "CERAMIC",
	}
	normalizeLandFields(ind)
	normalizeIndustrialFields(ind)
	if ind.PowerAmperage != 0 {
		t.Fatalf("expected PowerAmperage cleared when !HasThreePhasePower, got %d", ind.PowerAmperage)
	}
	if ind.Rooms != 0 || ind.MasterRooms != 0 || ind.Floor != 0 || ind.UnitNumber != "" ||
		ind.UnitsPerFloor != "" || ind.BuildingFloors != 0 || ind.CabinetType != "" ||
		ind.ArchitectureStyle != "" || ind.Elevator || ind.ElevatorType != "" ||
		ind.Warehouse || ind.UnitPosition != "" || ind.FacadeMaterial != "" || ind.FlooringType != "" {
		t.Fatalf("expected residential fields cleared on INDUSTRIAL: %+v", ind)
	}

	indWithPower := &Property{
		PropertyType:            TypeIndustrial,
		IndustrialStructureType: IndustrialStructureShed,
		CeilingHeight:           8.5,
		HasThreePhasePower:      true,
		PowerAmperage:           150,
	}
	normalizeLandFields(indWithPower)
	normalizeIndustrialFields(indWithPower)
	if !indWithPower.HasThreePhasePower || indWithPower.PowerAmperage != 150 {
		t.Fatalf("expected HasThreePhasePower & PowerAmperage preserved on INDUSTRIAL: %+v", indWithPower)
	}

	apt := &Property{
		PropertyType:            TypeApartment,
		IndustrialStructureType: IndustrialStructureShed,
		CeilingHeight:           8.5,
		HasThreePhasePower:      true,
		PowerAmperage:           100,
	}
	normalizeLandFields(apt)
	normalizeIndustrialFields(apt)
	if apt.IndustrialStructureType != "" || apt.CeilingHeight != 0 || apt.PowerAmperage != 0 || apt.HasThreePhasePower {
		t.Fatalf("expected industrial fields cleared on non-INDUSTRIAL: %+v", apt)
	}
}
