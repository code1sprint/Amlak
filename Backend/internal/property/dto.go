package property

type CreatePropertyRequest struct {
	Code            string      `json:"code" validate:"omitempty"`
	Title           string      `json:"title" validate:"required,min=2"`
	Address         string      `json:"address" validate:"omitempty"`
	City            string      `json:"city" validate:"omitempty"`
	District        string      `json:"district" validate:"omitempty"`
	Area            float64     `json:"area" validate:"omitempty"`
	Price           float64     `json:"price" validate:"omitempty"`
	Mortgage        float64     `json:"mortgage" validate:"omitempty"`
	Rent            float64     `json:"rent" validate:"omitempty"`
	PropertyType    string      `json:"propertyType" validate:"required,oneof=APARTMENT HOUSE VILLA OFFICE SHOP LAND"`
	Rooms           int         `json:"rooms" validate:"omitempty"`
	Floor           int         `json:"floor" validate:"omitempty"`
	Parking         bool        `json:"parking"`
	Elevator        bool        `json:"elevator"`
	Warehouse       bool        `json:"warehouse"`
	Images          []string    `json:"images" validate:"omitempty"`
	Coordinates     Coordinates `json:"coordinates"`
	Status          string      `json:"status" validate:"omitempty,oneof=AVAILABLE RESERVED SOLD RENTED ARCHIVED"`
	OwnerCustomerID string      `json:"ownerCustomerId" validate:"required"`
	ConsultantID    string      `json:"consultantId" validate:"required"`
	Description     string      `json:"description" validate:"omitempty"`
	DealType        string      `json:"dealType" validate:"required,oneof=SALE PRE_SALE RENT PARTICIPATION"`
}

type UpdatePropertyRequest struct {
	Code            *string      `json:"code" validate:"omitempty"`
	Title           *string      `json:"title" validate:"omitempty,min=2"`
	Address         *string      `json:"address" validate:"omitempty"`
	City            *string      `json:"city" validate:"omitempty"`
	District        *string      `json:"district" validate:"omitempty"`
	Area            *float64     `json:"area" validate:"omitempty"`
	Price           *float64     `json:"price" validate:"omitempty"`
	Mortgage        *float64     `json:"mortgage" validate:"omitempty"`
	Rent            *float64     `json:"rent" validate:"omitempty"`
	PropertyType    *string      `json:"propertyType" validate:"omitempty,oneof=APARTMENT HOUSE VILLA OFFICE SHOP LAND"`
	Rooms           *int         `json:"rooms" validate:"omitempty"`
	Floor           *int         `json:"floor" validate:"omitempty"`
	Parking         *bool        `json:"parking" validate:"omitempty"`
	Elevator        *bool        `json:"elevator" validate:"omitempty"`
	Warehouse       *bool        `json:"warehouse" validate:"omitempty"`
	Images          []string     `json:"images" validate:"omitempty"`
	Coordinates     *Coordinates `json:"coordinates" validate:"omitempty"`
	Status          *string      `json:"status" validate:"omitempty,oneof=AVAILABLE RESERVED SOLD RENTED ARCHIVED"`
	OwnerCustomerID *string      `json:"ownerCustomerId" validate:"omitempty"`
	ConsultantID    *string      `json:"consultantId" validate:"omitempty"`
	Description     *string      `json:"description" validate:"omitempty"`
	DealType        *string      `json:"dealType" validate:"omitempty,oneof=SALE PRE_SALE RENT PARTICIPATION"`
}

type ListPropertiesQuery struct {
	Page             int
	Limit            int
	Search           string
	SortBy           string
	SortOrder        string
	Status           string
	DealType         string
	PropertyType     string
	OwnerCustomerID  string
	ConsultantID     string
	City             string
}

type PropertyResponse struct {
	ID              string      `json:"id"`
	Code            string      `json:"code"`
	Title           string      `json:"title"`
	Address         string      `json:"address"`
	City            string      `json:"city"`
	District        string      `json:"district"`
	Area            float64     `json:"area"`
	Price           float64     `json:"price"`
	Mortgage        float64     `json:"mortgage"`
	Rent            float64     `json:"rent"`
	PropertyType    string      `json:"propertyType"`
	Rooms           int         `json:"rooms"`
	Floor           int         `json:"floor"`
	Parking         bool        `json:"parking"`
	Elevator        bool        `json:"elevator"`
	Warehouse       bool        `json:"warehouse"`
	Images          []string    `json:"images"`
	Coordinates     Coordinates `json:"coordinates"`
	Status          string      `json:"status"`
	OwnerCustomerID string      `json:"ownerCustomerId"`
	OwnerID         string      `json:"ownerId"` // alias for frontend compatibility
	ConsultantID    string      `json:"consultantId"`
	Description     string      `json:"description"`
	DealType        string      `json:"dealType"`
	CreatedAt       string      `json:"createdAt"`
	UpdatedAt       string      `json:"updatedAt"`
}

type PaginationMeta struct {
	Page        int   `json:"page"`
	Limit       int   `json:"limit"`
	Total       int64 `json:"total"`
	TotalPages  int   `json:"totalPages"`
	HasNextPage bool  `json:"hasNextPage"`
	HasPrevPage bool  `json:"hasPrevPage"`
}

type PaginatedPropertiesResponse struct {
	Data       []*PropertyResponse `json:"data"`
	Pagination PaginationMeta      `json:"pagination"`
}
