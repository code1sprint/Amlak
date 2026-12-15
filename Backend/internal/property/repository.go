package property

import (
	"context"
	"errors"
	"regexp"
	"strings"
	"time"
	"unicode"

	"github.com/soheil/amlak/backend/pkg/database"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

const collectionName = "properties"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	BackfillPublicIDs(ctx context.Context) (int, error)
	BackfillUsageTypes(ctx context.Context) (int, error)
	Create(ctx context.Context, p *Property) error
	FindByID(ctx context.Context, id string) (*Property, error)
	FindByIDs(ctx context.Context, ids []string) ([]*Property, error)
	FindByIDIncludingDeleted(ctx context.Context, id string) (*Property, error)
	FindByCode(ctx context.Context, code string) (*Property, error)
	Update(ctx context.Context, p *Property) error
	Delete(ctx context.Context, id string) error
	SoftDelete(ctx context.Context, id string, deletedBy, deletedByName, deletedByRole, statusAtDelete string) error
	ClearSoftDelete(ctx context.Context, id string) error
	MarkUserPurged(ctx context.Context, id string, at time.Time) error
	ListTrash(ctx context.Context, deletedBy string, page, limit int) ([]*Property, int64, error)
	ListDeletionLog(ctx context.Context, excludeDeletedBy string, page, limit int) ([]*Property, int64, error)
	AutoPurgeExpired(ctx context.Context, olderThan time.Time) (int64, error)
	List(ctx context.Context, q ListPropertiesQuery) ([]*Property, int64, error)
	// ListForMatch returns properties matching hard-filter criteria for lead matching.
	ListForMatch(ctx context.Context, q MatchCandidatesQuery) ([]*Property, error)
	// ListForEmbeddingBackfill returns properties needing (or forced) embedding recompute.
	ListForEmbeddingBackfill(ctx context.Context, limit int, force bool) ([]*Property, error)
	UpdateEmbedding(ctx context.Context, id string, vector []float64, model string, at time.Time) error
	Count(ctx context.Context) (int64, error)
	// MaxCodeNumber returns the highest numeric suffix among P-NNNN codes (0 if none).
	MaxCodeNumber(ctx context.Context) (int64, error)
	DistinctConsultantIDsByOwner(ctx context.Context, ownerCustomerID string) ([]string, error)
	SyncPublishedProperties(ctx context.Context, publishedIDs []string) error
}

type mongoRepository struct {
	col *mongo.Collection
}

type propertyDoc struct {
	OID                     primitive.ObjectID `bson:"_id,omitempty"`
	PublicID                string             `bson:"publicId"`
	Code                    string             `bson:"code"`
	Title                   string             `bson:"title"`
	Address                 string             `bson:"address"`
	City                    string             `bson:"city"`
	District                string             `bson:"district"`
	Area                    float64            `bson:"area"`
	LandArea                float64            `bson:"landArea"`
	VillaStructureType      string             `bson:"villaStructureType"`
	VillaPosition           string             `bson:"villaPosition"`
	LandWidth               float64            `bson:"landWidth"`
	LandDepth               float64            `bson:"landDepth"`
	PassageWidth            float64            `bson:"passageWidth"`
	BuildingDensity         float64            `bson:"buildingDensity"`
	OccupancyRatio          float64            `bson:"occupancyRatio"`
	AllowedFloors           int                `bson:"allowedFloors"`
	LandPlacement           string             `bson:"landPlacement"`
	LandUseType             string             `bson:"landUseType"`
	HasDilapidatedBuilding  bool               `bson:"hasDilapidatedBuilding"`
	ExistingBuildingArea    float64            `bson:"existingBuildingArea"`
	HasMunicipalCorrection  bool               `bson:"hasMunicipalCorrection"`
	MunicipalCorrectionArea float64            `bson:"municipalCorrectionArea"`
	Exchangeable            bool               `bson:"exchangeable"`
	LandSuitabilities       []string           `bson:"landSuitabilities"`
	ConstructionPermit      string             `bson:"constructionPermit"`
	HasThreePhasePower      bool               `bson:"hasThreePhasePower"`
	CommercialGroundFloor   bool               `bson:"commercialGroundFloor"`
	RequiredParkingCount    int                `bson:"requiredParkingCount"`
	IndustrialStructureType string             `bson:"industrialStructureType,omitempty"`
	CeilingHeight           float64            `bson:"ceilingHeight,omitempty"`
	PowerAmperage           int                `bson:"powerAmperage,omitempty"`
	ShopFrontage            float64            `bson:"shopFrontage"`
	ShopFloor               string             `bson:"shopFloor"`
	ShopPlacement           string             `bson:"shopPlacement"`
	ShopTenure              string             `bson:"shopTenure"`
	ShopOccupancy           string             `bson:"shopOccupancy"`
	Price                   float64            `bson:"price"`
	Mortgage                float64            `bson:"mortgage"`
	Rent                    float64            `bson:"rent"`
	RentContractType        string             `bson:"rentContractType"`
	VacancyStatus           string             `bson:"vacancyStatus"`
	LeaseDuration           string             `bson:"leaseDuration"`
	Furnishing              string             `bson:"furnishing"`
	RentConvertible         bool               `bson:"rentConvertible"`
	ConversionRate          float64            `bson:"conversionRate"`
	MonthlyCharge           float64            `bson:"monthlyCharge"`
	RentPaymentDue          string             `bson:"rentPaymentDue"`
	PetsAllowed             string             `bson:"petsAllowed"`
	UtilitiesPayer          string             `bson:"utilitiesPayer"`
	CommercialRentSubject   string             `bson:"commercialRentSubject"`
	PropertyType            string             `bson:"propertyType"`
	Rooms                   int                `bson:"rooms"`
	MasterRooms             int                `bson:"masterRooms"`
	Floor                   int                `bson:"floor"`
	Parking                 bool               `bson:"parking"`
	Elevator                bool               `bson:"elevator"`
	ElevatorType            string             `bson:"elevatorType"`
	Warehouse               bool               `bson:"warehouse"`
	Images                  []string           `bson:"images"`
	Coordinates             Coordinates        `bson:"coordinates"`
	Status                  string             `bson:"status"`
	OwnerCustomerID         string             `bson:"ownerCustomerId"`
	ConsultantID            string             `bson:"consultantId"`
	ConsultantName          string             `bson:"consultantName,omitempty"`
	Description             string             `bson:"description"`
	DealType                string             `bson:"dealType"`
	ListingMode             string             `bson:"listingMode"`
	UsageType               string             `bson:"usageType"`
	UsageTypes              []string           `bson:"usageTypes"`
	UsageSections           []UsageSection     `bson:"usageSections"`
	Province                string             `bson:"province"`
	Street                  string             `bson:"street"`
	Alley                   string             `bson:"alley"`
	Plaque                  string             `bson:"plaque"`
	UnitNumber              string             `bson:"unitNumber"`
	BuildingFloors          int                `bson:"buildingFloors"`
	UnitsPerFloor           string             `bson:"unitsPerFloor"`
	BuildingAge             string             `bson:"buildingAge"`
	FullAddress             string             `bson:"fullAddress"`

	ProjectName            string  `bson:"projectName"`
	DeveloperName          string  `bson:"developerName"`
	ProjectPhase           string  `bson:"projectPhase"`
	UnitUnassigned         bool    `bson:"unitUnassigned"`
	ExpectedDeliveryJalali string  `bson:"expectedDeliveryJalali"`
	ExpectedDeliverySeason string  `bson:"expectedDeliverySeason"`
	ConstructionProgress   string  `bson:"constructionProgress"`
	ProgressPercent        int     `bson:"progressPercent"`
	DownPayment            float64 `bson:"downPayment"`
	InstallmentCount       int     `bson:"installmentCount"`
	InstallmentAmount      float64 `bson:"installmentAmount"`
	DeliveryPayment        float64 `bson:"deliveryPayment"`
	PreSaleContractStatus  string  `bson:"preSaleContractStatus"`
	HasBuildingPermit      bool    `bson:"hasBuildingPermit"`

	PricePerMeter      float64 `bson:"pricePerMeter"`
	PriceNegotiable    bool    `bson:"priceNegotiable"`
	PaymentCash        bool    `bson:"paymentCash"`
	PaymentInstallment bool    `bson:"paymentInstallment"`
	PaymentBarter      bool    `bson:"paymentBarter"`
	PriceNotes         string  `bson:"priceNotes"`

	ArchitectureStyle string `bson:"architectureStyle"`
	ParkingType       string `bson:"parkingType"`
	FacadeMaterial    string `bson:"facadeMaterial"`
	FlooringType      string `bson:"flooringType"`
	CabinetType       string `bson:"cabinetType"`
	GuardName         string `bson:"guardName"`
	GuardPhone        string `bson:"guardPhone"`
	PropertyCondition string `bson:"propertyCondition"`
	UnitPosition      string `bson:"unitPosition"`
	Orientation       string `bson:"orientation"`

	DeedStatuses   []string `bson:"deedStatuses"`
	DeliveryStatus string   `bson:"deliveryStatus"`
	Amenities      []string `bson:"amenities"`

	OwnerName              string   `bson:"ownerName"`
	OwnerMobile            string   `bson:"ownerMobile"`
	IntroductionMethod     string   `bson:"introductionMethod"`
	HideOwnerPhone         bool     `bson:"hideOwnerPhone"`
	FileOwnership          string   `bson:"fileOwnership"`
	FileScope              string   `bson:"fileScope"`
	PublishNationalNetwork bool     `bson:"publishNationalNetwork"`
	PublishToSite          bool     `bson:"publishToSite"`
	SoldAt                 *time.Time `bson:"soldAt,omitempty"`
	IsConfidential         bool     `bson:"isConfidential"`
	FollowerIDs            []string `bson:"followerIds"`
	PrivateNotes           string   `bson:"privateNotes"`
	PublicNotes            string   `bson:"publicNotes"`
	CoverImageIndex        int      `bson:"coverImageIndex"`

	Participation *ParticipationDetails `bson:"participation,omitempty"`

	Embedding      []float64  `bson:"embedding,omitempty"`
	EmbeddingModel string     `bson:"embeddingModel,omitempty"`
	EmbeddedAt     *time.Time `bson:"embeddedAt,omitempty"`

	CreatedAt time.Time `bson:"createdAt"`
	UpdatedAt time.Time `bson:"updatedAt"`

	DeletedAt      *time.Time `bson:"deletedAt,omitempty"`
	DeletedBy      string     `bson:"deletedBy,omitempty"`
	DeletedByName  string     `bson:"deletedByName,omitempty"`
	DeletedByRole  string     `bson:"deletedByRole,omitempty"`
	UserPurgedAt   *time.Time `bson:"userPurgedAt,omitempty"`
	StatusAtDelete string     `bson:"statusAtDelete,omitempty"`

	OriginalConsultantID   string     `bson:"originalConsultantId,omitempty"`
	OriginalConsultantName string     `bson:"originalConsultantName,omitempty"`
	OwnershipTransferredAt *time.Time `bson:"ownershipTransferredAt,omitempty"`
	OwnershipTransferredBy string     `bson:"ownershipTransferredBy,omitempty"`
}

