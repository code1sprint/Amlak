package property

import (
	"bytes"
	"strings"
	"testing"
)

func TestApplyExportConsultantScope(t *testing.T) {
	q := ListPropertiesQuery{ConsultantID: "other"}

	got := applyExportConsultantScope(q, "me", "CONSULTANT")
	if got.ConsultantID != "me" {
		t.Fatalf("consultant scope = %q, want current user", got.ConsultantID)
	}

	got = applyExportConsultantScope(q, "me", "ASSISTANT")
	if got.ConsultantID != "me" {
		t.Fatalf("assistant scope = %q, want current user", got.ConsultantID)
	}

	got = applyExportConsultantScope(q, "me", "MANAGER")
	if got.ConsultantID != "other" {
		t.Fatalf("manager must keep requested consultantId, got %q", got.ConsultantID)
	}
}

func TestWritePropertiesCSV_DefaultOmitsOwnerPhone(t *testing.T) {
	data, err := writePropertiesCSV([]*PropertyResponse{{
		Code:         "P-0001",
		Title:        "آپارتمان تست",
		DealType:     DealSale,
		PropertyType: TypeApartment,
		Status:       StatusAvailable,
		City:         "تهران",
		District:     "سعادت‌آباد",
		Area:         120,
		Rooms:        3,
		Floor:        5,
		Price:        15000000000,
		Parking:      true,
		Elevator:     true,
		Amenities:    []string{"لابی"},
		CreatedAt:    "2026-09-25T10:00:00Z",
		OwnerMobile:  "09121112233",
	}}, false)
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.HasPrefix(data, utf8BOM) {
		t.Fatal("CSV must start with UTF-8 BOM")
	}
	text := string(data)
	if strings.Contains(text, "موبایل مالک") {
		t.Fatal("owner-phone column must be off by default")
	}
	if strings.Contains(text, "09121112233") {
		t.Fatal("owner mobile must not appear when includeOwnerPhone is false")
	}
	if !strings.Contains(text, "فروش") || !strings.Contains(text, "آپارتمان") {
		t.Fatal("expected Persian deal/type labels")
	}
	if !strings.Contains(text, "پارکینگ") || !strings.Contains(text, "لابی") {
		t.Fatal("expected amenity flags")
	}
	if !strings.Contains(text, "2026-09-25") {
		t.Fatal("expected created date")
	}
}

func TestWritePropertiesCSV_IncludesOwnerPhoneWhenRequested(t *testing.T) {
	data, err := writePropertiesCSV([]*PropertyResponse{{
		Code:        "P-0002",
		Title:       "خانه",
		OwnerMobile: "09120000000",
	}}, true)
	if err != nil {
		t.Fatal(err)
	}
	text := string(data)
	if !strings.Contains(text, "موبایل مالک") {
		t.Fatal("expected owner-phone column")
	}
	if !strings.Contains(text, "09120000000") {
		t.Fatal("expected owner mobile value")
	}
}
