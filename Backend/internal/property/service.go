package property

import (
	"context"
	"errors"
	"fmt"
	"io"
	"strconv"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/activitylog"
	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/imageproc"
	"github.com/soheil/amlak/backend/pkg/phone"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"github.com/soheil/amlak/backend/pkg/storage"
)

type CustomerChecker interface {
	GetByID(ctx context.Context, id string) (*customer.CustomerResponse, error)
	// GetOwnerContact returns unredacted name/mobile/assignee for internal property writes.
	// Mobile is for proof comparison only and must not be written back to the client.
	GetOwnerContact(ctx context.Context, id string) (name, mobile, assignedConsultantID string, err error)
}

type UserLookup interface {
	FindEntityByID(ctx context.Context, id string) (*user.User, error)
}

type LandingSynchronizer interface {
	SyncPropertyPublish(ctx context.Context, propertyID string, published bool) error
}

type Service interface {
	Create(ctx context.Context, req CreatePropertyRequest) (*PropertyResponse, error)
	GetByID(ctx context.Context, id string) (*PropertyResponse, error)
	Update(ctx context.Context, id string, req UpdatePropertyRequest) (*PropertyResponse, error)
	TogglePublishToSite(ctx context.Context, id string, publish bool) (*PropertyResponse, error)
	// SetStatusInternal updates status without ownership/privacy checks (Deal side-effects).
	SetStatusInternal(ctx context.Context, id, status string) error
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, q ListPropertiesQuery) (*PaginatedPropertiesResponse, error)
	ExportCSV(ctx context.Context, q ListPropertiesQuery, includeOwnerPhone bool) ([]byte, error)
	DownloadImagesZip(ctx context.Context, id string) (data []byte, filename string, err error)
	DownloadImagesZipMany(ctx context.Context, ids []string) (data []byte, filename string, err error)
	CheckCode(ctx context.Context, code, excludeID string) (*CheckCodeResponse, error)
	UploadImages(ctx context.Context, propertyID string, files []UploadedFile) (*UploadImagesResponse, error)
	EnsureIndexes(ctx context.Context) error
	ConsultantIDsForOwner(ctx context.Context, ownerCustomerID string) ([]string, error)
	SetUserLookup(lookup UserLookup)
	SetLandingSynchronizer(sync LandingSynchronizer)
	SetActivityRecorder(r ActivityRecorder)
	SetEmbedder(e Embedder)
	SetVIPFeatureChecker(fn func() bool)
	BackfillEmbeddings(ctx context.Context, req BackfillEmbeddingsRequest) (*BackfillEmbeddingsResponse, error)
	Repo() Repository
}

type UploadedFile struct {
	ContentType string
	Reader      io.Reader
}

type service struct {
	repo        Repository
	customers   CustomerChecker
	store       storage.Store
	users       UserLookup
	landingSync LandingSynchronizer
	alog        ActivityRecorder
	embedder    Embedder
	vipChecker  func() bool
}

func NewService(repo Repository, customers CustomerChecker, store storage.Store) Service {
	return &service{repo: repo, customers: customers, store: store}
}

func (s *service) SetLandingSynchronizer(sync LandingSynchronizer) {
	s.landingSync = sync
}

func (s *service) SetUserLookup(lookup UserLookup) {
	s.users = lookup
}

func (s *service) Repo() Repository {
	return s.repo
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	// Assign publicIds before creating the unique index (legacy docs).
	if _, err := s.repo.BackfillPublicIDs(ctx); err != nil {
		return err
	}
	if _, err := s.repo.BackfillUsageTypes(ctx); err != nil {
		return err
	}
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) ConsultantIDsForOwner(ctx context.Context, ownerCustomerID string) ([]string, error) {
	return s.repo.DistinctConsultantIDsByOwner(ctx, ownerCustomerID)
}

func (s *service) resolveOwnerID(ctx context.Context, req CreatePropertyRequest) (string, error) {
	ownerID := strings.TrimSpace(req.OwnerCustomerID)
	if ownerID == "" {
		ownerID = strings.TrimSpace(req.OwnerID)
	}
	if ownerID == "" {
		return "", nil
	}
	if _, _, _, err := s.customers.GetOwnerContact(ctx, ownerID); err != nil {
		if err == errormap.ErrNotFound {
			return "", errormap.New(400, "owner customer not found", errormap.ErrValidation)
		}
		return "", err
	}
	return ownerID, nil
}

// verifyOwnerMobileProof requires the entered mobile to match the stored owner
// mobile after normalization. Does not include the real number in the error.
func verifyOwnerMobileProof(entered, stored string) error {
	entered = strings.TrimSpace(entered)
	if entered == "" {
		return errormap.New(400, "ownerMobile is required", errormap.ErrValidation)
	}
	enteredNorm, err := normalizeOptionalMobile(entered)
	if err != nil {
		return err
	}
	storedNorm := phone.NormalizeIranMobile(strings.TrimSpace(stored))
	if storedNorm == "" || enteredNorm != storedNorm {
		return errormap.New(400, "owner mobile does not match", errormap.ErrValidation)
	}
	return nil
}

// applyLinkedOwnerContact fills or verifies owner fields when linking a customer.
// When canView is true, empty name/mobile are backfilled from the customer record.
// When canView is false (contact-restricted), name may still be filled (already
// visible in the directory) but mobile must be supplied by the client and must
// match the stored number (proof of knowledge).
func applyLinkedOwnerContact(canView bool, storedName, storedMobile string, req *CreatePropertyRequest) error {
	if strings.TrimSpace(req.OwnerName) == "" {
		req.OwnerName = storedName
	}
	if canView {
		if strings.TrimSpace(req.OwnerMobile) == "" {
			req.OwnerMobile = storedMobile
		}
		return nil
	}
	if err := verifyOwnerMobileProof(req.OwnerMobile, storedMobile); err != nil {
		return err
	}
	norm, err := normalizeOptionalMobile(req.OwnerMobile)
	if err != nil {
		return err
	}
	req.OwnerMobile = norm
	return nil
}

// fillOwnerFromCustomer applies owner contact fill / proof-of-knowledge rules
// for create when the request links an existing customer as owner.
func (s *service) fillOwnerFromCustomer(ctx context.Context, ownerID string, req *CreatePropertyRequest) error {
	if ownerID == "" {
		return nil
	}
	name, mobile, assignee, err := s.customers.GetOwnerContact(ctx, ownerID)
	if err != nil {
		return err
	}
	consultantIDs, err := s.ConsultantIDsForOwner(ctx, ownerID)
	if err != nil {
		return err
	}
	canView := customer.CanViewOwnerContact(requestctx.UserID(ctx), requestctx.UserRole(ctx), assignee, consultantIDs)
	return applyLinkedOwnerContact(canView, name, mobile, req)
}

// requireOwnerLinkProof enforces proof-of-knowledge when linking a restricted customer on update.
func (s *service) requireOwnerLinkProof(ctx context.Context, ownerID, candidateMobile string) error {
	_, storedMobile, assignee, err := s.customers.GetOwnerContact(ctx, ownerID)
	if err != nil {
		return err
	}
	consultantIDs, err := s.ConsultantIDsForOwner(ctx, ownerID)
	if err != nil {
		return err
	}
	if customer.CanViewOwnerContact(requestctx.UserID(ctx), requestctx.UserRole(ctx), assignee, consultantIDs) {
		return nil
	}
	return verifyOwnerMobileProof(candidateMobile, storedMobile)
}

func normalizeOptionalMobile(raw string) (string, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return "", nil
	}
	if !phone.IsValidIranMobile(raw) {
		return "", errormap.New(400, "invalid mobile number", errormap.ErrValidation)
	}
	return phone.NormalizeIranMobile(raw), nil
}

func requireTrimmed(value, field string) error {
	if strings.TrimSpace(value) == "" {
		return errormap.New(400, field+" is required", errormap.ErrValidation)
	}
	return nil
}

func requirePositive(value float64, field string) error {
	if value <= 0 {
		return errormap.New(400, field+" is required", errormap.ErrValidation)
	}
	return nil
}

func normalizeMasterRooms(rooms, masterRooms int) int {
	if rooms <= 0 || masterRooms <= 0 {
		return 0
	}
	if masterRooms > rooms {
		return rooms
	}
	return masterRooms
}

func validateMasterRooms(rooms, masterRooms int) error {
	if masterRooms < 0 {
		return errormap.New(400, "masterRooms cannot be negative", errormap.ErrValidation)
	}
	if rooms <= 0 {
		if masterRooms > 0 {
			return errormap.New(400, "masterRooms must be 0 when rooms is 0", errormap.ErrValidation)
		}
		return nil
	}
	if masterRooms > rooms {
		return errormap.New(400, "masterRooms cannot exceed rooms", errormap.ErrValidation)
	}
	return nil
}