func NewRepository(db *database.Mongo) Repository {
	if db == nil {
		return &mongoRepository{}
	}
	return &mongoRepository{col: db.Collection(collectionName)}
}

func (r *mongoRepository) EnsureIndexes(ctx context.Context) error {
	if r.col == nil {
		return nil
	}
	_, err := r.col.Indexes().CreateMany(ctx, []mongo.IndexModel{
		{
			Keys:    bson.D{{Key: "publicId", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{
			Keys:    bson.D{{Key: "code", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{Keys: bson.D{{Key: "status", Value: 1}}},
		{Keys: bson.D{{Key: "dealType", Value: 1}}},
		{Keys: bson.D{{Key: "propertyType", Value: 1}}},
		{Keys: bson.D{{Key: "usageType", Value: 1}}},
		{Keys: bson.D{{Key: "usageTypes", Value: 1}}},
		{Keys: bson.D{{Key: "usageSections.usage", Value: 1}}},
		{Keys: bson.D{{Key: "ownerCustomerId", Value: 1}}},
		{Keys: bson.D{{Key: "consultantId", Value: 1}}},
		{Keys: bson.D{{Key: "province", Value: 1}}},
		{Keys: bson.D{{Key: "city", Value: 1}}},
		{Keys: bson.D{{Key: "createdAt", Value: -1}}},
		{Keys: bson.D{{Key: "deletedAt", Value: 1}}},
		{Keys: bson.D{{Key: "deletedBy", Value: 1}}},
		{Keys: bson.D{{Key: "userPurgedAt", Value: 1}}},
	})
	return err
}

// BackfillPublicIDs assigns crypto publicId to legacy documents that lack one.
func (r *mongoRepository) BackfillPublicIDs(ctx context.Context) (int, error) {
	if r.col == nil {
		return 0, nil
	}
	filter := bson.M{
		"$or": []bson.M{
			{"publicId": bson.M{"$exists": false}},
			{"publicId": ""},
			{"publicId": nil},
		},
	}
	cur, err := r.col.Find(ctx, filter)
	if err != nil {
		return 0, err
	}
	defer cur.Close(ctx)

	updated := 0
	for cur.Next(ctx) {
		var doc propertyDoc
		if err := cur.Decode(&doc); err != nil {
			return updated, err
		}
		pid, err := NewPublicID()
		if err != nil {
			return updated, err
		}
		res, err := r.col.UpdateOne(ctx,
			bson.M{"_id": doc.OID},
			bson.M{"$set": bson.M{"publicId": pid}},
		)
		if err != nil {
			return updated, err
		}
		if res.ModifiedCount > 0 {
			updated++
		}
	}
	return updated, cur.Err()
}

// BackfillUsageTypes copies legacy usageType into usageTypes when the array is missing.
func (r *mongoRepository) BackfillUsageTypes(ctx context.Context) (int, error) {
	if r.col == nil {
		return 0, nil
	}
	filter := bson.M{
		"$and": []bson.M{
			{"usageType": bson.M{"$exists": true, "$nin": []interface{}{"", nil}}},
			{"$or": []bson.M{
				{"usageTypes": bson.M{"$exists": false}},
				{"usageTypes": nil},
				{"usageTypes": bson.A{}},
			}},
		},
	}
	cur, err := r.col.Find(ctx, filter)
	if err != nil {
		return 0, err
	}
	defer cur.Close(ctx)

	updated := 0
	for cur.Next(ctx) {
		var doc propertyDoc
		if err := cur.Decode(&doc); err != nil {
			return updated, err
		}
		primary := strings.TrimSpace(doc.UsageType)
		if primary == "" {
			continue
		}
		res, err := r.col.UpdateOne(ctx,
			bson.M{"_id": doc.OID},
			bson.M{"$set": bson.M{"usageTypes": []string{primary}}},
		)
		if err != nil {
			return updated, err
		}
		if res.ModifiedCount > 0 {
			updated++
		}
	}
	return updated, cur.Err()
}

func (r *mongoRepository) Create(ctx context.Context, p *Property) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	if strings.TrimSpace(p.ID) == "" {
		pid, err := NewPublicID()
		if err != nil {
			return err
		}
		p.ID = pid
	}
	doc := toDoc(p)
	if doc.OID.IsZero() {
		doc.OID = primitive.NewObjectID()
	}
	doc.PublicID = p.ID
	_, err := r.col.InsertOne(ctx, doc)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return errormap.ErrConflict
		}
		return err
	}
	return nil
}

func (r *mongoRepository) FindByID(ctx context.Context, id string) (*Property, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return nil, errormap.ErrNotFound
	}
	var doc propertyDoc
	err := r.col.FindOne(ctx, bson.M{"publicId": id, "deletedAt": nil}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) FindByIDs(ctx context.Context, ids []string) ([]*Property, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	ids = normalizeIDs(ids, 0)
	if len(ids) == 0 {
		return nil, nil
	}
	cur, err := r.col.Find(ctx, bson.M{"publicId": bson.M{"$in": ids}, "deletedAt": nil})
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	byID := make(map[string]*Property, len(ids))
	for cur.Next(ctx) {
		var doc propertyDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		p := fromDoc(&doc)
		byID[p.ID] = p
	}
	if err := cur.Err(); err != nil {
		return nil, err
	}
	out := make([]*Property, 0, len(ids))
	for _, id := range ids {
		if p := byID[id]; p != nil {
			out = append(out, p)
		}
	}
	return out, nil
}

func (r *mongoRepository) FindByIDIncludingDeleted(ctx context.Context, id string) (*Property, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return nil, errormap.ErrNotFound
	}
	var doc propertyDoc
	err := r.col.FindOne(ctx, bson.M{"publicId": id}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) FindByCode(ctx context.Context, code string) (*Property, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	var doc propertyDoc
	err := r.col.FindOne(ctx, bson.M{"code": strings.TrimSpace(code), "deletedAt": nil}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) Update(ctx context.Context, p *Property) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	publicID := strings.TrimSpace(p.ID)
	if publicID == "" {
		return errormap.ErrNotFound
	}
	var existing propertyDoc
	err := r.col.FindOne(ctx, bson.M{"publicId": publicID}).Decode(&existing)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return errormap.ErrNotFound
		}
		return err
	}
	p.UpdatedAt = time.Now().UTC()
	doc := toDoc(p)
	doc.OID = existing.OID
	doc.PublicID = publicID
	res, err := r.col.ReplaceOne(ctx, bson.M{"_id": existing.OID}, doc)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return errormap.ErrConflict
		}
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) SoftDelete(ctx context.Context, id string, deletedBy, deletedByName, deletedByRole, statusAtDelete string) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return errormap.ErrNotFound
	}
	now := time.Now().UTC()
	res, err := r.col.UpdateOne(ctx,
		bson.M{"publicId": id, "deletedAt": nil},
		bson.M{"$set": bson.M{
			"deletedAt":      now,
			"deletedBy":      deletedBy,
			"deletedByName":  deletedByName,
			"deletedByRole":  deletedByRole,
			"statusAtDelete": statusAtDelete,
			"userPurgedAt":   nil,
			"updatedAt":      now,
		}},
	)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) ClearSoftDelete(ctx context.Context, id string) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return errormap.ErrNotFound
	}
	now := time.Now().UTC()
	res, err := r.col.UpdateOne(ctx,
		bson.M{"publicId": id},
		bson.M{
			"$unset": bson.M{
				"deletedAt":      "",
				"deletedBy":      "",
				"deletedByName":  "",
				"deletedByRole":  "",
				"userPurgedAt":   "",
				"statusAtDelete": "",
			},
			"$set": bson.M{"updatedAt": now},
		},
	)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) MarkUserPurged(ctx context.Context, id string, at time.Time) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return errormap.ErrNotFound
	}
	res, err := r.col.UpdateOne(ctx,
		bson.M{"publicId": id, "deletedAt": bson.M{"$ne": nil}, "userPurgedAt": nil},
		bson.M{"$set": bson.M{"userPurgedAt": at.UTC(), "updatedAt": at.UTC()}},
	)
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) ListTrash(ctx context.Context, deletedBy string, page, limit int) ([]*Property, int64, error) {
	if r.col == nil {
		return nil, 0, errormap.ErrInternal
	}
	filter := bson.M{
		"deletedAt":    bson.M{"$ne": nil},
		"deletedBy":    deletedBy,
		"userPurgedAt": nil,
	}
	return r.listFiltered(ctx, filter, page, limit, "deletedAt")
}

