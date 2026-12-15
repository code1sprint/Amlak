package property

import "testing"

func validRent() rentFields {
	return rentFields{
		DealType:         DealRent,
		RentContractType: RentContractMortgageAndRent,
		Mortgage:         500_000_000,
		Rent:             15_000_000,
		VacancyStatus:    VacancyVacant,
		LeaseDuration:    LeaseDurationOneYear,
		Furnishing:       FurnishingSemi,
		RentPaymentDue:   RentPaymentDueMonthStart,
	}
}

func TestSupportsRent(t *testing.T) {
	if !SupportsRent(TypeApartment) || !SupportsRent(TypeVilla) || !SupportsRent(TypeHouse) ||
		!SupportsRent(TypeOffice) || !SupportsRent(TypeShop) || !SupportsRent(TypeIndustrial) {
		t.Fatal("expected supported rent types")
	}
	if RequiresRentFurnishing(TypeIndustrial) {
		t.Fatal("industrial should not require furnishing")
	}
	if RequiresCommercialRentSubject(TypeIndustrial) {
		t.Fatal("industrial should not require commercialRentSubject")
	}
	if SupportsRent(TypeLand) {
		t.Fatal("land should not support rent")
	}
}

func TestValidateRentFieldsSkip(t *testing.T) {
	sale := validRent()
	sale.DealType = DealSale
	if err := validateRentFields(TypeApartment, sale); err != nil {
		t.Fatalf("SALE should skip: %v", err)
	}
	if err := validateRentFields(TypeLand, validRent()); err != nil {
		t.Fatalf("land RENT fields skip validation (type rejected elsewhere): %v", err)
	}
}

func TestValidateRentFieldsOK(t *testing.T) {
	if err := validateRentFields(TypeApartment, validRent()); err != nil {
		t.Fatalf("valid apartment rent: %v", err)
	}
	mortgageOnly := validRent()
	mortgageOnly.RentContractType = RentContractMortgageOnly
	mortgageOnly.Rent = 0
	mortgageOnly.RentPaymentDue = ""
	if err := validateRentFields(TypeVilla, mortgageOnly); err != nil {
		t.Fatalf("mortgage-only villa: %v", err)
	}
	rentOnly := validRent()
	rentOnly.RentContractType = RentContractRentOnly
	rentOnly.Mortgage = 0
	if err := validateRentFields(TypeApartment, rentOnly); err != nil {
		t.Fatalf("rent-only apartment: %v", err)
	}
	office := validRent()
	office.Furnishing = ""
	office.CommercialRentSubject = CommercialRentSubjectProperty
	if err := validateRentFields(TypeOffice, office); err != nil {
		t.Fatalf("office without furnishing should pass: %v", err)
	}
	shop := validRent()
	shop.Furnishing = ""
	shop.CommercialRentSubject = CommercialRentSubjectGoodwill
	if err := validateRentFields(TypeShop, shop); err != nil {
		t.Fatalf("shop without furnishing should pass: %v", err)
	}
	shopBoth := validRent()
	shopBoth.Furnishing = ""
	shopBoth.CommercialRentSubject = CommercialRentSubjectPropertyAndGoodwill
	if err := validateRentFields(TypeShop, shopBoth); err != nil {
		t.Fatalf("shop PROPERTY_AND_GOODWILL should pass: %v", err)
	}

	convertible := validRent()
	convertible.RentConvertible = true
	convertible.ConversionRate = 3_000_000
	convertible.MonthlyCharge = 500_000
	convertible.PetsAllowed = PetsAllowed
	convertible.UtilitiesPayer = UtilitiesPayerTenant
	if err := validateRentFields(TypeApartment, convertible); err != nil {
		t.Fatalf("phase2 apartment rent: %v", err)
	}
}

