package property

import (
	"strings"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

// Rent contract shape for RENT deal listings (Phase 1).
const (
	RentContractMortgageOnly    = "MORTGAGE_ONLY"
	RentContractMortgageAndRent = "MORTGAGE_AND_RENT"
	RentContractRentOnly        = "RENT_ONLY"
)

var validRentContractTypes = []string{
	RentContractMortgageOnly,
	RentContractMortgageAndRent,
	RentContractRentOnly,
}

// Vacancy of the unit for rent listings.
const (
	VacancyVacant   = "VACANT"
	VacancyTenanted = "TENANTED"
)

var validVacancyStatuses = []string{
	VacancyVacant,
	VacancyTenanted,
}

// Preferred lease duration (Phase 1).
const (
	LeaseDurationSixMonths  = "SIX_MONTHS"
	LeaseDurationOneYear    = "ONE_YEAR"
	LeaseDurationTwoYears   = "TWO_YEARS"
	LeaseDurationNegotiable = "NEGOTIABLE"
)

var validLeaseDurations = []string{
	LeaseDurationSixMonths,
	LeaseDurationOneYear,
	LeaseDurationTwoYears,
	LeaseDurationNegotiable,
}

// Furnishing level — required for residential rent (apartment / villa / house).
const (
	FurnishingEmpty = "EMPTY"
	FurnishingSemi  = "SEMI"
	FurnishingFull  = "FULL"
)

var validFurnishings = []string{
	FurnishingEmpty,
	FurnishingSemi,
	FurnishingFull,
}

// ConversionDepositUnit is the implicit deposit unit for conversionRate (Phase 2).
// conversionRate = monthly rent in toman equivalent to this amount of mortgage.
// Example: conversionRate = 3_000_000 means «هر ۱۰۰ میلیون رهن ≈ ۳ میلیون تومان اجاره».
const ConversionDepositUnit = 100_000_000

// When monthly rent applies: payment due within the month (Phase 2).
const (
	RentPaymentDueMonthStart = "MONTH_START"
	RentPaymentDueMonthMid   = "MONTH_MID"
	RentPaymentDueMonthEnd   = "MONTH_END"
)

var validRentPaymentDues = []string{
	RentPaymentDueMonthStart,
	RentPaymentDueMonthMid,
	RentPaymentDueMonthEnd,
}

// Pets policy for residential rent (Phase 2, optional).
const (
	PetsAllowed    = "ALLOWED"
	PetsNotAllowed = "NOT_ALLOWED"
)

var validPetsAllowed = []string{
	PetsAllowed,
	PetsNotAllowed,
}

// Who pays utilities for rent listings (Phase 2, optional).
const (
	UtilitiesPayerTenant   = "TENANT"
	UtilitiesPayerLandlord = "LANDLORD"
	UtilitiesPayerShared   = "SHARED"
)

var validUtilitiesPayers = []string{
	UtilitiesPayerTenant,
	UtilitiesPayerLandlord,
	UtilitiesPayerShared,
}

// What is being rented for commercial (SHOP/OFFICE) RENT listings (Phase 3).
// Distinct from shopTenure (OWNERSHIP/GOODWILL/BUSINESS_RIGHT on SALE shops).
const (
	CommercialRentSubjectProperty            = "PROPERTY"
	CommercialRentSubjectGoodwill            = "GOODWILL"
	CommercialRentSubjectPropertyAndGoodwill = "PROPERTY_AND_GOODWILL"
)

var validCommercialRentSubjects = []string{
	CommercialRentSubjectProperty,
	CommercialRentSubjectGoodwill,
	CommercialRentSubjectPropertyAndGoodwill,
}

// SupportsRent reports whether propertyType may use deal type RENT.
// Apartment, villa/house, office, shop, and industrial support rent. Land is rejected.
func SupportsRent(propertyType string) bool {
	pt := strings.TrimSpace(propertyType)
	return pt == TypeApartment || IsHouseOrVilla(pt) || pt == TypeOffice || pt == TypeShop || pt == TypeIndustrial
}

// RequiresCommercialRentSubject is true for SHOP/OFFICE under RENT (Phase 3).
func RequiresCommercialRentSubject(propertyType string) bool {
	pt := strings.TrimSpace(propertyType)
	return pt == TypeShop || pt == TypeOffice
}

// IsRentListing is true when deal type is RENT and the property type supports it.
func IsRentListing(propertyType, dealType string) bool {
	return SupportsRent(propertyType) && strings.TrimSpace(dealType) == DealRent
}

// RequiresRentFurnishing is true for residential types under rent Phase 1.
func RequiresRentFurnishing(propertyType string) bool {
	pt := strings.TrimSpace(propertyType)
	return pt == TypeApartment || IsHouseOrVilla(pt)
}

// ContractHasMonthlyRent is true when the rent contract shape includes a monthly rent amount.
func ContractHasMonthlyRent(rentContractType string) bool {
	switch strings.TrimSpace(rentContractType) {
	case RentContractMortgageAndRent, RentContractRentOnly:
		return true
	default:
		return false
	}
}

func IsValidRentContractType(v string) bool {
	return isAllowedToken(v, validRentContractTypes)
}

func IsValidVacancyStatus(v string) bool {
	return isAllowedToken(v, validVacancyStatuses)
}

func IsValidLeaseDuration(v string) bool {
	return isAllowedToken(v, validLeaseDurations)
}

func IsValidFurnishing(v string) bool {
	return isAllowedToken(v, validFurnishings)
}

func IsValidRentPaymentDue(v string) bool {
	return isAllowedToken(v, validRentPaymentDues)
}

func IsValidPetsAllowed(v string) bool {
	return isAllowedToken(v, validPetsAllowed)
}

func IsValidUtilitiesPayer(v string) bool {
	return isAllowedToken(v, validUtilitiesPayers)
}

func IsValidCommercialRentSubject(v string) bool {
	return isAllowedToken(v, validCommercialRentSubjects)
}

// rentFields carries RENT-only create/update values for validation.
type rentFields struct {
	DealType         string
	RentContractType string
	Mortgage         float64
	Rent             float64
	VacancyStatus    string
	LeaseDuration    string
	Furnishing       string
	// Phase 2
	RentConvertible bool
	ConversionRate  float64
	MonthlyCharge   float64
	RentPaymentDue  string
	PetsAllowed     string
	UtilitiesPayer  string
	// Phase 3: SHOP/OFFICE — اجاره ملک در برابر سرقفلی
	CommercialRentSubject string
}

// validateRentFields applies only when SupportsRent && dealType RENT.
// Non-rent listings skip these requirements (caller still rejects unsupported types).
func validateRentFields(propertyType string, in rentFields) error {
	if !IsRentListing(propertyType, in.DealType) {
		return nil
	}
	if !IsValidRentContractType(in.RentContractType) {
		return errormap.New(400, "rentContractType is required", errormap.ErrValidation)
	}
	switch in.RentContractType {
	case RentContractMortgageOnly:
		if err := requirePositive(in.Mortgage, "mortgage"); err != nil {
			return err
		}
		if in.Rent < 0 {
			return errormap.New(400, "rent cannot be negative", errormap.ErrValidation)
		}
		// monthly rent must be zero for mortgage-only.
		if in.Rent != 0 {
			return errormap.New(400, "rent must be zero for mortgage-only", errormap.ErrValidation)
		}
	case RentContractMortgageAndRent:
		if err := requirePositive(in.Mortgage, "mortgage"); err != nil {
			return err
		}
		if err := requirePositive(in.Rent, "rent"); err != nil {
			return err
		}
	case RentContractRentOnly:
		if in.Mortgage < 0 {
			return errormap.New(400, "mortgage cannot be negative", errormap.ErrValidation)
		}
		if err := requirePositive(in.Rent, "rent"); err != nil {
			return err
		}
	}
	if !IsValidVacancyStatus(in.VacancyStatus) {
		return errormap.New(400, "vacancyStatus is required", errormap.ErrValidation)
	}
	if !IsValidLeaseDuration(in.LeaseDuration) {
		return errormap.New(400, "leaseDuration is required", errormap.ErrValidation)
	}
	if RequiresRentFurnishing(propertyType) {
		if !IsValidFurnishing(in.Furnishing) {
			return errormap.New(400, "furnishing is required", errormap.ErrValidation)
		}
	} else if furnishing := strings.TrimSpace(in.Furnishing); furnishing != "" && !IsValidFurnishing(furnishing) {
		return errormap.New(400, "invalid furnishing", errormap.ErrValidation)
	}

	// Phase 2: convertible mortgage↔rent.
	if in.RentConvertible {
		if err := requirePositive(in.ConversionRate, "conversionRate"); err != nil {
			return err
		}
	} else if in.ConversionRate < 0 {
		return errormap.New(400, "conversionRate cannot be negative", errormap.ErrValidation)
	}

	if in.MonthlyCharge < 0 {
		return errormap.New(400, "monthlyCharge cannot be negative", errormap.ErrValidation)
	}

	// Phase 2: rent payment due required when monthly rent applies.
	if ContractHasMonthlyRent(in.RentContractType) && in.Rent > 0 {
		if !IsValidRentPaymentDue(in.RentPaymentDue) {
			return errormap.New(400, "rentPaymentDue is required", errormap.ErrValidation)
		}
	} else if due := strings.TrimSpace(in.RentPaymentDue); due != "" && !IsValidRentPaymentDue(due) {
		return errormap.New(400, "invalid rentPaymentDue", errormap.ErrValidation)
	}

	if pets := strings.TrimSpace(in.PetsAllowed); pets != "" && !IsValidPetsAllowed(pets) {
		return errormap.New(400, "invalid petsAllowed", errormap.ErrValidation)
	}
	if payer := strings.TrimSpace(in.UtilitiesPayer); payer != "" && !IsValidUtilitiesPayer(payer) {
		return errormap.New(400, "invalid utilitiesPayer", errormap.ErrValidation)
	}

	// Phase 3: commercial rent subject (SHOP/OFFICE only).
	if RequiresCommercialRentSubject(propertyType) {
		if !IsValidCommercialRentSubject(in.CommercialRentSubject) {
			return errormap.New(400, "commercialRentSubject is required", errormap.ErrValidation)
		}
	} else if subject := strings.TrimSpace(in.CommercialRentSubject); subject != "" && !IsValidCommercialRentSubject(subject) {
		return errormap.New(400, "invalid commercialRentSubject", errormap.ErrValidation)
	}
	return nil
}

// normalizeRentFields clears rent-only metadata when not a rent listing,
// zeros sale price amounts for rent deals, and coerces mortgage-only rent to 0.
func normalizeRentFields(p *Property) {
	if p == nil {
		return
	}
	if !IsRentListing(p.PropertyType, p.DealType) {
		p.RentContractType = ""
		p.VacancyStatus = ""
		p.LeaseDuration = ""
		p.Furnishing = ""
		p.RentConvertible = false
		p.ConversionRate = 0
		p.MonthlyCharge = 0
		p.RentPaymentDue = ""
		p.PetsAllowed = ""
		p.UtilitiesPayer = ""
		p.CommercialRentSubject = ""
		if p.DealType != DealRent {
			// Leaving RENT: clear deposit/rent amounts so sale flows stay clean.
			p.Mortgage = 0
			p.Rent = 0
		}
		return
	}

	p.RentContractType = strings.TrimSpace(p.RentContractType)
	p.VacancyStatus = strings.TrimSpace(p.VacancyStatus)
	p.LeaseDuration = strings.TrimSpace(p.LeaseDuration)
	p.Furnishing = strings.TrimSpace(p.Furnishing)
	p.RentPaymentDue = strings.TrimSpace(p.RentPaymentDue)
	p.PetsAllowed = strings.TrimSpace(p.PetsAllowed)
	p.UtilitiesPayer = strings.TrimSpace(p.UtilitiesPayer)
	p.CommercialRentSubject = strings.TrimSpace(p.CommercialRentSubject)

	if !RequiresCommercialRentSubject(p.PropertyType) {
		p.CommercialRentSubject = ""
	} else if p.CommercialRentSubject != "" && !IsValidCommercialRentSubject(p.CommercialRentSubject) {
		p.CommercialRentSubject = ""
	}

	// Rent deals do not use sale total / per-meter as primary pricing.
	p.Price = 0
	p.PricePerMeter = 0
	p.PriceNegotiable = false

	if p.RentContractType == RentContractMortgageOnly {
		p.Rent = 0
		p.RentPaymentDue = ""
	}
	if !ContractHasMonthlyRent(p.RentContractType) || p.Rent <= 0 {
		p.RentPaymentDue = ""
	}

	if !p.RentConvertible {
		p.ConversionRate = 0
	}
	if p.MonthlyCharge < 0 {
		p.MonthlyCharge = 0
	}

	if !RequiresRentFurnishing(p.PropertyType) {
		// Office/shop: furnishing optional — blank is fine; keep only valid tokens.
		if p.Furnishing != "" && !IsValidFurnishing(p.Furnishing) {
			p.Furnishing = ""
		}
		// Pets select is residential-only.
		p.PetsAllowed = ""
	} else if p.PetsAllowed != "" && !IsValidPetsAllowed(p.PetsAllowed) {
		p.PetsAllowed = ""
	}

	if p.UtilitiesPayer != "" && !IsValidUtilitiesPayer(p.UtilitiesPayer) {
		p.UtilitiesPayer = ""
	}
	if p.RentPaymentDue != "" && !IsValidRentPaymentDue(p.RentPaymentDue) {
		p.RentPaymentDue = ""
	}
}
