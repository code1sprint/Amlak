package property

import "testing"

func TestApartmentAllowsFinishLevels(t *testing.T) {
	for _, cond := range []string{ConditionRaw, ConditionFull, ConditionSemiFull} {
		if !IsConditionAllowedForType(TypeApartment, cond) {
			t.Fatalf("apartment should allow %s", cond)
		}
		if IsConditionAllowedForType(TypeVilla, cond) {
			t.Fatalf("villa should not allow %s", cond)
		}
	}
}

func TestVillaAllowsBuildingStates(t *testing.T) {
	for _, cond := range []string{ConditionDilapidated, ConditionHabitable, ConditionNewlyBuilt, ConditionNeedsRenovation} {
		if !IsConditionAllowedForType(TypeVilla, cond) {
			t.Fatalf("villa should allow %s", cond)
		}
	}
	if IsConditionAllowedForType(TypeApartment, ConditionDilapidated) {
		t.Fatal("apartment should not allow DILAPIDATED")
	}
}

func TestHouseSharesVillaConditions(t *testing.T) {
	if !IsConditionAllowedForType(TypeHouse, ConditionHabitable) {
		t.Fatal("house should allow HABITABLE")
	}
	if IsConditionAllowedForType(TypeHouse, ConditionRaw) {
		t.Fatal("house should not allow RAW")
	}
}

func TestOfficeKeepsBaseConditions(t *testing.T) {
	if !IsConditionAllowedForType(TypeOffice, ConditionGood) {
		t.Fatal("office should allow GOOD")
	}
	if IsConditionAllowedForType(TypeOffice, ConditionRaw) {
		t.Fatal("office should not allow RAW")
	}
	if IsConditionAllowedForType(TypeOffice, ConditionNewlyBuilt) {
		t.Fatal("office should not allow NEWLY_BUILT")
	}
}

func TestValidatePropertyConditionRejectsEmpty(t *testing.T) {
	if err := ValidatePropertyCondition(TypeApartment, ""); err == nil {
		t.Fatal("expected error for empty condition")
	}
}

func TestIndustrialKeepsBaseConditions(t *testing.T) {
	if !IsConditionAllowedForType(TypeIndustrial, ConditionGood) {
		t.Fatal("industrial should allow GOOD")
	}
	if IsConditionAllowedForType(TypeIndustrial, ConditionRaw) {
		t.Fatal("industrial should not allow RAW")
	}
	if IsConditionAllowedForType(TypeIndustrial, ConditionNewlyBuilt) {
		t.Fatal("industrial should not allow NEWLY_BUILT")
	}
}