// approximateJalaliYear converts a Gregorian date to Solar Hijri year.
// Accurate enough for bounding building-age validation (±1 day around Nowruz).
func approximateJalaliYear(t time.Time) int {
	y, m, d := t.Date()
	if m > time.March || (m == time.March && d >= 21) {
		return y - 621
	}
	return y - 622
}

const buildingYearSpan = 20

func validateBuildingAgeYear(raw string) error {
	raw = strings.TrimSpace(raw)
	year, err := strconv.Atoi(raw)
	if err != nil || len(raw) != 4 {
		return errormap.New(400, "buildingAge must be a Jalali year (e.g. 1404)", errormap.ErrValidation)
	}
	current := approximateJalaliYear(time.Now().UTC())
	if year < current-buildingYearSpan || year > current {
		return errormap.New(400, "buildingAge must be within the last 20 Jalali years", errormap.ErrValidation)
	}
	return nil
}

func (s *service) validateCreateRequired(req CreatePropertyRequest) error {
	if err := requireTrimmed(req.Title, "title"); err != nil {
		return err
	}
	if err := requireTrimmed(req.DealType, "dealType"); err != nil {
		return err
	}

	if req.DealType == DealParticipation {
		if err := requireTrimmed(req.City, "city"); err != nil {
			return err
		}
		if err := requireTrimmed(req.District, "district"); err != nil {
			return err
		}
		if req.Participation == nil {
			return errormap.New(400, "participation details are required", errormap.ErrValidation)
		}
		p := req.Participation
		if err := requirePositive(p.LandArea, "participation.landArea"); err != nil {
			return err
		}
		if err := requirePositive(p.LandFrontage, "participation.landFrontage"); err != nil {
			return err
		}
		if err := requireTrimmed(p.LandPosition, "participation.landPosition"); err != nil {
			return err
		}
		if err := requireTrimmed(p.PermitStatus, "participation.permitStatus"); err != nil {
			return err
		}
		if p.OwnersSharePercent < 0 || p.OwnersSharePercent > 100 {
			return errormap.New(400, "participation.ownersSharePercent must be between 0 and 100", errormap.ErrValidation)
		}
		if p.BuilderSharePercent < 0 || p.BuilderSharePercent > 100 {
			return errormap.New(400, "participation.builderSharePercent must be between 0 and 100", errormap.ErrValidation)
		}
		if len(p.Owners) == 0 {
			return errormap.New(400, "at least one participation owner is required", errormap.ErrValidation)
		}
		firstOwner := p.Owners[0]
		if err := requireTrimmed(firstOwner.Name, "participation owner name"); err != nil {
			return err
		}
		if err := requireTrimmed(firstOwner.Phone, "participation owner phone"); err != nil {
			return err
		}
		if !phone.IsValidIranMobile(firstOwner.Phone) {
			return errormap.New(400, "invalid participation owner phone", errormap.ErrValidation)
		}
		p.Owners[0].Phone = phone.NormalizeIranMobile(firstOwner.Phone)

		for i := 1; i < len(p.Owners); i++ {
			o := p.Owners[i]
			if strings.TrimSpace(o.Name) != "" || strings.TrimSpace(o.Phone) != "" {
				if err := requireTrimmed(o.Name, "participation owner name"); err != nil {
					return err
				}
				if strings.TrimSpace(o.Phone) != "" {
					if !phone.IsValidIranMobile(o.Phone) {
						return errormap.New(400, "invalid participation owner phone", errormap.ErrValidation)
					}
					p.Owners[i].Phone = phone.NormalizeIranMobile(o.Phone)
				}
			}
		}

		if len(req.Images) > imageproc.MaxFilesPerRequest {
			return errormap.New(400, imageproc.CodeTooManyImages+": maximum "+strconv.Itoa(imageproc.MaxFilesPerRequest)+" images per property", errormap.ErrValidation)
		}
		return nil
	}

	if err := requireTrimmed(req.PropertyType, "propertyType"); err != nil {
		return err
	}
	if req.DealType == DealPreSale && !SupportsPreSale(req.PropertyType) {
		return errormap.New(400, "پیش‌فروش فقط برای آپارتمان، ویلا و اداری مجاز است", errormap.ErrValidation)
	}
	if req.DealType == DealRent && !SupportsRent(req.PropertyType) {
		return errormap.New(400, "رهن و اجاره برای زمین مجاز نیست؛ آپارتمان، ویلا، اداری یا مغازه انتخاب کنید", errormap.ErrValidation)
	}
	if err := requirePositive(req.Area, "area"); err != nil {
		return err
	}

	isSale := req.DealType == DealSale
	isRent := req.DealType == DealRent
	isPreSale := IsPreSaleListing(req.PropertyType, req.DealType)
	isQuickEntry := isSale || isRent || isPreSale

	if !isQuickEntry {
		if err := validateVillaFields(req.PropertyType, req.VillaStructureType, req.VillaPosition, req.LandArea); err != nil {
			return err
		}
		if err := validateUrbanLand(req.PropertyType, urbanLandFields{
			LandWidth:               req.LandWidth,
			LandDepth:               req.LandDepth,
			PassageWidth:            req.PassageWidth,
			BuildingDensity:         req.BuildingDensity,
			OccupancyRatio:          req.OccupancyRatio,
			AllowedFloors:           req.AllowedFloors,
			LandPlacement:           req.LandPlacement,
			LandUseType:             req.LandUseType,
			ConstructionPermit:      req.ConstructionPermit,
			HasDilapidatedBuilding:  req.HasDilapidatedBuilding,
			ExistingBuildingArea:    req.ExistingBuildingArea,
			HasMunicipalCorrection:  req.HasMunicipalCorrection,
			MunicipalCorrectionArea: req.MunicipalCorrectionArea,
			HasThreePhasePower:      req.HasThreePhasePower,
			CommercialGroundFloor:   req.CommercialGroundFloor,
			RequiredParkingCount:    req.RequiredParkingCount,
			LandSuitabilities:       req.LandSuitabilities,
		}); err != nil {
			return err
		}
		if err := validateShopFields(req.PropertyType, req.ShopFrontage, req.ShopFloor, req.ShopPlacement, req.ShopTenure, req.ShopOccupancy); err != nil {
			return err
		}
	} else {
		if IsHouseOrVilla(req.PropertyType) {
			if err := requirePositive(req.LandArea, "landArea"); err != nil {
				return err
			}
		}
		if req.PropertyType == TypeLand {
			if err := requireTrimmed(req.LandUseType, "landUseType"); err != nil {
				return err
			}
		}
	}
	if err := validateIndustrialFields(req.PropertyType, req.IndustrialStructureType, req.LandArea, req.CeilingHeight, req.PowerAmperage, !isQuickEntry); err != nil {
		return err
	}

	if req.Rooms < 0 {
		return errormap.New(400, "rooms cannot be negative", errormap.ErrValidation)
	}
	if !isQuickEntry {
		if err := validateMasterRooms(req.Rooms, req.MasterRooms); err != nil {
			return err
		}
	} else if req.MasterRooms > 0 && req.Rooms > 0 && req.MasterRooms > req.Rooms {
		return errormap.New(400, "masterRooms cannot exceed rooms", errormap.ErrValidation)
	}

	if !isQuickEntry {
		if err := requireTrimmed(req.Province, "province"); err != nil {
			return err
		}
	}
	if err := requireTrimmed(req.City, "city"); err != nil {
		return err
	}
	if err := requireTrimmed(req.District, "district"); err != nil {
		return err
	}

	if req.PropertyType == TypeShop {
		if req.ShopPlacement == ShopPlacementMall {
			if err := requireTrimmed(req.UnitNumber, "unitNumber"); err != nil {
				return err
			}
		}
	}

	if !isQuickEntry {
		if err := requireTrimmed(req.Street, "street"); err != nil {
			return err
		}
		if err := requireTrimmed(req.Alley, "alley"); err != nil {
			return err
		}
		if err := requireTrimmed(req.Plaque, "plaque"); err != nil {
			return err
		}
		if !IsHouseOrVilla(req.PropertyType) && req.PropertyType != TypeLand && req.PropertyType != TypeWholeBuilding && req.PropertyType != TypeIndustrial {
			if !(IsPreSaleListing(req.PropertyType, req.DealType) && req.UnitUnassigned) {
				if err := requireTrimmed(req.UnitNumber, "unitNumber"); err != nil {
					return err
				}
			}
			if req.BuildingFloors < 0 {
				return errormap.New(400, "buildingFloors cannot be negative", errormap.ErrValidation)
			}
			if err := requireTrimmed(req.UnitsPerFloor, "unitsPerFloor"); err != nil {
				return err
			}
		} else if req.BuildingFloors < 0 {
			return errormap.New(400, "buildingFloors cannot be negative", errormap.ErrValidation)
		}
		if req.PropertyType != TypeLand && req.PropertyType != TypeShop && !IsPreSaleListing(req.PropertyType, req.DealType) {
			if err := requireTrimmed(req.BuildingAge, "buildingAge"); err != nil {
				return err
			}
			if err := validateBuildingAgeYear(req.BuildingAge); err != nil {
				return err
			}
		} else if strings.TrimSpace(req.BuildingAge) != "" {
			if err := validateBuildingAgeYear(req.BuildingAge); err != nil {
				return err
			}
		}
		if err := requireTrimmed(req.FullAddress, "fullAddress"); err != nil {
			return err
		}
		if req.Coordinates.Lat == 0 && req.Coordinates.Lng == 0 {
			return errormap.New(400, "map coordinates are required", errormap.ErrValidation)
		}
	} else if strings.TrimSpace(req.BuildingAge) != "" {
		if err := validateBuildingAgeYear(req.BuildingAge); err != nil {
			return err
		}
	}

	if req.DealType == DealRent {
		if !IsValidRentContractType(req.RentContractType) {
			return errormap.New(400, "rentContractType is required", errormap.ErrValidation)
		}
		switch req.RentContractType {
		case RentContractMortgageOnly:
			if err := requirePositive(req.Mortgage, "mortgage"); err != nil {
				return err
			}
			if req.Rent < 0 {
				return errormap.New(400, "rent cannot be negative", errormap.ErrValidation)
			}
			if req.Rent != 0 {
				return errormap.New(400, "rent must be zero for mortgage-only", errormap.ErrValidation)
			}
		case RentContractMortgageAndRent:
			if err := requirePositive(req.Mortgage, "mortgage"); err != nil {
				return err
			}
			if err := requirePositive(req.Rent, "rent"); err != nil {
				return err
			}
		case RentContractRentOnly:
			if req.Mortgage < 0 {
				return errormap.New(400, "mortgage cannot be negative", errormap.ErrValidation)
			}
			if err := requirePositive(req.Rent, "rent"); err != nil {
				return err
			}
		}
		if !IsValidVacancyStatus(req.VacancyStatus) {
			return errormap.New(400, "vacancyStatus is required", errormap.ErrValidation)
		}
		if req.RentConvertible {
			if err := requirePositive(req.ConversionRate, "conversionRate"); err != nil {
				return err
			}
		}
		if req.MonthlyCharge < 0 {
			return errormap.New(400, "monthlyCharge cannot be negative", errormap.ErrValidation)
		}
	} else if isPreSale {
		if strings.TrimSpace(req.ProjectName) == "" && strings.TrimSpace(req.DeveloperName) == "" {
			return errormap.New(400, "projectName or developerName is required", errormap.ErrValidation)
		}
		if !IsValidConstructionStage(req.ConstructionProgress) {
			return errormap.New(400, "constructionProgress is required", errormap.ErrValidation)
		}
		if err := validateExpectedDeliveryJalali(req.ExpectedDeliveryJalali, req.ExpectedDeliverySeason); err != nil {
			return err
		}
		if err := requirePositive(req.DownPayment, "downPayment"); err != nil {
			return err
		}
		if req.InstallmentCount < 0 {
			return errormap.New(400, "installmentCount cannot be negative", errormap.ErrValidation)
		}
		if req.InstallmentAmount < 0 {
			return errormap.New(400, "installmentAmount cannot be negative", errormap.ErrValidation)
		}
		if req.DeliveryPayment < 0 {
			return errormap.New(400, "deliveryPayment cannot be negative", errormap.ErrValidation)
		}
	} else if !req.PriceNegotiable {
		if isSale {
			if req.Price <= 0 && req.PricePerMeter <= 0 {
				return errormap.New(400, "price or pricePerMeter is required", errormap.ErrValidation)
			}
		} else {
			if err := requirePositive(req.PricePerMeter, "pricePerMeter"); err != nil {
				return err
			}
			if err := requirePositive(req.Price, "price"); err != nil {
				return err
			}
		}
	}

	if req.DealType != DealRent && req.DealType != DealPreSale {
		if !req.PaymentCash && !req.PaymentInstallment && !req.PaymentBarter {
			return errormap.New(400, "at least one payment method is required", errormap.ErrValidation)
		}
	}

	if !isQuickEntry {
		if err := requireTrimmed(req.PriceNotes, "priceNotes"); err != nil {
			return err
		}
		if req.PropertyType == TypeShop {
			if err := requireTrimmed(req.FacadeMaterial, "facadeMaterial"); err != nil {
				return err
			}
			if err := requireTrimmed(req.FlooringType, "flooringType"); err != nil {
				return err
			}
		} else if req.PropertyType == TypeIndustrial {
			if err := requireTrimmed(req.ParkingType, "parkingType"); err != nil {
				return err
			}
			if err := requireTrimmed(req.PropertyCondition, "propertyCondition"); err != nil {
				return err
			}
			if err := ValidatePropertyCondition(req.PropertyType, req.PropertyCondition); err != nil {
				return err
			}
		} else if req.PropertyType != TypeLand {
			if err := requireTrimmed(req.ArchitectureStyle, "architectureStyle"); err != nil {
				return err
			}
			if err := requireTrimmed(req.ParkingType, "parkingType"); err != nil {
				return err
			}
			if req.Elevator && (!IsHouseOrVilla(req.PropertyType) || VillaShowsElevator(req.VillaStructureType)) {
				if err := requireTrimmed(req.ElevatorType, "elevatorType"); err != nil {
					return err
				}
			}
			if err := requireTrimmed(req.FacadeMaterial, "facadeMaterial"); err != nil {
				return err
			}
			if err := requireTrimmed(req.FlooringType, "flooringType"); err != nil {
				return err
			}
			if err := requireTrimmed(req.CabinetType, "cabinetType"); err != nil {
				return err
			}
			if err := requireTrimmed(req.PropertyCondition, "propertyCondition"); err != nil {
				return err
			}
			if err := ValidatePropertyCondition(req.PropertyType, req.PropertyCondition); err != nil {
				return err
			}
			if !IsHouseOrVilla(req.PropertyType) {
				if err := requireTrimmed(req.UnitPosition, "unitPosition"); err != nil {
					return err
				}
			}
		}

		if !IsPreSaleListing(req.PropertyType, req.DealType) {
			if len(req.DeedStatuses) == 0 {
				return errormap.New(400, "at least one deed status is required", errormap.ErrValidation)
			}
			if err := requireTrimmed(req.DeliveryStatus, "deliveryStatus"); err != nil {
				return err
			}
		}
		if len(req.Amenities) == 0 {
			return errormap.New(400, "at least one amenity is required", errormap.ErrValidation)
		}
	} else if strings.TrimSpace(req.PropertyCondition) != "" {
		if err := ValidatePropertyCondition(req.PropertyType, req.PropertyCondition); err != nil {
			return err
		}
	}

	if err := requireTrimmed(req.OwnerName, "ownerName"); err != nil {
		return err
	}
	if err := requireTrimmed(req.OwnerMobile, "ownerMobile"); err != nil {
		return err
	}

	if !isQuickEntry {
		if err := requireTrimmed(req.IntroductionMethod, "introductionMethod"); err != nil {
			return err
		}
		if err := requireTrimmed(req.PublicNotes, "publicNotes"); err != nil {
			return err
		}
		if len(req.Images) == 0 {
			return errormap.New(400, "at least one image is required", errormap.ErrValidation)
		}
	}
	if len(req.Images) > imageproc.MaxFilesPerRequest {
		return errormap.New(400, imageproc.CodeTooManyImages+": maximum "+strconv.Itoa(imageproc.MaxFilesPerRequest)+" images per property", errormap.ErrValidation)
	}
	return nil
}

