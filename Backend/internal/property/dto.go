package property

import "time"

type CreatePropertyRequest struct {
	// ID is an optional pre-allocated publicId (from image upload). Not Mongo ObjectID.
	ID                      string      `json:"id" validate:"omitempty"`
	Code                    string      `json:"code" validate:"omitempty"`
	Title                   string      `json:"title" validate:"required,min=2"`
	Address                 string      `json:"address" validate:"omitempty"`
	City                    string      `json:"city" validate:"omitempty"`
	District                string      `json:"district" validate:"omitempty"`
	Area                    float64     `json:"area" validate:"omitempty"`
	LandArea                float64     `json:"landArea" validate:"omitempty"`
	VillaStructureType      string      `json:"villaStructureType" validate:"omitempty"`
	VillaPosition           string      `json:"villaPosition" validate:"omitempty"`
	LandWidth               float64     `json:"landWidth" validate:"omitempty"`
	LandDepth               float64     `json:"landDepth" validate:"omitempty"`
	PassageWidth            float64     `json:"passageWidth" validate:"omitempty"`
	BuildingDensity         float64     `json:"buildingDensity" validate:"omitempty"`
	OccupancyRatio          float64     `json:"occupancyRatio" validate:"omitempty"`
	AllowedFloors           int         `json:"allowedFloors" validate:"omitempty"`
	LandPlacement           string      `json:"landPlacement" validate:"omitempty"`
	LandUseType             string      `json:"landUseType" validate:"omitempty"`
	HasDilapidatedBuilding  bool        `json:"hasDilapidatedBuilding"`
	ExistingBuildingArea    float64     `json:"existingBuildingArea" validate:"omitempty"`
	HasMunicipalCorrection  bool        `json:"hasMunicipalCorrection"`
	MunicipalCorrectionArea float64     `json:"municipalCorrectionArea" validate:"omitempty"`
	Exchangeable            bool        `json:"exchangeable"`
	LandSuitabilities       []string    `json:"landSuitabilities" validate:"omitempty"`
	ConstructionPermit      string      `json:"constructionPermit" validate:"omitempty"`
	HasThreePhasePower      bool        `json:"hasThreePhasePower"`
	CommercialGroundFloor   bool        `json:"commercialGroundFloor"`
	RequiredParkingCount    int         `json:"requiredParkingCount" validate:"omitempty"`
	IndustrialStructureType string      `json:"industrialStructureType" validate:"omitempty"`
	CeilingHeight           float64     `json:"ceilingHeight" validate:"omitempty"`
	PowerAmperage           int         `json:"powerAmperage" validate:"omitempty"`
	ShopFrontage            float64     `json:"shopFrontage" validate:"omitempty"`
	ShopFloor               string      `json:"shopFloor" validate:"omitempty"`
	ShopPlacement           string      `json:"shopPlacement" validate:"omitempty"`
	ShopTenure              string      `json:"shopTenure" validate:"omitempty"`
	ShopOccupancy           string      `json:"shopOccupancy" validate:"omitempty"`
	Price                   float64     `json:"price" validate:"omitempty"`
	Mortgage                float64     `json:"mortgage" validate:"omitempty"`
	Rent                    float64     `json:"rent" validate:"omitempty"`
	RentContractType        string      `json:"rentContractType" validate:"omitzero,oneof=MORTGAGE_ONLY MORTGAGE_AND_RENT RENT_ONLY"`
	VacancyStatus           string      `json:"vacancyStatus" validate:"omitzero,oneof=VACANT TENANTED"`
	LeaseDuration           string      `json:"leaseDuration" validate:"omitzero,oneof=SIX_MONTHS ONE_YEAR TWO_YEARS NEGOTIABLE"`
	Furnishing              string      `json:"furnishing" validate:"omitzero,oneof=EMPTY SEMI FULL"`
	RentConvertible         bool        `json:"rentConvertible"`
	ConversionRate          float64     `json:"conversionRate" validate:"omitempty"`
	MonthlyCharge           float64     `json:"monthlyCharge" validate:"omitempty"`
	RentPaymentDue          string      `json:"rentPaymentDue" validate:"omitzero,oneof=MONTH_START MONTH_MID MONTH_END"`
	PetsAllowed             string      `json:"petsAllowed" validate:"omitzero,oneof=ALLOWED NOT_ALLOWED"`
	UtilitiesPayer          string      `json:"utilitiesPayer" validate:"omitzero,oneof=TENANT LANDLORD SHARED"`
	CommercialRentSubject   string      `json:"commercialRentSubject" validate:"omitzero,oneof=PROPERTY GOODWILL PROPERTY_AND_GOODWILL"`
	PropertyType            string      `json:"propertyType" validate:"required,oneof=APARTMENT HOUSE VILLA OFFICE SHOP LAND OLD_BUILDING COMMERCIAL_RESIDENTIAL WHOLE_BUILDING INDUSTRIAL"`
	Rooms                   int         `json:"rooms" validate:"omitempty"`
	MasterRooms             int         `json:"masterRooms" validate:"omitempty"`
	Floor                   int         `json:"floor" validate:"omitempty"`
	Parking                 bool        `json:"parking"`
	Elevator                bool        `json:"elevator"`
	ElevatorType            string      `json:"elevatorType" validate:"omitempty"`
	Warehouse               bool        `json:"warehouse"`
	Images                  []string    `json:"images" validate:"omitempty"`
	Coordinates             Coordinates `json:"coordinates"`
	Status                  string      `json:"status" validate:"omitzero,oneof=AVAILABLE RESERVED SOLD RENTED ARCHIVED DRAFT"`
	OwnerCustomerID         string      `json:"ownerCustomerId" validate:"omitempty"`
	OwnerID                 string      `json:"ownerId" validate:"omitempty"` // frontend alias
	ConsultantID            string      `json:"consultantId" validate:"omitempty"`
	Description             string      `json:"description" validate:"omitempty"`
	DealType                string      `json:"dealType" validate:"required,oneof=SALE PRE_SALE RENT PARTICIPATION"`
	ListingMode             string      `json:"listingMode" validate:"omitzero,oneof=READY PRE_SALE"`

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

	ProjectName            string  `json:"projectName" validate:"omitempty"`
	DeveloperName          string  `json:"developerName" validate:"omitempty"`
	ProjectPhase           string  `json:"projectPhase" validate:"omitempty"`
	UnitUnassigned         bool    `json:"unitUnassigned"`
	ExpectedDeliveryJalali string  `json:"expectedDeliveryJalali" validate:"omitempty"`
	ExpectedDeliverySeason string  `json:"expectedDeliverySeason" validate:"omitzero,oneof=SPRING SUMMER FALL WINTER"`
	ConstructionProgress   string  `json:"constructionProgress" validate:"omitzero,oneof=FOUNDATION STRUCTURE ROUGH FINISHING FINAL"`
	ProgressPercent        int     `json:"progressPercent" validate:"omitempty"`
	DownPayment            float64 `json:"downPayment" validate:"omitempty"`
	InstallmentCount       int     `json:"installmentCount" validate:"omitempty"`
	InstallmentAmount      float64 `json:"installmentAmount" validate:"omitempty"`
	DeliveryPayment        float64 `json:"deliveryPayment" validate:"omitempty"`
	PreSaleContractStatus  string  `json:"preSaleContractStatus" validate:"omitzero,oneof=NOTARIZED PROMISSORY IN_PROGRESS"`
	HasBuildingPermit      bool    `json:"hasBuildingPermit"`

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
	Orientation       string `json:"orientation" validate:"omitempty"`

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
	PublishToSite          *bool    `json:"publishToSite" validate:"omitempty"`
	ConsultantName         string   `json:"consultantName" validate:"omitempty"`
	IsConfidential         bool     `json:"isConfidential"`
	FollowerIDs            []string `json:"followerIds" validate:"omitempty"`
	PrivateNotes           string   `json:"privateNotes" validate:"omitempty"`
	PublicNotes            string   `json:"publicNotes" validate:"omitempty"`
	CoverImageIndex        int      `json:"coverImageIndex" validate:"omitempty"`

	Participation *ParticipationDetails `json:"participation" validate:"omitempty"`
}

