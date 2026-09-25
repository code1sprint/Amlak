package deal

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

const collectionName = "deals"

type Repository interface {
	EnsureIndexes(ctx context.Context) error
	MigrateLegacyOpenStatuses(ctx context.Context) error
	Create(ctx context.Context, d *Deal) error
	FindByID(ctx context.Context, id string) (*Deal, error)
	FindByIDIncludingDeleted(ctx context.Context, id string) (*Deal, error)
	FindByCode(ctx context.Context, code string) (*Deal, error)
	Update(ctx context.Context, d *Deal) error
	Delete(ctx context.Context, id string) error
	SoftDelete(ctx context.Context, id string, deletedBy, deletedByName, deletedByRole, statusAtDelete string) error
	ClearSoftDelete(ctx context.Context, id string) error
	MarkUserPurged(ctx context.Context, id string, at time.Time) error
	ListTrash(ctx context.Context, deletedBy string, page, limit int) ([]*Deal, int64, error)
	ListDeletionLog(ctx context.Context, excludeDeletedBy string, page, limit int) ([]*Deal, int64, error)
	AutoPurgeExpired(ctx context.Context, olderThan time.Time) (int64, error)
	List(ctx context.Context, q ListDealsQuery) ([]*Deal, int64, error)
	Count(ctx context.Context) (int64, error)
	CountActiveByProperty(ctx context.Context, propertyID, excludeDealID string) (int64, error)
	CountOpenByLead(ctx context.Context, leadID, excludeDealID string) (int64, error)
	CountCancelledBetween(ctx context.Context, from, to time.Time) (int64, error)
	Stats(ctx context.Context, primaryConsultantID, viewerID, closedFrom, closedTo string) (*DealStatsSummary, error)
}

type mongoRepository struct {
	col *mongo.Collection
}

type partyDoc struct {
	CustomerID string `bson:"customerId"`
	Role       string `bson:"role"`
	IsPrimary  bool   `bson:"isPrimary"`
	Note       string `bson:"note,omitempty"`
}

type financialsDoc struct {
	AgreedPrice        *float64   `bson:"agreedPrice,omitempty"`
	DepositAmount      *float64   `bson:"depositAmount,omitempty"`
	MortgageAmount     *float64   `bson:"mortgageAmount,omitempty"`
	RentAmount         *float64   `bson:"rentAmount,omitempty"`
	RentDurationMonths *int       `bson:"rentDurationMonths,omitempty"`
	LeaseStart         *time.Time `bson:"leaseStart,omitempty"`
	LeaseEnd           *time.Time `bson:"leaseEnd,omitempty"`
	PaymentTerms       string     `bson:"paymentTerms,omitempty"`
	Currency           string     `bson:"currency"`
}

type commissionDoc struct {
	TotalAmount           *float64   `bson:"totalAmount,omitempty"`
	FromDemandSide        *float64   `bson:"fromDemandSide,omitempty"`
	FromSupplySide        *float64   `bson:"fromSupplySide,omitempty"`
	ConsultantShareAmount *float64   `bson:"consultantShareAmount,omitempty"`
	AgencyShareAmount     *float64   `bson:"agencyShareAmount,omitempty"`
	SettlementStatus      string     `bson:"settlementStatus"`
	SettledAt             *time.Time `bson:"settledAt,omitempty"`
	Notes                 string     `bson:"notes,omitempty"`
}

type contractDoc struct {
	Status       string     `bson:"status"`
	Kind         string     `bson:"kind,omitempty"`
	Number       string     `bson:"number,omitempty"`
	TrackingCode string     `bson:"trackingCode,omitempty"`
	SignedAt     *time.Time `bson:"signedAt,omitempty"`
	RegisteredAt *time.Time `bson:"registeredAt,omitempty"`
	Notes        string     `bson:"notes,omitempty"`
}