func (s *service) SetVIPFeatureChecker(fn func() bool) {
	s.vipChecker = fn
}

func (s *service) Create(ctx context.Context, req CreatePropertyRequest) (*PropertyResponse, error) {
	ownerID, err := s.resolveOwnerID(ctx, req)
	if err != nil {
		return nil, err
	}
	if err := s.fillOwnerFromCustomer(ctx, ownerID, &req); err != nil {
		return nil, err
	}

	if strings.TrimSpace(req.Status) == "" {
		req.Status = StatusAvailable
	}

	if err := s.validateCreateRequired(req); err != nil {
		return nil, err
	}

	usageRequired := req.DealType != DealParticipation && req.PropertyType != TypeLand
	usagePrimary, usageTypes, usageSections, err := applyUsageFields(
		req.PropertyType,
		req.UsageType,
		req.UsageTypes,
		req.UsageSections,
		usageRequired,
	)
	if err != nil {
		return nil, err
	}

	ownerMobile, err := normalizeOptionalMobile(req.OwnerMobile)
	if err != nil {
		return nil, err
	}
	req.OwnerMobile = ownerMobile

	guardPhone, err := normalizeOptionalMobile(req.GuardPhone)
	if err != nil {
		return nil, err
	}
	req.GuardPhone = guardPhone

	if req.Participation != nil {
		for i, o := range req.Participation.Owners {
			if strings.TrimSpace(o.Phone) == "" {
				continue
			}
			if !phone.IsValidIranMobile(o.Phone) {
				return nil, errormap.New(400, "invalid participation owner phone", errormap.ErrValidation)
			}
			req.Participation.Owners[i].Phone = phone.NormalizeIranMobile(o.Phone)
		}
	}

	status := strings.TrimSpace(req.Status)
	if status == "" {
		status = StatusAvailable
	}

	code := strings.TrimSpace(req.Code)
	code, err = s.allocateUniqueCode(ctx, code)
	if err != nil {
		return nil, err
	}

	if (strings.EqualFold(strings.TrimSpace(req.FileOwnership), FileOwnershipConsultant) || req.IsConfidential) && s.vipChecker != nil && !s.vipChecker() {
		return nil, errormap.New(403, "قابلیت فایل‌های شخصی و VIP در پلن فعلی شما فعال نیست", errormap.ErrForbidden)
	}

	fileOwnership, isConfidential, followerIDs := NormalizeOwnershipRules(
		req.FileOwnership,
		req.IsConfidential,
		strings.TrimSpace(req.ConsultantID),
		req.FollowerIDs,
	)

	desc := strings.TrimSpace(req.Description)
	if desc == "" {
		desc = strings.TrimSpace(req.PublicNotes)
	}

	elevatorType := ""
	if req.Elevator {
		elevatorType = strings.TrimSpace(req.ElevatorType)
	}

	now := time.Now().UTC()

	publishToSite := true
	if req.PublishToSite != nil {
		publishToSite = *req.PublishToSite
	}

	consultantName := strings.TrimSpace(req.ConsultantName)
	if consultantName == "" {
		consultantName = s.actorName(ctx, strings.TrimSpace(req.ConsultantID))
	}

	var soldAt *time.Time
	if status == StatusSold || status == StatusRented {
		soldAt = &now
	}

	publicID := strings.TrimSpace(req.ID)
	if publicID != "" {
		if _, err := storage.SanitizeKeySegment(publicID); err != nil {
			return nil, errormap.New(400, "invalid property id", errormap.ErrValidation)
		}
		if existing, err := s.repo.FindByID(ctx, publicID); err == nil && existing != nil {
			return nil, errormap.New(409, "property id already exists", errormap.ErrConflict)
		} else if err != nil && err != errormap.ErrNotFound {
			return nil, err
		}
	} else {
		var err error
		publicID, err = NewPublicID()
		if err != nil {
			return nil, err
		}
	}
	p := &Property{
		ID:                      publicID,
		Code:                    code,
		Title:                   strings.TrimSpace(req.Title),
		Address:                 strings.TrimSpace(req.Address),
		City:                    strings.TrimSpace(req.City),
		District:                strings.TrimSpace(req.District),
		Area:                    req.Area,
		LandArea:                req.LandArea,
		VillaStructureType:      strings.TrimSpace(req.VillaStructureType),
		VillaPosition:           strings.TrimSpace(req.VillaPosition),
		LandWidth:               req.LandWidth,
		LandDepth:               req.LandDepth,
		PassageWidth:            req.PassageWidth,
		BuildingDensity:         req.BuildingDensity,
		OccupancyRatio:          req.OccupancyRatio,
		AllowedFloors:           req.AllowedFloors,
		LandPlacement:           strings.TrimSpace(req.LandPlacement),
		LandUseType:             strings.TrimSpace(req.LandUseType),
		HasDilapidatedBuilding:  req.HasDilapidatedBuilding,
		ExistingBuildingArea:    req.ExistingBuildingArea,
		HasMunicipalCorrection:  req.HasMunicipalCorrection,
		MunicipalCorrectionArea: req.MunicipalCorrectionArea,
		Exchangeable:            req.Exchangeable,
		LandSuitabilities:       stringSlicesOrEmpty(req.LandSuitabilities),
		ConstructionPermit:      strings.TrimSpace(req.ConstructionPermit),
		HasThreePhasePower:      req.HasThreePhasePower,
		CommercialGroundFloor:   req.CommercialGroundFloor,
		RequiredParkingCount:    req.RequiredParkingCount,
		IndustrialStructureType: strings.TrimSpace(req.IndustrialStructureType),
		CeilingHeight:           req.CeilingHeight,
		PowerAmperage:           req.PowerAmperage,
		ShopFrontage:            req.ShopFrontage,
		ShopFloor:               strings.TrimSpace(req.ShopFloor),
		ShopPlacement:           strings.TrimSpace(req.ShopPlacement),
		ShopTenure:              strings.TrimSpace(req.ShopTenure),
		ShopOccupancy:           strings.TrimSpace(req.ShopOccupancy),
		Price:                   req.Price,
		Mortgage:                req.Mortgage,
		Rent:                    req.Rent,
		RentContractType:        strings.TrimSpace(req.RentContractType),
		VacancyStatus:           strings.TrimSpace(req.VacancyStatus),
		LeaseDuration:           strings.TrimSpace(req.LeaseDuration),
		Furnishing:              strings.TrimSpace(req.Furnishing),
		RentConvertible:         req.RentConvertible,
		ConversionRate:          req.ConversionRate,
		MonthlyCharge:           req.MonthlyCharge,
		RentPaymentDue:          strings.TrimSpace(req.RentPaymentDue),
		PetsAllowed:             strings.TrimSpace(req.PetsAllowed),
		UtilitiesPayer:          strings.TrimSpace(req.UtilitiesPayer),
		CommercialRentSubject:   strings.TrimSpace(req.CommercialRentSubject),
		PropertyType:            req.PropertyType,
		Rooms:                   req.Rooms,
		MasterRooms:             normalizeMasterRooms(req.Rooms, req.MasterRooms),
		Floor:                   req.Floor,
		Parking:                 req.Parking,
		Elevator:                req.Elevator,
		ElevatorType:            elevatorType,
		Warehouse:               req.Warehouse,
		Images:                  stringSlicesOrEmpty(req.Images),
		Coordinates:             req.Coordinates,
		Status:                  status,
		OwnerCustomerID:         ownerID,
		ConsultantID:            strings.TrimSpace(req.ConsultantID),
		ConsultantName:          consultantName,
		Description:             desc,
		DealType:                req.DealType,
		ListingMode:             strings.TrimSpace(req.ListingMode),
		UsageType:               usagePrimary,
		UsageTypes:              usageTypes,
		UsageSections:           usageSections,
		Province:                strings.TrimSpace(req.Province),
		Street:                  strings.TrimSpace(req.Street),
		Alley:                   strings.TrimSpace(req.Alley),
		Plaque:                  strings.TrimSpace(req.Plaque),
		UnitNumber:              strings.TrimSpace(req.UnitNumber),
		BuildingFloors:          req.BuildingFloors,
		UnitsPerFloor:           strings.TrimSpace(req.UnitsPerFloor),
		BuildingAge:             strings.TrimSpace(req.BuildingAge),
		FullAddress:             strings.TrimSpace(req.FullAddress),
		ProjectName:             strings.TrimSpace(req.ProjectName),
		DeveloperName:           strings.TrimSpace(req.DeveloperName),
		ProjectPhase:            strings.TrimSpace(req.ProjectPhase),
		UnitUnassigned:          req.UnitUnassigned,
		ExpectedDeliveryJalali:  strings.TrimSpace(req.ExpectedDeliveryJalali),
		ExpectedDeliverySeason:  strings.TrimSpace(req.ExpectedDeliverySeason),
		ConstructionProgress:    strings.TrimSpace(req.ConstructionProgress),
		ProgressPercent:         req.ProgressPercent,
		DownPayment:             req.DownPayment,
		InstallmentCount:        req.InstallmentCount,
		InstallmentAmount:       req.InstallmentAmount,
		DeliveryPayment:         req.DeliveryPayment,
		PreSaleContractStatus:   strings.TrimSpace(req.PreSaleContractStatus),
		HasBuildingPermit:       req.HasBuildingPermit,
		PricePerMeter:           req.PricePerMeter,
		PriceNegotiable:         req.PriceNegotiable,
		PaymentCash:             req.PaymentCash,
		PaymentInstallment:      req.PaymentInstallment,
		PaymentBarter:           req.PaymentBarter,
		PriceNotes:              strings.TrimSpace(req.PriceNotes),
		ArchitectureStyle:       strings.TrimSpace(req.ArchitectureStyle),
		ParkingType:             strings.TrimSpace(req.ParkingType),
		FacadeMaterial:          strings.TrimSpace(req.FacadeMaterial),
		FlooringType:            strings.TrimSpace(req.FlooringType),
		CabinetType:             strings.TrimSpace(req.CabinetType),
		GuardName:               strings.TrimSpace(req.GuardName),
		GuardPhone:              strings.TrimSpace(req.GuardPhone),
		PropertyCondition:       strings.TrimSpace(req.PropertyCondition),
		UnitPosition:            strings.TrimSpace(req.UnitPosition),
		Orientation:             strings.TrimSpace(req.Orientation),
		DeedStatuses:            stringSlicesOrEmpty(req.DeedStatuses),
		DeliveryStatus:          strings.TrimSpace(req.DeliveryStatus),
		Amenities:               stringSlicesOrEmpty(req.Amenities),
		OwnerName:               strings.TrimSpace(req.OwnerName),
		OwnerMobile:             strings.TrimSpace(req.OwnerMobile),
		IntroductionMethod:      strings.TrimSpace(req.IntroductionMethod),
		HideOwnerPhone:          req.HideOwnerPhone,
		FileOwnership:           fileOwnership,
		FileScope:               strings.TrimSpace(req.FileScope),
		PublishNationalNetwork:  req.PublishNationalNetwork,
		PublishToSite:          publishToSite,
		SoldAt:                 soldAt,
		IsConfidential:          isConfidential,
		FollowerIDs:             followerIDs,
		PrivateNotes:            strings.TrimSpace(req.PrivateNotes),
		PublicNotes:             strings.TrimSpace(req.PublicNotes),
		CoverImageIndex:         req.CoverImageIndex,
		Participation:           cloneParticipation(req.Participation),
		CreatedAt:               now,
		UpdatedAt:               now,
	}
	normalizeLandFields(p)
	normalizeIndustrialFields(p)
	normalizePreSaleFields(p)
	normalizeRentFields(p)

	for attempt := 0; attempt < 5; attempt++ {
		if err := s.repo.Create(ctx, p); err == nil {
			s.record(ctx, activitylog.Input{
				Action:      activitylog.ActionCreate,
				Module:      activitylog.ModuleProperties,
				EntityType:  activitylog.EntityProperty,
				EntityID:    p.ID,
				Route:       "/properties",
				Method:      "POST",
				Description: "ملک ایجاد شد",
				Changes:     activitylog.SnapshotFields(propertyAuditFields(p)),
			})
			if s.landingSync != nil && p.PublishToSite {
				_ = s.landingSync.SyncPropertyPublish(ctx, p.ID, true)
			}
			s.maybeRefreshEmbedding(p)
			resp := ToResponse(p)
			ApplyOwnerPhonePrivacyFromCtx(ctx, resp)
			return resp, nil
		} else if err != errormap.ErrConflict {
			return nil, err
		}
		// Concurrent create collision — bump to next free sequential code and retry.
		next, allocErr := s.allocateUniqueCode(ctx, "")
		if allocErr != nil {
			return nil, allocErr
		}
		p.Code = next
	}
	return nil, errormap.New(409, "property code already exists", errormap.ErrConflict)
}

