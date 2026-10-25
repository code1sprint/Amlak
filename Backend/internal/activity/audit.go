package activity

import (
	"context"

	"github.com/soheil/amlak/backend/internal/activitylog"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type ActivityRecorder interface {
	Record(ctx context.Context, in activitylog.Input)
}

func (s *service) SetActivityRecorder(r ActivityRecorder) {
	s.alog = r
}

func (s *service) record(ctx context.Context, in activitylog.Input) {
	if s.alog == nil {
		return
	}
	s.alog.Record(ctx, in)
}

func activityAuditFields(a *Activity) map[string]any {
	if a == nil {
		return nil
	}
	return map[string]any{
		"customerId":          a.CustomerID,
		"secondaryCustomerId": a.SecondaryCustomerID,
		"secondPartyRole":     a.SecondPartyRole,
		"leadId":              a.LeadID,
		"propertyId":          a.PropertyID,
		"dealId":              a.DealID,
		"type":                a.Type,
		"title":               a.Title,
		"status":              a.Status,
		"consultantId":        a.ConsultantID,
		"scheduledAt":         a.ScheduledAt,
		"outcome":             a.Outcome,
		"requireSuperAdmin":   a.RequireSuperAdmin,
	}
}

func (s *service) maybeRecordRead(ctx context.Context, a *Activity) {
	if !requestctx.ActivityRead(ctx) || a == nil {
		return
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionRead,
		Module:      activitylog.ModuleFollowUps,
		EntityType:  activitylog.EntityActivity,
		EntityID:    a.ID,
		Route:       "/follow-ups",
		Method:      "GET",
		Description: "پیگیری مشاهده شد",
	})
}
