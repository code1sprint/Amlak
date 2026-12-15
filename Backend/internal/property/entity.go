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
	StatusDraft     = "DRAFT"
)

var ValidStatuses = []string{
	StatusAvailable,
	StatusReserved,
	StatusSold,
	StatusRented,
	StatusArchived,
	StatusDraft,
}

const (
	TypeApartment             = "APARTMENT"
	TypeHouse                 = "HOUSE"
	TypeVilla                 = "VILLA"
	TypeOffice                = "OFFICE"
	TypeShop                  = "SHOP"
	TypeLand                  = "LAND"
	TypeOldBuilding           = "OLD_BUILDING"
	TypeCommercialResidential = "COMMERCIAL_RESIDENTIAL"
	TypeWholeBuilding         = "WHOLE_BUILDING"
	TypeIndustrial            = "INDUSTRIAL"
)

var ValidPropertyTypes = []string{
	TypeApartment,
	TypeHouse,
	TypeVilla,
	TypeOffice,
	TypeShop,
	TypeLand,
	TypeOldBuilding,
	TypeCommercialResidential,
	TypeWholeBuilding,
	TypeIndustrial,
}

// PropertySupportsRooms reports whether the property type typically has bedrooms / rooms.
// Non-room types (LAND, SHOP, OLD_BUILDING, INDUSTRIAL) should not be hard-rejected by bedroom count.
func PropertySupportsRooms(propertyType string) bool {
	switch propertyType {
	case TypeLand, TypeShop, TypeOldBuilding, TypeIndustrial:
		return false
	default:
		return true
	}
}

type Coordinates struct {
	Lat float64 `json:"lat" bson:"lat"`
	Lng float64 `json:"lng" bson:"lng"`
}

type ParticipationOwner struct {
	Name        string  `json:"name" bson:"name"`
	Phone       string  `json:"phone" bson:"phone"`
	ShareArea   float64 `json:"shareArea" bson:"shareArea"`
	DeedStatus  string  `json:"deedStatus" bson:"deedStatus"`
	QarzAmount  float64 `json:"qarzAmount" bson:"qarzAmount"`
	PaymentTime string  `json:"paymentTime" bson:"paymentTime"`
	Notes       string  `json:"notes" bson:"notes"`
}

type ParticipationDetails struct {
	FileRange            string               `json:"fileRange" bson:"fileRange"`
	Neighborhood         string               `json:"neighborhood" bson:"neighborhood"`
	Street               string               `json:"street" bson:"street"`
	Alley                string               `json:"alley" bson:"alley"`
	Plaque               string               `json:"plaque" bson:"plaque"`
	LandArea             float64              `json:"landArea" bson:"landArea"`
	LandFrontage         float64              `json:"landFrontage" bson:"landFrontage"`
	LandPosition         string               `json:"landPosition" bson:"landPosition"`
	CurrentUsage         string               `json:"currentUsage" bson:"currentUsage"`
	OwnershipModel       string               `json:"ownershipModel" bson:"ownershipModel"`
	Owners               []ParticipationOwner `json:"owners" bson:"owners"`
	PermitStatus         string               `json:"permitStatus" bson:"permitStatus"`
	AllowedFloors        float64              `json:"allowedFloors" bson:"allowedFloors"`
	AllowedDensity       float64              `json:"allowedDensity" bson:"allowedDensity"`
	OccupancyRatio       float64              `json:"occupancyRatio" bson:"occupancyRatio"`
	BuildableUnits       float64              `json:"buildableUnits" bson:"buildableUnits"`
	ApproxUsefulArea     float64              `json:"approxUsefulArea" bson:"approxUsefulArea"`
	OwnersSharePercent   float64              `json:"ownersSharePercent" bson:"ownersSharePercent"`
	BuilderSharePercent  float64              `json:"builderSharePercent" bson:"builderSharePercent"`
	TotalBlaavaz         float64              `json:"totalBlaavaz" bson:"totalBlaavaz"`
	ValuationAddendum    string               `json:"valuationAddendum" bson:"valuationAddendum"`
	BuildProposalTime    string               `json:"buildProposalTime" bson:"buildProposalTime"`
	ExpectedMaterialCost float64              `json:"expectedMaterialCost" bson:"expectedMaterialCost"`
	ProposedContractType string               `json:"proposedContractType" bson:"proposedContractType"`
	ConsultantNotes      string               `json:"consultantNotes" bson:"consultantNotes"`
	Documents            []string             `json:"documents" bson:"documents"`
	GiftSuite            string               `json:"giftSuite" bson:"giftSuite"`
}