func (s *service) GetByID(ctx context.Context, id string) (*PropertyResponse, error) {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if p.Status == StatusDraft && requestctx.UserRole(ctx) != user.RoleSuperAdmin {
		return nil, errormap.ErrNotFound
	}
	if err := requireCanView(ctx, accessFromProperty(p)); err != nil {
		return nil, err
	}
	s.maybeRecordRead(ctx, p)
	resp := ToResponse(p)
	ApplyOwnerPhonePrivacyFromCtx(ctx, resp)
	stripOwnershipAuditUnlessSuperAdmin(ctx, resp)
	return resp, nil
}

func (s *service) CheckCode(ctx context.Context, code, excludeID string) (*CheckCodeResponse, error) {
	code = strings.TrimSpace(code)
	if code == "" || code == "P-" {
		next, err := s.allocateUniqueCode(ctx, "")
		if err != nil {
			return nil, err
		}
		return &CheckCodeResponse{Available: true, Code: next, Suggestion: next}, nil
	}
	existing, err := s.repo.FindByCode(ctx, code)
	if err != nil {
		if err == errormap.ErrNotFound {
			return &CheckCodeResponse{Available: true, Code: code}, nil
		}
		return nil, err
	}
	excludeID = strings.TrimSpace(excludeID)
	if excludeID != "" && existing.ID == excludeID {
		return &CheckCodeResponse{Available: true, Code: code}, nil
	}

	suggestion, sugErr := s.allocateUniqueCode(ctx, code)
	if sugErr != nil {
		return &CheckCodeResponse{Available: false, Code: code}, nil
	}
	return &CheckCodeResponse{Available: false, Code: code, Suggestion: suggestion}, nil
}

