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
		ID:                   l.ID,
		CustomerID:           l.CustomerID,
		Intent:               l.Intent,
		Stage:                l.Stage,
		Source:               l.Source,
		BudgetMin:            l.BudgetMin,
		BudgetMax:            l.BudgetMax,
		MortgageMax:          l.MortgageMax,
		RentMax:              l.RentMax,
		PropertyTypes:        propertyTypes,
		PreferredAreas:       preferredAreas,
		AreaMin:              l.AreaMin,
		AreaMax:              l.AreaMax,
		RoomsMin:             l.RoomsMin,
		Notes:                l.Notes,
		AssignedConsultantID: l.AssignedConsultantID,
		MatchedPropertyIDs:   matched,
		NextContactAt:        nextContactAt,
		CreatedAt:            l.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:            l.UpdatedAt.UTC().Format(time.RFC3339),
		ClosedAt:             closedAt,
	}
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
