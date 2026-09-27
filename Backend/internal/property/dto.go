package property

type CreatePropertyRequest struct {
	// ID is an optional pre-allocated publicId (from image upload). Not Mongo ObjectID.
	ID                 string      `json:"id" validate:"omitempty"`
	Code               string      `json:"code" validate:"omitempty"`
	Title              string      `json:"title" validate:"required,min=2"`
	Address            string      `json:"address" validate:"omitempty"`
	City               string      `json:"city" validate:"omitempty"`
	District           string      `json:"district" validate:"omitempty"`
	Area               float64     `json:"area" validate:"omitempty"`
	LandArea           float64     `json:"landArea" validate:"omitempty"`
	VillaStructureType string      `json:"villaStructureType" validate:"omitempty"`
	VillaPosition      string      `json:"villaPosition" validate:"omitempty"`
	Price              float64     `json:"price" validate:"omitempty"`
	Mortgage           float64     `json:"mortgage" validate:"omitempty"`
	Rent               float64     `json:"rent" validate:"omitempty"`
	PropertyType       string      `json:"propertyType" validate:"required,oneof=APARTMENT HOUSE VILLA OFFICE SHOP LAND"`
	Rooms              int         `json:"rooms" validate:"omitempty"`
	MasterRooms        int         `json:"masterRooms" validate:"omitempty"`
	Floor              int         `json:"floor" validate:"omitempty"`
	Parking            bool        `json:"parking"`
	Elevator           bool        `json:"elevator"`
	ElevatorType       string      `json:"elevatorType" validate:"omitempty"`
	Warehouse          bool        `json:"warehouse"`
	Images             []string    `json:"images" validate:"omitempty"`
	Coordinates        Coordinates `json:"coordinates"`
	Status             string      `json:"status" validate:"omitempty,oneof=AVAILABLE RESERVED SOLD RENTED ARCHIVED DRAFT"`
	OwnerCustomerID    string      `json:"ownerCustomerId" validate:"omitempty"`
	OwnerID            string      `json:"ownerId" validate:"omitempty"` // frontend alias
	ConsultantID       string      `json:"consultantId" validate:"omitempty"`
	Description        string      `json:"description" validate:"omitempty"`
	DealType           string      `json:"dealType" validate:"required,oneof=SALE PRE_SALE RENT PARTICIPATION"`

	UsageType      string         `json:"usageType" validate:"omitempty"`
	UsageTypes     []string       `json:"usageTypes" validate:"omitempty"`
	UsageSections  []UsageSection `json:"usageSections" validate:"omitempty"`
	Province       string         `json:"province" validate:"omitempty"`
	Street         string         `json:"street" validate:"omitempty"`
	Alley          string         `json:"alley" validate:"omitempty"`
	Plaque         string         `json:"plaque" validate:"omitempty"`
	UnitNumber     string         `json:"unitNumber" validate:"omitempty"`
	BuildingFloors int            `json:"buildingFloors" validate:"omitempty"`
	UnitsPerFloor  string         `json:"unitsPerFloor" validate:"omitempty"`
	BuildingAge    string         `json:"buildingAge" validate:"omitempty"`
	FullAddress    string         `json:"fullAddress" validate:"omitempty"`

	PricePerMeter      float64 `json:"pricePerMeter" validate:"omitempty"`
	PriceNegotiable    bool    `json:"priceNegotiable"`
	PaymentCash        bool    `json:"paymentCash"`
	PaymentInstallment bool    `json:"paymentInstallment"`
	PaymentBarter      bool    `json:"paymentBarter"`
	PriceNotes         string  `json:"priceNotes" validate:"omitempty"`

	ArchitectureStyle string `json:"architectureStyle" validate:"omitempty"`
	ParkingType       string `json:"parkingType" validate:"omitempty"`
	FacadeMaterial    string `json:"facadeMaterial" validate:"omitempty"`
	FlooringType      string `json:"flooringType" validate:"omitempty"`
	CabinetType       string `json:"cabinetType" validate:"omitempty"`
	GuardName         string `json:"guardName" validate:"omitempty"`
	GuardPhone        string `json:"guardPhone" validate:"omitempty"`
	PropertyCondition string `json:"propertyCondition" validate:"omitempty"`
	UnitPosition      string `json:"unitPosition" validate:"omitempty"`

	DeedStatuses   []string `json:"deedStatuses" validate:"omitempty"`
	DeliveryStatus string   `json:"deliveryStatus" validate:"omitempty"`
	Amenities      []string `json:"amenities" validate:"omitempty"`

	OwnerName              string   `json:"ownerName" validate:"omitempty"`
	OwnerMobile            string   `json:"ownerMobile" validate:"omitempty"`
	IntroductionMethod     string   `json:"introductionMethod" validate:"omitempty"`
	HideOwnerPhone         bool     `json:"hideOwnerPhone"`
	FileOwnership          string   `json:"fileOwnership" validate:"omitempty"`
	FileScope              string   `json:"fileScope" validate:"omitempty"`
	PublishNationalNetwork bool     `json:"publishNationalNetwork"`
	IsConfidential         bool     `json:"isConfidential"`
	FollowerIDs            []string `json:"followerIds" validate:"omitempty"`
	PrivateNotes           string   `json:"privateNotes" validate:"omitempty"`
	PublicNotes            string   `json:"publicNotes" validate:"omitempty"`
	CoverImageIndex        int      `json:"coverImageIndex" validate:"omitempty"`

	Participation *ParticipationDetails `json:"participation" validate:"omitempty"`
}

