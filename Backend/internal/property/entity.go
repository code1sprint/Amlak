package property

import "time"

const (
	DealSale          = "SALE"
	DealPreSale       = "PRE_SALE"
	DealRent          = "RENT"
	DealParticipation = "PARTICIPATION"
)

var ValidDealTypes = []string{DealSale, DealPreSale, DealRent, DealParticipation}

const (
	StatusAvailable = "AVAILABLE"
	StatusReserved  = "RESERVED"
	StatusSold      = "SOLD"
	StatusRented    = "RENTED"
	StatusArchived  = "ARCHIVED"
)

var ValidStatuses = []string{
	StatusAvailable,
	StatusReserved,
	StatusSold,
	StatusRented,
	StatusArchived,
}

const (
	TypeApartment = "APARTMENT"
	TypeHouse     = "HOUSE"
	TypeVilla     = "VILLA"
	TypeOffice    = "OFFICE"
	TypeShop      = "SHOP"
	TypeLand      = "LAND"
)

var ValidPropertyTypes = []string{
	TypeApartment,
	TypeHouse,
	TypeVilla,
	TypeOffice,
	TypeShop,
	TypeLand,
}

type Coordinates struct {
	Lat float64 `json:"lat" bson:"lat"`
	Lng float64 `json:"lng" bson:"lng"`
}

// Property is the listing / supply file (core fields for phase 1ب).
type Property struct {
	ID              string
	Code            string
	Title           string
	Address         string
	City            string
	District        string
	Area            float64
	Price           float64
	Mortgage        float64
	Rent            float64
	PropertyType    string
	Rooms           int
	Floor           int
	Parking         bool
	Elevator        bool
	Warehouse       bool
	Images          []string
	Coordinates     Coordinates
	Status          string
	OwnerCustomerID string
	ConsultantID    string
	Description     string
	DealType        string
	CreatedAt       time.Time
	UpdatedAt       time.Time
}

func IsValidDealType(v string) bool {
	for _, x := range ValidDealTypes {
		if x == v {
			return true
		}
	}
	return false
}

func IsValidStatus(v string) bool {
	for _, x := range ValidStatuses {
		if x == v {
			return true
		}
	}
	return false
}

func IsValidPropertyType(v string) bool {
	for _, x := range ValidPropertyTypes {
		if x == v {
			return true
		}
	}
	return false
}
