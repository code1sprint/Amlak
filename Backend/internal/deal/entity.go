package deal

import "time"

const (
	TypeSale          = "SALE"
	TypePreSale       = "PRE_SALE"
	TypeRent          = "RENT"
	TypeParticipation = "PARTICIPATION"
)

var ValidTypes = []string{TypeSale, TypePreSale, TypeRent, TypeParticipation}

const (
	StatusOpen      = "OPEN"
	StatusClosed    = "CLOSED"
	StatusCancelled = "CANCELLED"
)

// Legacy mid-pipeline values. Accepted on read / list-filter; rejected on write after migrate.
const (
	StatusDraft             = "DRAFT"
	StatusActiveNegotiation = "ACTIVE_NEGOTIATION"
	StatusAgreed            = "AGREED"
	StatusContractPending   = "CONTRACT_PENDING"
	StatusUnderContract     = "UNDER_CONTRACT"
)

var ValidStatuses = []string{
	StatusOpen,
	StatusClosed,
	StatusCancelled,
}

var LegacyOpenStatuses = []string{
	StatusDraft,
	StatusActiveNegotiation,
	StatusAgreed,
	StatusContractPending,
	StatusUnderContract,
}

// ActivePipelineStatuses cannot coexist for the same property (OPEN + unmigrated mid-pipeline).
var ActivePipelineStatuses = append([]string{StatusOpen}, LegacyOpenStatuses...)

const (
	PartyBuyer                = "BUYER"
	PartySeller               = "SELLER"
	PartyTenant               = "TENANT"
	PartyLandlord             = "LANDLORD"
	PartyParticipationPartner = "PARTICIPATION_PARTNER"
	PartyGuarantor            = "GUARANTOR"
	PartyOther                = "OTHER"
)

var ValidPartyRoles = []string{
	PartyBuyer,
	PartySeller,
	PartyTenant,
	PartyLandlord,
	PartyParticipationPartner,
	PartyGuarantor,
	PartyOther,
}

const (
	ContractNone       = "NONE"
	ContractDraft      = "DRAFT"
	ContractSigned     = "SIGNED"
	ContractRegistered = "REGISTERED"
)

var ValidContractStatuses = []string{
	ContractNone,
	ContractDraft,
	ContractSigned,
	ContractRegistered,
}

const (
	ContractKindSale          = "SALE_AGREEMENT"
	ContractKindLease         = "LEASE"
	ContractKindPreSale       = "PRE_SALE"
	ContractKindParticipation = "PARTICIPATION"
	ContractKindOther         = "OTHER"
)

var ValidContractKinds = []string{
	ContractKindSale,
	ContractKindLease,
	ContractKindPreSale,
	ContractKindParticipation,
	ContractKindOther,
}

const (
	SettlementUnsettled = "UNSETTLED"
	SettlementPartial   = "PARTIAL"
	SettlementSettled   = "SETTLED"
)

var ValidSettlementStatuses = []string{
	SettlementUnsettled,
	SettlementPartial,
	SettlementSettled,
}

const (
	DocContract = "CONTRACT"
	DocIDCard   = "ID_CARD"
	DocDeedCopy = "DEED_COPY"
	DocReceipt  = "RECEIPT"
	DocOther    = "OTHER"
)

var ValidDocumentTypes = []string{
	DocContract,
	DocIDCard,
	DocDeedCopy,
	DocReceipt,
	DocOther,
}

const (
	LeadOutcomeKeep        = "KEEP"
	LeadOutcomeLost        = "LOST"
	LeadOutcomeNegotiation = "NEGOTIATION"
)

type DealParty struct {
	CustomerID string
	Role       string
	IsPrimary  bool
	Note       string
}

type DealFinancials struct {
	AgreedPrice        *float64
	DepositAmount      *float64
	MortgageAmount     *float64
	RentAmount         *float64
	RentDurationMonths *int
	LeaseStart         *time.Time
	LeaseEnd           *time.Time
	PaymentTerms       string
	Currency           string
}

type DealCommission struct {
	TotalAmount           *float64
	FromDemandSide        *float64
	FromSupplySide        *float64
	ConsultantShareAmount *float64
	AgencyShareAmount     *float64
	SettlementStatus      string
	SettledAt             *time.Time
	Notes                 string
}

type DealContract struct {
	Status       string
	Kind         string
	Number       string
	TrackingCode string
	SignedAt     *time.Time
	RegisteredAt *time.Time
	Notes        string
}

type DealDocument struct {
	ID         string
	Type       string
	FileName   string
	FileURL    string
	MimeType   string
	SizeBytes  int64
	UploadedAt time.Time
	UploadedBy string
}

