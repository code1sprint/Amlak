package deal

import "go.mongodb.org/mongo-driver/bson"

// VolumeRial is the KPI v1 rial value for a closed deal.
// SALE/PRE_SALE = agreedPrice; RENT = mortgage + (rent × months);
// PARTICIPATION = agreedPrice (reported separately, never mixed into sale volume).
func VolumeRial(typ string, f DealFinancials) float64 {
	switch typ {
	case TypeSale, TypePreSale, TypeParticipation:
		if f.AgreedPrice == nil {
			return 0
		}
		return *f.AgreedPrice
	case TypeRent:
		var mortgage, rent float64
		var months float64
		if f.MortgageAmount != nil {
			mortgage = *f.MortgageAmount
		}
		if f.RentAmount != nil {
			rent = *f.RentAmount
		}
		if f.RentDurationMonths != nil {
			months = float64(*f.RentDurationMonths)
		}
		return mortgage + rent*months
	default:
		return 0
	}
}

func rentVolumeBSON() bson.M {
	return bson.M{"$add": bson.A{
		bson.M{"$ifNull": bson.A{"$financials.mortgageAmount", 0}},
		bson.M{"$multiply": bson.A{
			bson.M{"$ifNull": bson.A{"$financials.rentAmount", 0}},
			bson.M{"$ifNull": bson.A{"$financials.rentDurationMonths", 0}},
		}},
	}}
}

func agreedPriceBSON() bson.M {
	return bson.M{"$ifNull": bson.A{"$financials.agreedPrice", 0}}
}

// VolumeRialBSON is the Mongo expression for KPI v1 volume including participation.
func VolumeRialBSON() bson.M {
	return bson.M{"$switch": bson.M{
		"branches": bson.A{
			bson.M{
				"case": bson.M{"$in": bson.A{"$type", bson.A{TypeSale, TypePreSale}}},
				"then": agreedPriceBSON(),
			},
			bson.M{
				"case": bson.M{"$eq": bson.A{"$type", TypeRent}},
				"then": rentVolumeBSON(),
			},
			bson.M{
				"case": bson.M{"$eq": bson.A{"$type", TypeParticipation}},
				"then": agreedPriceBSON(),
			},
		},
		"default": 0,
	}}
}

// SaleVolumeRialBSON is SALE + PRE_SALE + RENT only (participation excluded).
func SaleVolumeRialBSON() bson.M {
	return bson.M{"$switch": bson.M{
		"branches": bson.A{
			bson.M{
				"case": bson.M{"$in": bson.A{"$type", bson.A{TypeSale, TypePreSale}}},
				"then": agreedPriceBSON(),
			},
			bson.M{
				"case": bson.M{"$eq": bson.A{"$type", TypeRent}},
				"then": rentVolumeBSON(),
			},
		},
		"default": 0,
	}}
}