func TestValidateRentFieldsRequired(t *testing.T) {
	bad := validRent()
	bad.RentContractType = ""
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("missing rentContractType should fail")
	}
	bad = validRent()
	bad.RentContractType = RentContractMortgageOnly
	bad.Mortgage = 0
	bad.RentPaymentDue = ""
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("mortgage-only requires mortgage > 0")
	}
	bad = validRent()
	bad.RentContractType = RentContractMortgageOnly
	bad.Rent = 1
	bad.RentPaymentDue = ""
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("mortgage-only must have rent == 0")
	}
	bad = validRent()
	bad.RentContractType = RentContractMortgageAndRent
	bad.Rent = 0
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("mortgage+rent requires rent > 0")
	}
	bad = validRent()
	bad.RentContractType = RentContractRentOnly
	bad.Rent = 0
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("rent-only requires rent > 0")
	}
	bad = validRent()
	bad.VacancyStatus = ""
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("missing vacancyStatus should fail")
	}
	bad = validRent()
	bad.LeaseDuration = ""
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("missing leaseDuration should fail")
	}
	bad = validRent()
	bad.Furnishing = ""
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("residential missing furnishing should fail")
	}
	bad = validRent()
	bad.Furnishing = "LUXURY"
	if err := validateRentFields(TypeOffice, bad); err == nil {
		t.Fatal("invalid optional furnishing should fail")
	}

	bad = validRent()
	bad.RentConvertible = true
	bad.ConversionRate = 0
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("convertible requires conversionRate > 0")
	}
	bad = validRent()
	bad.MonthlyCharge = -1
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("negative monthlyCharge should fail")
	}
	bad = validRent()
	bad.RentPaymentDue = ""
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("missing rentPaymentDue when rent > 0 should fail")
	}
	bad = validRent()
	bad.PetsAllowed = "MAYBE"
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("invalid petsAllowed should fail")
	}
	bad = validRent()
	bad.UtilitiesPayer = "OTHER"
	if err := validateRentFields(TypeApartment, bad); err == nil {
		t.Fatal("invalid utilitiesPayer should fail")
	}

	bad = validRent()
	bad.Furnishing = ""
	bad.CommercialRentSubject = ""
	if err := validateRentFields(TypeShop, bad); err == nil {
		t.Fatal("shop missing commercialRentSubject should fail")
	}
	bad = validRent()
	bad.Furnishing = ""
	bad.CommercialRentSubject = ""
	if err := validateRentFields(TypeOffice, bad); err == nil {
		t.Fatal("office missing commercialRentSubject should fail")
	}
	bad = validRent()
	bad.Furnishing = ""
	bad.CommercialRentSubject = "LEASE_ONLY"
	if err := validateRentFields(TypeShop, bad); err == nil {
		t.Fatal("invalid commercialRentSubject should fail")
	}
	// Apartment must not require commercialRentSubject.
	apt := validRent()
	apt.CommercialRentSubject = ""
	if err := validateRentFields(TypeApartment, apt); err != nil {
		t.Fatalf("apartment should not require commercialRentSubject: %v", err)
	}
}

