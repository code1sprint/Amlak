package livelocation

import (
	"context"
	"time"

	"go.uber.org/zap"
)

// StartCleanupJob deletes history older than the Jalali retention window and
// processes retention alerts for the senior manager.
func StartCleanupJob(parent context.Context, svc Service, log *zap.Logger) context.CancelFunc {
	ctx, cancel := context.WithCancel(parent)
	go func() {
		timer := time.NewTimer(3 * time.Minute)
		defer timer.Stop()
		ticker := time.NewTicker(24 * time.Hour)
		defer ticker.Stop()
		run := func() {
			n, err := svc.RunCleanup(context.Background())
			if err != nil && log != nil {
				log.Warn("live-location cleanup failed", zap.Error(err))
			} else if n > 0 && log != nil {
				log.Info("live-location history purged", zap.Int64("deleted", n))
			}
			if _, err := svc.ProcessRetentionAlerts(context.Background()); err != nil && log != nil {
				log.Warn("live-location retention alerts failed", zap.Error(err))
			}
		}
		select {
		case <-ctx.Done():
			return
		case <-timer.C:
			run()
		}
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				run()
			}
		}
	}()
	return cancel
}