// allocateUniqueCode picks preferred when free; otherwise bumps the numeric
// sequence by one until a free P-NNNN code is found. Empty / "P-" → max+1.
func (s *service) allocateUniqueCode(ctx context.Context, preferred string) (string, error) {
	preferred = strings.TrimSpace(preferred)
	var start int64
	if preferred == "" || preferred == "P-" {
		maxN, err := s.repo.MaxCodeNumber(ctx)
		if err != nil {
			return "", err
		}
		start = maxN + 1
	} else if n, ok := ParseCodeNumber(preferred); ok {
		start = n
	} else {
		// Non-standard code: use as-is if free, else fall back to next sequential.
		existing, err := s.repo.FindByCode(ctx, preferred)
		if err == errormap.ErrNotFound {
			return preferred, nil
		}
		if err != nil {
			return "", err
		}
		_ = existing
		maxN, err := s.repo.MaxCodeNumber(ctx)
		if err != nil {
			return "", err
		}
		start = maxN + 1
	}

	for i := int64(0); i < 1000; i++ {
		candidate := FormatCode(start + i)
		existing, err := s.repo.FindByCode(ctx, candidate)
		if err == errormap.ErrNotFound {
			return candidate, nil
		}
		if err != nil {
			return "", err
		}
		_ = existing
	}
	return fmt.Sprintf("P-%d", time.Now().Unix()%1_000_000), nil
}

func (s *service) TogglePublishToSite(ctx context.Context, id string, publish bool) (*PropertyResponse, error) {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if p == nil {
		return nil, errormap.ErrNotFound
	}
	if err := requireCanView(ctx, accessFromProperty(p)); err != nil {
		return nil, err
	}
	p.PublishToSite = publish
	p.UpdatedAt = time.Now().UTC()
	if strings.TrimSpace(p.ConsultantName) == "" && strings.TrimSpace(p.ConsultantID) != "" && s.users != nil {
		if u, err := s.users.FindEntityByID(ctx, p.ConsultantID); err == nil && u != nil && strings.TrimSpace(u.Name) != "" {
			p.ConsultantName = strings.TrimSpace(u.Name)
		}
	}
	if err := s.repo.Update(ctx, p); err != nil {
		return nil, err
	}
	if s.landingSync != nil {
		_ = s.landingSync.SyncPropertyPublish(ctx, p.ID, publish)
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionUpdate,
		Module:      activitylog.ModuleProperties,
		EntityType:  activitylog.EntityProperty,
		EntityID:    p.ID,
		Route:       "/properties/" + id + "/publish-to-site",
		Method:      "PATCH",
		Description: fmt.Sprintf("وضعیت انتشار در سایت به %v تغییر کرد", publish),
	})
	return ToResponse(p), nil
}

