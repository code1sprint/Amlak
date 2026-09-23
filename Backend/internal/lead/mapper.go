package lead

import "time"

func ToResponse(l *Lead) *LeadResponse {
	if l == nil {
		return nil
	}
	propertyTypes := l.PropertyTypes
	if propertyTypes == nil {
		propertyTypes = []string{}
	}
	preferredAreas := l.PreferredAreas
	if preferredAreas == nil {
		preferredAreas = []string{}
	}
	matched := l.MatchedPropertyIDs
	if matched == nil {
		matched = []string{}
	}
	var closedAt *string
	if l.ClosedAt != nil {
		s := l.ClosedAt.UTC().Format(time.RFC3339)
		closedAt = &s
	}
	var nextContactAt *string
	if l.NextContactAt != nil {
		s := l.NextContactAt.UTC().Format(time.RFC3339)
		nextContactAt = &s
	}
	return &LeadResponse{
		ID:                      l.ID,
		CustomerID:              l.CustomerID,
		Intent:                  l.Intent,
		Stage:                   l.Stage,
		Source:                  l.Source,
		BudgetMin:               l.BudgetMin,
		BudgetMax:               l.BudgetMax,
		MortgageMax:             l.MortgageMax,
		RentMax:                 l.RentMax,
		PropertyTypes:           propertyTypes,
		PreferredAreas:          preferredAreas,
		AreaMin:                 l.AreaMin,
		AreaMax:                 l.AreaMax,
		RoomsMin:                l.RoomsMin,
		Notes:                   l.Notes,
		AssignedConsultantID:    l.AssignedConsultantID,
		MatchedPropertyIDs:      matched,
		NextContactAt:           nextContactAt,
		CreatedAt:               l.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:               l.UpdatedAt.UTC().Format(time.RFC3339),
		ClosedAt:                closedAt,
		FirstEffectiveContactAt: formatTimePtr(l.FirstEffectiveContactAt),
		FirstVisitAt:            formatTimePtr(l.FirstVisitAt),
		ConvertedDealID:         l.ConvertedDealID,
		StageChangedAt:          formatTimePtr(l.StageChangedAt),
		KPIEstimated:            l.KPIEstimated,
		StageHistory:            toHistoryResponse(l.StageHistory),
	}
}

func toHistoryResponse(entries []StageHistoryEntry) []StageHistoryEntryResponse {
	if len(entries) == 0 {
		return nil
	}
	out := make([]StageHistoryEntryResponse, 0, len(entries))
	for _, e := range entries {
		out = append(out, StageHistoryEntryResponse{
			Stage:     e.Stage,
			EnteredAt: e.EnteredAt.UTC().Format(time.RFC3339),
			ChangedBy: e.ChangedBy,
			Estimated: e.Estimated,
		})
	}
	return out
}

func formatTimePtr(t *time.Time) *string {
	if t == nil {
		return nil
	}
	s := t.UTC().Format(time.RFC3339)
	return &s
}

func ToResponseList(items []*Lead) []*LeadResponse {
	out := make([]*LeadResponse, 0, len(items))
	for _, item := range items {
		out = append(out, ToResponse(item))
	}
	return out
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