func (r *mongoRepository) ListDeletionLog(ctx context.Context, excludeDeletedBy string, page, limit int) ([]*Property, int64, error) {
	if r.col == nil {
		return nil, 0, errormap.ErrInternal
	}
	filter := bson.M{
		"deletedAt": bson.M{"$ne": nil},
		"deletedBy": bson.M{"$ne": excludeDeletedBy},
	}
	return r.listFiltered(ctx, filter, page, limit, "deletedAt")
}

func (r *mongoRepository) AutoPurgeExpired(ctx context.Context, olderThan time.Time) (int64, error) {
	if r.col == nil {
		return 0, nil
	}
	res, err := r.col.UpdateMany(ctx,
		bson.M{
			"deletedAt":     bson.M{"$ne": nil, "$lte": olderThan},
			"userPurgedAt":  nil,
			"deletedByRole": bson.M{"$ne": "SUPER_ADMIN"},
		},
		bson.M{"$set": bson.M{"userPurgedAt": time.Now().UTC()}},
	)
	if err != nil {
		return 0, err
	}
	return res.ModifiedCount, nil
}

func (r *mongoRepository) listFiltered(ctx context.Context, filter bson.M, page, limit int, sortField string) ([]*Property, int64, error) {
	total, err := r.col.CountDocuments(ctx, filter)
	if err != nil {
		return nil, 0, err
	}
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 10
	}
	if limit > 100 {
		limit = 100
	}
	skip := int64((page - 1) * limit)
	opts := options.Find().SetSkip(skip).SetLimit(int64(limit)).SetSort(bson.D{{Key: sortField, Value: -1}})
	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, 0, err
	}
	defer cur.Close(ctx)
	var items []*Property
	for cur.Next(ctx) {
		var doc propertyDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, 0, err
		}
		items = append(items, fromDoc(&doc))
	}
	return items, total, cur.Err()
}

