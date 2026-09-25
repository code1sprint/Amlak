package deal

import (
	"context"

	"github.com/soheil/amlak/backend/internal/activitylog"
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

func dealAuditFields(d *Deal) map[string]any {
	if d == nil {
		return nil
	}
	return map[string]any{
		"code":                d.Code,
		"title":               d.Title,
		"type":                d.Type,
		"status":              d.Status,
		"propertyId":          d.PropertyID,
		"leadId":              d.LeadID,
		"primaryConsultantId": d.PrimaryConsultantID,
		"collaboratorIds":     d.CollaboratorIDs,
		"notes":               d.Notes,
		"cancelReason":        d.CancelReason,
	}
}
