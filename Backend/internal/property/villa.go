package property

import (
	"strings"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

const (
	VillaStructureIndependent    = "INDEPENDENT"
	VillaStructureTownhouse      = "TOWNHOUSE"
	VillaStructureDuplex         = "DUPLEX"
	VillaStructureTriplex        = "TRIPLEX"
	VillaStructureApartmentStyle = "APARTMENT_STYLE"
)

var ValidVillaStructureTypes = []string{
	VillaStructureIndependent,
	VillaStructureTownhouse,
	VillaStructureDuplex,
	VillaStructureTriplex,
	VillaStructureApartmentStyle,
}

const (
	VillaPositionTwoFront    = "TWO_FRONT"
	VillaPositionCorner      = "CORNER"
	VillaPositionTwoCorner   = "TWO_CORNER" // Legacy alias for CORNER
	VillaPositionThreeCorner = "THREE_CORNER"
)

var ValidVillaPositions = []string{
	VillaPositionTwoFront,
	VillaPositionCorner,
	VillaPositionTwoCorner,
	VillaPositionThreeCorner,
}

func IsHouseOrVilla(propertyType string) bool {
	switch strings.TrimSpace(propertyType) {
	case TypeHouse, TypeVilla:
		return true
	default:
		return false
	}
}

// PropertyTypesForFilter expands a list filter value so VILLA also matches
// legacy HOUSE documents. Empty input returns nil.
func PropertyTypesForFilter(propertyType string) []string {
	propertyType = strings.TrimSpace(propertyType)
	if propertyType == "" {
		return nil
	}
	if propertyType == TypeVilla || propertyType == TypeHouse {
		return []string{TypeHouse, TypeVilla}
	}
	return []string{propertyType}
}

func IsValidVillaStructureType(v string) bool {
	v = strings.TrimSpace(v)
	for _, x := range ValidVillaStructureTypes {
		if x == v {
			return true
		}
	}
	return false
}

func IsValidVillaPosition(v string) bool {
	v = strings.TrimSpace(v)
	for _, x := range ValidVillaPositions {
		if x == v {
			return true
		}
	}
	return false
}

func VillaShowsElevator(structure string) bool {
	switch strings.TrimSpace(structure) {
	case VillaStructureDuplex, VillaStructureTriplex, VillaStructureApartmentStyle:
		return true
	default:
		return false
	}
}

func validateVillaFields(propertyType, structure, position string, landArea float64) error {
	if !IsHouseOrVilla(propertyType) {
		return nil
	}
	if err := requirePositive(landArea, "landArea"); err != nil {
		return err
	}
	if !IsValidVillaStructureType(structure) {
		return errormap.New(400, "villaStructureType is required", errormap.ErrValidation)
	}
	if !IsValidVillaPosition(position) {
		return errormap.New(400, "villaPosition is required", errormap.ErrValidation)
	}
	return nil
}