func (r *mongoRepository) Delete(ctx context.Context, id string) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return errormap.ErrNotFound
	}
	res, err := r.col.DeleteOne(ctx, bson.M{"publicId": id})
	if err != nil {
		return err
	}
	if res.DeletedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func (r *mongoRepository) Count(ctx context.Context) (int64, error) {
	if r.col == nil {
		return 0, errormap.ErrInternal
	}
	return r.col.CountDocuments(ctx, bson.M{"deletedAt": nil})
}

func (r *mongoRepository) MaxCodeNumber(ctx context.Context) (int64, error) {
	if r.col == nil {
		return 0, errormap.ErrInternal
	}
	pipeline := mongo.Pipeline{
		{{Key: "$match", Value: bson.M{"code": bson.M{"$regex": "^P-[0-9]+$"}}}},
		{{Key: "$project", Value: bson.M{
			"n": bson.M{"$convert": bson.M{
				"input":   bson.M{"$substrBytes": bson.A{"$code", 2, 32}},
				"to":      "long",
				"onError": int64(0),
				"onNull":  int64(0),
			}},
		}}},
		{{Key: "$group", Value: bson.M{"_id": nil, "max": bson.M{"$max": "$n"}}}},
	}
	cur, err := r.col.Aggregate(ctx, pipeline)
	if err != nil {
		return 0, err
	}
	defer cur.Close(ctx)

	var row struct {
		Max int64 `bson:"max"`
	}
	if cur.Next(ctx) {
		if err := cur.Decode(&row); err != nil {
			return 0, err
		}
		return row.Max, nil
	}
	if err := cur.Err(); err != nil {
		return 0, err
	}
	return 0, nil
}

func (r *mongoRepository) DistinctConsultantIDsByOwner(ctx context.Context, ownerCustomerID string) ([]string, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	ownerCustomerID = strings.TrimSpace(ownerCustomerID)
	if ownerCustomerID == "" {
		return []string{}, nil
	}
	vals, err := r.col.Distinct(ctx, "consultantId", bson.M{"ownerCustomerId": ownerCustomerID, "deletedAt": nil})
	if err != nil {
		return nil, err
	}
	out := make([]string, 0, len(vals))
	seen := make(map[string]struct{}, len(vals))
	for _, v := range vals {
		id, ok := v.(string)
		if !ok {
			continue
		}
		id = strings.TrimSpace(id)
		if id == "" {
			continue
		}
		if _, exists := seen[id]; exists {
			continue
		}
		seen[id] = struct{}{}
		out = append(out, id)
	}
	return out, nil
}

func (r *mongoRepository) List(ctx context.Context, q ListPropertiesQuery) ([]*Property, int64, error) {
	if r.col == nil {
		return nil, 0, errormap.ErrInternal
	}
	filter := bson.M{"deletedAt": nil}
	if q.Search != "" {
		term := strings.TrimSpace(q.Search)
		pattern := persianFlexibleRegex(term)
		if pattern == "" {
			pattern = regexp.QuoteMeta(term)
		}
		filter["$or"] = []bson.M{
			{"title": bson.M{"$regex": pattern, "$options": "i"}},
			{"code": bson.M{"$regex": regexp.QuoteMeta(term), "$options": "i"}},
			{"address": bson.M{"$regex": pattern, "$options": "i"}},
			{"fullAddress": bson.M{"$regex": pattern, "$options": "i"}},
			{"city": bson.M{"$regex": pattern, "$options": "i"}},
			{"district": bson.M{"$regex": pattern, "$options": "i"}},
			{"province": bson.M{"$regex": pattern, "$options": "i"}},
			{"ownerName": bson.M{"$regex": pattern, "$options": "i"}},
			{"ownerMobile": bson.M{"$regex": regexp.QuoteMeta(term), "$options": "i"}},
		}
	}
	if q.Status != "" {
		filter["status"] = q.Status
	} else if q.ViewerRole != "" && q.ViewerRole != "SUPER_ADMIN" {
		// DRAFT listings are visible only to SUPER_ADMIN.
		filter["status"] = bson.M{"$ne": StatusDraft}
	}
	if q.DealType != "" {
		if q.DealType == DealPreSale {
			// Match source-of-truth dealType and legacy/synced listingMode badges.
			filter = mergeAndFilter(filter, bson.M{
				"$or": []bson.M{
					{"dealType": DealPreSale},
					{"listingMode": ListingModePreSale},
				},
			})
		} else {
			filter["dealType"] = q.DealType
		}
	}
	if q.PropertyType != "" {
		types := PropertyTypesForFilter(q.PropertyType)
		if len(types) == 1 {
			filter["propertyType"] = types[0]
		} else if len(types) > 1 {
			filter["propertyType"] = bson.M{"$in": types}
		}
	}
	for _, clause := range UsageFilterClauses(q.UsageType, q.UsageTypes, q.SectionUsage) {
		filter = mergeAndFilter(filter, clause)
	}
	if q.OwnerCustomerID != "" {
		filter["ownerCustomerId"] = q.OwnerCustomerID
	}
	if q.ConsultantID != "" {
		filter["consultantId"] = q.ConsultantID
	}
	if len(q.IDs) > 0 {
		filter["publicId"] = bson.M{"$in": q.IDs}
	}
	if q.City != "" {
		pattern := persianFlexibleRegex(q.City)
		if pattern == "" {
			pattern = regexp.QuoteMeta(q.City)
		}
		filter["city"] = bson.M{"$regex": pattern, "$options": "i"}
	}
	if q.Province != "" {
		pattern := persianFlexibleRegex(q.Province)
		if pattern == "" {
			pattern = regexp.QuoteMeta(q.Province)
		}
		filter["province"] = bson.M{"$regex": pattern, "$options": "i"}
	}
	if q.District != "" {
		pattern := persianFlexibleRegex(q.District)
		if pattern == "" {
			pattern = regexp.QuoteMeta(q.District)
		}
		filter["district"] = bson.M{"$regex": pattern, "$options": "i"}
	}
	if q.Code != "" {
		filter["code"] = q.Code
	}

	priceFilter := bson.M{}
	if q.MinPrice != nil {
		priceFilter["$gte"] = *q.MinPrice
	}
	if q.MaxPrice != nil {
		priceFilter["$lte"] = *q.MaxPrice
	}
	if len(priceFilter) > 0 {
		filter["price"] = priceFilter
	}

	mortgageFilter := bson.M{}
	if q.MinMortgage != nil {
		mortgageFilter["$gte"] = *q.MinMortgage
	}
	if q.MaxMortgage != nil {
		mortgageFilter["$lte"] = *q.MaxMortgage
	}
	if len(mortgageFilter) > 0 {
		filter["mortgage"] = mortgageFilter
	}

	rentFilter := bson.M{}
	if q.MinRent != nil {
		rentFilter["$gte"] = *q.MinRent
	}
	if q.MaxRent != nil {
		rentFilter["$lte"] = *q.MaxRent
	}
	if len(rentFilter) > 0 {
		filter["rent"] = rentFilter
	}

	areaFilter := bson.M{}
	if q.MinArea != nil {
		areaFilter["$gte"] = *q.MinArea
	}
	if q.MaxArea != nil {
		areaFilter["$lte"] = *q.MaxArea
	}
	if len(areaFilter) > 0 {
		filter["area"] = areaFilter
	}

	if q.Rooms != nil {
		if q.RoomsMin {
			filter["rooms"] = bson.M{"$gte": *q.Rooms}
		} else {
			filter["rooms"] = *q.Rooms
		}
	}
	if q.Parking != nil {
		filter["parking"] = *q.Parking
	}
	if q.Elevator != nil {
		filter["elevator"] = *q.Elevator
	}
	if q.Warehouse != nil {
		filter["warehouse"] = *q.Warehouse
	}

	total, err := r.col.CountDocuments(ctx, filter)
	if err != nil {
		return nil, 0, err
	}

	page := q.Page
	if page < 1 {
		page = 1
	}
	limit := q.Limit
	if limit < 1 {
		limit = 10
	}
	capLimit := 100
	if q.MaxLimit > capLimit {
		capLimit = q.MaxLimit
	}
	if limit > capLimit {
		limit = capLimit
	}
	skip := int64((page - 1) * limit)

	sortField := "createdAt"
	switch q.SortBy {
	case "price":
		sortField = "price"
	case "title":
		sortField = "title"
	case "updatedAt":
		sortField = "updatedAt"
	case "area":
		sortField = "area"
	}
	sortDir := int32(-1)
	if strings.EqualFold(q.SortOrder, "asc") {
		sortDir = 1
	}

	sortDoc := bson.D{{Key: sortField, Value: sortDir}}
	if sortField != "createdAt" {
		sortDoc = append(sortDoc, bson.E{Key: "createdAt", Value: -1})
	}

	opts := options.Find().SetSkip(skip).SetLimit(int64(limit)).SetSort(sortDoc)
	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, 0, err
	}
	defer cur.Close(ctx)

	var items []*Property
	for cur.Next(ctx) {
		var doc propertyDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, 0, err
		}
		items = append(items, fromDoc(&doc))
	}
	return items, total, cur.Err()
}

