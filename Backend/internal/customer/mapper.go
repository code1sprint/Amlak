package customer

import "time"

func ToResponse(c *Customer) *CustomerResponse {
	if c == nil {
		return nil
	}
	roles := c.Roles
	if roles == nil {
		roles = []string{}
	}
	tags := c.Tags
	if tags == nil {
		tags = []string{}
	}
	return &CustomerResponse{
		ID:                   c.ID,
		Name:                 c.Name,
		Phone:                c.Phone,
		Mobile:               c.Mobile,
		Email:                c.Email,
		NationalCode:         c.NationalCode,
		Roles:                roles,
		Notes:                c.Notes,
		AssignedConsultantID: c.AssignedConsultantID,
		Tags:                 tags,
		IsActive:             c.IsActive,
		MarketingOptOut:      c.MarketingOptOut,
		CreatedAt:            c.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:            c.UpdatedAt.UTC().Format(time.RFC3339),
	}
}

func ToResponseList(items []*Customer) []*CustomerResponse {
	out := make([]*CustomerResponse, 0, len(items))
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
