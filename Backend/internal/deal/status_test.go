package deal

import "testing"

func TestCanTransition(t *testing.T) {
	cases := []struct {
		from, to string
		ok       bool
	}{
		{StatusOpen, StatusClosed, true},
		{StatusOpen, StatusCancelled, true},
		{StatusOpen, StatusOpen, true},
		{StatusClosed, StatusCancelled, false},
		{StatusClosed, StatusOpen, false},
		{StatusCancelled, StatusOpen, false},
		{StatusCancelled, StatusClosed, false},
		{StatusDraft, StatusClosed, true}, // legacy read-normalized as OPEN
		{StatusActiveNegotiation, StatusCancelled, true},
		{StatusAgreed, StatusClosed, true},
		{StatusClosed, StatusDraft, false},
	}
	for _, tc := range cases {
		if got := CanTransition(tc.from, tc.to); got != tc.ok {
			t.Fatalf("CanTransition(%s → %s) = %v, want %v", tc.from, tc.to, got, tc.ok)
		}
	}
}

func TestNormalizeStatus(t *testing.T) {
	if NormalizeStatus(StatusDraft) != StatusOpen {
		t.Fatal("DRAFT should normalize to OPEN")
	}
	if NormalizeStatus(StatusUnderContract) != StatusOpen {
		t.Fatal("UNDER_CONTRACT should normalize to OPEN")
	}
	if NormalizeStatus(StatusClosed) != StatusClosed {
		t.Fatal("CLOSED stays CLOSED")
	}
	if !IsFilterableStatus(StatusActiveNegotiation) {
		t.Fatal("legacy status should be filterable")
	}
	if IsValidStatus(StatusActiveNegotiation) {
		t.Fatal("legacy status must be rejected on write")
	}
}

func TestValidateStatusGates_OpenRequiresPropertyAndDemand(t *testing.T) {
	d := &Deal{
		Type:                TypeSale,
		PrimaryConsultantID: "u1",
	}
	if err := ValidateStatusGates(d, StatusOpen); err == nil {
		t.Fatal("expected error without property")
	}
	d.PropertyID = "p1"
	if err := ValidateStatusGates(d, StatusOpen); err == nil {
		t.Fatal("expected error without demand party")
	}
	d.Parties = []DealParty{{CustomerID: "c1", Role: PartyBuyer, IsPrimary: true}}
	if err := ValidateStatusGates(d, StatusOpen); err != nil {
		t.Fatalf("unexpected: %v", err)
	}
}

func TestValidateStatusGates_ClosedRequiresAmount(t *testing.T) {
	price := 1000.0
	d := &Deal{
		Type:                TypeSale,
		PrimaryConsultantID: "u1",
		PropertyID:          "p1",
		Parties: []DealParty{
			{CustomerID: "c1", Role: PartyBuyer, IsPrimary: true},
			{CustomerID: "c2", Role: PartySeller, IsPrimary: true},
		},
		Financials: DealFinancials{},
	}
	if err := ValidateStatusGates(d, StatusClosed); err == nil {
		t.Fatal("expected error without agreedPrice")
	}
	d.Financials.AgreedPrice = &price
	if err := ValidateStatusGates(d, StatusClosed); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
}

func TestValidateStatusGates_CancelReason(t *testing.T) {
	d := &Deal{Type: TypeSale, PrimaryConsultantID: "u1", CancelReason: "ab"}
	if err := ValidateStatusGates(d, StatusCancelled); err == nil {
		t.Fatal("expected cancelReason validation error")
	}
	d.CancelReason = "منصرف شد"
	if err := ValidateStatusGates(d, StatusCancelled); err != nil {
		t.Fatalf("unexpected: %v", err)
	}
}

func TestLeadIntentMatchesDealType(t *testing.T) {
	if !leadIntentMatchesDealType("BUY", TypeSale) {
		t.Fatal("BUY should match SALE")
	}
	if leadIntentMatchesDealType("BUY", TypeRent) {
		t.Fatal("BUY should not match RENT")
	}
	if !leadIntentMatchesDealType("RENT", TypeRent) {
		t.Fatal("RENT should match RENT")
	}
}

func TestExpandStatusFilter_OpenIncludesLegacy(t *testing.T) {
	got := ExpandStatusFilter([]string{StatusOpen})
	want := map[string]bool{StatusOpen: true}
	for _, s := range LegacyOpenStatuses {
		want[s] = true
	}
	if len(got) != len(want) {
		t.Fatalf("got %d statuses, want %d: %v", len(got), len(want), got)
	}
	for _, s := range got {
		if !want[s] {
			t.Fatalf("unexpected status %s", s)
		}
	}
}