func (r *mongoRepository) ListForMatch(ctx context.Context, q MatchCandidatesQuery) ([]*Property, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	filter := bson.M{"deletedAt": nil}

	if len(q.Statuses) == 1 {
		filter["status"] = q.Statuses[0]
	} else if len(q.Statuses) > 1 {
		filter["status"] = bson.M{"$in": q.Statuses}
	}

	if len(q.DealTypes) > 0 {
		var dealOr []bson.M
		for _, dt := range q.DealTypes {
			if dt == DealPreSale {
				dealOr = append(dealOr,
					bson.M{"dealType": DealPreSale},
					bson.M{"listingMode": ListingModePreSale},
				)
				continue
			}
			dealOr = append(dealOr, bson.M{"dealType": dt})
		}
		if len(dealOr) == 1 {
			filter = mergeAndFilter(filter, dealOr[0])
		} else if len(dealOr) > 1 {
			filter = mergeAndFilter(filter, bson.M{"$or": dealOr})
		}
	}

	if len(q.PropertyTypes) > 0 {
		hasOldBuilding := false
		for _, pt := range q.PropertyTypes {
			if pt == TypeOldBuilding {
				hasOldBuilding = true
				break
			}
		}
		if hasOldBuilding {
			typeOr := []bson.M{
				{"propertyType": bson.M{"$in": q.PropertyTypes}},
				{
					"propertyType": TypeLand,
					"$or": []bson.M{
						{"hasDilapidatedBuilding": true},
						{"existingBuildingArea": bson.M{"$gt": 0}},
						{"propertyCondition": ConditionDilapidated},
					},
				},
				{
					"propertyType":      bson.M{"$in": []string{TypeHouse, TypeVilla}},
					"propertyCondition": ConditionDilapidated,
				},
			}
			filter = mergeAndFilter(filter, bson.M{"$or": typeOr})
		} else if len(q.PropertyTypes) == 1 {
			filter["propertyType"] = q.PropertyTypes[0]
		} else {
			filter["propertyType"] = bson.M{"$in": q.PropertyTypes}
		}
	}

	if len(q.PreferredAreas) > 0 {
		var areaOr []bson.M
		for _, area := range q.PreferredAreas {
			area = strings.TrimSpace(area)
			if area == "" {
				continue
			}
			pattern := persianFlexibleRegex(area)
			if pattern == "" {
				pattern = regexp.QuoteMeta(area)
			}
			areaOr = append(areaOr,
				bson.M{"district": bson.M{"$regex": pattern, "$options": "i"}},
				bson.M{"city": bson.M{"$regex": pattern, "$options": "i"}},
			)
		}
		if len(areaOr) > 0 {
			filter = mergeAndFilter(filter, bson.M{"$or": areaOr})
		}
	}

	priceFilter := bson.M{}
	if q.MinPrice != nil {
		priceFilter["$gte"] = *q.MinPrice
	}
	if q.MaxPrice != nil {
		priceFilter["$lte"] = *q.MaxPrice
	}
	if len(priceFilter) > 0 {
		filter["price"] = priceFilter
	}
	if q.MaxMortgage != nil {
		filter["mortgage"] = bson.M{"$lte": *q.MaxMortgage}
	}
	if q.MaxRent != nil {
		filter["rent"] = bson.M{"$lte": *q.MaxRent}
	}

	areaFilter := bson.M{}
	if q.MinArea != nil {
		areaFilter["$gte"] = *q.MinArea
	}
	if q.MaxArea != nil {
		areaFilter["$lte"] = *q.MaxArea
	}
	if len(areaFilter) > 0 {
		filter["area"] = areaFilter
	}
	if q.RoomsMin != nil {
		roomsClause := bson.M{
			"$or": []bson.M{
				{"rooms": bson.M{"$gte": *q.RoomsMin}},
				{"propertyType": bson.M{"$in": nonRoomMatchPropertyTypes()}},
			},
		}
		filter = mergeAndFilter(filter, roomsClause)
	}

	limit := q.Limit
	if limit < 1 {
		limit = 200
	}
	if limit > 500 {
		limit = 500
	}

	// Secondary _id sort makes the scan window deterministic when updatedAt ties.
	opts := options.Find().SetLimit(int64(limit)).SetSort(bson.D{
		{Key: "updatedAt", Value: -1},
		{Key: "_id", Value: 1},
	})
	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var items []*Property
	for cur.Next(ctx) {
		var doc propertyDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		items = append(items, fromDoc(&doc))
	}
	return items, cur.Err()
}

