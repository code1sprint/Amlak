package property

import "github.com/soheil/amlak/backend/pkg/errormap"

const (
	ShopFloorGround    = "GROUND"
	ShopFloorBasement  = "BASEMENT"
	ShopFloorMezzanine = "MEZZANINE"
	ShopFloorUpper     = "UPPER"
)

var validShopFloors = []string{
	ShopFloorGround,
	ShopFloorBasement,
	ShopFloorMezzanine,
	ShopFloorUpper,
}

const (
	ShopPlacementMainStreet  = "MAIN_STREET"
	ShopPlacementAlley       = "ALLEY"
	ShopPlacementCorner      = "CORNER"
	ShopPlacementTwoCorner   = "TWO_CORNER" // Legacy alias for CORNER
	ShopPlacementThreeCorner = "THREE_CORNER"
	ShopPlacementMall        = "MALL"
)

var validShopPlacements = []string{
	ShopPlacementMainStreet,
	ShopPlacementAlley,
	ShopPlacementCorner,
	ShopPlacementTwoCorner,
	ShopPlacementThreeCorner,
	ShopPlacementMall,
}

const (
	ShopTenureOwnership     = "OWNERSHIP"
	ShopTenureGoodwill      = "GOODWILL"
	ShopTenureBusinessRight = "BUSINESS_RIGHT"
)

var validShopTenures = []string{
	ShopTenureOwnership,
	ShopTenureGoodwill,
	ShopTenureBusinessRight,
}

const (
	ShopOccupancyVacant    = "VACANT"
	ShopOccupancyTenanted  = "TENANTED"
	ShopOccupancyOperating = "OPERATING"
)

var validShopOccupancies = []string{
	ShopOccupancyVacant,
	ShopOccupancyTenanted,
	ShopOccupancyOperating,
}

func IsShop(propertyType string) bool {
	return propertyType == TypeShop
}

// validateShopFields applies only to SHOP listings. Participation returns
// before this is called, and non-shop types skip these requirements.
func validateShopFields(propertyType string, frontage float64, floor, placement, tenure, occupancy string) error {
	if !IsShop(propertyType) {
		return nil
	}
	if err := requirePositive(frontage, "shopFrontage"); err != nil {
		return err
	}
	if !isAllowedToken(floor, validShopFloors) {
		return errormap.New(400, "shopFloor is required", errormap.ErrValidation)
	}
	if !isAllowedToken(placement, validShopPlacements) {
		return errormap.New(400, "shopPlacement is required", errormap.ErrValidation)
	}
	if !isAllowedToken(tenure, validShopTenures) {
		return errormap.New(400, "shopTenure is required", errormap.ErrValidation)
	}
	if !isAllowedToken(occupancy, validShopOccupancies) {
		return errormap.New(400, "shopOccupancy is required", errormap.ErrValidation)
	}
	return nil
}
