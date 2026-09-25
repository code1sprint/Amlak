package security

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
