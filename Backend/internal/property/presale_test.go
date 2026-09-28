package property

import "testing"

func validPreSale() preSaleFields {
	return preSaleFields{
		DealType:               DealPreSale,
		ProjectName:            "برج آفتاب",
		DeveloperName:          "شرکت ساختمانی نمونه",
		ProjectPhase:           "فاز ۲",
		UnitUnassigned:         false,
		UnitNumber:             "12",
		ExpectedDeliveryJalali: "1407",
		ExpectedDeliverySeason: DeliverySeasonFall,
		ConstructionProgress:   ConstructionStageStructure,
		ProgressPercent:        40,
		DownPayment:            500_000_000,
		InstallmentCount:       12,
		InstallmentAmount:      50_000_000,
		DeliveryPayment:        200_000_000,
		PreSaleContractStatus:  PreSaleContractPromissory,
		HasBuildingPermit:      true,
	}
}

func TestValidatePreSaleFieldsSkip(t *testing.T) {
	ready := validPreSale()
	ready.DealType = DealSale
	if err := validatePreSaleFields(TypeApartment, ready); err != nil {
		t.Fatalf("SALE apartment should skip: %v", err)
	}
	if err := validatePreSaleFields(TypeShop, preSaleFields{}); err != nil {
		t.Fatalf("shop should skip: %v", err)
	}
	if err := validatePreSaleFields(TypeLand, validPreSale()); err != nil {
		t.Fatalf("land PRE_SALE fields skip validation (type rejected elsewhere): %v", err)
	}
}

func TestValidatePreSaleFieldsOK(t *testing.T) {
	if err := validatePreSaleFields(TypeApartment, validPreSale()); err != nil {
		t.Fatalf("valid apartment pre-sale: %v", err)
	}
	if err := validatePreSaleFields(TypeVilla, validPreSale()); err != nil {
		t.Fatalf("valid villa pre-sale: %v", err)
	}
	villaNoUnit := validPreSale()
	villaNoUnit.UnitNumber = ""
	villaNoUnit.UnitUnassigned = false
	if err := validatePreSaleFields(TypeVilla, villaNoUnit); err != nil {
		t.Fatalf("villa should not require unitNumber: %v", err)
	}
	if err := validatePreSaleFields(TypeOffice, validPreSale()); err != nil {
		t.Fatalf("valid office pre-sale: %v", err)
	}
	ok := validPreSale()
	ok.UnitUnassigned = true
	ok.UnitNumber = ""
	ok.DeliveryPayment = 0
	ok.InstallmentAmount = 0
	ok.ExpectedDeliverySeason = ""
	ok.ProgressPercent = 0
	ok.ProjectPhase = ""
	ok.HasBuildingPermit = false
	if err := validatePreSaleFields(TypeApartment, ok); err != nil {
		t.Fatalf("minimal valid pre-sale: %v", err)
	}
}

func TestValidatePreSaleFieldsRequired(t *testing.T) {
	bad := validPreSale()
	bad.ProjectName = ""
	if err := validatePreSaleFields(TypeApartment, bad); err == nil {
		t.Fatal("missing projectName should fail")
	}
	bad = validPreSale()
	bad.DeveloperName = ""
	if err := validatePreSaleFields(TypeApartment, bad); err == nil {
		t.Fatal("missing developerName should fail")
	}
	bad = validPreSale()
	bad.ExpectedDeliveryJalali = ""
	if err := validatePreSaleFields(TypeApartment, bad); err == nil {
		t.Fatal("missing expectedDeliveryJalali should fail")
	}
	bad = validPreSale()
	bad.ExpectedDeliveryJalali = "14"
	if err := validatePreSaleFields(TypeApartment, bad); err == nil {
		t.Fatal("short year should fail")
	}
	bad = validPreSale()
	bad.ExpectedDeliverySeason = "AUTUMN"
	if err := validatePreSaleFields(TypeApartment, bad); err == nil {
		t.Fatal("invalid season should fail")
	}
	bad = validPreSale()
	bad.ConstructionProgress = ""
	if err := validatePreSaleFields(TypeApartment, bad); err == nil {
		t.Fatal("missing constructionProgress should fail")
	}
	bad = validPreSale()
	bad.ProgressPercent = 101
	if err := validatePreSaleFields(TypeApartment, bad); err == nil {
		t.Fatal("progressPercent > 100 should fail")
	}
	bad = validPreSale()
	bad.DownPayment = 0
	if err := validatePreSaleFields(TypeApartment, bad); err == nil {
		t.Fatal("downPayment must be > 0")
	}
	bad = validPreSale()
	bad.InstallmentCount = 0
	if err := validatePreSaleFields(TypeApartment, bad); err == nil {
		t.Fatal("installmentCount must be >= 1")
	}
	bad = validPreSale()
	bad.DeliveryPayment = -1
	if err := validatePreSaleFields(TypeApartment, bad); err == nil {
		t.Fatal("negative deliveryPayment should fail")
	}
	bad = validPreSale()
	bad.PreSaleContractStatus = ""
	if err := validatePreSaleFields(TypeApartment, bad); err == nil {
		t.Fatal("missing preSaleContractStatus should fail")
	}
	bad = validPreSale()
	bad.UnitUnassigned = false
	bad.UnitNumber = ""
	if err := validatePreSaleFields(TypeApartment, bad); err == nil {
		t.Fatal("unitNumber required when not unassigned (apartment)")
	}
	if err := validatePreSaleFields(TypeOffice, bad); err == nil {
		t.Fatal("unitNumber required when not unassigned (office)")
	}
}

