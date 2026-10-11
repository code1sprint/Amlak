package lead

import "testing"

func ptrBudget(v float64) *float64 { return &v }

func TestValidateBuyBudgetScale_RejectsTypo(t *testing.T) {
	err := ValidateBuyBudgetScale(IntentBuy, nil, ptrBudget(15))
	if err == nil {
		t.Fatal("expected reject for budgetMax=15")
	}
	err = ValidateBuyBudgetScale(IntentBuy, ptrBudget(100), nil)
	if err == nil {
		t.Fatal("expected reject for budgetMin=100")
	}
}

func TestValidateBuyBudgetScale_AllowsRealistic(t *testing.T) {
	if err := ValidateBuyBudgetScale(IntentBuy, ptrBudget(2e9), ptrBudget(5e9)); err != nil {
		t.Fatalf("unexpected: %v", err)
	}
	if err := ValidateBuyBudgetScale(IntentBuy, nil, nil); err != nil {
		t.Fatalf("open budget should pass: %v", err)
	}
	if err := ValidateBuyBudgetScale(IntentRent, nil, ptrBudget(15)); err != nil {
		t.Fatalf("RENT should skip BUY scale check: %v", err)
	}
}

func TestBuyBudgetLooksLikeTypoScale(t *testing.T) {
	if !BuyBudgetLooksLikeTypoScale(IntentBuy, nil, ptrBudget(15)) {
		t.Fatal("expected typo detection")
	}
	if BuyBudgetLooksLikeTypoScale(IntentBuy, ptrBudget(2e9), ptrBudget(5e9)) {
		t.Fatal("realistic budget must not flag")
	}
}
