package deal

import (
	"fmt"
	"time"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

func formatTimePtr(t *time.Time) *string {
	if t == nil {
		return nil
	}
	s := t.UTC().Format(time.RFC3339)
	return &s
}

func parseTimePtr(raw *string) (*time.Time, error) {
	if raw == nil || *raw == "" {
		return nil, nil
	}
	t, err := time.Parse(time.RFC3339, *raw)
	if err != nil {
		// Also accept date-only.
		t2, err2 := time.Parse("2006-01-02", *raw)
		if err2 != nil {
			return nil, fmt.Errorf("invalid datetime: %s", *raw)
		}
		t = t2
	}
	u := t.UTC()
	return &u, nil
}

func DisplayAmount(d *Deal) *float64 {
	switch d.Type {
	case TypeSale, TypePreSale:
		return d.Financials.AgreedPrice
	case TypeRent:
		if d.Financials.MortgageAmount != nil && *d.Financials.MortgageAmount > 0 {
			return d.Financials.MortgageAmount
		}
		return d.Financials.RentAmount
	default:
		return nil
	}
}

func ToResponse(d *Deal) *DealResponse {
	if d == nil {
		return nil
	}
	parties := make([]DealPartyResponse, 0, len(d.Parties))
	for _, p := range d.Parties {
		parties = append(parties, DealPartyResponse{
			CustomerID: p.CustomerID,
			Role:       p.Role,
			IsPrimary:  p.IsPrimary,
			Note:       p.Note,
		})
	}
	docs := make([]DealDocumentResponse, 0, len(d.Documents))
	for _, doc := range d.Documents {
		docs = append(docs, DealDocumentResponse{
			ID:         doc.ID,
			Type:       doc.Type,
			FileName:   doc.FileName,
			FileURL:    doc.FileURL,
			MimeType:   doc.MimeType,
			SizeBytes:  doc.SizeBytes,
			UploadedAt: doc.UploadedAt.UTC().Format(time.RFC3339),
			UploadedBy: doc.UploadedBy,
		})
	}
	collabs := d.CollaboratorIDs
	if collabs == nil {
		collabs = []string{}
	}

	var snap *ClosedSnapshotResponse
	if d.ClosedSnapshot != nil {
		names := d.ClosedSnapshot.PartyNames
		if names == nil {
			names = []string{}
		}
		snap = &ClosedSnapshotResponse{
			PropertyCode:    d.ClosedSnapshot.PropertyCode,
			PropertyTitle:   d.ClosedSnapshot.PropertyTitle,
			PropertyAddress: d.ClosedSnapshot.PropertyAddress,
			PartyNames:      names,
			AgreedPrice:     d.ClosedSnapshot.AgreedPrice,
			MortgageAmount:  d.ClosedSnapshot.MortgageAmount,
			RentAmount:      d.ClosedSnapshot.RentAmount,
		}
	}

	settlement := d.Commission.SettlementStatus
	if settlement == "" {
		settlement = SettlementUnsettled
	}
	currency := d.Financials.Currency
	if currency == "" {
		currency = "IRR"
	}
	contractStatus := d.Contract.Status
	if contractStatus == "" {
		contractStatus = ContractNone
	}

	return &DealResponse{
		ID:                  d.ID,
		Code:                d.Code,
		Title:               d.Title,
		Type:                d.Type,
		Status:              d.Status,
		StatusChangedAt:     d.StatusChangedAt.UTC().Format(time.RFC3339),
		PropertyID:          d.PropertyID,
		LeadID:              d.LeadID,
		PrimaryConsultantID: d.PrimaryConsultantID,
		CollaboratorIDs:     collabs,
		Parties:             parties,
		Financials: DealFinancialsResponse{
			AgreedPrice:        d.Financials.AgreedPrice,
			DepositAmount:      d.Financials.DepositAmount,
			MortgageAmount:     d.Financials.MortgageAmount,
			RentAmount:         d.Financials.RentAmount,
			RentDurationMonths: d.Financials.RentDurationMonths,
			LeaseStart:         formatTimePtr(d.Financials.LeaseStart),
			LeaseEnd:           formatTimePtr(d.Financials.LeaseEnd),
			PaymentTerms:       d.Financials.PaymentTerms,
			Currency:           currency,
		},
		Commission: DealCommissionResponse{
			TotalAmount:           d.Commission.TotalAmount,
			FromDemandSide:        d.Commission.FromDemandSide,
			FromSupplySide:        d.Commission.FromSupplySide,
			ConsultantShareAmount:  d.Commission.ConsultantShareAmount,
			AgencyShareAmount:     d.Commission.AgencyShareAmount,
			SettlementStatus:      settlement,
			SettledAt:             formatTimePtr(d.Commission.SettledAt),
			Notes:                 d.Commission.Notes,
		},
		Contract: DealContractResponse{
			Status:       contractStatus,
			Kind:         d.Contract.Kind,
			Number:       d.Contract.Number,
			TrackingCode: d.Contract.TrackingCode,
			SignedAt:     formatTimePtr(d.Contract.SignedAt),
			RegisteredAt: formatTimePtr(d.Contract.RegisteredAt),
			Notes:        d.Contract.Notes,
		},
		Documents:         docs,
		ClosedSnapshot:    snap,
		ExpectedCloseDate: formatTimePtr(d.ExpectedCloseDate),
		AgreedAt:          formatTimePtr(d.AgreedAt),
		ContractSignedAt:  formatTimePtr(d.ContractSignedAt),
		ClosedAt:          formatTimePtr(d.ClosedAt),
		CancelledAt:       formatTimePtr(d.CancelledAt),
		CancelReason:      d.CancelReason,
		Notes:             d.Notes,
		CreatedBy:         d.CreatedBy,
		CreatedAt:         d.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:         d.UpdatedAt.UTC().Format(time.RFC3339),
	}
}

func ToListItem(d *Deal, demandName, supplyName string) *DealListItem {
	if d == nil {
		return nil
	}
	settlement := d.Commission.SettlementStatus
	if settlement == "" {
		settlement = SettlementUnsettled
	}
	return &DealListItem{
		ID:                  d.ID,
		Code:                d.Code,
		Title:               d.Title,
		Type:                d.Type,
		Status:              d.Status,
		PropertyID:          d.PropertyID,
		LeadID:              d.LeadID,
		PrimaryConsultantID: d.PrimaryConsultantID,
		DemandPartyName:     demandName,
		SupplyPartyName:     supplyName,
		DisplayAmount:       DisplayAmount(d),
		CommissionTotal:     d.Commission.TotalAmount,
		SettlementStatus:    settlement,
		ExpectedCloseDate:   formatTimePtr(d.ExpectedCloseDate),
		StatusChangedAt:     d.StatusChangedAt.UTC().Format(time.RFC3339),
		UpdatedAt:           d.UpdatedAt.UTC().Format(time.RFC3339),
		CreatedAt:           d.CreatedAt.UTC().Format(time.RFC3339),
	}
}

func BuildPagination(page, limit int, total int64) PaginationMeta {
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 10
	}
	totalPages := int(total) / limit
	if int(total)%limit != 0 {
		totalPages++
	}
	if total == 0 {
		totalPages = 0
	}
	return PaginationMeta{
		Page:        page,
		Limit:       limit,
		Total:       total,
		TotalPages:  totalPages,
		HasNextPage: page < totalPages,
		HasPrevPage: page > 1 && totalPages > 0,
	}
}

