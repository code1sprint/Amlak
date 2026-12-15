package property

import (
	"strings"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

const (
	ConditionExcellent         = "EXCELLENT"
	ConditionGood              = "GOOD"
	ConditionAverage           = "AVERAGE"
	ConditionNeedsRenovation   = "NEEDS_RENOVATION"
	ConditionUnderConstruction = "UNDER_CONSTRUCTION"
	ConditionRaw               = "RAW"
	ConditionFull              = "FULL"
	ConditionSemiFull          = "SEMI_FULL"
	ConditionDilapidated       = "DILAPIDATED"
	ConditionHabitable         = "HABITABLE"
	ConditionNewlyBuilt        = "NEWLY_BUILT"
)

var basePropertyConditions = []string{
	ConditionExcellent,
	ConditionGood,
	ConditionAverage,
	ConditionNeedsRenovation,
	ConditionUnderConstruction,
}

var apartmentConditionExtras = []string{
	ConditionRaw,
	ConditionFull,
	ConditionSemiFull,
}

var villaConditionExtras = []string{
	ConditionDilapidated,
	ConditionHabitable,
	ConditionNewlyBuilt,
}

func AllowedConditionsForType(propertyType string) []string {
	switch propertyType {
	case TypeApartment:
		return append(append([]string{}, apartmentConditionExtras...), basePropertyConditions...)
	case TypeVilla, TypeHouse:
		return append(append([]string{}, villaConditionExtras...), basePropertyConditions...)
	case TypeOffice, TypeShop, TypeLand, TypeIndustrial:
		return append([]string{}, basePropertyConditions...)
	default:
		out := append([]string{}, apartmentConditionExtras...)
		out = append(out, villaConditionExtras...)
		return append(out, basePropertyConditions...)
	}
}

func IsConditionAllowedForType(propertyType, condition string) bool {
	condition = strings.TrimSpace(condition)
	if condition == "" {
		return false
	}
	for _, x := range AllowedConditionsForType(propertyType) {
		if x == condition {
			return true
		}
	}
	return false
}

func ValidatePropertyCondition(propertyType, condition string) error {
	if !IsConditionAllowedForType(propertyType, condition) {
		return errormap.New(400, "propertyCondition is not allowed for this propertyType", errormap.ErrValidation)
	}
	return nil
}