type documentDoc struct {
	ID         string    `bson:"id"`
	Type       string    `bson:"type"`
	FileName   string    `bson:"fileName"`
	FileURL    string    `bson:"fileUrl"`
	MimeType   string    `bson:"mimeType,omitempty"`
	SizeBytes  int64     `bson:"sizeBytes,omitempty"`
	UploadedAt time.Time `bson:"uploadedAt"`
	UploadedBy string    `bson:"uploadedBy"`
}

type snapshotDoc struct {
	PropertyCode    string   `bson:"propertyCode,omitempty"`
	PropertyTitle   string   `bson:"propertyTitle,omitempty"`
	PropertyAddress string   `bson:"propertyAddress,omitempty"`
	PartyNames      []string `bson:"partyNames,omitempty"`
	AgreedPrice     *float64 `bson:"agreedPrice,omitempty"`
	MortgageAmount  *float64 `bson:"mortgageAmount,omitempty"`
	RentAmount      *float64 `bson:"rentAmount,omitempty"`
}

type dealDoc struct {
	ID                  primitive.ObjectID `bson:"_id,omitempty"`
	Code                string             `bson:"code"`
	Title               string             `bson:"title"`
	Type                string             `bson:"type"`
	Status              string             `bson:"status"`
	StatusChangedAt     time.Time          `bson:"statusChangedAt"`
	PropertyID          string             `bson:"propertyId,omitempty"`
	LeadID              string             `bson:"leadId,omitempty"`
	PrimaryConsultantID string             `bson:"primaryConsultantId"`
	CollaboratorIDs     []string           `bson:"collaboratorIds"`
	Parties             []partyDoc         `bson:"parties"`
	Financials          financialsDoc      `bson:"financials"`
	Commission          commissionDoc      `bson:"commission"`
	Contract            contractDoc        `bson:"contract"`
	Documents           []documentDoc      `bson:"documents"`
	ClosedSnapshot      *snapshotDoc       `bson:"closedSnapshot,omitempty"`
	ExpectedCloseDate   *time.Time         `bson:"expectedCloseDate,omitempty"`
	AgreedAt            *time.Time         `bson:"agreedAt,omitempty"`
	ContractSignedAt    *time.Time         `bson:"contractSignedAt,omitempty"`
	ClosedAt            *time.Time         `bson:"closedAt,omitempty"`
	CancelledAt         *time.Time         `bson:"cancelledAt,omitempty"`
	CancelReason        string             `bson:"cancelReason,omitempty"`
	Notes               string             `bson:"notes"`
	CreatedBy           string             `bson:"createdBy"`
	CreatedAt           time.Time          `bson:"createdAt"`
	UpdatedAt           time.Time          `bson:"updatedAt"`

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
		{Keys: bson.D{{Key: "code", Value: 1}}, Options: options.Index().SetUnique(true)},
		{Keys: bson.D{{Key: "status", Value: 1}, {Key: "updatedAt", Value: -1}}},
		{Keys: bson.D{{Key: "type", Value: 1}, {Key: "status", Value: 1}}},
		{Keys: bson.D{{Key: "propertyId", Value: 1}, {Key: "status", Value: 1}}},
		{Keys: bson.D{{Key: "leadId", Value: 1}}, Options: options.Index().SetSparse(true)},
		{Keys: bson.D{{Key: "primaryConsultantId", Value: 1}, {Key: "status", Value: 1}}},
		{Keys: bson.D{{Key: "parties.customerId", Value: 1}}},
		{Keys: bson.D{{Key: "createdAt", Value: -1}}},
		{Keys: bson.D{{Key: "closedAt", Value: -1}}, Options: options.Index().SetSparse(true)},
		{Keys: bson.D{{Key: "deletedAt", Value: 1}}},
		{Keys: bson.D{{Key: "deletedBy", Value: 1}}},
		{Keys: bson.D{{Key: "userPurgedAt", Value: 1}}},
	})
	return err
}

func (r *mongoRepository) MigrateLegacyOpenStatuses(ctx context.Context) error {
	if r.col == nil {
		return nil
	}
	_, err := r.col.UpdateMany(ctx, bson.M{
		"status": bson.M{"$in": LegacyOpenStatuses},
	}, bson.M{
		"$set": bson.M{"status": StatusOpen},
	})
	return err
}

