package notification

import "time"

func ToResponse(n *Notification) NotificationResponse {
	if n == nil {
		return NotificationResponse{}
	}
	res := NotificationResponse{
		ID:          n.ID,
		UserID:      n.UserID,
		Type:        n.Type,
		Priority:    n.Priority,
		Title:       n.Title,
		Body:        n.Body,
		EntityType:  n.EntityType,
		EntityID:    n.EntityID,
		Href:        n.Href,
		DedupeKey:   n.DedupeKey,
		ActorUserID: n.ActorUserID,
		CreatedAt:   n.CreatedAt.UTC().Format(time.RFC3339),
		InApp:       n.InApp,
		Push:        n.Push,
		Meta:        n.Meta,
	}
	if n.ReadAt != nil {
		s := n.ReadAt.UTC().Format(time.RFC3339)
		res.ReadAt = &s
	}
	if n.SeenAt != nil {
		s := n.SeenAt.UTC().Format(time.RFC3339)
		res.SeenAt = &s
	}
	if n.PushSentAt != nil {
		s := n.PushSentAt.UTC().Format(time.RFC3339)
		res.PushSentAt = &s
	}
	return res
}

func ToResponseList(items []*Notification) []NotificationResponse {
	out := make([]NotificationResponse, 0, len(items))
	for _, n := range items {
		out = append(out, ToResponse(n))
	}
	return out
}

func BuildPagination(page, limit int, total int64) PaginationMeta {
	if page < 1 {
		page = 1
	}
	if limit < 1 {
		limit = 20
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

func ToPreferencesResponse(p *Preferences) *PreferencesResponse {
	if p == nil {
		p = DefaultPreferences("")
	}
	types := p.Types
	if types == nil {
		types = map[string]string{}
	}
	days := p.Quiet.Days
	if days == nil {
		days = []int{}
	}
	return &PreferencesResponse{
		UserID: p.UserID,
		Types:  types,
		Quiet: QuietHoursResponse{
			Enabled:  p.Quiet.Enabled,
			Timezone: p.Quiet.Timezone,
			Days:     days,
			Start:    p.Quiet.Start,
			End:      p.Quiet.End,
		},
		UpdatedAt: p.UpdatedAt.UTC().Format(time.RFC3339),
	}
}

func ToPushSubscriptionResponse(s *PushSubscription) PushSubscriptionResponse {
	if s == nil {
		return PushSubscriptionResponse{}
	}
	return PushSubscriptionResponse{
		ID:        s.ID,
		Endpoint:  s.Endpoint,
		CreatedAt: s.CreatedAt.UTC().Format(time.RFC3339),
	}
}
