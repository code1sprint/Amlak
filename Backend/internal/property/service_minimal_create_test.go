package property

import (
	"context"
	"errors"
	"testing"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

func TestCreateProperty_MinimalSaleListingSucceeds(t *testing.T) {
	repo := &mockPropertyRepo{props: make(map[string]*Property)}
	svc := &service{repo: repo}

	req := CreatePropertyRequest{
		Title:        "آپارتمان فروش مینیمال",
		PropertyType: TypeApartment,
		DealType:     DealSale,
		UsageType:    "RESIDENTIAL",
		Rooms:        2,
		Area:         85,
		City:         "تهران",
		District:     "پونک",
		Price:        6500000000,
		PaymentCash:  true,
		OwnerName:    "علی رضایی",
		OwnerMobile:  "09121234567",
	}

	resp, err := svc.Create(context.Background(), req)
	if err != nil {
		var appErr *errormap.AppError
		if errors.As(err, &appErr) {
			t.Fatalf("minimal sale create should succeed, got: %s", appErr.Message)
		}
		t.Fatalf("minimal sale create should succeed, got: %v", err)
	}
	if resp.ID == "" {
		t.Fatalf("expected non-empty property ID")
	}
	if resp.Title != req.Title {
		t.Fatalf("expected title %s, got %s", req.Title, resp.Title)
	}
}

func TestCreateProperty_MinimalRentListingSucceeds(t *testing.T) {
	repo := &mockPropertyRepo{props: make(map[string]*Property)}
	svc := &service{repo: repo}

	req := CreatePropertyRequest{
		Title:            "آپارتمان رهن و اجاره مینیمال",
		PropertyType:     TypeApartment,
		DealType:         DealRent,
		UsageType:        "RESIDENTIAL",
		Rooms:            1,
		Area:             60,
		City:             "تهران",
		District:         "صادقیه",
		RentContractType: RentContractMortgageAndRent,
		Mortgage:         300000000,
		Rent:             15000000,
		VacancyStatus:    "VACANT",
		OwnerName:        "محمد احمدی",
		OwnerMobile:      "09129876543",
	}

	resp, err := svc.Create(context.Background(), req)
	if err != nil {
		var appErr *errormap.AppError
		if errors.As(err, &appErr) {
			t.Fatalf("minimal rent create should succeed, got: %s", appErr.Message)
		}
		t.Fatalf("minimal rent create should succeed, got: %v", err)
	}
	if resp.ID == "" {
		t.Fatalf("expected non-empty property ID")
	}
}

func TestCreateProperty_MinimalPreSaleListingSucceeds(t *testing.T) {
	repo := &mockPropertyRepo{props: make(map[string]*Property)}
	svc := &service{repo: repo}

	req := CreatePropertyRequest{
		Title:                  "پیش‌فروش برج سپهر",
		PropertyType:           TypeApartment,
		DealType:               DealPreSale,
		UsageType:              "RESIDENTIAL",
		Rooms:                  3,
		Area:                   140,
		City:                   "تهران",
		District:               "چیتگر",
		ProjectName:            "برج‌های دوقلوی سپهر",
		ConstructionProgress:   "STRUCTURE",
		ExpectedDeliveryJalali: "1406",
		DownPayment:            2000000000,
		PaymentCash:            true,
		OwnerName:              "شرکت سپهر سازه",
		OwnerMobile:            "09123334455",
	}

	resp, err := svc.Create(context.Background(), req)
	if err != nil {
		var appErr *errormap.AppError
		if errors.As(err, &appErr) {
			t.Fatalf("minimal pre-sale create should succeed, got: %s", appErr.Message)
		}
		t.Fatalf("minimal pre-sale create should succeed, got: %v", err)
	}
	if resp.ID == "" {
		t.Fatalf("expected non-empty property ID")
	}
}

func TestCreateProperty_MinimalParticipationListingSucceeds(t *testing.T) {
	repo := &mockPropertyRepo{props: make(map[string]*Property)}
	svc := &service{repo: repo}

	req := CreatePropertyRequest{
		Title:        "پروژه مشارکت در ساخت نیاوران",
		PropertyType: TypeLand,
		DealType:     DealParticipation,
		Area:         500,
		City:         "تهران",
		District:     "نیاوران",
		Participation: &ParticipationDetails{
			LandArea:           500,
			LandFrontage:       18,
			LandPosition:       "NORTH",
			PermitStatus:       "MAP_ORDER",
			OwnersSharePercent: 60,
			BuilderSharePercent: 40,
			Owners: []ParticipationOwner{
				{
					Name:  "حسین تهرانی",
					Phone: "09125556677",
				},
			},
		},
	}

	resp, err := svc.Create(context.Background(), req)
	if err != nil {
		t.Fatalf("minimal participation create should succeed, got: %v", err)
	}
	if resp.ID == "" {
		t.Fatalf("expected non-empty property ID")
	}
}

func TestCreateProperty_WholeBuildingWithSectionAreas(t *testing.T) {
	repo := &mockPropertyRepo{props: make(map[string]*Property)}
	svc := &service{repo: repo}

	req := CreatePropertyRequest{
		Title:        "ساختمان یکجا ولیعصر",
		PropertyType: TypeWholeBuilding,
		DealType:     DealSale,
		UsageType:    UsageCommercial,
		UsageSections: []UsageSection{
			{Name: "طبقه اول", Usage: UsageCommercial, Area: 120},
			{Name: "طبقات ۲ و ۳", Usage: UsageService, Area: 240},
			{Name: "بهارخواب", Usage: UsageResidential, Area: 85},
		},
		Area:           445,
		LandArea:       220,
		BuildingFloors: 4,
		City:           "تهران",
		District:       "ولیعصر",
		Price:          50000000000,
		PaymentCash:    true,
		OwnerName:      "رضا محمدی",
		OwnerMobile:    "09121112233",
	}

	resp, err := svc.Create(context.Background(), req)
	if err != nil {
		t.Fatalf("whole building create should succeed, got: %v", err)
	}
	if len(resp.UsageSections) != 3 {
		t.Fatalf("expected 3 usageSections, got %d", len(resp.UsageSections))
	}
	if resp.UsageSections[0].Area != 120 || resp.UsageSections[2].Area != 85 {
		t.Fatalf("unexpected usageSections areas: %+v", resp.UsageSections)
	}
	if resp.LandArea != 220 {
		t.Fatalf("expected landArea 220, got %v", resp.LandArea)
	}
}

func TestCreateProperty_IndustrialSaleAndRentSucceeds(t *testing.T) {
	repo := &mockPropertyRepo{props: make(map[string]*Property)}
	svc := &service{repo: repo}

	saleReq := CreatePropertyRequest{
		Title:                   "سوله صنعتی جاده تبریز",
		PropertyType:            TypeIndustrial,
		DealType:                DealSale,
		UsageType:               UsageIndustrial,
		IndustrialStructureType: IndustrialStructureShed,
		Area:                    600,
		LandArea:                1200,
		CeilingHeight:           8.5,
		HasThreePhasePower:      true,
		PowerAmperage:           100,
		City:                    "اردبیل",
		District:                "شهرک صنعتی ۲",
		Price:                   25000000000,
		PaymentCash:             true,
		OwnerName:               "احمد کریمی",
		OwnerMobile:             "09121112233",
	}
	saleResp, err := svc.Create(context.Background(), saleReq)
	if err != nil {
		t.Fatalf("industrial sale create failed: %v", err)
	}
	if saleResp.IndustrialStructureType != IndustrialStructureShed || !saleResp.HasThreePhasePower || saleResp.PowerAmperage != 100 || saleResp.CeilingHeight != 8.5 {
		t.Fatalf("unexpected industrial response: %+v", saleResp)
	}

	rentReq := CreatePropertyRequest{
		Title:            "اجاره انبار صنعتی",
		PropertyType:     TypeIndustrial,
		DealType:         DealRent,
		UsageType:        UsageWarehouse,
		Area:             400,
		City:             "اردبیل",
		District:         "شهرک صنعتی ۱",
		RentContractType: RentContractMortgageAndRent,
		Mortgage:         200000000,
		Rent:             30000000,
		VacancyStatus:    VacancyVacant,
		OwnerName:        "سعید نوری",
		OwnerMobile:      "09129998877",
	}
	if _, err := svc.Create(context.Background(), rentReq); err != nil {
		t.Fatalf("industrial rent create failed: %v", err)
	}

	preSaleReq := saleReq
	preSaleReq.DealType = DealPreSale
	if _, err := svc.Create(context.Background(), preSaleReq); err == nil {
		t.Fatal("expected PRE_SALE to be rejected for INDUSTRIAL")
	}

	negLandReq := saleReq
	negLandReq.LandArea = -100
	if _, err := svc.Create(context.Background(), negLandReq); err == nil {
		t.Fatal("expected negative landArea to be rejected for INDUSTRIAL")
	}
}