func (s *service) Delete(ctx context.Context, id string) error {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if err := requireCanView(ctx, accessFromProperty(p)); err != nil {
		return err
	}
	if err := requireCanFullManage(ctx, p.ConsultantID); err != nil {
		return err
	}
	deletedBy := requestctx.UserID(ctx)
	deletedByRole := requestctx.UserRole(ctx)
	deletedByName := deletedBy
	if s.users != nil && deletedBy != "" {
		if u, err := s.users.FindEntityByID(ctx, deletedBy); err == nil && u != nil {
			deletedByName = u.Name
		}
	}
	if err := s.repo.SoftDelete(ctx, id, deletedBy, deletedByName, deletedByRole, p.Status); err != nil {
		return err
	}
	if s.landingSync != nil {
		_ = s.landingSync.SyncPropertyPublish(ctx, id, false)
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionDelete,
		Module:      activitylog.ModuleProperties,
		EntityType:  activitylog.EntityProperty,
		EntityID:    p.ID,
		Route:       "/properties",
		Method:      "DELETE",
		Description: "ملک حذف شد",
		Changes: activitylog.SnapshotFields(map[string]any{
			"code":  p.Code,
			"title": p.Title,
		}),
	})
	return nil
}

func stripOwnershipAuditUnlessSuperAdmin(ctx context.Context, resp *PropertyResponse) {
	if resp == nil || requestctx.UserRole(ctx) == user.RoleSuperAdmin {
		return
	}
	resp.OriginalConsultantID = ""
	resp.OriginalConsultantName = ""
	resp.OwnershipTransferredAt = ""
	resp.OwnershipTransferredBy = ""
}

func (s *service) actorName(ctx context.Context, id string) string {
	if s.users == nil || id == "" {
		return id
	}
	u, err := s.users.FindEntityByID(ctx, id)
	if err != nil || u == nil {
		return id
	}
	return u.Name
}

// SetStatusInternal updates listing status for trusted internal callers (e.g. Deal).
func (s *service) SetStatusInternal(ctx context.Context, id, status string) error {
	status = strings.TrimSpace(status)
	if !IsValidStatus(status) {
		return errormap.New(400, "invalid status", errormap.ErrValidation)
	}
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return err
	}
	if p.Status == status {
		return nil
	}
	prev := p.Status
	p.Status = status
	now := time.Now().UTC()
	if status == StatusSold || status == StatusRented {
		p.SoldAt = &now
	} else if prev == StatusSold || prev == StatusRented {
		p.SoldAt = nil
	}
	p.UpdatedAt = now
	return s.repo.Update(ctx, p)
}

