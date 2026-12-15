package property

import (
	"math"
	"strings"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

const (
	IndustrialStructureShed        = "SHED"
	IndustrialStructureWorkshop    = "WORKSHOP"
	IndustrialStructureFactory     = "FACTORY"
	IndustrialStructureWarehouse   = "WAREHOUSE"
	IndustrialStructureColdStorage = "COLD_STORAGE"
)

var ValidIndustrialStructureTypes = []string{
	IndustrialStructureShed,
	IndustrialStructureWorkshop,
	IndustrialStructureFactory,
	IndustrialStructureWarehouse,
	IndustrialStructureColdStorage,
}

func IsIndustrial(propertyType string) bool {
	return strings.TrimSpace(propertyType) == TypeIndustrial
}

func IsValidIndustrialStructureType(v string) bool {
	v = strings.TrimSpace(v)
	for _, x := range ValidIndustrialStructureTypes {
		if x == v {
			return true
		}
	}
	return false
}

func validateIndustrialFields(
	propertyType, structureType string,
	landArea, ceilingHeight float64,
	powerAmperage int,
	structureRequired bool,
) error {
	if !IsIndustrial(propertyType) {
		return nil
	}
	structureType = strings.TrimSpace(structureType)
	if structureRequired && structureType == "" {
		return errormap.New(400, "industrialStructureType is required", errormap.ErrValidation)
	}
	if structureType != "" && !IsValidIndustrialStructureType(structureType) {
		return errormap.New(400, "invalid industrialStructureType", errormap.ErrValidation)
	}
	if math.IsNaN(landArea) || math.IsInf(landArea, 0) || landArea < 0 {
		return errormap.New(400, "landArea cannot be negative", errormap.ErrValidation)
	}
	if math.IsNaN(ceilingHeight) || math.IsInf(ceilingHeight, 0) || ceilingHeight < 0 {
		return errormap.New(400, "ceilingHeight cannot be negative", errormap.ErrValidation)
	}
	if powerAmperage < 0 {
		return errormap.New(400, "powerAmperage cannot be negative", errormap.ErrValidation)
	}
	return nil
}

// normalizeIndustrialFields clears industrial-only fields on non-industrial listings,
// clears residential-only fields on industrial listings, and clears powerAmperage when
// three-phase power is off.
func normalizeIndustrialFields(p *Property) {
	if p == nil {
		return
	}
	if !IsIndustrial(p.PropertyType) {
		p.IndustrialStructureType = ""
		p.CeilingHeight = 0
		p.PowerAmperage = 0
		return
	}
	p.IndustrialStructureType = strings.TrimSpace(p.IndustrialStructureType)
	if !p.HasThreePhasePower {
		p.PowerAmperage = 0
	}
	p.Rooms = 0
	p.MasterRooms = 0
	p.Floor = 0
	p.UnitNumber = ""
	p.UnitsPerFloor = ""
	p.BuildingFloors = 0
	p.CabinetType = ""
	p.ArchitectureStyle = ""
	p.Elevator = false
	p.ElevatorType = ""
	p.Warehouse = false
	p.UnitPosition = ""
	p.FacadeMaterial = ""
	p.FlooringType = ""
}