func TestNormalizePreSaleFields(t *testing.T) {
	p := &Property{
		PropertyType:           TypeApartment,
		DealType:               DealPreSale,
		ListingMode:            ListingModeReady, // will sync to PRE_SALE
		ProjectName:            "  برج  ",
		DeveloperName:          "سازنده",
		DownPayment:            1,
		InstallmentCount:       2,
		ConstructionProgress:   ConstructionStageRough,
		ExpectedDeliveryJalali: "1406",
		PreSaleContractStatus:  PreSaleContractNotarized,
	}
	normalizePreSaleFields(p)
	if p.ProjectName != "برج" {
		t.Fatalf("trim projectName: %q", p.ProjectName)
	}
	if p.ListingMode != ListingModePreSale {
		t.Fatalf("mode should sync from deal: %s", p.ListingMode)
	}

	p.DealType = DealSale
	normalizePreSaleFields(p)
	if p.ListingMode != ListingModeReady {
		t.Fatalf("SALE should force READY: %s", p.ListingMode)
	}
	if p.ProjectName != "" || p.DownPayment != 0 || p.InstallmentCount != 0 {
		t.Fatal("SALE should clear pre-sale fields")
	}

	villa := &Property{
		PropertyType:           TypeVilla,
		DealType:               DealPreSale,
		ListingMode:            ListingModeReady,
		ProjectName:            "  ویلای شمال  ",
		DeveloperName:          "سازنده",
		UnitUnassigned:         true,
		DownPayment:            1,
		InstallmentCount:       3,
		ConstructionProgress:   ConstructionStageFoundation,
		ExpectedDeliveryJalali: "1408",
		PreSaleContractStatus:  PreSaleContractPromissory,
	}
	normalizePreSaleFields(villa)
	if villa.ListingMode != ListingModePreSale || villa.ProjectName != "ویلای شمال" {
		t.Fatal("villa PRE_SALE should sync listingMode and keep fields")
	}
	if villa.UnitUnassigned {
		t.Fatal("villa should clear unitUnassigned")
	}

	office := &Property{
		PropertyType:           TypeOffice,
		DealType:               DealPreSale,
		ListingMode:            ListingModeReady,
		ProjectName:            "برج اداری",
		DeveloperName:          "سازنده",
		UnitUnassigned:         true,
		DownPayment:            1,
		InstallmentCount:       2,
		ConstructionProgress:   ConstructionStageStructure,
		ExpectedDeliveryJalali: "1407",
		PreSaleContractStatus:  PreSaleContractInProgress,
	}
	normalizePreSaleFields(office)
	if office.ListingMode != ListingModePreSale || !office.UnitUnassigned {
		t.Fatal("office PRE_SALE should keep unitUnassigned")
	}

	land := &Property{PropertyType: TypeLand, DealType: DealPreSale, ListingMode: ListingModePreSale, ProjectName: "x"}
	normalizePreSaleFields(land)
	if land.ListingMode != ListingModeReady || land.ProjectName != "" {
		t.Fatal("unsupported PRE_SALE type should force READY and clear")
	}

	p3 := &Property{PropertyType: TypeApartment, DealType: DealRent}
	normalizePreSaleFields(p3)
	if p3.ListingMode != ListingModeReady {
		t.Fatal("non-PRE_SALE deal should default READY")
	}
}

func TestIsPreSaleListing(t *testing.T) {
	if !IsPreSaleListing(TypeApartment, DealPreSale) {
		t.Fatal("expected apartment PRE_SALE true")
	}
	if !IsPreSaleListing(TypeVilla, DealPreSale) {
		t.Fatal("expected villa PRE_SALE true")
	}
	if !IsPreSaleListing(TypeHouse, DealPreSale) {
		t.Fatal("expected HOUSE PRE_SALE true")
	}
	if !IsPreSaleListing(TypeOffice, DealPreSale) {
		t.Fatal("expected office PRE_SALE true")
	}
	if IsPreSaleListing(TypeApartment, DealSale) {
		t.Fatal("SALE is not pre-sale")
	}
	if IsPreSaleListing(TypeLand, DealPreSale) {
		t.Fatal("land is not a supported pre-sale type")
	}
	if IsPreSaleListing(TypeShop, DealPreSale) {
		t.Fatal("shop is not a supported pre-sale type")
	}
}

func TestSupportsPreSale(t *testing.T) {
	if !SupportsPreSale(TypeApartment) || !SupportsPreSale(TypeVilla) || !SupportsPreSale(TypeHouse) || !SupportsPreSale(TypeOffice) {
		t.Fatal("apartment/villa/house/office should support pre-sale")
	}
	if SupportsPreSale(TypeLand) || SupportsPreSale(TypeShop) {
		t.Fatal("land/shop should not support pre-sale")
	}
}