func (r *mongoRepository) Create(ctx context.Context, d *Deal) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	doc := toDoc(d)
	if doc.ID.IsZero() {
		doc.ID = primitive.NewObjectID()
	}
	_, err := r.col.InsertOne(ctx, doc)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return errormap.New(409, "deal code already exists", errormap.ErrConflict)
		}
		return err
	}
	d.ID = doc.ID.Hex()
	return nil
}

func (r *mongoRepository) FindByID(ctx context.Context, id string) (*Deal, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, errormap.ErrNotFound
	}
	var doc dealDoc
	err = r.col.FindOne(ctx, bson.M{"_id": oid, "deletedAt": nil}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) FindByIDIncludingDeleted(ctx context.Context, id string) (*Deal, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, errormap.ErrNotFound
	}
	var doc dealDoc
	err = r.col.FindOne(ctx, bson.M{"_id": oid}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) FindByCode(ctx context.Context, code string) (*Deal, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	var doc dealDoc
	err := r.col.FindOne(ctx, bson.M{"code": strings.TrimSpace(code), "deletedAt": nil}).Decode(&doc)
	if err != nil {
		if errors.Is(err, mongo.ErrNoDocuments) {
			return nil, errormap.ErrNotFound
		}
		return nil, err
	}
	return fromDoc(&doc), nil
}