func (r *mongoRepository) ListForEmbeddingBackfill(ctx context.Context, limit int, force bool) ([]*Property, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	if limit < 1 {
		limit = 50
	}
	if limit > 200 {
		limit = 200
	}
	filter := bson.M{"deletedAt": nil}
	if !force {
		filter["$or"] = []bson.M{
			{"embedding": bson.M{"$exists": false}},
			{"embedding": bson.M{"$size": 0}},
			{"embedding": nil},
			{"embeddingModel": bson.M{"$ne": DefaultEmbeddingModel}},
		}
	}
	opts := options.Find().SetLimit(int64(limit)).SetSort(bson.D{{Key: "updatedAt", Value: -1}})
	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)
	var items []*Property
	for cur.Next(ctx) {
		var doc propertyDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, err
		}
		items = append(items, fromDoc(&doc))
	}
	return items, cur.Err()
}

func (r *mongoRepository) UpdateEmbedding(ctx context.Context, id string, vector []float64, model string, at time.Time) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return errormap.ErrBadRequest
	}
	if at.IsZero() {
		at = time.Now().UTC()
	}
	res, err := r.col.UpdateOne(ctx, bson.M{"publicId": id, "deletedAt": nil}, bson.M{
		"$set": bson.M{
			"embedding":      vector,
			"embeddingModel": strings.TrimSpace(model),
			"embeddedAt":     at.UTC(),
		},
	})
	if err != nil {
		return err
	}
	if res.MatchedCount == 0 {
		return errormap.ErrNotFound
	}
	return nil
}

func toDoc(p *Property) *propertyDoc {
	doc := &propertyDoc{
		PublicID:                strings.TrimSpace(p.ID),
		Code:                    strings.TrimSpace(p.Code),
		Title:                   strings.TrimSpace(p.Title),
		Address:                 strings.TrimSpace(p.Address),
		City:                    strings.TrimSpace(p.City),
		District:                strings.TrimSpace(p.District),
		Area:                    p.Area,
		LandArea:                p.LandArea,
		VillaStructureType:      strings.TrimSpace(p.VillaStructureType),
		VillaPosition:           strings.TrimSpace(p.VillaPosition),
		LandWidth:               p.LandWidth,
		LandDepth:               p.LandDepth,
		PassageWidth:            p.PassageWidth,
		BuildingDensity:         p.BuildingDensity,
		OccupancyRatio:          p.OccupancyRatio,
		AllowedFloors:           p.AllowedFloors,
		LandPlacement:           strings.TrimSpace(p.LandPlacement),
		LandUseType:             strings.TrimSpace(p.LandUseType),
		HasDilapidatedBuilding:  p.HasDilapidatedBuilding,
		ExistingBuildingArea:    p.ExistingBuildingArea,
		HasMunicipalCorrection:  p.HasMunicipalCorrection,
		MunicipalCorrectionArea: p.MunicipalCorrectionArea,
		Exchangeable:            p.Exchangeable,
		LandSuitabilities:       stringSlicesOrEmpty(p.LandSuitabilities),
		ConstructionPermit:      strings.TrimSpace(p.ConstructionPermit),
		HasThreePhasePower:      p.HasThreePhasePower,
		CommercialGroundFloor:   p.CommercialGroundFloor,
		RequiredParkingCount:    p.RequiredParkingCount,
		IndustrialStructureType: strings.TrimSpace(p.IndustrialStructureType),
		CeilingHeight:           p.CeilingHeight,
		PowerAmperage:           p.PowerAmperage,
		ShopFrontage:            p.ShopFrontage,
		ShopFloor:               strings.TrimSpace(p.ShopFloor),
		ShopPlacement:           strings.TrimSpace(p.ShopPlacement),
		ShopTenure:              strings.TrimSpace(p.ShopTenure),
		ShopOccupancy:           strings.TrimSpace(p.ShopOccupancy),
		Price:                   p.Price,
		Mortgage:                p.Mortgage,
		Rent:                    p.Rent,
		RentContractType:        strings.TrimSpace(p.RentContractType),
		VacancyStatus:           strings.TrimSpace(p.VacancyStatus),
		LeaseDuration:           strings.TrimSpace(p.LeaseDuration),
		Furnishing:              strings.TrimSpace(p.Furnishing),
		RentConvertible:         p.RentConvertible,
		ConversionRate:          p.ConversionRate,
		MonthlyCharge:           p.MonthlyCharge,
		RentPaymentDue:          strings.TrimSpace(p.RentPaymentDue),
		PetsAllowed:             strings.TrimSpace(p.PetsAllowed),
		UtilitiesPayer:          strings.TrimSpace(p.UtilitiesPayer),
		CommercialRentSubject:   strings.TrimSpace(p.CommercialRentSubject),
		PropertyType:            p.PropertyType,
		Rooms:                   p.Rooms,
		MasterRooms:             p.MasterRooms,
		Floor:                   p.Floor,
		Parking:                 p.Parking,
		Elevator:                p.Elevator,
		ElevatorType:            strings.TrimSpace(p.ElevatorType),
		Warehouse:               p.Warehouse,
		Images:                  stringSlicesOrEmpty(p.Images),
		Coordinates:             p.Coordinates,
		Status:                  p.Status,
		OwnerCustomerID:         strings.TrimSpace(p.OwnerCustomerID),
		ConsultantID:            strings.TrimSpace(p.ConsultantID),
		ConsultantName:          strings.TrimSpace(p.ConsultantName),
		Description:             p.Description,
		DealType:                p.DealType,
		ListingMode:             strings.TrimSpace(p.ListingMode),
		UsageType:               strings.TrimSpace(p.UsageType),
		UsageTypes:              stringSlicesOrEmpty(p.UsageTypes),
		UsageSections:           cloneUsageSections(p.UsageSections),
		Province:                strings.TrimSpace(p.Province),
		Street:                  strings.TrimSpace(p.Street),
		Alley:                   strings.TrimSpace(p.Alley),
		Plaque:                  strings.TrimSpace(p.Plaque),
		UnitNumber:              strings.TrimSpace(p.UnitNumber),
		BuildingFloors:          p.BuildingFloors,
		UnitsPerFloor:           strings.TrimSpace(p.UnitsPerFloor),
		BuildingAge:             strings.TrimSpace(p.BuildingAge),
		FullAddress:             strings.TrimSpace(p.FullAddress),
		ProjectName:             strings.TrimSpace(p.ProjectName),
		DeveloperName:           strings.TrimSpace(p.DeveloperName),
		ProjectPhase:            strings.TrimSpace(p.ProjectPhase),
		UnitUnassigned:          p.UnitUnassigned,
		ExpectedDeliveryJalali:  strings.TrimSpace(p.ExpectedDeliveryJalali),
		ExpectedDeliverySeason:  strings.TrimSpace(p.ExpectedDeliverySeason),
		ConstructionProgress:    strings.TrimSpace(p.ConstructionProgress),
		ProgressPercent:         p.ProgressPercent,
		DownPayment:             p.DownPayment,
		InstallmentCount:        p.InstallmentCount,
		InstallmentAmount:       p.InstallmentAmount,
		DeliveryPayment:         p.DeliveryPayment,
		PreSaleContractStatus:   strings.TrimSpace(p.PreSaleContractStatus),
		HasBuildingPermit:       p.HasBuildingPermit,
		PricePerMeter:           p.PricePerMeter,
		PriceNegotiable:         p.PriceNegotiable,
		PaymentCash:             p.PaymentCash,
		PaymentInstallment:      p.PaymentInstallment,
		PaymentBarter:           p.PaymentBarter,
		PriceNotes:              p.PriceNotes,
		ArchitectureStyle:       strings.TrimSpace(p.ArchitectureStyle),
		ParkingType:             strings.TrimSpace(p.ParkingType),
		FacadeMaterial:          strings.TrimSpace(p.FacadeMaterial),
		FlooringType:            strings.TrimSpace(p.FlooringType),
		CabinetType:             strings.TrimSpace(p.CabinetType),
		GuardName:               strings.TrimSpace(p.GuardName),
		GuardPhone:              strings.TrimSpace(p.GuardPhone),
		PropertyCondition:       strings.TrimSpace(p.PropertyCondition),
		UnitPosition:            strings.TrimSpace(p.UnitPosition),
		Orientation:             strings.TrimSpace(p.Orientation),
		DeedStatuses:            stringSlicesOrEmpty(p.DeedStatuses),
		DeliveryStatus:          strings.TrimSpace(p.DeliveryStatus),
		Amenities:               stringSlicesOrEmpty(p.Amenities),
		OwnerName:               strings.TrimSpace(p.OwnerName),
		OwnerMobile:             strings.TrimSpace(p.OwnerMobile),
		IntroductionMethod:      strings.TrimSpace(p.IntroductionMethod),
		HideOwnerPhone:          p.HideOwnerPhone,
		FileOwnership:           strings.TrimSpace(p.FileOwnership),
		FileScope:               strings.TrimSpace(p.FileScope),
		PublishNationalNetwork:  p.PublishNationalNetwork,
		PublishToSite:          p.PublishToSite,
		SoldAt:                 p.SoldAt,
		IsConfidential:          p.IsConfidential,
		FollowerIDs:             stringSlicesOrEmpty(p.FollowerIDs),
		PrivateNotes:            p.PrivateNotes,
		PublicNotes:             p.PublicNotes,
		CoverImageIndex:         p.CoverImageIndex,
		Participation:           cloneParticipation(p.Participation),
		Embedding:               append([]float64(nil), p.Embedding...),
		EmbeddingModel:          strings.TrimSpace(p.EmbeddingModel),
		EmbeddedAt:              p.EmbeddedAt,
		CreatedAt:               p.CreatedAt,
		UpdatedAt:               p.UpdatedAt,
		DeletedAt:               p.DeletedAt,
		DeletedBy:               p.DeletedBy,
		DeletedByName:           p.DeletedByName,
		DeletedByRole:           p.DeletedByRole,
		UserPurgedAt:            p.UserPurgedAt,
		StatusAtDelete:          p.StatusAtDelete,
		OriginalConsultantID:    p.OriginalConsultantID,
		OriginalConsultantName:  p.OriginalConsultantName,
		OwnershipTransferredAt:  p.OwnershipTransferredAt,
		OwnershipTransferredBy:  p.OwnershipTransferredBy,
	}
	return doc
}

