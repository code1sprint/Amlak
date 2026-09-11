package property

import "time"

func ToResponse(p *Property) *PropertyResponse {
	if p == nil {
		return nil
	}
	images := p.Images
	if images == nil {
		images = []string{}
	}
	return &PropertyResponse{
		ID:              p.ID,
		Code:            p.Code,
		Title:           p.Title,
		Address:         p.Address,
		City:            p.City,
		District:        p.District,
		Area:            p.Area,
		Price:           p.Price,
		Mortgage:        p.Mortgage,
		Rent:            p.Rent,
		PropertyType:    p.PropertyType,
		Rooms:           p.Rooms,
		Floor:           p.Floor,
		Parking:         p.Parking,
		Elevator:        p.Elevator,
		Warehouse:       p.Warehouse,
		Images:          images,
		Coordinates:     p.Coordinates,
		Status:          p.Status,
		OwnerCustomerID: p.OwnerCustomerID,
		OwnerID:         p.OwnerCustomerID,
		ConsultantID:    p.ConsultantID,
		Description:     p.Description,
		DealType:        p.DealType,
		CreatedAt:       p.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:       p.UpdatedAt.UTC().Format(time.RFC3339),
	}
}

func ToResponseList(items []*Property) []*PropertyResponse {
	out := make([]*PropertyResponse, 0, len(items))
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
