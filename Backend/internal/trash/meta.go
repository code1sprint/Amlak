package trash

import "time"

const (
	EntityProperty = "property"
	EntityDeal     = "deal"
	EntityCustomer = "customer"

	VisibilityDraft  = "draft"
	VisibilityPublic = "public"

	RetentionDays = 30
)

// SoftDeleteFields are persisted on soft-deleted CRM documents.
type SoftDeleteFields struct {
	DeletedAt      *time.Time `json:"deletedAt,omitempty" bson:"deletedAt,omitempty"`
	DeletedBy      string     `json:"deletedBy,omitempty" bson:"deletedBy,omitempty"`
	DeletedByName  string     `json:"deletedByName,omitempty" bson:"deletedByName,omitempty"`
	DeletedByRole  string     `json:"deletedByRole,omitempty" bson:"deletedByRole,omitempty"`
	UserPurgedAt   *time.Time `json:"userPurgedAt,omitempty" bson:"userPurgedAt,omitempty"`
	StatusAtDelete string     `json:"statusAtDelete,omitempty" bson:"statusAtDelete,omitempty"`
}

// OwnershipAudit is kept after admin recovery with ownership transfer (SUPER_ADMIN only in API).
type OwnershipAudit struct {
	OriginalConsultantID   string     `json:"originalConsultantId,omitempty" bson:"originalConsultantId,omitempty"`
	OriginalConsultantName string     `json:"originalConsultantName,omitempty" bson:"originalConsultantName,omitempty"`
	OwnershipTransferredAt *time.Time `json:"ownershipTransferredAt,omitempty" bson:"ownershipTransferredAt,omitempty"`
	OwnershipTransferredBy string     `json:"ownershipTransferredBy,omitempty" bson:"ownershipTransferredBy,omitempty"`
}

// Item is a unified trash / deletion-log row for the UI.
type Item struct {
	EntityType     string     `json:"entityType"`
	ID             string     `json:"id"`
	Code           string     `json:"code,omitempty"`
	Title          string     `json:"title"`
	DeletedAt      time.Time  `json:"deletedAt"`
	DeletedBy      string     `json:"deletedBy"`
	DeletedByName  string     `json:"deletedByName"`
	DeletedByRole  string     `json:"deletedByRole"`
	UserPurgedAt   *time.Time `json:"userPurgedAt,omitempty"`
	ExpiresAt      *time.Time `json:"expiresAt,omitempty"`
	StatusAtDelete string     `json:"statusAtDelete,omitempty"`
}

type ListQuery struct {
	EntityType string
	Page       int
	Limit      int
}

type PaginatedItems struct {
	Data       []Item `json:"data"`
	Total      int64  `json:"total"`
	Page       int    `json:"page"`
	Limit      int    `json:"limit"`
	TotalPages int    `json:"totalPages"`
}

type RecoverRequest struct {
	KeepOriginalOwner bool   `json:"keepOriginalOwner"`
	Visibility        string `json:"visibility" validate:"required,oneof=draft public"`
}
