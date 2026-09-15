package deal

import "testing"

func TestCanTransition(t *testing.T) {
	cases := []struct {
		from, to string
		ok       bool
	}{
		{StatusDraft, StatusActiveNegotiation, true},
		{StatusDraft, StatusClosed, false},
		{StatusActiveNegotiation, StatusAgreed, true},
		{StatusAgreed, StatusUnderContract, true},
		{StatusUnderContract, StatusClosed, true},
		{StatusClosed, StatusCancelled, false},
		{StatusCancelled, StatusDraft, false},
		{StatusContractPending, StatusUnderContract, true},
		{StatusActiveNegotiation, StatusDraft, true},
	}
	for _, tc := range cases {
		if got := CanTransition(tc.from, tc.to); got != tc.ok {
			t.Fatalf("CanTransition(%s → %s) = %v, want %v", tc.from, tc.to, got, tc.ok)
		}
	}
}

func TestValidateStatusGates_AgreedRequiresAmount(t *testing.T) {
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
	if err := ValidateStatusGates(d, StatusAgreed); err == nil {
		t.Fatal("expected error without agreedPrice")
	}
	d.Financials.AgreedPrice = &price
	if err := ValidateStatusGates(d, StatusAgreed); err != nil {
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