func fromDoc(doc *propertyDoc) *Property {
	primary, usages, sections := HydrateUsage(doc.UsageType, doc.UsageTypes, doc.UsageSections)
	return &Property{
		ID:                      doc.PublicID,
		Code:                    doc.Code,
		Title:                   doc.Title,
		Address:                 doc.Address,
		City:                    doc.City,
		District:                doc.District,
		Area:                    doc.Area,
		LandArea:                doc.LandArea,
		VillaStructureType:      doc.VillaStructureType,
		VillaPosition:           doc.VillaPosition,
		LandWidth:               doc.LandWidth,
		LandDepth:               doc.LandDepth,
		PassageWidth:            doc.PassageWidth,
		BuildingDensity:         doc.BuildingDensity,
		OccupancyRatio:          doc.OccupancyRatio,
		AllowedFloors:           doc.AllowedFloors,
		LandPlacement:           doc.LandPlacement,
		LandUseType:             doc.LandUseType,
		HasDilapidatedBuilding:  doc.HasDilapidatedBuilding,
		ExistingBuildingArea:    doc.ExistingBuildingArea,
		HasMunicipalCorrection:  doc.HasMunicipalCorrection,
		MunicipalCorrectionArea: doc.MunicipalCorrectionArea,
		Exchangeable:            doc.Exchangeable,
		LandSuitabilities:       stringSlicesOrEmpty(doc.LandSuitabilities),
		ConstructionPermit:      doc.ConstructionPermit,
		HasThreePhasePower:      doc.HasThreePhasePower,
		CommercialGroundFloor:   doc.CommercialGroundFloor,
		RequiredParkingCount:    doc.RequiredParkingCount,
		IndustrialStructureType: doc.IndustrialStructureType,
		CeilingHeight:           doc.CeilingHeight,
		PowerAmperage:           doc.PowerAmperage,
		ShopFrontage:            doc.ShopFrontage,
		ShopFloor:               doc.ShopFloor,
		ShopPlacement:           doc.ShopPlacement,
		ShopTenure:              doc.ShopTenure,
		ShopOccupancy:           doc.ShopOccupancy,
		Price:                   doc.Price,
		Mortgage:                doc.Mortgage,
		Rent:                    doc.Rent,
		RentContractType:        doc.RentContractType,
		VacancyStatus:           doc.VacancyStatus,
		LeaseDuration:           doc.LeaseDuration,
		Furnishing:              doc.Furnishing,
		RentConvertible:         doc.RentConvertible,
		ConversionRate:          doc.ConversionRate,
		MonthlyCharge:           doc.MonthlyCharge,
		RentPaymentDue:          doc.RentPaymentDue,
		PetsAllowed:             doc.PetsAllowed,
		UtilitiesPayer:          doc.UtilitiesPayer,
		CommercialRentSubject:   doc.CommercialRentSubject,
		PropertyType:            doc.PropertyType,
		Rooms:                   doc.Rooms,
		MasterRooms:             doc.MasterRooms,
		Floor:                   doc.Floor,
		Parking:                 doc.Parking,
		Elevator:                doc.Elevator,
		ElevatorType:            doc.ElevatorType,
		Warehouse:               doc.Warehouse,
		Images:                  stringSlicesOrEmpty(doc.Images),
		Coordinates:             doc.Coordinates,
		Status:                  doc.Status,
		OwnerCustomerID:         doc.OwnerCustomerID,
		ConsultantID:            doc.ConsultantID,
		ConsultantName:          doc.ConsultantName,
		Description:             doc.Description,
		DealType:                doc.DealType,
		ListingMode:             doc.ListingMode,
		UsageType:               primary,
		UsageTypes:              usages,
		UsageSections:           sections,
		Province:                doc.Province,
		Street:                  doc.Street,
		Alley:                   doc.Alley,
		Plaque:                  doc.Plaque,
		UnitNumber:              doc.UnitNumber,
		BuildingFloors:          doc.BuildingFloors,
		UnitsPerFloor:           doc.UnitsPerFloor,
		BuildingAge:             doc.BuildingAge,
		FullAddress:             doc.FullAddress,
		ProjectName:             doc.ProjectName,
		DeveloperName:           doc.DeveloperName,
		ProjectPhase:            doc.ProjectPhase,
		UnitUnassigned:          doc.UnitUnassigned,
		ExpectedDeliveryJalali:  doc.ExpectedDeliveryJalali,
		ExpectedDeliverySeason:  doc.ExpectedDeliverySeason,
		ConstructionProgress:    doc.ConstructionProgress,
		ProgressPercent:         doc.ProgressPercent,
		DownPayment:             doc.DownPayment,
		InstallmentCount:        doc.InstallmentCount,
		InstallmentAmount:       doc.InstallmentAmount,
		DeliveryPayment:         doc.DeliveryPayment,
		PreSaleContractStatus:   doc.PreSaleContractStatus,
		HasBuildingPermit:       doc.HasBuildingPermit,
		PricePerMeter:           doc.PricePerMeter,
		PriceNegotiable:         doc.PriceNegotiable,
		PaymentCash:             doc.PaymentCash,
		PaymentInstallment:      doc.PaymentInstallment,
		PaymentBarter:           doc.PaymentBarter,
		PriceNotes:              doc.PriceNotes,
		ArchitectureStyle:       doc.ArchitectureStyle,
		ParkingType:             doc.ParkingType,
		FacadeMaterial:          doc.FacadeMaterial,
		FlooringType:            doc.FlooringType,
		CabinetType:             doc.CabinetType,
		GuardName:               doc.GuardName,
		GuardPhone:              doc.GuardPhone,
		PropertyCondition:       doc.PropertyCondition,
		UnitPosition:            doc.UnitPosition,
		Orientation:             doc.Orientation,
		DeedStatuses:            stringSlicesOrEmpty(doc.DeedStatuses),
		DeliveryStatus:          doc.DeliveryStatus,
		Amenities:               stringSlicesOrEmpty(doc.Amenities),
		OwnerName:               doc.OwnerName,
		OwnerMobile:             doc.OwnerMobile,
		IntroductionMethod:      doc.IntroductionMethod,
		HideOwnerPhone:          doc.HideOwnerPhone,
		FileOwnership:           doc.FileOwnership,
		FileScope:               doc.FileScope,
		PublishNationalNetwork:  doc.PublishNationalNetwork,
		PublishToSite:          doc.PublishToSite,
		SoldAt:                 doc.SoldAt,
		IsConfidential:          doc.IsConfidential,
		FollowerIDs:             stringSlicesOrEmpty(doc.FollowerIDs),
		PrivateNotes:            doc.PrivateNotes,
		PublicNotes:             doc.PublicNotes,
		CoverImageIndex:         doc.CoverImageIndex,
		Participation:           cloneParticipation(doc.Participation),
		Embedding:               append([]float64(nil), doc.Embedding...),
		EmbeddingModel:          doc.EmbeddingModel,
		EmbeddedAt:              doc.EmbeddedAt,
		CreatedAt:               doc.CreatedAt,
		UpdatedAt:               doc.UpdatedAt,
		DeletedAt:               doc.DeletedAt,
		DeletedBy:               doc.DeletedBy,
		DeletedByName:           doc.DeletedByName,
		DeletedByRole:           doc.DeletedByRole,
		UserPurgedAt:            doc.UserPurgedAt,
		StatusAtDelete:          doc.StatusAtDelete,
		OriginalConsultantID:    doc.OriginalConsultantID,
		OriginalConsultantName:  doc.OriginalConsultantName,
		OwnershipTransferredAt:  doc.OwnershipTransferredAt,
		OwnershipTransferredBy:  doc.OwnershipTransferredBy,
	}
}

