package deal

type DealPartyInput struct {
	CustomerID string `json:"customerId" validate:"required"`
	Role       string `json:"role" validate:"required,oneof=BUYER SELLER TENANT LANDLORD PARTICIPATION_PARTNER GUARANTOR OTHER"`
	IsPrimary  bool   `json:"isPrimary"`
	Note       string `json:"note" validate:"omitempty"`
}

type DealFinancialsInput struct {
	AgreedPrice        *float64 `json:"agreedPrice" validate:"omitempty"`
	DepositAmount      *float64 `json:"depositAmount" validate:"omitempty"`
	MortgageAmount     *float64 `json:"mortgageAmount" validate:"omitempty"`
	RentAmount         *float64 `json:"rentAmount" validate:"omitempty"`
	RentDurationMonths *int     `json:"rentDurationMonths" validate:"omitempty"`
	LeaseStart         *string  `json:"leaseStart" validate:"omitempty"`
	LeaseEnd           *string  `json:"leaseEnd" validate:"omitempty"`
	PaymentTerms       string   `json:"paymentTerms" validate:"omitempty"`
	Currency           string   `json:"currency" validate:"omitempty"`
}

type DealCommissionInput struct {
	TotalAmount           *float64 `json:"totalAmount" validate:"omitempty"`
	FromDemandSide        *float64 `json:"fromDemandSide" validate:"omitempty"`
	FromSupplySide        *float64 `json:"fromSupplySide" validate:"omitempty"`
	ConsultantShareAmount *float64 `json:"consultantShareAmount" validate:"omitempty"`
	AgencyShareAmount     *float64 `json:"agencyShareAmount" validate:"omitempty"`
	SettlementStatus      string   `json:"settlementStatus" validate:"omitempty,oneof=UNSETTLED PARTIAL SETTLED"`
	SettledAt             *string  `json:"settledAt" validate:"omitempty"`
	Notes                 string   `json:"notes" validate:"omitempty"`
}

type DealContractInput struct {
	Status       string  `json:"status" validate:"omitempty,oneof=NONE DRAFT SIGNED REGISTERED"`
	Kind         string  `json:"kind" validate:"omitempty,oneof=SALE_AGREEMENT LEASE PRE_SALE PARTICIPATION OTHER"`
	Number       string  `json:"number" validate:"omitempty"`
	TrackingCode string  `json:"trackingCode" validate:"omitempty"`
	SignedAt     *string `json:"signedAt" validate:"omitempty"`
	RegisteredAt *string `json:"registeredAt" validate:"omitempty"`
	Notes        string  `json:"notes" validate:"omitempty"`
}

type CreateDealRequest struct {
	Type                string               `json:"type" validate:"required,oneof=SALE PRE_SALE RENT PARTICIPATION"`
	Status              string               `json:"status" validate:"omitempty,oneof=DRAFT ACTIVE_NEGOTIATION AGREED CONTRACT_PENDING UNDER_CONTRACT CLOSED CANCELLED"`
	Title               string               `json:"title" validate:"omitempty"`
	Code                string               `json:"code" validate:"omitempty"`
	PropertyID          string               `json:"propertyId" validate:"omitempty"`
	LeadID              string               `json:"leadId" validate:"omitempty"`
	PrimaryConsultantID string               `json:"primaryConsultantId" validate:"required"`
	CollaboratorIDs     []string             `json:"collaboratorIds" validate:"omitempty"`
	Parties             []DealPartyInput     `json:"parties" validate:"omitempty,dive"`
	Financials          *DealFinancialsInput `json:"financials" validate:"omitempty"`
	Commission          *DealCommissionInput `json:"commission" validate:"omitempty"`
	Contract            *DealContractInput   `json:"contract" validate:"omitempty"`
	ExpectedCloseDate   *string              `json:"expectedCloseDate" validate:"omitempty"`
	Notes               string               `json:"notes" validate:"omitempty"`
	SkipAutoParties     bool                 `json:"skipAutoParties"`
	CancelReason        string               `json:"cancelReason" validate:"omitempty"`
}