func TestNormalizeRentFields(t *testing.T) {
	p := &Property{
		PropertyType:     TypeApartment,
		DealType:         DealRent,
		RentContractType: RentContractMortgageOnly,
		Mortgage:         100,
		Rent:             50,
		Price:            999,
		PricePerMeter:    10,
		PriceNegotiable:  true,
		VacancyStatus:    VacancyVacant,
		LeaseDuration:    LeaseDurationOneYear,
		Furnishing:       FurnishingFull,
		RentConvertible:  true,
		ConversionRate:   2_000_000,
		MonthlyCharge:    100_000,
		RentPaymentDue:   RentPaymentDueMonthMid,
		PetsAllowed:      PetsNotAllowed,
		UtilitiesPayer:   UtilitiesPayerShared,
	}
	normalizeRentFields(p)
	if p.Rent != 0 {
		t.Fatalf("mortgage-only should zero rent, got %v", p.Rent)
	}
	if p.RentPaymentDue != "" {
		t.Fatal("mortgage-only should clear rentPaymentDue")
	}
	if p.Price != 0 || p.PricePerMeter != 0 || p.PriceNegotiable {
		t.Fatal("rent listing should clear sale price fields")
	}
	if !p.RentConvertible || p.ConversionRate != 2_000_000 {
		t.Fatal("convertible fields should remain when true")
	}

	sale := &Property{
		PropertyType:          TypeApartment,
		DealType:              DealSale,
		RentContractType:      RentContractRentOnly,
		Mortgage:              10,
		Rent:                  5,
		VacancyStatus:         VacancyTenanted,
		LeaseDuration:         LeaseDurationSixMonths,
		Furnishing:            FurnishingEmpty,
		RentConvertible:       true,
		ConversionRate:        1,
		MonthlyCharge:         50,
		RentPaymentDue:        RentPaymentDueMonthEnd,
		PetsAllowed:           PetsAllowed,
		UtilitiesPayer:        UtilitiesPayerTenant,
		CommercialRentSubject: CommercialRentSubjectProperty,
		Price:                 1000,
	}
	normalizeRentFields(sale)
	if sale.RentContractType != "" || sale.VacancyStatus != "" || sale.LeaseDuration != "" || sale.Furnishing != "" {
		t.Fatal("sale should clear rent metadata")
	}
	if sale.RentConvertible || sale.ConversionRate != 0 || sale.MonthlyCharge != 0 ||
		sale.RentPaymentDue != "" || sale.PetsAllowed != "" || sale.UtilitiesPayer != "" ||
		sale.CommercialRentSubject != "" {
		t.Fatal("sale should clear phase2 rent fields")
	}
	if sale.Mortgage != 0 || sale.Rent != 0 {
		t.Fatal("sale should clear mortgage/rent amounts")
	}
	if sale.Price != 1000 {
		t.Fatal("sale price should remain")
	}

	office := &Property{
		PropertyType:          TypeOffice,
		DealType:              DealRent,
		RentContractType:      RentContractRentOnly,
		Rent:                  20,
		VacancyStatus:         VacancyVacant,
		LeaseDuration:         LeaseDurationNegotiable,
		Furnishing:            "BAD",
		PetsAllowed:           PetsAllowed,
		RentPaymentDue:        RentPaymentDueMonthStart,
		RentConvertible:       false,
		ConversionRate:        99,
		CommercialRentSubject: CommercialRentSubjectProperty,
	}
	normalizeRentFields(office)
	if office.Furnishing != "" {
		t.Fatal("invalid office furnishing should clear")
	}
	if office.PetsAllowed != "" {
		t.Fatal("office should clear petsAllowed")
	}
	if office.ConversionRate != 0 {
		t.Fatal("non-convertible should clear conversionRate")
	}
	if office.CommercialRentSubject != CommercialRentSubjectProperty {
		t.Fatal("office commercialRentSubject should remain")
	}

	aptRent := &Property{
		PropertyType:          TypeApartment,
		DealType:              DealRent,
		RentContractType:      RentContractMortgageAndRent,
		Mortgage:              100,
		Rent:                  10,
		VacancyStatus:         VacancyVacant,
		LeaseDuration:         LeaseDurationOneYear,
		Furnishing:            FurnishingEmpty,
		RentPaymentDue:        RentPaymentDueMonthStart,
		CommercialRentSubject: CommercialRentSubjectGoodwill,
	}
	normalizeRentFields(aptRent)
	if aptRent.CommercialRentSubject != "" {
		t.Fatal("apartment rent should clear commercialRentSubject")
	}

	shopSale := &Property{
		PropertyType:          TypeShop,
		DealType:              DealSale,
		CommercialRentSubject: CommercialRentSubjectPropertyAndGoodwill,
		RentContractType:      RentContractRentOnly,
	}
	normalizeRentFields(shopSale)
	if shopSale.CommercialRentSubject != "" {
		t.Fatal("sale shop should clear commercialRentSubject")
	}
}