func nonRoomMatchPropertyTypes() []string {
	return []string{TypeLand, TypeShop, TypeOldBuilding, TypeIndustrial}
}

func mergeAndFilter(filter, extra bson.M) bson.M {
	if len(extra) == 0 {
		return filter
	}
	if existing, ok := filter["$and"].([]bson.M); ok {
		if len(filter) == 1 {
			return bson.M{"$and": append(existing, extra)}
		}
		other := bson.M{}
		for k, v := range filter {
			if k != "$and" {
				other[k] = v
			}
		}
		return bson.M{"$and": append(existing, other, extra)}
	}
	return bson.M{"$and": []bson.M{filter, extra}}
}

// persianFlexibleRegex converts Persian/Arabic text into a PCRE-compatible regex
// pattern that flexibly matches half-spaces (ZWNJ), regular spaces, dashes, and
// common letter variations (ی/ي/ى, ک/ك, ا/آ/أ/إ, ه/ة).
func persianFlexibleRegex(term string) string {
	term = strings.TrimSpace(term)
	if term == "" {
		return ""
	}
	term = strings.ReplaceAll(term, "ي", "ی")
	term = strings.ReplaceAll(term, "ك", "ک")

	tokens := strings.FieldsFunc(term, func(r rune) bool {
		return unicode.IsSpace(r) || r == '\u200c' || r == '-' || r == '_'
	})
	if len(tokens) == 0 {
		return ""
	}

	parts := make([]string, 0, len(tokens))
	for _, tok := range tokens {
		var b strings.Builder
		for _, r := range tok {
			switch r {
			case 'ا', 'آ', 'أ', 'إ':
				b.WriteString("[اآأإ]")
			case 'ی', 'ي', 'ى':
				b.WriteString("[یيى]")
			case 'ک', 'ك':
				b.WriteString("[کك]")
			case 'ه', 'ة':
				b.WriteString("[هة]")
			default:
				b.WriteString(regexp.QuoteMeta(string(r)))
			}
		}
		parts = append(parts, b.String())
	}

	return strings.Join(parts, ".*")
}

func (r *mongoRepository) SyncPublishedProperties(ctx context.Context, publishedIDs []string) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	publishedIDs = normalizeIDs(publishedIDs, 0)
	now := time.Now().UTC()

	if len(publishedIDs) > 0 {
		_, err := r.col.UpdateMany(ctx,
			bson.M{"publicId": bson.M{"$in": publishedIDs}},
			bson.M{"$set": bson.M{"publishToSite": true, "updatedAt": now}},
		)
		if err != nil {
			return err
		}
	}

	_, err := r.col.UpdateMany(ctx,
		bson.M{
			"publicId":      bson.M{"$nin": publishedIDs},
			"publishToSite": bson.M{"$ne": false},
		},
		bson.M{"$set": bson.M{"publishToSite": false, "updatedAt": now}},
	)
	return err
}