type UpdateDealRequest struct {
	Type                *string              `json:"type" validate:"omitempty,oneof=SALE PRE_SALE RENT PARTICIPATION"`
	Status              *string              `json:"status" validate:"omitempty,oneof=DRAFT ACTIVE_NEGOTIATION AGREED CONTRACT_PENDING UNDER_CONTRACT CLOSED CANCELLED"`
	Title               *string              `json:"title" validate:"omitempty"`
	PropertyID          *string              `json:"propertyId" validate:"omitempty"`
	LeadID              *string              `json:"leadId" validate:"omitempty"`
	PrimaryConsultantID *string              `json:"primaryConsultantId" validate:"omitempty"`
	CollaboratorIDs     []string             `json:"collaboratorIds" validate:"omitempty"`
	Parties             []DealPartyInput     `json:"parties" validate:"omitempty,dive"`
	Financials          *DealFinancialsInput `json:"financials" validate:"omitempty"`
	Commission          *DealCommissionInput `json:"commission" validate:"omitempty"`
	Contract            *DealContractInput   `json:"contract" validate:"omitempty"`
	ExpectedCloseDate   *string              `json:"expectedCloseDate" validate:"omitempty"`
	Notes               *string              `json:"notes" validate:"omitempty"`
	CancelReason        *string              `json:"cancelReason" validate:"omitempty"`
}

type TransitionDealRequest struct {
	ToStatus     string `json:"toStatus" validate:"required,oneof=DRAFT ACTIVE_NEGOTIATION AGREED CONTRACT_PENDING UNDER_CONTRACT CLOSED CANCELLED"`
	CancelReason string `json:"cancelReason" validate:"omitempty"`
	LeadOutcome  string `json:"leadOutcome" validate:"omitempty,oneof=KEEP LOST NEGOTIATION"`
	Note         string `json:"note" validate:"omitempty"`
}

type ListDealsQuery struct {
	Page                 int
	Limit                int
	Search               string
	SortBy               string
	SortOrder            string
	Type                 string
	Status               string
	Statuses             []string
	PropertyID           string
	LeadID               string
	CustomerID           string
	PrimaryConsultantID  string
	SettlementStatus     string
	ClosedFrom           string
	ClosedTo             string
	CreatedFrom          string
	CreatedTo            string
	// ViewerID when set scopes list to primary OR collaborator (non-manager cartable).
	ViewerID string
}

type DealPartyResponse struct {
	CustomerID string `json:"customerId"`
	Role       string `json:"role"`
	IsPrimary  bool   `json:"isPrimary"`
	Note       string `json:"note,omitempty"`
}

type DealFinancialsResponse struct {
	AgreedPrice        *float64 `json:"agreedPrice"`
	DepositAmount      *float64 `json:"depositAmount"`
	MortgageAmount     *float64 `json:"mortgageAmount"`
	RentAmount         *float64 `json:"rentAmount"`
	RentDurationMonths *int     `json:"rentDurationMonths"`
	LeaseStart         *string  `json:"leaseStart"`
	LeaseEnd           *string  `json:"leaseEnd"`
	PaymentTerms       string   `json:"paymentTerms,omitempty"`
	Currency           string   `json:"currency"`
}

type DealCommissionResponse struct {
	TotalAmount           *float64 `json:"totalAmount"`
	FromDemandSide        *float64 `json:"fromDemandSide"`
	FromSupplySide        *float64 `json:"fromSupplySide"`
	ConsultantShareAmount *float64 `json:"consultantShareAmount"`
	AgencyShareAmount     *float64 `json:"agencyShareAmount"`
	SettlementStatus      string   `json:"settlementStatus"`
	SettledAt             *string  `json:"settledAt"`
	Notes                 string   `json:"notes,omitempty"`
}

type DealContractResponse struct {
	Status       string  `json:"status"`
	Kind         string  `json:"kind,omitempty"`
	Number       string  `json:"number,omitempty"`
	TrackingCode string  `json:"trackingCode,omitempty"`
	SignedAt     *string `json:"signedAt"`
	RegisteredAt *string `json:"registeredAt"`
	Notes        string  `json:"notes,omitempty"`
}

type DealDocumentResponse struct {
	ID         string `json:"id"`
	Type       string `json:"type"`
	FileName   string `json:"fileName"`
	FileURL    string `json:"fileUrl"`
	MimeType   string `json:"mimeType,omitempty"`
	SizeBytes  int64  `json:"sizeBytes,omitempty"`
	UploadedAt string `json:"uploadedAt"`
	UploadedBy string `json:"uploadedBy"`
}