type UpdatePropertyRequest struct {
	Code                    *string      `json:"code" validate:"omitempty"`
	Title                   *string      `json:"title" validate:"omitempty,min=2"`
	Address                 *string      `json:"address" validate:"omitempty"`
	City                    *string      `json:"city" validate:"omitempty"`
	District                *string      `json:"district" validate:"omitempty"`
	Area                    *float64     `json:"area" validate:"omitempty"`
	LandArea                *float64     `json:"landArea" validate:"omitempty"`
	VillaStructureType      *string      `json:"villaStructureType" validate:"omitempty"`
	VillaPosition           *string      `json:"villaPosition" validate:"omitempty"`
	LandWidth               *float64     `json:"landWidth" validate:"omitempty"`
	LandDepth               *float64     `json:"landDepth" validate:"omitempty"`
	PassageWidth            *float64     `json:"passageWidth" validate:"omitempty"`
	BuildingDensity         *float64     `json:"buildingDensity" validate:"omitempty"`
	OccupancyRatio          *float64     `json:"occupancyRatio" validate:"omitempty"`
	AllowedFloors           *int         `json:"allowedFloors" validate:"omitempty"`
	LandPlacement           *string      `json:"landPlacement" validate:"omitempty"`
	LandUseType             *string      `json:"landUseType" validate:"omitempty"`
	HasDilapidatedBuilding  *bool        `json:"hasDilapidatedBuilding" validate:"omitempty"`
	ExistingBuildingArea    *float64     `json:"existingBuildingArea" validate:"omitempty"`
	HasMunicipalCorrection  *bool        `json:"hasMunicipalCorrection" validate:"omitempty"`
	MunicipalCorrectionArea *float64     `json:"municipalCorrectionArea" validate:"omitempty"`
	Exchangeable            *bool        `json:"exchangeable" validate:"omitempty"`
	LandSuitabilities       []string     `json:"landSuitabilities" validate:"omitempty"`
	ConstructionPermit      *string      `json:"constructionPermit" validate:"omitempty"`
	HasThreePhasePower      *bool        `json:"hasThreePhasePower" validate:"omitempty"`
	CommercialGroundFloor   *bool        `json:"commercialGroundFloor" validate:"omitempty"`
	RequiredParkingCount    *int         `json:"requiredParkingCount" validate:"omitempty"`
	IndustrialStructureType *string      `json:"industrialStructureType" validate:"omitempty"`
	CeilingHeight           *float64     `json:"ceilingHeight" validate:"omitempty"`
	PowerAmperage           *int         `json:"powerAmperage" validate:"omitempty"`
	ShopFrontage            *float64     `json:"shopFrontage" validate:"omitempty"`
	ShopFloor               *string      `json:"shopFloor" validate:"omitempty"`
	ShopPlacement           *string      `json:"shopPlacement" validate:"omitempty"`
	ShopTenure              *string      `json:"shopTenure" validate:"omitempty"`
	ShopOccupancy           *string      `json:"shopOccupancy" validate:"omitempty"`
	Price                   *float64     `json:"price" validate:"omitempty"`
	Mortgage                *float64     `json:"mortgage" validate:"omitempty"`
	Rent                    *float64     `json:"rent" validate:"omitempty"`
	RentContractType        *string      `json:"rentContractType" validate:"omitzero,oneof=MORTGAGE_ONLY MORTGAGE_AND_RENT RENT_ONLY"`
	VacancyStatus           *string      `json:"vacancyStatus" validate:"omitzero,oneof=VACANT TENANTED"`
	LeaseDuration           *string      `json:"leaseDuration" validate:"omitzero,oneof=SIX_MONTHS ONE_YEAR TWO_YEARS NEGOTIABLE"`
	Furnishing              *string      `json:"furnishing" validate:"omitzero,oneof=EMPTY SEMI FULL"`
	RentConvertible         *bool        `json:"rentConvertible" validate:"omitempty"`
	ConversionRate          *float64     `json:"conversionRate" validate:"omitempty"`
	MonthlyCharge           *float64     `json:"monthlyCharge" validate:"omitempty"`
	RentPaymentDue          *string      `json:"rentPaymentDue" validate:"omitzero,oneof=MONTH_START MONTH_MID MONTH_END"`
	PetsAllowed             *string      `json:"petsAllowed" validate:"omitzero,oneof=ALLOWED NOT_ALLOWED"`
	UtilitiesPayer          *string      `json:"utilitiesPayer" validate:"omitzero,oneof=TENANT LANDLORD SHARED"`
	CommercialRentSubject   *string      `json:"commercialRentSubject" validate:"omitzero,oneof=PROPERTY GOODWILL PROPERTY_AND_GOODWILL"`
	PropertyType            *string      `json:"propertyType" validate:"omitzero,oneof=APARTMENT HOUSE VILLA OFFICE SHOP LAND OLD_BUILDING COMMERCIAL_RESIDENTIAL WHOLE_BUILDING INDUSTRIAL"`
	Rooms                   *int         `json:"rooms" validate:"omitempty"`
	MasterRooms             *int         `json:"masterRooms" validate:"omitempty"`
	Floor                   *int         `json:"floor" validate:"omitempty"`
	Parking                 *bool        `json:"parking" validate:"omitempty"`
	Elevator                *bool        `json:"elevator" validate:"omitempty"`
	ElevatorType            *string      `json:"elevatorType" validate:"omitempty"`
	Warehouse               *bool        `json:"warehouse" validate:"omitempty"`
	Images                  []string     `json:"images" validate:"omitempty"`
	Coordinates             *Coordinates `json:"coordinates" validate:"omitempty"`
	Status                  *string      `json:"status" validate:"omitzero,oneof=AVAILABLE RESERVED SOLD RENTED ARCHIVED DRAFT"`
	OwnerCustomerID         *string      `json:"ownerCustomerId" validate:"omitempty"`
	OwnerID                 *string      `json:"ownerId" validate:"omitempty"`
	ConsultantID            *string      `json:"consultantId" validate:"omitempty"`
	Description             *string      `json:"description" validate:"omitempty"`
	DealType                *string      `json:"dealType" validate:"omitzero,oneof=SALE PRE_SALE RENT PARTICIPATION"`
	ListingMode             *string      `json:"listingMode" validate:"omitzero,oneof=READY PRE_SALE"`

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

	ProjectName            *string  `json:"projectName" validate:"omitempty"`
	DeveloperName          *string  `json:"developerName" validate:"omitempty"`
	ProjectPhase           *string  `json:"projectPhase" validate:"omitempty"`
	UnitUnassigned         *bool    `json:"unitUnassigned" validate:"omitempty"`
	ExpectedDeliveryJalali *string  `json:"expectedDeliveryJalali" validate:"omitempty"`
	ExpectedDeliverySeason *string  `json:"expectedDeliverySeason" validate:"omitzero,oneof=SPRING SUMMER FALL WINTER"`
	ConstructionProgress   *string  `json:"constructionProgress" validate:"omitzero,oneof=FOUNDATION STRUCTURE ROUGH FINISHING FINAL"`
	ProgressPercent        *int     `json:"progressPercent" validate:"omitempty"`
	DownPayment            *float64 `json:"downPayment" validate:"omitempty"`
	InstallmentCount       *int     `json:"installmentCount" validate:"omitempty"`
	InstallmentAmount      *float64 `json:"installmentAmount" validate:"omitempty"`
	DeliveryPayment        *float64 `json:"deliveryPayment" validate:"omitempty"`
	PreSaleContractStatus  *string  `json:"preSaleContractStatus" validate:"omitzero,oneof=NOTARIZED PROMISSORY IN_PROGRESS"`
	HasBuildingPermit      *bool    `json:"hasBuildingPermit" validate:"omitempty"`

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
	Orientation       *string `json:"orientation" validate:"omitempty"`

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
	PublishToSite          *bool    `json:"publishToSite" validate:"omitempty"`
	SoldAt                 *time.Time `json:"soldAt" validate:"omitempty"`
	ConsultantName         *string  `json:"consultantName" validate:"omitempty"`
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
	MinMortgage     *float64
	MaxMortgage     *float64
	MinRent         *float64
	MaxRent         *float64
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

// MatchCandidatesQuery is a hard-filter scan for Lead↔Property matching (M0).
type MatchCandidatesQuery struct {
	DealTypes      []string
	PropertyTypes  []string
	Statuses       []string
	PreferredAreas []string // OR match on district or city (case-insensitive)
	MinPrice       *float64
	MaxPrice       *float64
	MaxMortgage    *float64
	MaxRent        *float64
	MinArea        *float64
	MaxArea        *float64
	RoomsMin       *int
	Limit          int // scan cap (default 200)
}

type PropertyResponse struct {
	ID                      string      `json:"id"`
	Code                    string      `json:"code"`
	Title                   string      `json:"title"`
	Address                 string      `json:"address"`
	City                    string      `json:"city"`
	District                string      `json:"district"`
	Area                    float64     `json:"area"`
	LandArea                float64     `json:"landArea,omitempty"`
	VillaStructureType      string      `json:"villaStructureType,omitempty"`
	VillaPosition           string      `json:"villaPosition,omitempty"`
	LandWidth               float64     `json:"landWidth,omitempty"`
	LandDepth               float64     `json:"landDepth,omitempty"`
	PassageWidth            float64     `json:"passageWidth,omitempty"`
	BuildingDensity         float64     `json:"buildingDensity,omitempty"`
	OccupancyRatio          float64     `json:"occupancyRatio,omitempty"`
	AllowedFloors           int         `json:"allowedFloors,omitempty"`
	LandPlacement           string      `json:"landPlacement,omitempty"`
	LandUseType             string      `json:"landUseType,omitempty"`
	HasDilapidatedBuilding  bool        `json:"hasDilapidatedBuilding,omitempty"`
	ExistingBuildingArea    float64     `json:"existingBuildingArea,omitempty"`
	HasMunicipalCorrection  bool        `json:"hasMunicipalCorrection,omitempty"`
	MunicipalCorrectionArea float64     `json:"municipalCorrectionArea,omitempty"`
	Exchangeable            bool        `json:"exchangeable,omitempty"`
	LandSuitabilities       []string    `json:"landSuitabilities,omitempty"`
	ConstructionPermit      string      `json:"constructionPermit,omitempty"`
	HasThreePhasePower      bool        `json:"hasThreePhasePower,omitempty"`
	CommercialGroundFloor   bool        `json:"commercialGroundFloor,omitempty"`
	RequiredParkingCount    int         `json:"requiredParkingCount,omitempty"`
	IndustrialStructureType string      `json:"industrialStructureType,omitempty"`
	CeilingHeight           float64     `json:"ceilingHeight,omitempty"`
	PowerAmperage           int         `json:"powerAmperage,omitempty"`
	ShopFrontage            float64     `json:"shopFrontage,omitempty"`
	ShopFloor               string      `json:"shopFloor,omitempty"`
	ShopPlacement           string      `json:"shopPlacement,omitempty"`
	ShopTenure              string      `json:"shopTenure,omitempty"`
	ShopOccupancy           string      `json:"shopOccupancy,omitempty"`
	Price                   float64     `json:"price"`
	Mortgage                float64     `json:"mortgage"`
	Rent                    float64     `json:"rent"`
	RentContractType        string      `json:"rentContractType,omitempty"`
	VacancyStatus           string      `json:"vacancyStatus,omitempty"`
	LeaseDuration           string      `json:"leaseDuration,omitempty"`
	Furnishing              string      `json:"furnishing,omitempty"`
	RentConvertible         bool        `json:"rentConvertible,omitempty"`
	ConversionRate          float64     `json:"conversionRate,omitempty"`
	MonthlyCharge           float64     `json:"monthlyCharge,omitempty"`
	RentPaymentDue          string      `json:"rentPaymentDue,omitempty"`
	PetsAllowed             string      `json:"petsAllowed,omitempty"`
	UtilitiesPayer          string      `json:"utilitiesPayer,omitempty"`
	CommercialRentSubject   string      `json:"commercialRentSubject,omitempty"`
	PropertyType            string      `json:"propertyType"`
	Rooms                   int         `json:"rooms"`
	MasterRooms             int         `json:"masterRooms"`
	Floor                   int         `json:"floor"`
	Parking                 bool        `json:"parking"`
	Elevator                bool        `json:"elevator"`
	ElevatorType            string      `json:"elevatorType,omitempty"`
	Warehouse               bool        `json:"warehouse"`
	Images                  []string    `json:"images"`
	Coordinates             Coordinates `json:"coordinates"`
	Status                  string      `json:"status"`
	OwnerCustomerID         string      `json:"ownerCustomerId"`
	OwnerID                 string      `json:"ownerId"`
	ConsultantID            string      `json:"consultantId"`
	ConsultantName          string      `json:"consultantName,omitempty"`
	Description             string      `json:"description"`
	DealType                string      `json:"dealType"`
	ListingMode             string      `json:"listingMode,omitempty"`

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

	ProjectName            string  `json:"projectName,omitempty"`
	DeveloperName          string  `json:"developerName,omitempty"`
	ProjectPhase           string  `json:"projectPhase,omitempty"`
	UnitUnassigned         bool    `json:"unitUnassigned,omitempty"`
	ExpectedDeliveryJalali string  `json:"expectedDeliveryJalali,omitempty"`
	ExpectedDeliverySeason string  `json:"expectedDeliverySeason,omitempty"`
	ConstructionProgress   string  `json:"constructionProgress,omitempty"`
	ProgressPercent        int     `json:"progressPercent,omitempty"`
	DownPayment            float64 `json:"downPayment,omitempty"`
	InstallmentCount       int     `json:"installmentCount,omitempty"`
	InstallmentAmount      float64 `json:"installmentAmount,omitempty"`
	DeliveryPayment        float64 `json:"deliveryPayment,omitempty"`
	PreSaleContractStatus  string  `json:"preSaleContractStatus,omitempty"`
	HasBuildingPermit      bool    `json:"hasBuildingPermit,omitempty"`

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
	Orientation       string `json:"orientation,omitempty"`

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
	PublishToSite          bool   `json:"publishToSite"`
	SoldAt                 *time.Time `json:"soldAt,omitempty"`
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
