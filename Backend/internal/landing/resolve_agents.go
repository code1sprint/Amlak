package landing

import (
	"context"
	"strings"

	"github.com/soheil/amlak/backend/internal/user"
)

// UserFinder resolves CRM staff for landing agent cards.
type UserFinder interface {
	FindByID(ctx context.Context, id string) (*user.User, error)
}

var agentAccents = []string{
	"var(--chart-blue)",
	"var(--chart-emerald)",
	"var(--chart-violet)",
	"var(--chart-amber)",
	"var(--chart-rose)",
	"var(--chart-cyan)",
	"var(--chart-indigo)",
}

func (s *service) resolveAgentItems(ctx context.Context, a *AgentsContent) {
	if a == nil {
		return
	}
	ids := make([]string, 0, len(a.UserIDs))
	seen := map[string]struct{}{}
	for _, id := range a.UserIDs {
		id = strings.TrimSpace(id)
		if id == "" {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		ids = append(ids, id)
	}
	a.UserIDs = ids

	if s.users == nil || len(ids) == 0 {
		if a.Items == nil {
			a.Items = []AgentItem{}
		}
		return
	}

	items := make([]AgentItem, 0, len(ids))
	for i, id := range ids {
		u, err := s.users.FindByID(ctx, id)
		if err != nil || u == nil || !u.IsActive {
			continue
		}
		items = append(items, userToAgentItem(u, i))
	}
	a.Items = items
}

func userToAgentItem(u *user.User, index int) AgentItem {
	title := strings.TrimSpace(u.JobTitle)
	if title == "" {
		title = user.RoleLabelFA(u.Role)
	}
	specialty := strings.TrimSpace(u.Specialty)
	if specialty == "" {
		specialty = strings.TrimSpace(u.Department)
	}
	langs := u.Languages
	if langs == nil {
		langs = []string{}
	}
	accent := strings.TrimSpace(u.Accent)
	if accent == "" && len(agentAccents) > 0 {
		accent = agentAccents[index%len(agentAccents)]
	}
	rating := u.Rating
	if rating <= 0 {
		rating = 5
	}
	return AgentItem{
		ID:         u.ID,
		Name:       u.Name,
		Role:       title,
		Specialty:  specialty,
		Experience: u.Experience,
		Languages:  langs,
		Deals:      u.Deals,
		Rating:     rating,
		Avatar:     u.Avatar,
		Accent:     accent,
		Phone:      u.Phone,
	}
}