// Property is the listing / supply file (full wizard fields).
type Property struct {
	ID                      string
	Code                    string
	Title                   string
	Address                 string
	City                    string
	District                string
	Area                    float64
	LandArea                float64
	VillaStructureType      string
	VillaPosition           string
	LandWidth               float64
	LandDepth               float64
	PassageWidth            float64
	BuildingDensity         float64
	OccupancyRatio          float64
	AllowedFloors           int
	LandPlacement           string
	LandUseType             string
	HasDilapidatedBuilding  bool
	ExistingBuildingArea    float64
	HasMunicipalCorrection  bool
	MunicipalCorrectionArea float64
	Exchangeable            bool
	LandSuitabilities       []string
	ConstructionPermit      string
	HasThreePhasePower      bool
	CommercialGroundFloor   bool
	RequiredParkingCount    int
	IndustrialStructureType string
	CeilingHeight           float64
	PowerAmperage           int
	ShopFrontage            float64
	ShopFloor               string
	ShopPlacement           string
	ShopTenure              string
	ShopOccupancy           string
	Price                   float64
	Mortgage                float64
	Rent                    float64
	// Rent Phase 1 metadata (cleared when dealType is not RENT on a supported type).
	RentContractType string
	VacancyStatus    string
	LeaseDuration    string
	Furnishing       string
	// Rent Phase 2 (cleared when leaving RENT).
	// RentConvertible: قابلیت تبدیل رهن و اجاره.
	// ConversionRate: تومان اجاره به‌ازای هر ConversionDepositUnit (۱۰۰ میلیون) رهن; required when RentConvertible.
	RentConvertible bool
	ConversionRate  float64
	MonthlyCharge   float64 // شارژ ماهانه ساختمان (optional ≥ 0)
	RentPaymentDue  string  // MONTH_START|MONTH_MID|MONTH_END when monthly rent > 0
	PetsAllowed     string  // ALLOWED|NOT_ALLOWED (residential optional)
	UtilitiesPayer  string  // TENANT|LANDLORD|SHARED (optional)
	// Rent Phase 3: SHOP/OFFICE — PROPERTY|GOODWILL|PROPERTY_AND_GOODWILL (cleared otherwise).
	CommercialRentSubject string
	PropertyType          string
	Rooms                 int
	MasterRooms           int
	Floor                 int
	Parking               bool
	Elevator              bool
	ElevatorType          string
	Warehouse             bool
	Images                []string
	Coordinates           Coordinates
	Status                string
	OwnerCustomerID       string
	ConsultantID          string
	ConsultantName        string
	Description           string
	DealType              string
	// ListingMode is READY (default) or PRE_SALE. Synced from DealType on save
	// (supported type + PRE_SALE deal → PRE_SALE; otherwise READY). Kept for badges/filters.
	ListingMode string

	UsageType      string
	UsageTypes     []string
	UsageSections  []UsageSection
	Province       string
	Street         string
	Alley          string
	Plaque         string
	UnitNumber     string
	BuildingFloors int
	UnitsPerFloor  string
	BuildingAge    string
	FullAddress    string

	// Pre-sale block (cleared when not a PRE_SALE listing for a supported type).
	ProjectName            string
	DeveloperName          string
	ProjectPhase           string
	UnitUnassigned         bool
	ExpectedDeliveryJalali string // Jalali year string, e.g. "1406" (same shape as buildingAge)
	ExpectedDeliverySeason string // optional SPRING|SUMMER|FALL|WINTER
	ConstructionProgress   string // stage enum FOUNDATION|STRUCTURE|ROUGH|FINISHING|FINAL
	ProgressPercent        int    // optional 0–100
	DownPayment            float64
	InstallmentCount       int
	InstallmentAmount      float64
	DeliveryPayment        float64
	PreSaleContractStatus  string
	HasBuildingPermit      bool

	PricePerMeter      float64
	PriceNegotiable    bool
	PaymentCash        bool
	PaymentInstallment bool
	PaymentBarter      bool
	PriceNotes         string

	ArchitectureStyle string
	ParkingType       string
	FacadeMaterial    string
	FlooringType      string
	CabinetType       string
	GuardName         string
	GuardPhone        string
	PropertyCondition string
	UnitPosition      string
	Orientation       string

	DeedStatuses   []string
	DeliveryStatus string
	Amenities      []string

	OwnerName              string
	OwnerMobile            string
	IntroductionMethod     string
	HideOwnerPhone         bool
	FileOwnership          string
	FileScope              string
	PublishNationalNetwork bool
	PublishToSite          bool
	SoldAt                 *time.Time
	IsConfidential         bool
	FollowerIDs            []string
	PrivateNotes           string
	PublicNotes            string
	CoverImageIndex        int

	Participation *ParticipationDetails

	// Embedding is a precomputed vector for M3 match bonus (never privateNotes).
	Embedding      []float64
	EmbeddingModel string
	EmbeddedAt     *time.Time

	CreatedAt time.Time
	UpdatedAt time.Time

	DeletedAt      *time.Time
	DeletedBy      string
	DeletedByName  string
	DeletedByRole  string
	UserPurgedAt   *time.Time
	StatusAtDelete string

	OriginalConsultantID   string
	OriginalConsultantName string
	OwnershipTransferredAt *time.Time
	OwnershipTransferredBy string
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
