package bootstrap

import (
	"context"
	"encoding/json"
	"time"

	"github.com/soheil/amlak/backend/internal/activity"
	"github.com/soheil/amlak/backend/internal/deal"
	"github.com/soheil/amlak/backend/internal/kpi"
	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/notification"
	"github.com/soheil/amlak/backend/internal/sms"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/bizhours"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type activityCueAdapter struct {
	svc activity.Service
}

func (a activityCueAdapter) ListPendingOverdue(ctx context.Context, now time.Time, limit int) ([]notification.CueActivity, error) {
	if a.svc == nil {
		return nil, nil
	}
	items, err := a.svc.ListPendingOverdue(ctx, now, limit)
	if err != nil {
		return nil, err
	}
	return mapCueActivities(items), nil
}

func (a activityCueAdapter) ListPendingSoon(ctx context.Context, from, to time.Time, limit int) ([]notification.CueActivity, error) {
	if a.svc == nil {
		return nil, nil
	}
	items, err := a.svc.ListPendingSoon(ctx, from, to, limit)
	if err != nil {
		return nil, err
	}
	return mapCueActivities(items), nil
}

func mapCueActivities(items []*activity.Activity) []notification.CueActivity {
	out := make([]notification.CueActivity, 0, len(items))
	for _, a := range items {
		if a == nil {
			continue
		}
		out = append(out, notification.CueActivity{
			ID:           a.ID,
			ConsultantID: a.ConsultantID,
			Title:        a.Title,
		})
	}
	return out
}

type leadSLAAdapter struct {
	svc lead.Service
}

func (a leadSLAAdapter) ListNewWithoutFirstContact(ctx context.Context, limit int) ([]notification.SLALead, error) {
	if a.svc == nil {
		return nil, nil
	}
	items, err := a.svc.ListNewWithoutFirstContact(ctx, limit)
	if err != nil {
		return nil, err
	}
	out := make([]notification.SLALead, 0, len(items))
	for _, l := range items {
		if l == nil {
			continue
		}
		out = append(out, notification.SLALead{
			ID:                   l.ID,
			AssignedConsultantID: l.AssignedConsultantID,
			CreatedAt:            l.CreatedAt,
		})
	}
	return out, nil
}

type managerAdapter struct {
	svc user.Service
}

func (a managerAdapter) ListManagerIDs(ctx context.Context) ([]string, error) {
	if a.svc == nil {
		return nil, nil
	}
	var ids []string
	seen := map[string]struct{}{}
	for _, role := range []string{user.RoleSuperAdmin, user.RoleManager} {
		users, err := a.svc.ListActiveEntitiesByRole(ctx, role)
		if err != nil {
			return nil, err
		}
		for _, u := range users {
			if u == nil || u.ID == "" {
				continue
			}
			if _, ok := seen[u.ID]; ok {
				continue
			}
			seen[u.ID] = struct{}{}
			ids = append(ids, u.ID)
		}
	}
	return ids, nil
}

type digestAdapter struct {
	leads lead.Service
	deals deal.Service
	sms   sms.Service
}

func (a digestAdapter) CountYesterdayExceptions(ctx context.Context, now time.Time) (notification.DigestCounts, error) {
	from, to := tehranYesterdayWindow(now)
	var out notification.DigestCounts

	if a.leads != nil {
		n, err := a.leads.CountLostBetween(ctx, from, to)
		if err != nil {
			return out, err
		}
		out.LostLeads = int(n)

		open, err := a.leads.ListNewWithoutFirstContact(ctx, 500)
		if err != nil {
			return out, err
		}
		for _, l := range open {
			if l == nil {
				continue
			}
			if bizhours.WorkingDuration(l.CreatedAt, now) >= bizhours.SLAFirstReply {
				out.SLABreaches++
			}
		}
	}
	if a.deals != nil {
		n, err := a.deals.CountCancelledBetween(ctx, from, to)
		if err != nil {
			return out, err
		}
		out.LostDeals = int(n)
	}
	if a.sms != nil {
		n, err := a.sms.CountFailedBetween(ctx, from, to)
		if err != nil {
			return out, err
		}
		out.SMSFailures = int(n)
	}
	return out, nil
}

type staffAdapter struct {
	svc user.Service
}

func staffMemberFromUser(u *user.User) *notification.StaffMember {
	if u == nil {
		return nil
	}
	return &notification.StaffMember{
		ID:     u.ID,
		Role:   u.Role,
		Active: u.IsActive,
	}
}

func (a staffAdapter) GetByID(ctx context.Context, id string) (*notification.StaffMember, error) {
	if a.svc == nil {
		return nil, nil
	}
	u, err := a.svc.FindEntityByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return staffMemberFromUser(u), nil
}

func (a staffAdapter) ListActiveByRole(ctx context.Context, role string) ([]notification.StaffMember, error) {
	if a.svc == nil {
		return nil, nil
	}
	users, err := a.svc.ListActiveEntitiesByRole(ctx, role)
	if err != nil {
		return nil, err
	}
	out := make([]notification.StaffMember, 0, len(users))
	for _, u := range users {
		if u == nil || u.ID == "" || !u.IsActive {
			continue
		}
		out = append(out, *staffMemberFromUser(u))
	}
	return out, nil
}

func tehranYesterdayWindow(now time.Time) (from, to time.Time) {
	loc := bizhours.Location()
	local := now.In(loc)
	y, m, d := local.Date()
	to = time.Date(y, m, d, 0, 0, 0, 0, loc)
	from = to.AddDate(0, 0, -1)
	return from.UTC(), to.UTC()
}

// kpiBriefAdapter loads org-scoped current Jalali month KPI for the morning brief worker.
type kpiBriefAdapter struct {
	svc kpi.Service
}

func (a kpiBriefAdapter) OrgKPIJSON(ctx context.Context) ([]byte, error) {
	if a.svc == nil {
		return nil, nil
	}
	// Manager role → org scope (no consultantId). System actor is not a recipient.
	ctx = requestctx.WithUserRole(ctx, user.RoleManager)
	ctx = requestctx.WithUserID(ctx, "system-kpi-brief")
	res, err := a.svc.Get(ctx, kpi.Query{})
	if err != nil {
		return nil, err
	}
	return json.Marshal(res)
}
