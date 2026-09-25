package lead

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

func leadAuditFields(l *Lead) map[string]any {
	if l == nil {
		return nil
	}
	return map[string]any{
		"customerId":           l.CustomerID,
		"intent":               l.Intent,
		"stage":                l.Stage,
		"source":               l.Source,
		"budgetMin":            l.BudgetMin,
		"budgetMax":            l.BudgetMax,
		"mortgageMax":          l.MortgageMax,
		"rentMax":              l.RentMax,
		"propertyTypes":        l.PropertyTypes,
		"preferredAreas":       l.PreferredAreas,
		"areaMin":              l.AreaMin,
		"areaMax":              l.AreaMax,
		"roomsMin":             l.RoomsMin,
		"notes":                l.Notes,
		"assignedConsultantId": l.AssignedConsultantID,
		"matchedPropertyIds":   l.MatchedPropertyIDs,
		"nextContactAt":        l.NextContactAt,
	}
}

func (s *service) recordLeadRead(ctx context.Context, l *Lead) {
	if !requestctx.ActivityRead(ctx) || l == nil {
		return
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionRead,
		Module:      activitylog.ModuleLeads,
		EntityType:  activitylog.EntityLead,
		EntityID:    l.ID,
		Route:       "/leads",
		Method:      "GET",
		Description: "لید مشاهده شد",
	})
}