func NextCode(n int64) string {
	return fmt.Sprintf("D-%04d", n+1)
}

func applyFinancialsInput(dst *DealFinancials, in *DealFinancialsInput) error {
	if in == nil {
		return nil
	}
	dst.AgreedPrice = in.AgreedPrice
	dst.DepositAmount = in.DepositAmount
	dst.MortgageAmount = in.MortgageAmount
	dst.RentAmount = in.RentAmount
	dst.RentDurationMonths = in.RentDurationMonths
	dst.PaymentTerms = in.PaymentTerms
	if in.Currency != "" {
		dst.Currency = in.Currency
	} else if dst.Currency == "" {
		dst.Currency = "IRR"
	}
	leaseStart, err := parseTimePtr(in.LeaseStart)
	if err != nil {
		return errormap.New(400, err.Error(), errormap.ErrValidation)
	}
	leaseEnd, err := parseTimePtr(in.LeaseEnd)
	if err != nil {
		return errormap.New(400, err.Error(), errormap.ErrValidation)
	}
	dst.LeaseStart = leaseStart
	dst.LeaseEnd = leaseEnd
	return nil
}

func applyCommissionInput(dst *DealCommission, in *DealCommissionInput) error {
	if in == nil {
		return nil
	}
	dst.TotalAmount = in.TotalAmount
	dst.FromDemandSide = in.FromDemandSide
	dst.FromSupplySide = in.FromSupplySide
	dst.ConsultantShareAmount = in.ConsultantShareAmount
	dst.AgencyShareAmount = in.AgencyShareAmount
	if in.SettlementStatus != "" {
		dst.SettlementStatus = in.SettlementStatus
	} else if dst.SettlementStatus == "" {
		dst.SettlementStatus = SettlementUnsettled
	}
	settledAt, err := parseTimePtr(in.SettledAt)
	if err != nil {
		return errormap.New(400, err.Error(), errormap.ErrValidation)
	}
	dst.SettledAt = settledAt
	dst.Notes = in.Notes
	return nil
}

func applyContractInput(dst *DealContract, in *DealContractInput) error {
	if in == nil {
		return nil
	}
	if in.Status != "" {
		dst.Status = in.Status
	} else if dst.Status == "" {
		dst.Status = ContractNone
	}
	dst.Kind = in.Kind
	dst.Number = in.Number
	dst.TrackingCode = in.TrackingCode
	dst.Notes = in.Notes
	signedAt, err := parseTimePtr(in.SignedAt)
	if err != nil {
		return errormap.New(400, err.Error(), errormap.ErrValidation)
	}
	registeredAt, err := parseTimePtr(in.RegisteredAt)
	if err != nil {
		return errormap.New(400, err.Error(), errormap.ErrValidation)
	}
	dst.SignedAt = signedAt
	dst.RegisteredAt = registeredAt
	return nil
}

func partiesFromInput(in []DealPartyInput) []DealParty {
	out := make([]DealParty, 0, len(in))
	for _, p := range in {
		out = append(out, DealParty{
			CustomerID: p.CustomerID,
			Role:       p.Role,
			IsPrimary:  p.IsPrimary,
			Note:       p.Note,
		})
	}
	return out
}