func (s *service) Update(ctx context.Context, id string, req UpdatePropertyRequest) (*PropertyResponse, error) {
	p, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}
	beforeEmbed := BuildEmbedText(p)
	before := propertyAuditFields(p)
	prevStatus := p.Status
	prevConsultant := p.ConsultantID
	access := accessFromProperty(p)
	if err := requireCanView(ctx, access); err != nil {
		return nil, err
	}
	if err := requireCanManage(ctx, access); err != nil {
		return nil, err
	}

	fullManage := CanFullManagePropertyFromCtx(ctx, p.ConsultantID)
	if !fullManage {
		if err := LimitedUpdateForbiddenFields(req, p); err != nil {
			return nil, err
		}
	}

	if req.Code != nil {
		code := strings.TrimSpace(*req.Code)
		if code != "" && code != p.Code {
			if existing, err := s.repo.FindByCode(ctx, code); err == nil && existing != nil && existing.ID != id {
				return nil, errormap.New(409, "property code already exists", errormap.ErrConflict)
			} else if err != nil && err != errormap.ErrNotFound {
				return nil, err
			}
		}
		p.Code = code
	}
	setStr := func(dst *string, src *string) {
		if src != nil {
			*dst = strings.TrimSpace(*src)
		}
	}
	setFloat := func(dst *float64, src *float64) {
		if src != nil {
			*dst = *src
		}
	}
	setInt := func(dst *int, src *int) {
		if src != nil {
			*dst = *src
		}
	}
	setBool := func(dst *bool, src *bool) {
		if src != nil {
			*dst = *src
		}
	}

	setStr(&p.Title, req.Title)
	setStr(&p.Address, req.Address)
	setStr(&p.City, req.City)
	setStr(&p.District, req.District)
	setFloat(&p.Area, req.Area)
	setFloat(&p.LandArea, req.LandArea)
	setStr(&p.VillaStructureType, req.VillaStructureType)
	setStr(&p.VillaPosition, req.VillaPosition)
	setFloat(&p.LandWidth, req.LandWidth)
	setFloat(&p.LandDepth, req.LandDepth)
	setFloat(&p.PassageWidth, req.PassageWidth)
	setFloat(&p.BuildingDensity, req.BuildingDensity)
	setFloat(&p.OccupancyRatio, req.OccupancyRatio)
	setInt(&p.AllowedFloors, req.AllowedFloors)
	setStr(&p.LandPlacement, req.LandPlacement)
	setStr(&p.LandUseType, req.LandUseType)
	setBool(&p.HasDilapidatedBuilding, req.HasDilapidatedBuilding)
	setFloat(&p.ExistingBuildingArea, req.ExistingBuildingArea)
	setBool(&p.HasMunicipalCorrection, req.HasMunicipalCorrection)
	setFloat(&p.MunicipalCorrectionArea, req.MunicipalCorrectionArea)
	setBool(&p.Exchangeable, req.Exchangeable)
	if req.LandSuitabilities != nil {
		p.LandSuitabilities = req.LandSuitabilities
	}
	setStr(&p.ConstructionPermit, req.ConstructionPermit)
	setBool(&p.HasThreePhasePower, req.HasThreePhasePower)
	setBool(&p.CommercialGroundFloor, req.CommercialGroundFloor)
	setInt(&p.RequiredParkingCount, req.RequiredParkingCount)
	setStr(&p.IndustrialStructureType, req.IndustrialStructureType)
	setFloat(&p.CeilingHeight, req.CeilingHeight)
	setInt(&p.PowerAmperage, req.PowerAmperage)
	setFloat(&p.ShopFrontage, req.ShopFrontage)
	setStr(&p.ShopFloor, req.ShopFloor)
	setStr(&p.ShopPlacement, req.ShopPlacement)
	setStr(&p.ShopTenure, req.ShopTenure)
	setStr(&p.ShopOccupancy, req.ShopOccupancy)
	setFloat(&p.Price, req.Price)
	setFloat(&p.Mortgage, req.Mortgage)
	setFloat(&p.Rent, req.Rent)
	setStr(&p.RentContractType, req.RentContractType)
	setStr(&p.VacancyStatus, req.VacancyStatus)
	setStr(&p.LeaseDuration, req.LeaseDuration)
	setStr(&p.Furnishing, req.Furnishing)
	setBool(&p.RentConvertible, req.RentConvertible)
	setFloat(&p.ConversionRate, req.ConversionRate)
	setFloat(&p.MonthlyCharge, req.MonthlyCharge)
	setStr(&p.RentPaymentDue, req.RentPaymentDue)
	setStr(&p.PetsAllowed, req.PetsAllowed)
	setStr(&p.UtilitiesPayer, req.UtilitiesPayer)
	setStr(&p.CommercialRentSubject, req.CommercialRentSubject)
	setStr(&p.PropertyType, req.PropertyType)
	setInt(&p.Rooms, req.Rooms)
	setInt(&p.MasterRooms, req.MasterRooms)
	if req.Rooms != nil || req.MasterRooms != nil {
		if p.Rooms < 0 {
			return nil, errormap.New(400, "rooms cannot be negative", errormap.ErrValidation)
		}
		if p.Rooms == 0 {
			p.MasterRooms = 0
		} else if req.MasterRooms == nil && p.MasterRooms > p.Rooms {
			p.MasterRooms = p.Rooms
		} else if err := validateMasterRooms(p.Rooms, p.MasterRooms); err != nil {
			return nil, err
		}
	}
	setInt(&p.Floor, req.Floor)
	setBool(&p.Parking, req.Parking)
	setBool(&p.Elevator, req.Elevator)
	setStr(&p.ElevatorType, req.ElevatorType)
	if req.Elevator != nil && !*req.Elevator {
		p.ElevatorType = ""
	}
	if p.Elevator && req.Elevator != nil && strings.TrimSpace(p.ElevatorType) == "" {
		return nil, errormap.New(400, "elevatorType is required", errormap.ErrValidation)
	}
	setBool(&p.Warehouse, req.Warehouse)
	if req.Images != nil {
		if len(req.Images) == 0 {
			return nil, errormap.New(400, "at least one image is required", errormap.ErrValidation)
		}
		if len(req.Images) > imageproc.MaxFilesPerRequest {
			return nil, errormap.New(400, imageproc.CodeTooManyImages+": maximum "+strconv.Itoa(imageproc.MaxFilesPerRequest)+" images per property", errormap.ErrValidation)
		}
		p.Images = req.Images
	}
	if req.Coordinates != nil {
		p.Coordinates = *req.Coordinates
	}
	if req.Status != nil && strings.TrimSpace(*req.Status) != "" {
		newStatus := strings.TrimSpace(*req.Status)
		if newStatus != p.Status {
			prevStatus := p.Status
			p.Status = newStatus
			now := time.Now().UTC()
			if newStatus == StatusSold || newStatus == StatusRented {
				p.SoldAt = &now
			} else if prevStatus == StatusSold || prevStatus == StatusRented {
				p.SoldAt = nil
			}
		}
	}
	if req.SoldAt != nil {
		p.SoldAt = req.SoldAt
	}

	ownerPtr := req.OwnerCustomerID
	if ownerPtr == nil {
		ownerPtr = req.OwnerID
	}
	if ownerPtr != nil {
		ownerID := strings.TrimSpace(*ownerPtr)
		if ownerID != "" {
			if _, err := s.customers.GetByID(ctx, ownerID); err != nil {
				if err == errormap.ErrNotFound {
					return nil, errormap.New(400, "owner customer not found", errormap.ErrValidation)
				}
				return nil, err
			}
			if ownerID != p.OwnerCustomerID {
				candidateMobile := p.OwnerMobile
				if req.OwnerMobile != nil {
					candidateMobile = *req.OwnerMobile
				}
				if err := s.requireOwnerLinkProof(ctx, ownerID, candidateMobile); err != nil {
					return nil, err
				}
			}
		}
		p.OwnerCustomerID = ownerID
	}

	if fullManage {
		setStr(&p.ConsultantID, req.ConsultantID)
	}
	setStr(&p.Description, req.Description)
	setStr(&p.DealType, req.DealType)
	setStr(&p.ListingMode, req.ListingMode)
	usageTouched := req.UsageType != nil || req.UsageTypes != nil || req.UsageSections != nil || req.PropertyType != nil
	if usageTouched {
		primary := p.UsageType
		if req.UsageType != nil {
			primary = *req.UsageType
		}
		usages := p.UsageTypes
		if req.UsageTypes != nil {
			usages = req.UsageTypes
		}
		sections := p.UsageSections
		if req.UsageSections != nil {
			sections = req.UsageSections
		}
		required := p.DealType != DealParticipation && p.PropertyType != TypeLand
		nextPrimary, nextUsages, nextSections, err := applyUsageFields(p.PropertyType, primary, usages, sections, required)
		if err != nil {
			return nil, err
		}
		p.UsageType = nextPrimary
		p.UsageTypes = nextUsages
		p.UsageSections = nextSections
	} else {
		p.UsageType, p.UsageTypes, p.UsageSections = HydrateUsage(p.UsageType, p.UsageTypes, p.UsageSections)
	}
	setStr(&p.Province, req.Province)
	setStr(&p.Street, req.Street)
	setStr(&p.Alley, req.Alley)
	setStr(&p.Plaque, req.Plaque)
	setStr(&p.UnitNumber, req.UnitNumber)
	setInt(&p.BuildingFloors, req.BuildingFloors)
	setStr(&p.UnitsPerFloor, req.UnitsPerFloor)
	if req.BuildingAge != nil {
		age := strings.TrimSpace(*req.BuildingAge)
		if age != "" {
			if err := validateBuildingAgeYear(age); err != nil {
				return nil, err
			}
		}
		p.BuildingAge = age
	}
	setStr(&p.FullAddress, req.FullAddress)
	setStr(&p.ProjectName, req.ProjectName)
	setStr(&p.DeveloperName, req.DeveloperName)
	setStr(&p.ProjectPhase, req.ProjectPhase)
	setBool(&p.UnitUnassigned, req.UnitUnassigned)
	setStr(&p.ExpectedDeliveryJalali, req.ExpectedDeliveryJalali)
	setStr(&p.ExpectedDeliverySeason, req.ExpectedDeliverySeason)
	setStr(&p.ConstructionProgress, req.ConstructionProgress)
	setInt(&p.ProgressPercent, req.ProgressPercent)
	setFloat(&p.DownPayment, req.DownPayment)
	setInt(&p.InstallmentCount, req.InstallmentCount)
	setFloat(&p.InstallmentAmount, req.InstallmentAmount)
	setFloat(&p.DeliveryPayment, req.DeliveryPayment)
	setStr(&p.PreSaleContractStatus, req.PreSaleContractStatus)
	setBool(&p.HasBuildingPermit, req.HasBuildingPermit)
	setFloat(&p.PricePerMeter, req.PricePerMeter)
	setBool(&p.PriceNegotiable, req.PriceNegotiable)
	setBool(&p.PaymentCash, req.PaymentCash)
	setBool(&p.PaymentInstallment, req.PaymentInstallment)
	setBool(&p.PaymentBarter, req.PaymentBarter)
	setStr(&p.PriceNotes, req.PriceNotes)
	setStr(&p.ArchitectureStyle, req.ArchitectureStyle)
	setStr(&p.ParkingType, req.ParkingType)
	setStr(&p.FacadeMaterial, req.FacadeMaterial)
	setStr(&p.FlooringType, req.FlooringType)
	setStr(&p.CabinetType, req.CabinetType)
	setStr(&p.GuardName, req.GuardName)
	setStr(&p.GuardPhone, req.GuardPhone)
	setStr(&p.PropertyCondition, req.PropertyCondition)
	if strings.TrimSpace(p.PropertyCondition) != "" {
		if err := ValidatePropertyCondition(p.PropertyType, p.PropertyCondition); err != nil {
			return nil, err
		}
	}
	setStr(&p.UnitPosition, req.UnitPosition)
	setStr(&p.Orientation, req.Orientation)
	if req.DeedStatuses != nil {
		p.DeedStatuses = req.DeedStatuses
	}
	setStr(&p.DeliveryStatus, req.DeliveryStatus)
	if req.Amenities != nil {
		p.Amenities = req.Amenities
	}
	setStr(&p.OwnerName, req.OwnerName)
	if req.OwnerMobile != nil {
		mobile, err := normalizeOptionalMobile(*req.OwnerMobile)
		if err != nil {
			return nil, err
		}
		canView := CanViewOwnerPhoneFromCtx(ctx, p.ConsultantID)
		if !canView {
			// Do not let restricted viewers clear or overwrite the stored number.
			if mobile != "" && mobile != p.OwnerMobile {
				return nil, errormap.New(403, "owner contact is restricted", errormap.ErrForbidden)
			}
		} else {
			p.OwnerMobile = mobile
		}
	}
	setStr(&p.IntroductionMethod, req.IntroductionMethod)
	setBool(&p.HideOwnerPhone, req.HideOwnerPhone)

	nextOwnership := p.FileOwnership
	nextConfidential := p.IsConfidential
	nextFollowers := p.FollowerIDs
	if fullManage {
		if req.FileOwnership != nil {
			nextOwnership = *req.FileOwnership
		}
		if req.IsConfidential != nil {
			nextConfidential = *req.IsConfidential
		}
		if (strings.EqualFold(strings.TrimSpace(nextOwnership), FileOwnershipConsultant) || nextConfidential) && s.vipChecker != nil && !s.vipChecker() {
			return nil, errormap.New(403, "قابلیت فایل‌های شخصی و VIP در پلن فعلی شما فعال نیست", errormap.ErrForbidden)
		}
		if req.FollowerIDs != nil {
			nextFollowers = req.FollowerIDs
		}
		p.FileOwnership, p.IsConfidential, p.FollowerIDs = NormalizeOwnershipRules(
			nextOwnership,
			nextConfidential,
			p.ConsultantID,
			nextFollowers,
		)
	}

	setStr(&p.FileScope, req.FileScope)
	setBool(&p.PublishNationalNetwork, req.PublishNationalNetwork)
	setBool(&p.PublishToSite, req.PublishToSite)
	if req.ConsultantName != nil {
		setStr(&p.ConsultantName, req.ConsultantName)
	}
	if req.PrivateNotes != nil {
		if CanViewOwnerPhoneFromCtx(ctx, p.ConsultantID) {
			p.PrivateNotes = strings.TrimSpace(*req.PrivateNotes)
		}
		// Unauthorized viewers get redacted empty privateNotes — do not wipe stored value.
	}
	setStr(&p.PublicNotes, req.PublicNotes)
	setInt(&p.CoverImageIndex, req.CoverImageIndex)
	if req.Participation != nil {
		part := cloneParticipation(req.Participation)
		canView := CanViewOwnerPhoneFromCtx(ctx, p.ConsultantID)
		if !canView && p.Participation != nil {
			// Preserve existing owner phones when the viewer cannot see them.
			existingByName := make(map[string]string, len(p.Participation.Owners))
			for _, o := range p.Participation.Owners {
				existingByName[strings.TrimSpace(o.Name)] = o.Phone
			}
			for i, o := range part.Owners {
				if strings.TrimSpace(o.Phone) == "" {
					if prev, ok := existingByName[strings.TrimSpace(o.Name)]; ok {
						part.Owners[i].Phone = prev
					}
				}
			}
		}
		for i, o := range part.Owners {
			if strings.TrimSpace(o.Phone) == "" {
				continue
			}
			if !phone.IsValidIranMobile(o.Phone) {
				return nil, errormap.New(400, "invalid participation owner phone", errormap.ErrValidation)
			}
			part.Owners[i].Phone = phone.NormalizeIranMobile(o.Phone)
		}
		p.Participation = part
	}

	if req.GuardPhone != nil {
		gp, err := normalizeOptionalMobile(*req.GuardPhone)
		if err != nil {
			return nil, err
		}
		p.GuardPhone = gp
	}

	if p.DealType == DealPreSale && !SupportsPreSale(p.PropertyType) {
		return nil, errormap.New(400, "پیش‌فروش فقط برای آپارتمان، ویلا و اداری مجاز است", errormap.ErrValidation)
	}
	if p.DealType == DealRent && !SupportsRent(p.PropertyType) {
		return nil, errormap.New(400, "رهن و اجاره برای زمین مجاز نیست؛ آپارتمان، ویلا، اداری یا مغازه انتخاب کنید", errormap.ErrValidation)
	}
	if err := validateIndustrialFields(p.PropertyType, p.IndustrialStructureType, p.LandArea, p.CeilingHeight, p.PowerAmperage, false); err != nil {
		return nil, err
	}
	normalizeLandFields(p)
	normalizeIndustrialFields(p)
	normalizePreSaleFields(p)
	normalizeRentFields(p)
	if p.DealType != DealParticipation {
		if err := validatePreSaleFields(p.PropertyType, preSaleFields{
			DealType:               p.DealType,
			ProjectName:            p.ProjectName,
			DeveloperName:          p.DeveloperName,
			ProjectPhase:           p.ProjectPhase,
			UnitUnassigned:         p.UnitUnassigned,
			UnitNumber:             p.UnitNumber,
			ExpectedDeliveryJalali: p.ExpectedDeliveryJalali,
			ExpectedDeliverySeason: p.ExpectedDeliverySeason,
			ConstructionProgress:   p.ConstructionProgress,
			ProgressPercent:        p.ProgressPercent,
			DownPayment:            p.DownPayment,
			InstallmentCount:       p.InstallmentCount,
			InstallmentAmount:      p.InstallmentAmount,
			DeliveryPayment:        p.DeliveryPayment,
			PreSaleContractStatus:  p.PreSaleContractStatus,
			HasBuildingPermit:      p.HasBuildingPermit,
		}); err != nil {
			return nil, err
		}
		if err := validateRentFields(p.PropertyType, rentFields{
			DealType:              p.DealType,
			RentContractType:      p.RentContractType,
			Mortgage:              p.Mortgage,
			Rent:                  p.Rent,
			VacancyStatus:         p.VacancyStatus,
			LeaseDuration:         p.LeaseDuration,
			Furnishing:            p.Furnishing,
			RentConvertible:       p.RentConvertible,
			ConversionRate:        p.ConversionRate,
			MonthlyCharge:         p.MonthlyCharge,
			RentPaymentDue:        p.RentPaymentDue,
			PetsAllowed:           p.PetsAllowed,
			UtilitiesPayer:        p.UtilitiesPayer,
			CommercialRentSubject: p.CommercialRentSubject,
		}); err != nil {
			return nil, err
		}
	}

	if prevConsultant != p.ConsultantID && req.ConsultantName == nil {
		p.ConsultantName = s.actorName(ctx, p.ConsultantID)
	}

	if err := s.repo.Update(ctx, p); err != nil {
		return nil, err
	}
	if s.landingSync != nil && req.PublishToSite != nil {
		_ = s.landingSync.SyncPropertyPublish(ctx, p.ID, p.PublishToSite)
	}
	changes := activitylog.DiffMaps(before, propertyAuditFields(p))
	action := activitylog.ActionUpdate
	desc := "ملک به‌روزرسانی شد"
	if prevStatus != p.Status {
		action = activitylog.ActionStatusChange
		desc = "وضعیت ملک تغییر کرد"
	} else if prevConsultant != p.ConsultantID {
		action = activitylog.ActionAssign
		desc = "تخصیص ملک تغییر کرد"
	}
	s.record(ctx, activitylog.Input{
		Action:      action,
		Module:      activitylog.ModuleProperties,
		EntityType:  activitylog.EntityProperty,
		EntityID:    p.ID,
		Route:       "/properties",
		Method:      "PUT",
		Description: desc,
		Changes:     changes,
	})
	if beforeEmbed != BuildEmbedText(p) {
		s.maybeRefreshEmbedding(p)
	}
	resp := ToResponse(p)
	ApplyOwnerPhonePrivacyFromCtx(ctx, resp)
	return resp, nil
}

