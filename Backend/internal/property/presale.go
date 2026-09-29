package property

import (
	"strconv"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

// Listing modes for pre-sale-capable listings. Existing / non-pre-sale records default to READY.
const (
	ListingModeReady   = "READY"
	ListingModePreSale = "PRE_SALE"
)

// Construction stage for pre-sale listings (UX select). Optional progressPercent 0–100 may accompany it.
const (
	ConstructionStageFoundation = "FOUNDATION"
	ConstructionStageStructure  = "STRUCTURE"
	ConstructionStageRough      = "ROUGH"
	ConstructionStageFinishing  = "FINISHING"
	ConstructionStageFinal      = "FINAL"
)

var validConstructionStages = []string{
	ConstructionStageFoundation,
	ConstructionStageStructure,
	ConstructionStageRough,
	ConstructionStageFinishing,
	ConstructionStageFinal,
}

// Optional season for expectedDeliveryJalali (year string + optional season).
const (
	DeliverySeasonSpring = "SPRING"
	DeliverySeasonSummer = "SUMMER"
	DeliverySeasonFall   = "FALL"
	DeliverySeasonWinter = "WINTER"
)

var validDeliverySeasons = []string{
	DeliverySeasonSpring,
	DeliverySeasonSummer,
	DeliverySeasonFall,
	DeliverySeasonWinter,
}

const (
	PreSaleContractNotarized  = "NOTARIZED"
	PreSaleContractPromissory = "PROMISSORY"
	PreSaleContractInProgress = "IN_PROGRESS"
)

var validPreSaleContractStatuses = []string{
	PreSaleContractNotarized,
	PreSaleContractPromissory,
	PreSaleContractInProgress,
}

// deliveryYearHorizon: expectedDeliveryJalali is a Jalali year string (same shape as buildingAge).
// Pre-sale delivery is typically near-term future, so we allow current-1 … current+15.
const deliveryYearHorizon = 15

// SupportsPreSale reports whether propertyType may use deal type PRE_SALE.
// Phase 3: apartment, villa (legacy HOUSE), and office. Land and shop are rejected.
func SupportsPreSale(propertyType string) bool {
	pt := strings.TrimSpace(propertyType)
	return pt == TypeApartment || IsHouseOrVilla(pt) || pt == TypeOffice
}

// IsPreSaleListing is true when deal type is PRE_SALE and the property type supports it.
// listingMode is derived from deal type on normalize; do not use it as the source of truth.
func IsPreSaleListing(propertyType, dealType string) bool {
	return SupportsPreSale(propertyType) && strings.TrimSpace(dealType) == DealPreSale
}

// preSaleUsesUnitStack is true for apartment/office pre-sale (unit number / floors).
// Villa/house pre-sale skips the apartment unit stack.
func preSaleUsesUnitStack(propertyType string) bool {
	pt := strings.TrimSpace(propertyType)
	return pt == TypeApartment || pt == TypeOffice
}

func IsValidConstructionStage(v string) bool {
	return isAllowedToken(v, validConstructionStages)
}

func IsValidDeliverySeason(v string) bool {
	return isAllowedToken(v, validDeliverySeasons)
}

func IsValidPreSaleContractStatus(v string) bool {
	return isAllowedToken(v, validPreSaleContractStatuses)
}

func validateExpectedDeliveryJalali(year, season string) error {
	year = strings.TrimSpace(year)
	if year == "" {
		return errormap.New(400, "expectedDeliveryJalali is required", errormap.ErrValidation)
	}
	y, err := strconv.Atoi(year)
	if err != nil || len(year) != 4 {
		return errormap.New(400, "expectedDeliveryJalali must be a Jalali year (e.g. 1406)", errormap.ErrValidation)
	}
	current := approximateJalaliYear(time.Now().UTC())
	if y < current-1 || y > current+deliveryYearHorizon {
		return errormap.New(400, "expectedDeliveryJalali is out of allowed range", errormap.ErrValidation)
	}
	season = strings.TrimSpace(season)
	if season != "" && !IsValidDeliverySeason(season) {
		return errormap.New(400, "invalid expectedDeliverySeason", errormap.ErrValidation)
	}
	return nil
}

// preSaleFields carries PRE_SALE-only create/update values for validation.
type preSaleFields struct {
	DealType               string
	ProjectName            string
	DeveloperName          string
	ProjectPhase           string
	UnitUnassigned         bool
	UnitNumber             string
	ExpectedDeliveryJalali string
	ExpectedDeliverySeason string
	ConstructionProgress   string
	ProgressPercent        int
	DownPayment            float64
	InstallmentCount       int
	InstallmentAmount      float64
	DeliveryPayment        float64
	PreSaleContractStatus  string
	HasBuildingPermit      bool
}

// validatePreSaleFields applies only when SupportsPreSale && dealType PRE_SALE.
// Participation returns before this is called; non-pre-sale listings skip these requirements.
// Unit number is required for apartment/office (when not unitUnassigned); villa/house skip it.
func validatePreSaleFields(propertyType string, in preSaleFields) error {
	if !IsPreSaleListing(propertyType, in.DealType) {
		return nil
	}
	if err := requireTrimmed(in.ProjectName, "projectName"); err != nil {
		return err
	}
	if err := requireTrimmed(in.DeveloperName, "developerName"); err != nil {
		return err
	}
	if preSaleUsesUnitStack(propertyType) && !in.UnitUnassigned {
		if err := requireTrimmed(in.UnitNumber, "unitNumber"); err != nil {
			return err
		}
	}
	if err := validateExpectedDeliveryJalali(in.ExpectedDeliveryJalali, in.ExpectedDeliverySeason); err != nil {
		return err
	}
	if !IsValidConstructionStage(in.ConstructionProgress) {
		return errormap.New(400, "constructionProgress is required", errormap.ErrValidation)
	}
	if in.ProgressPercent < 0 || in.ProgressPercent > 100 {
		return errormap.New(400, "progressPercent must be between 0 and 100", errormap.ErrValidation)
	}
	if err := requirePositive(in.DownPayment, "downPayment"); err != nil {
		return err
	}
	if in.InstallmentCount < 1 {
		return errormap.New(400, "installmentCount is required", errormap.ErrValidation)
	}
	if in.InstallmentAmount < 0 {
		return errormap.New(400, "installmentAmount cannot be negative", errormap.ErrValidation)
	}
	// deliveryPayment may be 0 (no remaining payment at delivery); reject negatives only.
	if in.DeliveryPayment < 0 {
		return errormap.New(400, "deliveryPayment cannot be negative", errormap.ErrValidation)
	}
	if !IsValidPreSaleContractStatus(in.PreSaleContractStatus) {
		return errormap.New(400, "preSaleContractStatus is required", errormap.ErrValidation)
	}
	_ = in.HasBuildingPermit // true/false both valid; FE requires explicit بله/خیر
	_ = in.ProjectPhase
	return nil
}

// normalizePreSaleFields syncs listingMode from deal type (PRE_SALE deal + supported type → PRE_SALE,
// else READY) for storage/badge compatibility, and clears pre-sale fields when not applicable.
func normalizePreSaleFields(p *Property) {
	if p == nil {
		return
	}
	if IsPreSaleListing(p.PropertyType, p.DealType) {
		p.ListingMode = ListingModePreSale
	} else {
		p.ListingMode = ListingModeReady
	}

	if !IsPreSaleListing(p.PropertyType, p.DealType) {
		p.ProjectName = ""
		p.DeveloperName = ""
		p.ProjectPhase = ""
		p.UnitUnassigned = false
		p.ExpectedDeliveryJalali = ""
		p.ExpectedDeliverySeason = ""
		p.ConstructionProgress = ""
		p.ProgressPercent = 0
		p.DownPayment = 0
		p.InstallmentCount = 0
		p.InstallmentAmount = 0
		p.DeliveryPayment = 0
		p.PreSaleContractStatus = ""
		p.HasBuildingPermit = false
		return
	}

	p.ProjectName = strings.TrimSpace(p.ProjectName)
	p.DeveloperName = strings.TrimSpace(p.DeveloperName)
	p.ProjectPhase = strings.TrimSpace(p.ProjectPhase)
	p.ExpectedDeliveryJalali = strings.TrimSpace(p.ExpectedDeliveryJalali)
	p.ExpectedDeliverySeason = strings.TrimSpace(p.ExpectedDeliverySeason)
	p.ConstructionProgress = strings.TrimSpace(p.ConstructionProgress)
	p.PreSaleContractStatus = strings.TrimSpace(p.PreSaleContractStatus)
	if IsHouseOrVilla(p.PropertyType) {
		// Villa/house pre-sale has no apartment unit stack.
		p.UnitUnassigned = false
	}
}