type UpdatePropertyRequest struct {
	Code               *string      `json:"code" validate:"omitempty"`
	Title              *string      `json:"title" validate:"omitempty,min=2"`
	Address            *string      `json:"address" validate:"omitempty"`
	City               *string      `json:"city" validate:"omitempty"`
	District           *string      `json:"district" validate:"omitempty"`
	Area               *float64     `json:"area" validate:"omitempty"`
	LandArea           *float64     `json:"landArea" validate:"omitempty"`
	VillaStructureType *string      `json:"villaStructureType" validate:"omitempty"`
	VillaPosition      *string      `json:"villaPosition" validate:"omitempty"`
	Price              *float64     `json:"price" validate:"omitempty"`
	Mortgage           *float64     `json:"mortgage" validate:"omitempty"`
	Rent               *float64     `json:"rent" validate:"omitempty"`
	PropertyType       *string      `json:"propertyType" validate:"omitempty,oneof=APARTMENT HOUSE VILLA OFFICE SHOP LAND"`
	Rooms              *int         `json:"rooms" validate:"omitempty"`
	MasterRooms        *int         `json:"masterRooms" validate:"omitempty"`
	Floor              *int         `json:"floor" validate:"omitempty"`
	Parking            *bool        `json:"parking" validate:"omitempty"`
	Elevator           *bool        `json:"elevator" validate:"omitempty"`
	ElevatorType       *string      `json:"elevatorType" validate:"omitempty"`
	Warehouse          *bool        `json:"warehouse" validate:"omitempty"`
	Images             []string     `json:"images" validate:"omitempty"`
	Coordinates        *Coordinates `json:"coordinates" validate:"omitempty"`
	Status             *string      `json:"status" validate:"omitempty,oneof=AVAILABLE RESERVED SOLD RENTED ARCHIVED DRAFT"`
	OwnerCustomerID    *string      `json:"ownerCustomerId" validate:"omitempty"`
	OwnerID            *string      `json:"ownerId" validate:"omitempty"`
	ConsultantID       *string      `json:"consultantId" validate:"omitempty"`
	Description        *string      `json:"description" validate:"omitempty"`
	DealType           *string      `json:"dealType" validate:"omitempty,oneof=SALE PRE_SALE RENT PARTICIPATION"`

	UsageType      *string        `json:"usageType" validate:"omitempty"`
	UsageTypes     []string       `json:"usageTypes" validate:"omitempty"`
	UsageSections  []UsageSection `json:"usageSections" validate:"omitempty"`
	Province       *string        `json:"province" validate:"omitempty"`
	Street         *string        `json:"street" validate:"omitempty"`
	Alley          *string        `json:"alley" validate:"omitempty"`
	Plaque         *string        `json:"plaque" validate:"omitempty"`
	UnitNumber     *string        `json:"unitNumber" validate:"omitempty"`
	BuildingFloors *int           `json:"buildingFloors" validate:"omitempty"`
	UnitsPerFloor  *string        `json:"unitsPerFloor" validate:"omitempty"`
	BuildingAge    *string        `json:"buildingAge" validate:"omitempty"`
	FullAddress    *string        `json:"fullAddress" validate:"omitempty"`

	PricePerMeter      *float64 `json:"pricePerMeter" validate:"omitempty"`
	PriceNegotiable    *bool    `json:"priceNegotiable" validate:"omitempty"`
	PaymentCash        *bool    `json:"paymentCash" validate:"omitempty"`
	PaymentInstallment *bool    `json:"paymentInstallment" validate:"omitempty"`
	PaymentBarter      *bool    `json:"paymentBarter" validate:"omitempty"`
	PriceNotes         *string  `json:"priceNotes" validate:"omitempty"`

	ArchitectureStyle *string `json:"architectureStyle" validate:"omitempty"`
	ParkingType       *string `json:"parkingType" validate:"omitempty"`
	FacadeMaterial    *string `json:"facadeMaterial" validate:"omitempty"`
	FlooringType      *string `json:"flooringType" validate:"omitempty"`
	CabinetType       *string `json:"cabinetType" validate:"omitempty"`
	GuardName         *string `json:"guardName" validate:"omitempty"`
	GuardPhone        *string `json:"guardPhone" validate:"omitempty"`
	PropertyCondition *string `json:"propertyCondition" validate:"omitempty"`
	UnitPosition      *string `json:"unitPosition" validate:"omitempty"`

	DeedStatuses   []string `json:"deedStatuses" validate:"omitempty"`
	DeliveryStatus *string  `json:"deliveryStatus" validate:"omitempty"`
	Amenities      []string `json:"amenities" validate:"omitempty"`

	OwnerName              *string  `json:"ownerName" validate:"omitempty"`
	OwnerMobile            *string  `json:"ownerMobile" validate:"omitempty"`
	IntroductionMethod     *string  `json:"introductionMethod" validate:"omitempty"`
	HideOwnerPhone         *bool    `json:"hideOwnerPhone" validate:"omitempty"`
	FileOwnership          *string  `json:"fileOwnership" validate:"omitempty"`
	FileScope              *string  `json:"fileScope" validate:"omitempty"`
	PublishNationalNetwork *bool    `json:"publishNationalNetwork" validate:"omitempty"`
	IsConfidential         *bool    `json:"isConfidential" validate:"omitempty"`
	FollowerIDs            []string `json:"followerIds" validate:"omitempty"`
	PrivateNotes           *string  `json:"privateNotes" validate:"omitempty"`
	PublicNotes            *string  `json:"publicNotes" validate:"omitempty"`
	CoverImageIndex        *int     `json:"coverImageIndex" validate:"omitempty"`

	Participation *ParticipationDetails `json:"participation" validate:"omitempty"`
}

