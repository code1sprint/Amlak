package property

import (
	"context"
	"errors"
	"strings"
	"time"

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
	Create(ctx context.Context, p *Property) error
	FindByID(ctx context.Context, id string) (*Property, error)
	FindByCode(ctx context.Context, code string) (*Property, error)
	Update(ctx context.Context, p *Property) error
	Delete(ctx context.Context, id string) error
	List(ctx context.Context, q ListPropertiesQuery) ([]*Property, int64, error)
	Count(ctx context.Context) (int64, error)
	// MaxCodeNumber returns the highest numeric suffix among P-NNNN codes (0 if none).
	MaxCodeNumber(ctx context.Context) (int64, error)
	DistinctConsultantIDsByOwner(ctx context.Context, ownerCustomerID string) ([]string, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

type propertyDoc struct {
	OID             primitive.ObjectID `bson:"_id,omitempty"`
	PublicID        string             `bson:"publicId"`
	Code            string             `bson:"code"`
	Title           string             `bson:"title"`
	Address         string             `bson:"address"`
	City            string             `bson:"city"`
	District        string             `bson:"district"`
	Area            float64            `bson:"area"`
	Price           float64            `bson:"price"`
	Mortgage        float64            `bson:"mortgage"`
	Rent            float64            `bson:"rent"`
	PropertyType    string             `bson:"propertyType"`
	Rooms           int                `bson:"rooms"`
	Floor           int                `bson:"floor"`
	Parking         bool               `bson:"parking"`
	Elevator        bool               `bson:"elevator"`
	Warehouse       bool               `bson:"warehouse"`
	Images          []string           `bson:"images"`
	Coordinates     Coordinates        `bson:"coordinates"`
	Status          string             `bson:"status"`
	OwnerCustomerID string             `bson:"ownerCustomerId"`
	ConsultantID    string             `bson:"consultantId"`
	Description     string             `bson:"description"`
	DealType        string             `bson:"dealType"`

	UsageType      string `bson:"usageType"`
	Province       string `bson:"province"`
	Street         string `bson:"street"`
	Alley          string `bson:"alley"`
	Plaque         string `bson:"plaque"`
	UnitNumber     string `bson:"unitNumber"`
	BuildingFloors int    `bson:"buildingFloors"`
	UnitsPerFloor  string `bson:"unitsPerFloor"`
	BuildingAge    string `bson:"buildingAge"`
	FullAddress    string `bson:"fullAddress"`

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
	IsConfidential         bool     `bson:"isConfidential"`
	FollowerIDs            []string `bson:"followerIds"`
	PrivateNotes           string   `bson:"privateNotes"`
	PublicNotes            string   `bson:"publicNotes"`
	CoverImageIndex        int      `bson:"coverImageIndex"`

	Participation *ParticipationDetails `bson:"participation,omitempty"`

	CreatedAt time.Time `bson:"createdAt"`
	UpdatedAt time.Time `bson:"updatedAt"`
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
		{Keys: bson.D{{Key: "ownerCustomerId", Value: 1}}},
		{Keys: bson.D{{Key: "consultantId", Value: 1}}},
		{Keys: bson.D{{Key: "province", Value: 1}}},
		{Keys: bson.D{{Key: "city", Value: 1}}},
		{Keys: bson.D{{Key: "createdAt", Value: -1}}},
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
	err := r.col.FindOne(ctx, bson.M{"code": strings.TrimSpace(code)}).Decode(&doc)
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
	return r.col.CountDocuments(ctx, bson.M{})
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
	vals, err := r.col.Distinct(ctx, "consultantId", bson.M{"ownerCustomerId": ownerCustomerID})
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
	filter := bson.M{}
	if q.Search != "" {
		term := strings.TrimSpace(q.Search)
		filter["$or"] = []bson.M{
			{"title": bson.M{"$regex": term, "$options": "i"}},
			{"code": bson.M{"$regex": term, "$options": "i"}},
			{"address": bson.M{"$regex": term, "$options": "i"}},
			{"fullAddress": bson.M{"$regex": term, "$options": "i"}},
			{"city": bson.M{"$regex": term, "$options": "i"}},
			{"district": bson.M{"$regex": term, "$options": "i"}},
			{"province": bson.M{"$regex": term, "$options": "i"}},
			{"ownerName": bson.M{"$regex": term, "$options": "i"}},
			{"ownerMobile": bson.M{"$regex": term, "$options": "i"}},
		}
	}
	if q.Status != "" {
		filter["status"] = q.Status
	}
	if q.DealType != "" {
		filter["dealType"] = q.DealType
	}
	if q.PropertyType != "" {
		filter["propertyType"] = q.PropertyType
	}
	if q.OwnerCustomerID != "" {
		filter["ownerCustomerId"] = q.OwnerCustomerID
	}
	if q.ConsultantID != "" {
		filter["consultantId"] = q.ConsultantID
	}
	if q.City != "" {
		filter["city"] = q.City
	}
	if q.Province != "" {
		filter["province"] = q.Province
	}
	if q.District != "" {
		filter["district"] = bson.M{"$regex": q.District, "$options": "i"}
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

	// Hide confidential listings from viewers who are not the assigned consultant or a manager.
	if q.ViewerRole != "" && !IsManagerRole(q.ViewerRole) {
		viewerID := strings.TrimSpace(q.ViewerID)
		confidentialOK := bson.M{"isConfidential": bson.M{"$ne": true}}
		if viewerID != "" {
			confidentialOK = bson.M{
				"$or": []bson.M{
					{"isConfidential": bson.M{"$ne": true}},
					{"isConfidential": true, "consultantId": viewerID},
				},
			}
		}
		if len(filter) == 0 {
			filter = confidentialOK
		} else {
			filter = bson.M{"$and": []bson.M{filter, confidentialOK}}
		}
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
	if limit > 100 {
		limit = 100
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
	}
	sortDir := int32(-1)
	if strings.EqualFold(q.SortOrder, "asc") {
		sortDir = 1
	}

	opts := options.Find().SetSkip(skip).SetLimit(int64(limit)).SetSort(bson.D{{Key: sortField, Value: sortDir}})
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

func toDoc(p *Property) *propertyDoc {
	doc := &propertyDoc{
		PublicID:               strings.TrimSpace(p.ID),
		Code:                   strings.TrimSpace(p.Code),
		Title:                  strings.TrimSpace(p.Title),
		Address:                strings.TrimSpace(p.Address),
		City:                   strings.TrimSpace(p.City),
		District:               strings.TrimSpace(p.District),
		Area:                   p.Area,
		Price:                  p.Price,
		Mortgage:               p.Mortgage,
		Rent:                   p.Rent,
		PropertyType:           p.PropertyType,
		Rooms:                  p.Rooms,
		Floor:                  p.Floor,
		Parking:                p.Parking,
		Elevator:               p.Elevator,
		Warehouse:              p.Warehouse,
		Images:                 stringSlicesOrEmpty(p.Images),
		Coordinates:            p.Coordinates,
		Status:                 p.Status,
		OwnerCustomerID:        strings.TrimSpace(p.OwnerCustomerID),
		ConsultantID:           strings.TrimSpace(p.ConsultantID),
		Description:            p.Description,
		DealType:               p.DealType,
		UsageType:              strings.TrimSpace(p.UsageType),
		Province:               strings.TrimSpace(p.Province),
		Street:                 strings.TrimSpace(p.Street),
		Alley:                  strings.TrimSpace(p.Alley),
		Plaque:                 strings.TrimSpace(p.Plaque),
		UnitNumber:             strings.TrimSpace(p.UnitNumber),
		BuildingFloors:         p.BuildingFloors,
		UnitsPerFloor:          strings.TrimSpace(p.UnitsPerFloor),
		BuildingAge:            strings.TrimSpace(p.BuildingAge),
		FullAddress:            strings.TrimSpace(p.FullAddress),
		PricePerMeter:          p.PricePerMeter,
		PriceNegotiable:        p.PriceNegotiable,
		PaymentCash:            p.PaymentCash,
		PaymentInstallment:     p.PaymentInstallment,
		PaymentBarter:          p.PaymentBarter,
		PriceNotes:             p.PriceNotes,
		ArchitectureStyle:      strings.TrimSpace(p.ArchitectureStyle),
		ParkingType:            strings.TrimSpace(p.ParkingType),
		FacadeMaterial:         strings.TrimSpace(p.FacadeMaterial),
		FlooringType:           strings.TrimSpace(p.FlooringType),
		CabinetType:            strings.TrimSpace(p.CabinetType),
		GuardName:              strings.TrimSpace(p.GuardName),
		GuardPhone:             strings.TrimSpace(p.GuardPhone),
		PropertyCondition:      strings.TrimSpace(p.PropertyCondition),
		UnitPosition:           strings.TrimSpace(p.UnitPosition),
		DeedStatuses:           stringSlicesOrEmpty(p.DeedStatuses),
		DeliveryStatus:         strings.TrimSpace(p.DeliveryStatus),
		Amenities:              stringSlicesOrEmpty(p.Amenities),
		OwnerName:              strings.TrimSpace(p.OwnerName),
		OwnerMobile:            strings.TrimSpace(p.OwnerMobile),
		IntroductionMethod:     strings.TrimSpace(p.IntroductionMethod),
		HideOwnerPhone:         p.HideOwnerPhone,
		FileOwnership:          strings.TrimSpace(p.FileOwnership),
		FileScope:              strings.TrimSpace(p.FileScope),
		PublishNationalNetwork: p.PublishNationalNetwork,
		IsConfidential:         p.IsConfidential,
		FollowerIDs:            stringSlicesOrEmpty(p.FollowerIDs),
		PrivateNotes:           p.PrivateNotes,
		PublicNotes:            p.PublicNotes,
		CoverImageIndex:        p.CoverImageIndex,
		Participation:          cloneParticipation(p.Participation),
		CreatedAt:              p.CreatedAt,
		UpdatedAt:              p.UpdatedAt,
	}
	return doc
}

func fromDoc(doc *propertyDoc) *Property {
	return &Property{
		ID:                     doc.PublicID,
		Code:                   doc.Code,
		Title:                  doc.Title,
		Address:                doc.Address,
		City:                   doc.City,
		District:               doc.District,
		Area:                   doc.Area,
		Price:                  doc.Price,
		Mortgage:               doc.Mortgage,
		Rent:                   doc.Rent,
		PropertyType:           doc.PropertyType,
		Rooms:                  doc.Rooms,
		Floor:                  doc.Floor,
		Parking:                doc.Parking,
		Elevator:               doc.Elevator,
		Warehouse:              doc.Warehouse,
		Images:                 stringSlicesOrEmpty(doc.Images),
		Coordinates:            doc.Coordinates,
		Status:                 doc.Status,
		OwnerCustomerID:        doc.OwnerCustomerID,
		ConsultantID:           doc.ConsultantID,
		Description:            doc.Description,
		DealType:               doc.DealType,
		UsageType:              doc.UsageType,
		Province:               doc.Province,
		Street:                 doc.Street,
		Alley:                  doc.Alley,
		Plaque:                 doc.Plaque,
		UnitNumber:             doc.UnitNumber,
		BuildingFloors:         doc.BuildingFloors,
		UnitsPerFloor:          doc.UnitsPerFloor,
		BuildingAge:            doc.BuildingAge,
		FullAddress:            doc.FullAddress,
		PricePerMeter:          doc.PricePerMeter,
		PriceNegotiable:        doc.PriceNegotiable,
		PaymentCash:            doc.PaymentCash,
		PaymentInstallment:     doc.PaymentInstallment,
		PaymentBarter:          doc.PaymentBarter,
		PriceNotes:             doc.PriceNotes,
		ArchitectureStyle:      doc.ArchitectureStyle,
		ParkingType:            doc.ParkingType,
		FacadeMaterial:         doc.FacadeMaterial,
		FlooringType:           doc.FlooringType,
		CabinetType:            doc.CabinetType,
		GuardName:              doc.GuardName,
		GuardPhone:             doc.GuardPhone,
		PropertyCondition:      doc.PropertyCondition,
		UnitPosition:           doc.UnitPosition,
		DeedStatuses:           stringSlicesOrEmpty(doc.DeedStatuses),
		DeliveryStatus:         doc.DeliveryStatus,
		Amenities:              stringSlicesOrEmpty(doc.Amenities),
		OwnerName:              doc.OwnerName,
		OwnerMobile:            doc.OwnerMobile,
		IntroductionMethod:     doc.IntroductionMethod,
		HideOwnerPhone:         doc.HideOwnerPhone,
		FileOwnership:          doc.FileOwnership,
		FileScope:              doc.FileScope,
		PublishNationalNetwork: doc.PublishNationalNetwork,
		IsConfidential:         doc.IsConfidential,
		FollowerIDs:            stringSlicesOrEmpty(doc.FollowerIDs),
		PrivateNotes:           doc.PrivateNotes,
		PublicNotes:            doc.PublicNotes,
		CoverImageIndex:        doc.CoverImageIndex,
		Participation:          cloneParticipation(doc.Participation),
		CreatedAt:              doc.CreatedAt,
		UpdatedAt:              doc.UpdatedAt,
	}
}