type ClosedSnapshot struct {
	PropertyCode    string
	PropertyTitle   string
	PropertyAddress string
	PartyNames      []string
	AgreedPrice     *float64
	MortgageAmount  *float64
	RentAmount      *float64
}

type Deal struct {
	ID                  string
	Code                string
	Title               string
	Type                string
	Status              string
	StatusChangedAt     time.Time
	PropertyID          string
	LeadID              string
	PrimaryConsultantID string
	CollaboratorIDs     []string
	Parties             []DealParty
	Financials          DealFinancials
	Commission          DealCommission
	Contract            DealContract
	Documents           []DealDocument
	ClosedSnapshot      *ClosedSnapshot
	ExpectedCloseDate   *time.Time
	AgreedAt            *time.Time
	ContractSignedAt    *time.Time
	ClosedAt            *time.Time
	CancelledAt         *time.Time
	CancelReason        string
	Notes               string
	CreatedBy           string
	CreatedAt           time.Time
	UpdatedAt           time.Time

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

func IsValidType(v string) bool {
	for _, x := range ValidTypes {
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

func IsLegacyOpenStatus(v string) bool {
	for _, x := range LegacyOpenStatuses {
		if x == v {
			return true
		}
	}
	return false
}

// NormalizeStatus maps stored/legacy values to the consultant-facing trio.
func NormalizeStatus(v string) string {
	if IsLegacyOpenStatus(v) {
		return StatusOpen
	}
	return v
}

func IsFilterableStatus(v string) bool {
	return IsValidStatus(v) || IsLegacyOpenStatus(v)
}

func ExpandStatusFilter(statuses []string) []string {
	if len(statuses) == 0 {
		return statuses
	}
	seen := map[string]struct{}{}
	out := make([]string, 0, len(statuses)+len(LegacyOpenStatuses))
	add := func(s string) {
		if s == "" {
			return
		}
		if _, ok := seen[s]; ok {
			return
		}
		seen[s] = struct{}{}
		out = append(out, s)
	}
	for _, st := range statuses {
		if NormalizeStatus(st) == StatusOpen {
			add(StatusOpen)
			for _, legacy := range LegacyOpenStatuses {
				add(legacy)
			}
			continue
		}
		add(st)
	}
	return out
}

func IsValidPartyRole(v string) bool {
	for _, x := range ValidPartyRoles {
		if x == v {
			return true
		}
	}
	return false
}

func IsValidContractStatus(v string) bool {
	for _, x := range ValidContractStatuses {
		if x == v {
			return true
		}
	}
	return false
}

func IsValidContractKind(v string) bool {
	if v == "" {
		return true
	}
	for _, x := range ValidContractKinds {
		if x == v {
			return true
		}
	}
	return false
}

func IsValidSettlementStatus(v string) bool {
	for _, x := range ValidSettlementStatuses {
		if x == v {
			return true
		}
	}
	return false
}

func IsValidDocumentType(v string) bool {
	for _, x := range ValidDocumentTypes {
		if x == v {
			return true
		}
	}
	return false
}

func IsActivePipelineStatus(v string) bool {
	for _, x := range ActivePipelineStatuses {
		if x == v {
			return true
		}
	}
	return false
}

func TypeLabel(t string) string {
	switch t {
	case TypeSale:
		return "فروش"
	case TypePreSale:
		return "پیش‌فروش"
	case TypeRent:
		return "رهن و اجاره"
	case TypeParticipation:
		return "مشارکت"
	default:
		return t
	}
}

func DemandRolesForType(t string) []string {
	switch t {
	case TypeSale, TypePreSale:
		return []string{PartyBuyer}
	case TypeRent:
		return []string{PartyTenant}
	case TypeParticipation:
		return []string{PartyParticipationPartner}
	default:
		return nil
	}
}

func SupplyRolesForType(t string) []string {
	switch t {
	case TypeSale, TypePreSale:
		return []string{PartySeller}
	case TypeRent:
		return []string{PartyLandlord}
	case TypeParticipation:
		return []string{PartyParticipationPartner}
	default:
		return nil
	}
}

func CustomerRoleForParty(partyRole string) string {
	switch partyRole {
	case PartyBuyer:
		return "BUYER"
	case PartySeller:
		return "SELLER"
	case PartyTenant:
		return "TENANT"
	case PartyLandlord:
		return "LANDLORD"
	case PartyParticipationPartner:
		return "PARTICIPATION_PARTNER"
	default:
		return ""
	}
}
