package deal

import (
	"fmt"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

var allowedTransitions = map[string][]string{
	StatusOpen: {
		StatusClosed,
		StatusCancelled,
	},
}

func CanTransition(from, to string) bool {
	from = NormalizeStatus(from)
	to = NormalizeStatus(to)
	if from == to {
		return true
	}
	allowed, ok := allowedTransitions[from]
	if !ok {
		return false
	}
	for _, x := range allowed {
		if x == to {
			return true
		}
	}
	return false
}

func hasPartyRole(parties []DealParty, roles []string) bool {
	roleSet := map[string]struct{}{}
	for _, r := range roles {
		roleSet[r] = struct{}{}
	}
	for _, p := range parties {
		if _, ok := roleSet[p.Role]; ok && p.CustomerID != "" {
			return true
		}
	}
	return false
}

func hasAgreedAmount(d *Deal) bool {
	switch d.Type {
	case TypeSale, TypePreSale:
		return d.Financials.AgreedPrice != nil && *d.Financials.AgreedPrice > 0
	case TypeRent:
		mortgageOK := d.Financials.MortgageAmount != nil && *d.Financials.MortgageAmount > 0
		rentOK := d.Financials.RentAmount != nil && *d.Financials.RentAmount > 0
		return mortgageOK || rentOK
	case TypeParticipation:
		return true
	default:
		return false
	}
}

func validateCloseGates(d *Deal) error {
	if d.PropertyID == "" {
		return errormap.New(400, "propertyId is required", errormap.ErrValidation)
	}
	if !hasPartyRole(d.Parties, DemandRolesForType(d.Type)) {
		return errormap.New(400, "demand party is required", errormap.ErrValidation)
	}
	if d.Type != TypeParticipation && !hasPartyRole(d.Parties, SupplyRolesForType(d.Type)) {
		return errormap.New(400, "supply party is required", errormap.ErrValidation)
	}
	if !hasAgreedAmount(d) {
		return errormap.New(400, "agreed financial amount is required", errormap.ErrValidation)
	}
	return nil
}

// ValidateStatusGates checks prerequisites for being in / moving to a status.
func ValidateStatusGates(d *Deal, toStatus string) error {
	toStatus = NormalizeStatus(toStatus)
	switch toStatus {
	case StatusOpen:
		if d.Type == "" || d.PrimaryConsultantID == "" {
			return errormap.New(400, "type and primaryConsultantId are required", errormap.ErrValidation)
		}
		if d.PropertyID == "" {
			return errormap.New(400, "propertyId is required for open deal", errormap.ErrValidation)
		}
		if !hasPartyRole(d.Parties, DemandRolesForType(d.Type)) {
			return errormap.New(400, "demand party is required for open deal", errormap.ErrValidation)
		}
	case StatusClosed:
		if err := validateCloseGates(d); err != nil {
			return err
		}
	case StatusCancelled:
		if len([]rune(d.CancelReason)) < 3 {
			return errormap.New(400, "cancelReason is required (min 3 chars)", errormap.ErrValidation)
		}
	default:
		return errormap.New(400, fmt.Sprintf("unknown status %s", toStatus), errormap.ErrValidation)
	}
	return nil
}
