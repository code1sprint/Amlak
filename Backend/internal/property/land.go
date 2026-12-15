package property

import (
	"strings"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

const (
	LandSuitabilityApartment         = "APARTMENT_BUILD"
	LandSuitabilityVilla             = "VILLA_BUILD"
	LandSuitabilityInvestment        = "INVESTMENT"
	LandSuitabilityMerge             = "ADJACENT_MERGE"
	LandSuitabilityShopBuild         = "SHOP_BUILD"
	LandSuitabilityCommercialComplex = "COMMERCIAL_COMPLEX"
	LandSuitabilityOfficeBuild       = "OFFICE_BUILD"
	LandSuitabilityClinic            = "CLINIC"
	LandSuitabilityAptCommercialGF   = "APT_COMMERCIAL_GF"
	LandSuitabilityMixedComplex      = "MIXED_COMPLEX"
	LandSuitabilityGardenKeep        = "GARDEN_KEEP"
)

const (
	LandUseResidential       = "RESIDENTIAL"
	LandUseCommercial        = "COMMERCIAL"
	LandUseOffice            = "OFFICE"
	LandUseMixed             = "MIXED"
	LandUseGardenResidential = "GARDEN_RESIDENTIAL"
)

var validLandUseTypes = []string{
	LandUseResidential,
	LandUseCommercial,
	LandUseOffice,
	LandUseMixed,
	LandUseGardenResidential,
}

var landSuitabilitiesByUse = map[string][]string{
	LandUseResidential: {
		LandSuitabilityApartment,
		LandSuitabilityVilla,
		LandSuitabilityInvestment,
		LandSuitabilityMerge,
	},
	LandUseCommercial: {
		LandSuitabilityShopBuild,
		LandSuitabilityCommercialComplex,
		LandSuitabilityInvestment,
		LandSuitabilityMerge,
	},
	LandUseOffice: {
		LandSuitabilityOfficeBuild,
		LandSuitabilityClinic,
		LandSuitabilityInvestment,
		LandSuitabilityMerge,
	},
	LandUseMixed: {
		LandSuitabilityAptCommercialGF,
		LandSuitabilityMixedComplex,
		LandSuitabilityInvestment,
		LandSuitabilityMerge,
	},
	LandUseGardenResidential: {
		LandSuitabilityVilla,
		LandSuitabilityGardenKeep,
		LandSuitabilityInvestment,
	},
}

const (
	LandPlacementOneSide     = "ONE_SIDE"
	LandPlacementTwoFront    = VillaPositionTwoFront
	LandPlacementCorner      = VillaPositionCorner
	LandPlacementTwoCorner   = VillaPositionTwoCorner // Legacy alias for CORNER
	LandPlacementThreeCorner = VillaPositionThreeCorner
)

var validLandPlacements = []string{
	LandPlacementOneSide,
	LandPlacementTwoFront,
	LandPlacementCorner,
	LandPlacementTwoCorner,
	LandPlacementThreeCorner,
}

const (
	PermitNone              = "NONE"
	PermitBuilding          = "BUILDING"
	PermitDemolitionRebuild = "DEMOLITION_REBUILD"
	PermitExtraStory        = "EXTRA_STORY"
	PermitConversion        = "CONVERSION"
	PermitRepair            = "REPAIR"
	PermitRenewal           = "RENEWAL"
	PermitPlanChange        = "PLAN_CHANGE"
	PermitCancellation      = "CANCELLATION"
	PermitEngineerChange    = "ENGINEER_CHANGE"
)

var validConstructionPermits = []string{
	PermitNone,
	PermitBuilding,
	PermitDemolitionRebuild,
	PermitExtraStory,
	PermitConversion,
	PermitRepair,
	PermitRenewal,
	PermitPlanChange,
	PermitCancellation,
	PermitEngineerChange,
}

func IsLand(propertyType string) bool {
	return strings.TrimSpace(propertyType) == TypeLand
}

func isAllowedToken(value string, allowed []string) bool {
	value = strings.TrimSpace(value)
	for _, item := range allowed {
		if item == value {
			return true
		}
	}
	return false
}

func IsValidLandPlacement(v string) bool {
	return isAllowedToken(v, validLandPlacements)
}

func IsValidLandUseType(v string) bool {
	return isAllowedToken(v, validLandUseTypes)
}

func AllowedLandSuitabilities(landUseType string) []string {
	return landSuitabilitiesByUse[strings.TrimSpace(landUseType)]
}

// urbanLandFields carries land-only create/update values for validation.
type urbanLandFields struct {
	LandWidth               float64
	LandDepth               float64
	PassageWidth            float64
	BuildingDensity         float64
	OccupancyRatio          float64
	AllowedFloors           int
	LandPlacement           string
	LandUseType             string
	ConstructionPermit      string
	HasDilapidatedBuilding  bool
	ExistingBuildingArea    float64
	HasMunicipalCorrection  bool
	MunicipalCorrectionArea float64
	HasThreePhasePower      bool
	CommercialGroundFloor   bool
	RequiredParkingCount    int
	LandSuitabilities       []string
}

func validateUrbanLand(propertyType string, in urbanLandFields) error {
	if propertyType != TypeLand {
		return nil
	}
	if err := requirePositive(in.LandWidth, "landWidth"); err != nil {
		return err
	}
	if err := requirePositive(in.LandDepth, "landDepth"); err != nil {
		return err
	}
	if err := requirePositive(in.PassageWidth, "passageWidth"); err != nil {
		return err
	}
	if in.BuildingDensity <= 0 || in.BuildingDensity > 1000 {
		return errormap.New(400, "buildingDensity is required", errormap.ErrValidation)
	}
	if in.OccupancyRatio <= 0 || in.OccupancyRatio > 100 {
		return errormap.New(400, "occupancyRatio is required", errormap.ErrValidation)
	}
	if in.AllowedFloors < 1 {
		return errormap.New(400, "allowedFloors is required", errormap.ErrValidation)
	}
	if !IsValidLandPlacement(in.LandPlacement) {
		return errormap.New(400, "landPlacement is required", errormap.ErrValidation)
	}
	if !IsValidLandUseType(in.LandUseType) {
		return errormap.New(400, "landUseType is required", errormap.ErrValidation)
	}
	allowed := AllowedLandSuitabilities(in.LandUseType)
	if len(in.LandSuitabilities) == 0 {
		return errormap.New(400, "at least one land suitability is required", errormap.ErrValidation)
	}
	for _, item := range in.LandSuitabilities {
		if !isAllowedToken(item, allowed) {
			return errormap.New(400, "invalid landSuitabilities", errormap.ErrValidation)
		}
	}
	if in.HasMunicipalCorrection {
		if err := requirePositive(in.MunicipalCorrectionArea, "municipalCorrectionArea"); err != nil {
			return err
		}
	}
	if in.HasDilapidatedBuilding {
		if err := requirePositive(in.ExistingBuildingArea, "existingBuildingArea"); err != nil {
			return err
		}
	}
	if in.LandUseType == LandUseOffice && in.RequiredParkingCount < 0 {
		return errormap.New(400, "requiredParkingCount cannot be negative", errormap.ErrValidation)
	}
	if !isAllowedToken(in.ConstructionPermit, validConstructionPermits) {
		return errormap.New(400, "constructionPermit is required", errormap.ErrValidation)
	}
	return nil
}

// normalizeLandFields zeros land-only values when the listing is not land,
// and clears usage-specific extras that do not apply to the current landUseType.
func normalizeLandFields(p *Property) {
	if p == nil {
		return
	}
	if !IsLand(p.PropertyType) {
		p.LandWidth = 0
		p.LandDepth = 0
		p.PassageWidth = 0
		p.BuildingDensity = 0
		p.OccupancyRatio = 0
		p.AllowedFloors = 0
		p.LandPlacement = ""
		p.LandUseType = ""
		p.HasDilapidatedBuilding = false
		p.ExistingBuildingArea = 0
		p.HasMunicipalCorrection = false
		p.MunicipalCorrectionArea = 0
		p.Exchangeable = false
		p.LandSuitabilities = nil
		p.ConstructionPermit = ""
		if !IsIndustrial(p.PropertyType) {
			p.HasThreePhasePower = false
		}
		p.CommercialGroundFloor = false
		p.RequiredParkingCount = 0
		return
	}

	// Land uses landUseType only — drop legacy primary/secondary usage fields.
	p.UsageType = ""
	p.UsageTypes = []string{}
	p.UsageSections = []UsageSection{}

	switch p.LandUseType {
	case LandUseCommercial, LandUseMixed:
		// keep three-phase; mixed also keeps commercial ground floor
	default:
		p.HasThreePhasePower = false
	}
	if p.LandUseType != LandUseMixed {
		p.CommercialGroundFloor = false
	}
	if p.LandUseType != LandUseOffice {
		p.RequiredParkingCount = 0
	}
	if !p.HasMunicipalCorrection {
		p.MunicipalCorrectionArea = 0
	}
	if !p.HasDilapidatedBuilding {
		p.ExistingBuildingArea = 0
	}
}
