package deal

import (
	"fmt"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

var allowedTransitions = map[string][]string{
	StatusDraft: {
		StatusActiveNegotiation,
		StatusCancelled,
	},
	StatusActiveNegotiation: {
		StatusAgreed,
		StatusCancelled,
		StatusDraft,
	},
	StatusAgreed: {
		StatusContractPending,
		StatusUnderContract,
		StatusCancelled,
		StatusActiveNegotiation,
	},
	StatusContractPending: {
		StatusUnderContract,
		StatusAgreed,
		StatusCancelled,
	},
	StatusUnderContract: {
		StatusClosed,
		StatusCancelled,
		StatusContractPending,
	},
}

func CanTransition(from, to string) bool {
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

func hasContractEvidence(d *Deal) bool {
	if d.Contract.Status == ContractSigned || d.Contract.Status == ContractRegistered {
		return true
	}
	for _, doc := range d.Documents {
		if doc.Type == DocContract && doc.FileURL != "" {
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

// ValidateStatusGates checks prerequisites for being in / moving to a status.
func ValidateStatusGates(d *Deal, toStatus string) error {
	switch toStatus {
	case StatusDraft:
		if d.Type == "" || d.PrimaryConsultantID == "" {
			return errormap.New(400, "type and primaryConsultantId are required", errormap.ErrValidation)
		}
	case StatusActiveNegotiation:
		if d.PropertyID == "" {
			return errormap.New(400, "propertyId is required for active negotiation", errormap.ErrValidation)
		}
		if !hasPartyRole(d.Parties, DemandRolesForType(d.Type)) {
			return errormap.New(400, "demand party is required for active negotiation", errormap.ErrValidation)
		}
	case StatusAgreed, StatusContractPending:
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
	case StatusUnderContract:
		if err := ValidateStatusGates(d, StatusAgreed); err != nil {
			return err
		}
		if !hasContractEvidence(d) {
			return errormap.New(400, "signed contract or contract document is required", errormap.ErrValidation)
		}
	case StatusClosed:
		if err := ValidateStatusGates(d, StatusAgreed); err != nil {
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
