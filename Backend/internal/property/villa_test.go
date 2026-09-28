package property

import "testing"

func TestIsHouseOrVilla(t *testing.T) {
	if !IsHouseOrVilla(TypeVilla) || !IsHouseOrVilla(TypeHouse) {
		t.Fatal("house and villa should match")
	}
	if IsHouseOrVilla(TypeApartment) {
		t.Fatal("apartment is not a villa")
	}
}

func TestPropertyTypesForFilter(t *testing.T) {
	if got := PropertyTypesForFilter(TypeVilla); len(got) != 2 || got[0] != TypeHouse || got[1] != TypeVilla {
		t.Fatalf("PropertyTypesForFilter(VILLA)=%v, want [HOUSE VILLA]", got)
	}
	if got := PropertyTypesForFilter(TypeApartment); len(got) != 1 || got[0] != TypeApartment {
		t.Fatalf("PropertyTypesForFilter(APARTMENT)=%v, want [APARTMENT]", got)
	}
	if got := PropertyTypesForFilter(""); got != nil {
		t.Fatalf("PropertyTypesForFilter(\"\")=%v, want nil", got)
	}
}

func TestValidateVillaFields(t *testing.T) {
	if err := validateVillaFields(TypeApartment, "", "", 0); err != nil {
		t.Fatalf("apartment should skip villa fields: %v", err)
	}
	if err := validateVillaFields(TypeVilla, VillaStructureIndependent, VillaPositionTwoFront, 350); err != nil {
		t.Fatalf("valid villa fields: %v", err)
	}
	if err := validateVillaFields(TypeVilla, "", VillaPositionTwoFront, 350); err == nil {
		t.Fatal("missing structure should fail")
	}
	if err := validateVillaFields(TypeHouse, VillaStructureDuplex, "", 200); err == nil {
		t.Fatal("missing position should fail")
	}
	if err := validateVillaFields(TypeVilla, VillaStructureIndependent, VillaPositionTwoCorner, 0); err == nil {
		t.Fatal("zero land area should fail")
	}
}

func TestVillaShowsElevator(t *testing.T) {
	if VillaShowsElevator(VillaStructureIndependent) {
		t.Fatal("independent villa should not show elevator")
	}
	if !VillaShowsElevator(VillaStructureDuplex) {
		t.Fatal("duplex should show elevator")
	}
}
