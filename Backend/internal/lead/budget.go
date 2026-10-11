package lead

import (
	"fmt"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

// ValidateBuyBudgetScale rejects typo-scale BUY budgets (e.g. budgetMax=15).
// Nil bounds are allowed (open-ended). Zero is treated as unset only when the
// pointer is nil — a pointer to 0 is invalid for BUY.
func ValidateBuyBudgetScale(intent string, budgetMin, budgetMax *float64) error {
	if intent != IntentBuy {
		return nil
	}
	check := func(label string, v *float64) error {
		if v == nil {
			return nil
		}
		if *v < MinBuyBudgetToman {
			return errormap.New(
				400,
				fmt.Sprintf(
					"%s خیلی کوچک است (حداقل %d تومان). احتمالاً واحد اشتباه است — بودجه را به تومان وارد کنید",
					label,
					MinBuyBudgetToman,
				),
				errormap.ErrValidation,
			)
		}
		return nil
	}
	if err := check("budgetMin", budgetMin); err != nil {
		return err
	}
	if err := check("budgetMax", budgetMax); err != nil {
		return err
	}
	if budgetMin != nil && budgetMax != nil && *budgetMin > *budgetMax {
		return errormap.New(400, "budgetMin نمی‌تواند از budgetMax بیشتر باشد", errormap.ErrValidation)
	}
	return nil
}

// BuyBudgetLooksLikeTypoScale reports whether a BUY lead has a budget bound
// below MinBuyBudgetToman (for match meta warnings on legacy rows).
func BuyBudgetLooksLikeTypoScale(intent string, budgetMin, budgetMax *float64) bool {
	if intent != IntentBuy {
		return false
	}
	if budgetMin != nil && *budgetMin > 0 && *budgetMin < MinBuyBudgetToman {
		return true
	}
	if budgetMax != nil && *budgetMax > 0 && *budgetMax < MinBuyBudgetToman {
		return true
	}
	return false
}