type ClosedSnapshotResponse struct {
	PropertyCode    string   `json:"propertyCode,omitempty"`
	PropertyTitle   string   `json:"propertyTitle,omitempty"`
	PropertyAddress string   `json:"propertyAddress,omitempty"`
	PartyNames      []string `json:"partyNames,omitempty"`
	AgreedPrice     *float64 `json:"agreedPrice"`
	MortgageAmount  *float64 `json:"mortgageAmount"`
	RentAmount      *float64 `json:"rentAmount"`
}

type DealResponse struct {
	ID                  string                  `json:"id"`
	Code                string                  `json:"code"`
	Title               string                  `json:"title"`
	Type                string                  `json:"type"`
	Status              string                  `json:"status"`
	StatusChangedAt     string                  `json:"statusChangedAt"`
	PropertyID          string                  `json:"propertyId,omitempty"`
	LeadID              string                  `json:"leadId,omitempty"`
	PrimaryConsultantID string                  `json:"primaryConsultantId"`
	CollaboratorIDs     []string                `json:"collaboratorIds"`
	Parties             []DealPartyResponse     `json:"parties"`
	Financials          DealFinancialsResponse  `json:"financials"`
	Commission          DealCommissionResponse  `json:"commission"`
	Contract            DealContractResponse    `json:"contract"`
	Documents           []DealDocumentResponse  `json:"documents"`
	ClosedSnapshot      *ClosedSnapshotResponse `json:"closedSnapshot"`
	ExpectedCloseDate   *string                 `json:"expectedCloseDate"`
	AgreedAt            *string                 `json:"agreedAt"`
	ContractSignedAt    *string                 `json:"contractSignedAt"`
	ClosedAt            *string                 `json:"closedAt"`
	CancelledAt         *string                 `json:"cancelledAt"`
	CancelReason        string                  `json:"cancelReason,omitempty"`
	Notes               string                  `json:"notes"`
	CreatedBy           string                  `json:"createdBy"`
	CreatedAt           string                  `json:"createdAt"`
	UpdatedAt           string                  `json:"updatedAt"`
}

type DealListItem struct {
	ID                  string   `json:"id"`
	Code                string   `json:"code"`
	Title               string   `json:"title"`
	Type                string   `json:"type"`
	Status              string   `json:"status"`
	PropertyID          string   `json:"propertyId,omitempty"`
	LeadID              string   `json:"leadId,omitempty"`
	PrimaryConsultantID string   `json:"primaryConsultantId"`
	DemandPartyName     string   `json:"demandPartyName,omitempty"`
	SupplyPartyName     string   `json:"supplyPartyName,omitempty"`
	DisplayAmount       *float64 `json:"displayAmount"`
	CommissionTotal     *float64 `json:"commissionTotal"`
	SettlementStatus    string   `json:"settlementStatus"`
	ExpectedCloseDate   *string  `json:"expectedCloseDate"`
	StatusChangedAt     string   `json:"statusChangedAt"`
	UpdatedAt           string   `json:"updatedAt"`
	CreatedAt           string   `json:"createdAt"`
}

type PaginationMeta struct {
	Page        int   `json:"page"`
	Limit       int   `json:"limit"`
	Total       int64 `json:"total"`
	TotalPages  int   `json:"totalPages"`
	HasNextPage bool  `json:"hasNextPage"`
	HasPrevPage bool  `json:"hasPrevPage"`
}

type PaginatedDealsResponse struct {
	Data       []*DealListItem `json:"data"`
	Pagination PaginationMeta  `json:"pagination"`
}

type DealStatsSummary struct {
	ByStatus              map[string]int64 `json:"byStatus"`
	OpenCount             int64            `json:"openCount"`
	ClosedCount           int64            `json:"closedCount"`
	CancelledCount        int64            `json:"cancelledCount"`
	ClosedVolume          float64          `json:"closedVolume"`
	CommissionTotalClosed float64          `json:"commissionTotalClosed"`
	CommissionUnsettled   float64          `json:"commissionUnsettled"`
}
