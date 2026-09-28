package property

import (
	"strings"
	"testing"

	"github.com/go-playground/validator/v10"
)

func TestOptionalEnumBindingAllowsEmpty(t *testing.T) {
	v := validator.New()
	empty := ""

	create := CreatePropertyRequest{
		Title:                  "آپارتمان فروش",
		PropertyType:           TypeApartment,
		DealType:               DealSale,
		RentContractType:       empty,
		VacancyStatus:          empty,
		LeaseDuration:          empty,
		Furnishing:             empty,
		RentPaymentDue:         empty,
		PetsAllowed:            empty,
		UtilitiesPayer:         empty,
		CommercialRentSubject:  empty,
		Status:                 empty,
		ListingMode:            empty,
		ExpectedDeliverySeason: empty,
		ConstructionProgress:   empty,
		PreSaleContractStatus:  empty,
	}
	if err := v.Struct(create); err != nil {
		t.Fatalf("create empty optional enums: %v", err)
	}

	update := UpdatePropertyRequest{
		PropertyType:           &empty,
		DealType:               &empty,
		Status:                 &empty,
		RentContractType:       &empty,
		VacancyStatus:          &empty,
		LeaseDuration:          &empty,
		Furnishing:             &empty,
		RentPaymentDue:         &empty,
		PetsAllowed:            &empty,
		UtilitiesPayer:         &empty,
		CommercialRentSubject:  &empty,
		ListingMode:            &empty,
		ExpectedDeliverySeason: &empty,
		ConstructionProgress:   &empty,
		PreSaleContractStatus:  &empty,
	}
	if err := v.Struct(update); err != nil {
		t.Fatalf("update empty optional enums: %v", err)
	}
}

func TestOptionalEnumBindingRejectsUnknown(t *testing.T) {
	v := validator.New()
	bad := "NOT_A_VALUE"
	update := UpdatePropertyRequest{Furnishing: &bad}
	err := v.Struct(update)
	if err == nil || !strings.Contains(err.Error(), "Furnishing") {
		t.Fatalf("expected furnishing oneof error, got %v", err)
	}

	create := CreatePropertyRequest{
		Title:        "آپارتمان فروش",
		PropertyType: TypeApartment,
		DealType:     DealSale,
		Furnishing:   bad,
	}
	err = v.Struct(create)
	if err == nil || !strings.Contains(err.Error(), "Furnishing") {
		t.Fatalf("expected create furnishing oneof error, got %v", err)
	}
}