type ListPropertiesQuery struct {
	Page            int
	Limit           int
	Search          string
	SortBy          string
	SortOrder       string
	Status          string
	DealType        string
	PropertyType    string
	UsageType       string
	UsageTypes      []string
	SectionUsage    string
	OwnerCustomerID string
	ConsultantID    string
	City            string
	Province        string
	District        string
	Code            string
	MinPrice        *float64
	MaxPrice        *float64
	MinArea         *float64
	MaxArea         *float64
	Rooms           *int
	RoomsMin        bool // when true with Rooms, match rooms >= Rooms (e.g. "4+")
	Parking         *bool
	Elevator        *bool
	Warehouse       *bool

	// IDs restricts the result to these publicIds (export / selected rows).
	IDs []string

	// MaxLimit raises the repository page-size cap (List is 100; export uses 2000).
	MaxLimit int

	// ViewerID / ViewerRole are retained for callers; listing visibility is office-wide.
	ViewerID   string
	ViewerRole string
}

type PropertyResponse struct {
	ID                 string      `json:"id"`
	Code               string      `json:"code"`
	Title              string      `json:"title"`
	Address            string      `json:"address"`
	City               string      `json:"city"`
	District           string      `json:"district"`
	Area               float64     `json:"area"`
	LandArea           float64     `json:"landArea,omitempty"`
	VillaStructureType string      `json:"villaStructureType,omitempty"`
	VillaPosition      string      `json:"villaPosition,omitempty"`
	Price              float64     `json:"price"`
	Mortgage           float64     `json:"mortgage"`
	Rent               float64     `json:"rent"`
	PropertyType       string      `json:"propertyType"`
	Rooms              int         `json:"rooms"`
	MasterRooms        int         `json:"masterRooms"`
	Floor              int         `json:"floor"`
	Parking            bool        `json:"parking"`
	Elevator           bool        `json:"elevator"`
	ElevatorType       string      `json:"elevatorType,omitempty"`
	Warehouse          bool        `json:"warehouse"`
	Images             []string    `json:"images"`
	Coordinates        Coordinates `json:"coordinates"`
	Status             string      `json:"status"`
	OwnerCustomerID    string      `json:"ownerCustomerId"`
	OwnerID            string      `json:"ownerId"`
	ConsultantID       string      `json:"consultantId"`
	Description        string      `json:"description"`
	DealType           string      `json:"dealType"`

	UsageType      string         `json:"usageType,omitempty"`
	UsageTypes     []string       `json:"usageTypes"`
	UsageSections  []UsageSection `json:"usageSections"`
	Province       string         `json:"province,omitempty"`
	Street         string         `json:"street,omitempty"`
	Alley          string         `json:"alley,omitempty"`
	Plaque         string         `json:"plaque,omitempty"`
	UnitNumber     string         `json:"unitNumber,omitempty"`
	BuildingFloors int            `json:"buildingFloors,omitempty"`
	UnitsPerFloor  string         `json:"unitsPerFloor,omitempty"`
	BuildingAge    string         `json:"buildingAge,omitempty"`
	FullAddress    string         `json:"fullAddress,omitempty"`

	PricePerMeter      float64 `json:"pricePerMeter,omitempty"`
	PriceNegotiable    bool    `json:"priceNegotiable"`
	PaymentCash        bool    `json:"paymentCash"`
	PaymentInstallment bool    `json:"paymentInstallment"`
	PaymentBarter      bool    `json:"paymentBarter"`
	PriceNotes         string  `json:"priceNotes,omitempty"`

	ArchitectureStyle string `json:"architectureStyle,omitempty"`
	ParkingType       string `json:"parkingType,omitempty"`
	FacadeMaterial    string `json:"facadeMaterial,omitempty"`
	FlooringType      string `json:"flooringType,omitempty"`
	CabinetType       string `json:"cabinetType,omitempty"`
	GuardName         string `json:"guardName,omitempty"`
	GuardPhone        string `json:"guardPhone,omitempty"`
	PropertyCondition string `json:"propertyCondition,omitempty"`
	UnitPosition      string `json:"unitPosition,omitempty"`

	DeedStatuses   []string `json:"deedStatuses"`
	DeliveryStatus string   `json:"deliveryStatus,omitempty"`
	Amenities      []string `json:"amenities"`

	OwnerName              string `json:"ownerName,omitempty"`
	OwnerMobile            string `json:"ownerMobile,omitempty"`
	IntroductionMethod     string `json:"introductionMethod,omitempty"`
	HideOwnerPhone         bool   `json:"hideOwnerPhone"`
	OwnerPhoneHidden       bool   `json:"ownerPhoneHidden"`
	CanManage              bool   `json:"canManage"`
	CanFullManage          bool   `json:"canFullManage"`
	FileOwnership          string `json:"fileOwnership,omitempty"`
	FileScope              string `json:"fileScope,omitempty"`
	PublishNationalNetwork bool   `json:"publishNationalNetwork"`
	IsConfidential         bool   `json:"isConfidential"`
	// FollowerIDs are agency team collaborator user IDs (unused for CONSULTANT ownership).
	FollowerIDs     []string `json:"followerIds"`
	PrivateNotes    string   `json:"privateNotes,omitempty"`
	PublicNotes     string   `json:"publicNotes,omitempty"`
	CoverImageIndex int      `json:"coverImageIndex"`

	Participation *ParticipationDetails `json:"participation,omitempty"`

	CreatedAt string `json:"createdAt"`
	UpdatedAt string `json:"updatedAt"`

	// SUPER_ADMIN-only ownership transfer audit (omitted for other roles).
	OriginalConsultantID   string `json:"originalConsultantId,omitempty"`
	OriginalConsultantName string `json:"originalConsultantName,omitempty"`
	OwnershipTransferredAt string `json:"ownershipTransferredAt,omitempty"`
	OwnershipTransferredBy string `json:"ownershipTransferredBy,omitempty"`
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

type UploadImagesResponse struct {
	URLs       []string `json:"urls"`
	PropertyID string   `json:"propertyId"`
}

type CheckCodeResponse struct {
	Available  bool   `json:"available"`
	Code       string `json:"code"`
	Suggestion string `json:"suggestion,omitempty"`
}
