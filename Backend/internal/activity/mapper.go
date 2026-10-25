package activity

import "time"

func ToResponse(a *Activity) *ActivityResponse {
	if a == nil {
		return nil
	}
	var completedAt *string
	if a.CompletedAt != nil {
		s := a.CompletedAt.UTC().Format(time.RFC3339)
		completedAt = &s
	}
	dur := a.DurationMin
	if a.RequireSuperAdmin && dur < int(SuperAdminMandatoryDuration/time.Minute) {
		dur = int(SuperAdminMandatoryDuration / time.Minute)
	}
	if dur <= 0 {
		dur = int(DefaultDuration / time.Minute)
	}
	return &ActivityResponse{
		ID:                  a.ID,
		CustomerID:          a.CustomerID,
		SecondaryCustomerID: a.SecondaryCustomerID,
		SecondPartyRole:     a.SecondPartyRole,
		LeadID:              a.LeadID,
		PropertyID:          a.PropertyID,
		DealID:              a.DealID,
		Type:                a.Type,
		Title:               a.Title,
		Description:         a.Description,
		Status:              a.Status,
		ScheduledAt:         a.ScheduledAt.UTC().Format(time.RFC3339),
		CompletedAt:         completedAt,
		ConsultantID:        a.ConsultantID,
		RequireSuperAdmin:   a.RequireSuperAdmin,
		DurationMin:         dur,
		Outcome:             a.Outcome,
		OutcomeNote:         a.OutcomeNote,
		CreatedAt:           a.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:           a.UpdatedAt.UTC().Format(time.RFC3339),
	}
}

func ToResponseList(items []*Activity) []*ActivityResponse {
	out := make([]*ActivityResponse, 0, len(items))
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
