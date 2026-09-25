package property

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

func propertyAuditFields(p *Property) map[string]any {
	if p == nil {
		return nil
	}
	return map[string]any{
		"code":            p.Code,
		"title":           p.Title,
		"status":          p.Status,
		"propertyType":    p.PropertyType,
		"dealType":        p.DealType,
		"consultantId":    p.ConsultantID,
		"ownerCustomerId": p.OwnerCustomerID,
		"city":            p.City,
		"district":        p.District,
		"price":           p.Price,
	}
}

func (s *service) maybeRecordRead(ctx context.Context, p *Property) {
	if !requestctx.ActivityRead(ctx) || p == nil {
		return
	}
	s.record(ctx, activitylog.Input{
		Action:      activitylog.ActionRead,
		Module:      activitylog.ModuleProperties,
		EntityType:  activitylog.EntityProperty,
		EntityID:    p.ID,
		Route:       "/properties",
		Method:      "GET",
		Description: "ملک مشاهده شد",
	})
}