func validateListFilters(q ListPropertiesQuery) error {
	if q.Status != "" && !IsValidStatus(q.Status) {
		return errormap.New(400, "invalid status filter", errormap.ErrValidation)
	}
	if q.DealType != "" && !IsValidDealType(q.DealType) {
		return errormap.New(400, "invalid dealType filter", errormap.ErrValidation)
	}
	if q.PropertyType != "" && !IsValidPropertyType(q.PropertyType) {
		return errormap.New(400, "invalid propertyType filter", errormap.ErrValidation)
	}
	if q.UsageType != "" && !IsValidUsageType(q.UsageType) {
		return errormap.New(400, "invalid usageType filter", errormap.ErrValidation)
	}
	for _, u := range q.UsageTypes {
		if !IsValidUsageType(u) {
			return errormap.New(400, "invalid usageTypes filter", errormap.ErrValidation)
		}
	}
	if q.SectionUsage != "" && !IsValidUsageType(q.SectionUsage) {
		return errormap.New(400, "invalid sectionUsage filter", errormap.ErrValidation)
	}
	return nil
}

func (s *service) List(ctx context.Context, q ListPropertiesQuery) (*PaginatedPropertiesResponse, error) {
	if err := validateListFilters(q); err != nil {
		return nil, err
	}
	q.ViewerID = requestctx.UserID(ctx)
	q.ViewerRole = requestctx.UserRole(ctx)
	items, total, err := s.repo.List(ctx, q)
	if err != nil {
		return nil, err
	}
	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 10
	}
	data := ToResponseList(items)
	ApplyOwnerPhonePrivacyListFromCtx(ctx, data)
	for _, item := range data {
		stripOwnershipAuditUnlessSuperAdmin(ctx, item)
	}
	return &PaginatedPropertiesResponse{
		Data:       data,
		Pagination: BuildPagination(page, limit, total),
	}, nil
}

func (s *service) UploadImages(ctx context.Context, propertyID string, files []UploadedFile) (*UploadImagesResponse, error) {
	if s.store == nil {
		return nil, errormap.ErrInternal
	}
	if len(files) == 0 {
		return nil, errormap.New(400, "at least one image is required (multipart field: images)", errormap.ErrValidation)
	}
	if len(files) > imageproc.MaxFilesPerRequest {
		return nil, errormap.New(400, imageproc.CodeTooManyImages+": maximum "+strconv.Itoa(imageproc.MaxFilesPerRequest)+" images per request", errormap.ErrValidation)
	}

	propertyID = strings.TrimSpace(propertyID)
	if propertyID == "" {
		var err error
		propertyID, err = NewPublicID()
		if err != nil {
			return nil, err
		}
	} else if _, err := storage.SanitizeKeySegment(propertyID); err != nil {
		return nil, errormap.New(400, "invalid property id", errormap.ErrValidation)
	} else if existing, err := s.repo.FindByID(ctx, propertyID); err == nil && existing != nil {
		access := accessFromProperty(existing)
		if !CanManagePropertyFromCtx(ctx, access) {
			return nil, manageForbiddenErr()
		}
	} else if err != nil && !errors.Is(err, errormap.ErrNotFound) {
		return nil, err
	}

	urls := make([]string, 0, len(files))
	for _, f := range files {
		publicPath, err := s.store.SavePropertyImage(propertyID, f.Reader)
		if err != nil {
			return nil, imageproc.MapError(err)
		}
		urls = append(urls, publicPath)
	}
	return &UploadImagesResponse{URLs: urls, PropertyID: propertyID}, nil
}