func (r *mongoRepository) Update(ctx context.Context, d *Deal) error {
	if r.col == nil {
		return errormap.ErrInternal
	}
	oid, err := primitive.ObjectIDFromHex(d.ID)
	if err != nil {
		return errormap.ErrNotFound
	}
	d.UpdatedAt = time.Now().UTC()
	doc := toDoc(d)
	doc.ID = oid
	res, err := r.col.ReplaceOne(ctx, bson.M{"_id": oid}, doc)
	if err != nil {
		if mongo.IsDuplicateKeyError(err) {
			return errormap.New(409, "deal code already exists", errormap.ErrConflict)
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
	oid, err := primitive.ObjectIDFromHex(strings.TrimSpace(id))
	if err != nil {
		return errormap.ErrNotFound
	}
	now := time.Now().UTC()
	res, err := r.col.UpdateOne(ctx,
		bson.M{"_id": oid, "deletedAt": nil},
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
	oid, err := primitive.ObjectIDFromHex(strings.TrimSpace(id))
	if err != nil {
		return errormap.ErrNotFound
	}
	now := time.Now().UTC()
	res, err := r.col.UpdateOne(ctx,
		bson.M{"_id": oid},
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
	oid, err := primitive.ObjectIDFromHex(strings.TrimSpace(id))
	if err != nil {
		return errormap.ErrNotFound
	}
	res, err := r.col.UpdateOne(ctx,
		bson.M{"_id": oid, "deletedAt": bson.M{"$ne": nil}, "userPurgedAt": nil},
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

func (r *mongoRepository) ListTrash(ctx context.Context, deletedBy string, page, limit int) ([]*Deal, int64, error) {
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

func (r *mongoRepository) ListDeletionLog(ctx context.Context, excludeDeletedBy string, page, limit int) ([]*Deal, int64, error) {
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

func (r *mongoRepository) listFiltered(ctx context.Context, filter bson.M, page, limit int, sortField string) ([]*Deal, int64, error) {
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
	var items []*Deal
	for cur.Next(ctx) {
		var doc dealDoc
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
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errormap.ErrNotFound
	}
	res, err := r.col.DeleteOne(ctx, bson.M{"_id": oid})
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

func (r *mongoRepository) CountActiveByProperty(ctx context.Context, propertyID, excludeDealID string) (int64, error) {
	if r.col == nil {
		return 0, errormap.ErrInternal
	}
	filter := bson.M{
		"propertyId": propertyID,
		"status":     bson.M{"$in": ActivePipelineStatuses},
		"deletedAt":  nil,
	}
	if excludeDealID != "" {
		if oid, err := primitive.ObjectIDFromHex(excludeDealID); err == nil {
			filter["_id"] = bson.M{"$ne": oid}
		}
	}
	return r.col.CountDocuments(ctx, filter)
}

func (r *mongoRepository) CountCancelledBetween(ctx context.Context, from, to time.Time) (int64, error) {
	if r.col == nil {
		return 0, nil
	}
	return r.col.CountDocuments(ctx, bson.M{
		"status":      StatusCancelled,
		"deletedAt":   nil,
		"cancelledAt": bson.M{"$gte": from, "$lt": to},
	})
}

func (r *mongoRepository) CountOpenByLead(ctx context.Context, leadID, excludeDealID string) (int64, error) {
	if r.col == nil {
		return 0, errormap.ErrInternal
	}
	filter := bson.M{
		"leadId":    leadID,
		"status":    bson.M{"$nin": []string{StatusClosed, StatusCancelled}},
		"deletedAt": nil,
	}
	if excludeDealID != "" {
		if oid, err := primitive.ObjectIDFromHex(excludeDealID); err == nil {
			filter["_id"] = bson.M{"$ne": oid}
		}
	}
	return r.col.CountDocuments(ctx, filter)
}

func (r *mongoRepository) List(ctx context.Context, q ListDealsQuery) ([]*Deal, int64, error) {
	if r.col == nil {
		return nil, 0, errormap.ErrInternal
	}
	filter := buildListFilter(q)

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

	sortField := "updatedAt"
	switch q.SortBy {
	case "createdAt", "expectedCloseDate", "status", "code":
		sortField = q.SortBy
	}
	sortDir := int32(-1)
	if strings.EqualFold(q.SortOrder, "asc") {
		sortDir = 1
	}

	opts := options.Find().
		SetSkip(skip).
		SetLimit(int64(limit)).
		SetSort(bson.D{{Key: sortField, Value: sortDir}})

	cur, err := r.col.Find(ctx, filter, opts)
	if err != nil {
		return nil, 0, err
	}
	defer cur.Close(ctx)

	var items []*Deal
	for cur.Next(ctx) {
		var doc dealDoc
		if err := cur.Decode(&doc); err != nil {
			return nil, 0, err
		}
		items = append(items, fromDoc(&doc))
	}
	if err := cur.Err(); err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

func (r *mongoRepository) Stats(ctx context.Context, primaryConsultantID, viewerID, closedFrom, closedTo string) (*DealStatsSummary, error) {
	if r.col == nil {
		return nil, errormap.ErrInternal
	}
	filter := bson.M{"deletedAt": nil}
	applyDealOwnershipFilter(filter, primaryConsultantID, viewerID)
	// Optional createdAt window for open pipeline; closed metrics use closedAt when provided.
	createdRange := bson.M{}
	if t, ok := parseOptionalDate(closedFrom); ok {
		createdRange["$gte"] = t
	}
	if t, ok := parseOptionalDate(closedTo); ok {
		createdRange["$lte"] = t
	}
	if len(createdRange) > 0 {
		filter["createdAt"] = createdRange
	}

	byStatus := map[string]int64{}
	for _, st := range ValidStatuses {
		byStatus[st] = 0
	}

	cur, err := r.col.Aggregate(ctx, mongo.Pipeline{
		{{Key: "$match", Value: filter}},
		{{Key: "$group", Value: bson.M{"_id": "$status", "count": bson.M{"$sum": 1}}}},
	})
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var open, closed, cancelled int64
	for cur.Next(ctx) {
		var row struct {
			ID    string `bson:"_id"`
			Count int64  `bson:"count"`
		}
		if err := cur.Decode(&row); err != nil {
			return nil, err
		}
		canon := NormalizeStatus(row.ID)
		byStatus[canon] += row.Count
		switch canon {
		case StatusClosed:
			closed += row.Count
		case StatusCancelled:
			cancelled += row.Count
		default:
			open += row.Count
		}
	}

	closedFilter := bson.M{"status": StatusClosed, "deletedAt": nil}
	applyDealOwnershipFilter(closedFilter, primaryConsultantID, viewerID)
	closedAtRange := bson.M{}
	if t, ok := parseOptionalDate(closedFrom); ok {
		closedAtRange["$gte"] = t
	}
	if t, ok := parseOptionalDate(closedTo); ok {
		closedAtRange["$lte"] = t
	}
	if len(closedAtRange) > 0 {
		closedFilter["closedAt"] = closedAtRange
	}

	volCur, err := r.col.Aggregate(ctx, mongo.Pipeline{
		{{Key: "$match", Value: closedFilter}},
		{{Key: "$group", Value: bson.M{
			"_id":        nil,
			"volume":     bson.M{"$sum": SaleVolumeRialBSON()},
			"commission": bson.M{"$sum": bson.M{"$ifNull": bson.A{"$commission.totalAmount", 0}}},
		}}},
	})
	if err != nil {
		return nil, err
	}
	defer volCur.Close(ctx)

	var closedVolume, commissionClosed float64
	if volCur.Next(ctx) {
		var row struct {
			Volume     float64 `bson:"volume"`
			Commission float64 `bson:"commission"`
		}
		if err := volCur.Decode(&row); err != nil {
			return nil, err
		}
		closedVolume = row.Volume
		commissionClosed = row.Commission
	}

	unsettledFilter := bson.M{
		"deletedAt":                   nil,
		"commission.settlementStatus": bson.M{"$in": []string{SettlementUnsettled, SettlementPartial}},
	}
	applyDealOwnershipFilter(unsettledFilter, primaryConsultantID, viewerID)
	unCur, err := r.col.Aggregate(ctx, mongo.Pipeline{
		{{Key: "$match", Value: unsettledFilter}},
		{{Key: "$group", Value: bson.M{
			"_id":   nil,
			"total": bson.M{"$sum": bson.M{"$ifNull": bson.A{"$commission.totalAmount", 0}}},
		}}},
	})
	if err != nil {
		return nil, err
	}
	defer unCur.Close(ctx)
	var commissionUnsettled float64
	if unCur.Next(ctx) {
		var row struct {
			Total float64 `bson:"total"`
		}
		if err := unCur.Decode(&row); err != nil {
			return nil, err
		}
		commissionUnsettled = row.Total
	}

	return &DealStatsSummary{
		ByStatus:              byStatus,
		OpenCount:             open,
		ClosedCount:           closed,
		CancelledCount:        cancelled,
		ClosedVolume:          closedVolume,
		CommissionTotalClosed: commissionClosed,
		CommissionUnsettled:   commissionUnsettled,
	}, nil
}

func applyDealOwnershipFilter(filter bson.M, primaryConsultantID, viewerID string) {
	viewerID = strings.TrimSpace(viewerID)
	primaryConsultantID = strings.TrimSpace(primaryConsultantID)
	if viewerID != "" {
		filter["$or"] = []bson.M{
			{"primaryConsultantId": viewerID},
			{"collaboratorIds": viewerID},
		}
		return
	}
	if primaryConsultantID != "" {
		filter["primaryConsultantId"] = primaryConsultantID
	}
}

func buildListFilter(q ListDealsQuery) bson.M {
	filter := bson.M{"deletedAt": nil}
	ands := make([]bson.M, 0, 4)
	if q.Search != "" {
		term := strings.TrimSpace(q.Search)
		ands = append(ands, bson.M{"$or": []bson.M{
			{"code": bson.M{"$regex": term, "$options": "i"}},
			{"title": bson.M{"$regex": term, "$options": "i"}},
			{"notes": bson.M{"$regex": term, "$options": "i"}},
			{"contract.number": bson.M{"$regex": term, "$options": "i"}},
			{"contract.trackingCode": bson.M{"$regex": term, "$options": "i"}},
		}})
	}
	if q.Type != "" {
		filter["type"] = q.Type
	}
	if len(q.Statuses) > 0 {
		filter["status"] = bson.M{"$in": q.Statuses}
	} else if q.Status != "" {
		filter["status"] = q.Status
	}
	if q.PropertyID != "" {
		filter["propertyId"] = q.PropertyID
	}
	if q.LeadID != "" {
		filter["leadId"] = q.LeadID
	}
	if q.CustomerID != "" {
		filter["parties.customerId"] = q.CustomerID
	}
	if q.ViewerID != "" {
		ands = append(ands, bson.M{"$or": []bson.M{
			{"primaryConsultantId": q.ViewerID},
			{"collaboratorIds": q.ViewerID},
		}})
	} else if q.PrimaryConsultantID != "" {
		filter["primaryConsultantId"] = q.PrimaryConsultantID
	}
	if q.SettlementStatus != "" {
		filter["commission.settlementStatus"] = q.SettlementStatus
	}
	closedRange := bson.M{}
	if t, ok := parseOptionalDate(q.ClosedFrom); ok {
		closedRange["$gte"] = t
	}
	if t, ok := parseOptionalDate(q.ClosedTo); ok {
		closedRange["$lte"] = t
	}
	if len(closedRange) > 0 {
		filter["closedAt"] = closedRange
	}
	createdRange := bson.M{}
	if t, ok := parseOptionalDate(q.CreatedFrom); ok {
		createdRange["$gte"] = t
	}
	if t, ok := parseOptionalDate(q.CreatedTo); ok {
		createdRange["$lte"] = t
	}
	if len(createdRange) > 0 {
		filter["createdAt"] = createdRange
	}
	if len(ands) == 1 {
		for k, v := range ands[0] {
			filter[k] = v
		}
	} else if len(ands) > 1 {
		filter["$and"] = ands
	}
	return filter
}

func parseOptionalDate(raw string) (time.Time, bool) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return time.Time{}, false
	}
	if t, err := time.Parse(time.RFC3339, raw); err == nil {
		return t.UTC(), true
	}
	if t, err := time.Parse("2006-01-02", raw); err == nil {
		return t.UTC(), true
	}
	return time.Time{}, false
}

func toDoc(d *Deal) *dealDoc {
	parties := make([]partyDoc, 0, len(d.Parties))
	for _, p := range d.Parties {
		parties = append(parties, partyDoc{
			CustomerID: p.CustomerID,
			Role:       p.Role,
			IsPrimary:  p.IsPrimary,
			Note:       p.Note,
		})
	}
	docs := make([]documentDoc, 0, len(d.Documents))
	for _, doc := range d.Documents {
		docs = append(docs, documentDoc{
			ID:         doc.ID,
			Type:       doc.Type,
			FileName:   doc.FileName,
			FileURL:    doc.FileURL,
			MimeType:   doc.MimeType,
			SizeBytes:  doc.SizeBytes,
			UploadedAt: doc.UploadedAt,
			UploadedBy: doc.UploadedBy,
		})
	}
	collabs := d.CollaboratorIDs
	if collabs == nil {
		collabs = []string{}
	}
	currency := d.Financials.Currency
	if currency == "" {
		currency = "IRR"
	}
	settlement := d.Commission.SettlementStatus
	if settlement == "" {
		settlement = SettlementUnsettled
	}
	contractStatus := d.Contract.Status
	if contractStatus == "" {
		contractStatus = ContractNone
	}

	var snap *snapshotDoc
	if d.ClosedSnapshot != nil {
		names := d.ClosedSnapshot.PartyNames
		if names == nil {
			names = []string{}
		}
		snap = &snapshotDoc{
			PropertyCode:    d.ClosedSnapshot.PropertyCode,
			PropertyTitle:   d.ClosedSnapshot.PropertyTitle,
			PropertyAddress: d.ClosedSnapshot.PropertyAddress,
			PartyNames:      names,
			AgreedPrice:     d.ClosedSnapshot.AgreedPrice,
			MortgageAmount:  d.ClosedSnapshot.MortgageAmount,
			RentAmount:      d.ClosedSnapshot.RentAmount,
		}
	}

	doc := &dealDoc{
		Code:                d.Code,
		Title:               d.Title,
		Type:                d.Type,
		Status:              d.Status,
		StatusChangedAt:     d.StatusChangedAt,
		PropertyID:          d.PropertyID,
		LeadID:              d.LeadID,
		PrimaryConsultantID: d.PrimaryConsultantID,
		CollaboratorIDs:     collabs,
		Parties:             parties,
		Financials: financialsDoc{
			AgreedPrice:        d.Financials.AgreedPrice,
			DepositAmount:      d.Financials.DepositAmount,
			MortgageAmount:     d.Financials.MortgageAmount,
			RentAmount:         d.Financials.RentAmount,
			RentDurationMonths: d.Financials.RentDurationMonths,
			LeaseStart:         d.Financials.LeaseStart,
			LeaseEnd:           d.Financials.LeaseEnd,
			PaymentTerms:       d.Financials.PaymentTerms,
			Currency:           currency,
		},
		Commission: commissionDoc{
			TotalAmount:           d.Commission.TotalAmount,
			FromDemandSide:        d.Commission.FromDemandSide,
			FromSupplySide:        d.Commission.FromSupplySide,
			ConsultantShareAmount: d.Commission.ConsultantShareAmount,
			AgencyShareAmount:     d.Commission.AgencyShareAmount,
			SettlementStatus:      settlement,
			SettledAt:             d.Commission.SettledAt,
			Notes:                 d.Commission.Notes,
		},
		Contract: contractDoc{
			Status:       contractStatus,
			Kind:         d.Contract.Kind,
			Number:       d.Contract.Number,
			TrackingCode: d.Contract.TrackingCode,
			SignedAt:     d.Contract.SignedAt,
			RegisteredAt: d.Contract.RegisteredAt,
			Notes:        d.Contract.Notes,
		},
		Documents:              docs,
		ClosedSnapshot:         snap,
		ExpectedCloseDate:      d.ExpectedCloseDate,
		AgreedAt:               d.AgreedAt,
		ContractSignedAt:       d.ContractSignedAt,
		ClosedAt:               d.ClosedAt,
		CancelledAt:            d.CancelledAt,
		CancelReason:           d.CancelReason,
		Notes:                  d.Notes,
		CreatedBy:              d.CreatedBy,
		CreatedAt:              d.CreatedAt,
		UpdatedAt:              d.UpdatedAt,
		DeletedAt:              d.DeletedAt,
		DeletedBy:              d.DeletedBy,
		DeletedByName:          d.DeletedByName,
		DeletedByRole:          d.DeletedByRole,
		UserPurgedAt:           d.UserPurgedAt,
		StatusAtDelete:         d.StatusAtDelete,
		OriginalConsultantID:   d.OriginalConsultantID,
		OriginalConsultantName: d.OriginalConsultantName,
		OwnershipTransferredAt: d.OwnershipTransferredAt,
		OwnershipTransferredBy: d.OwnershipTransferredBy,
	}
	if d.ID != "" {
		if oid, err := primitive.ObjectIDFromHex(d.ID); err == nil {
			doc.ID = oid
		}
	}
	return doc
}

func fromDoc(doc *dealDoc) *Deal {
	parties := make([]DealParty, 0, len(doc.Parties))
	for _, p := range doc.Parties {
		parties = append(parties, DealParty{
			CustomerID: p.CustomerID,
			Role:       p.Role,
			IsPrimary:  p.IsPrimary,
			Note:       p.Note,
		})
	}
	docs := make([]DealDocument, 0, len(doc.Documents))
	for _, d := range doc.Documents {
		docs = append(docs, DealDocument{
			ID:         d.ID,
			Type:       d.Type,
			FileName:   d.FileName,
			FileURL:    d.FileURL,
			MimeType:   d.MimeType,
			SizeBytes:  d.SizeBytes,
			UploadedAt: d.UploadedAt,
			UploadedBy: d.UploadedBy,
		})
	}
	collabs := doc.CollaboratorIDs
	if collabs == nil {
		collabs = []string{}
	}
	var snap *ClosedSnapshot
	if doc.ClosedSnapshot != nil {
		names := doc.ClosedSnapshot.PartyNames
		if names == nil {
			names = []string{}
		}
		snap = &ClosedSnapshot{
			PropertyCode:    doc.ClosedSnapshot.PropertyCode,
			PropertyTitle:   doc.ClosedSnapshot.PropertyTitle,
			PropertyAddress: doc.ClosedSnapshot.PropertyAddress,
			PartyNames:      names,
			AgreedPrice:     doc.ClosedSnapshot.AgreedPrice,
			MortgageAmount:  doc.ClosedSnapshot.MortgageAmount,
			RentAmount:      doc.ClosedSnapshot.RentAmount,
		}
	}
	return &Deal{
		ID:                  doc.ID.Hex(),
		Code:                doc.Code,
		Title:               doc.Title,
		Type:                doc.Type,
		Status:              NormalizeStatus(doc.Status),
		StatusChangedAt:     doc.StatusChangedAt,
		PropertyID:          doc.PropertyID,
		LeadID:              doc.LeadID,
		PrimaryConsultantID: doc.PrimaryConsultantID,
		CollaboratorIDs:     collabs,
		Parties:             parties,
		Financials: DealFinancials{
			AgreedPrice:        doc.Financials.AgreedPrice,
			DepositAmount:      doc.Financials.DepositAmount,
			MortgageAmount:     doc.Financials.MortgageAmount,
			RentAmount:         doc.Financials.RentAmount,
			RentDurationMonths: doc.Financials.RentDurationMonths,
			LeaseStart:         doc.Financials.LeaseStart,
			LeaseEnd:           doc.Financials.LeaseEnd,
			PaymentTerms:       doc.Financials.PaymentTerms,
			Currency:           doc.Financials.Currency,
		},
		Commission: DealCommission{
			TotalAmount:           doc.Commission.TotalAmount,
			FromDemandSide:        doc.Commission.FromDemandSide,
			FromSupplySide:        doc.Commission.FromSupplySide,
			ConsultantShareAmount: doc.Commission.ConsultantShareAmount,
			AgencyShareAmount:     doc.Commission.AgencyShareAmount,
			SettlementStatus:      doc.Commission.SettlementStatus,
			SettledAt:             doc.Commission.SettledAt,
			Notes:                 doc.Commission.Notes,
		},
		Contract: DealContract{
			Status:       doc.Contract.Status,
			Kind:         doc.Contract.Kind,
			Number:       doc.Contract.Number,
			TrackingCode: doc.Contract.TrackingCode,
			SignedAt:     doc.Contract.SignedAt,
			RegisteredAt: doc.Contract.RegisteredAt,
			Notes:        doc.Contract.Notes,
		},
		Documents:              docs,
		ClosedSnapshot:         snap,
		ExpectedCloseDate:      doc.ExpectedCloseDate,
		AgreedAt:               doc.AgreedAt,
		ContractSignedAt:       doc.ContractSignedAt,
		ClosedAt:               doc.ClosedAt,
		CancelledAt:            doc.CancelledAt,
		CancelReason:           doc.CancelReason,
		Notes:                  doc.Notes,
		CreatedBy:              doc.CreatedBy,
		CreatedAt:              doc.CreatedAt,
		UpdatedAt:              doc.UpdatedAt,
		DeletedAt:              doc.DeletedAt,
		DeletedBy:              doc.DeletedBy,
		DeletedByName:          doc.DeletedByName,
		DeletedByRole:          doc.DeletedByRole,
		UserPurgedAt:           doc.UserPurgedAt,
		StatusAtDelete:         doc.StatusAtDelete,
		OriginalConsultantID:   doc.OriginalConsultantID,
		OriginalConsultantName: doc.OriginalConsultantName,
		OwnershipTransferredAt: doc.OwnershipTransferredAt,
		OwnershipTransferredBy: doc.OwnershipTransferredBy,
	}
}
