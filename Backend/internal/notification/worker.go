package notification

import (
	"context"
	"time"

	"go.uber.org/zap"
)

// StartCueWorker polls pending activities for overdue digests and soon reminders.
func StartCueWorker(parent context.Context, svc Service, log *zap.Logger, interval time.Duration) context.CancelFunc {
	return startTicker(parent, interval, 5*time.Second, log, "notification cue worker failed", func(ctx context.Context) (int, error) {
		return svc.ProcessCues(ctx)
	}, "notification cues emitted")
}

// StartSLAWorker polls NEW leads for first-reply warning / breach digest (Phase C).
func StartSLAWorker(parent context.Context, svc Service, log *zap.Logger, interval time.Duration) context.CancelFunc {
	return startTicker(parent, interval, 8*time.Second, log, "notification sla worker failed", func(ctx context.Context) (int, error) {
		return svc.ProcessSLA(ctx)
	}, "notification sla events emitted")
}

// StartMorningDigestWorker emits one manager digest after 09:00 Tehran (Phase C).
func StartMorningDigestWorker(parent context.Context, svc Service, log *zap.Logger, interval time.Duration) context.CancelFunc {
	return startTicker(parent, interval, 15*time.Second, log, "notification morning digest failed", func(ctx context.Context) (int, error) {
		return svc.ProcessMorningDigest(ctx)
	}, "notification morning digest emitted")
}

// StartKPIBriefWorker emits one manager KPI brief after the configured Tehran wall clock (AI or template).
func StartKPIBriefWorker(parent context.Context, svc Service, log *zap.Logger, interval time.Duration) context.CancelFunc {
	return startTicker(parent, interval, 20*time.Second, log, "notification kpi brief failed", func(ctx context.Context) (int, error) {
		return svc.ProcessKPIBrief(ctx)
	}, "notification kpi brief emitted")
}

func startTicker(
	parent context.Context,
	interval, firstDelay time.Duration,
	log *zap.Logger,
	failMsg string,
	run func(context.Context) (int, error),
	okMsg string,
) context.CancelFunc {
	ctx, cancel := context.WithCancel(parent)
	if interval <= 0 {
		interval = 30 * time.Second
	}
	go func() {
		ticker := time.NewTicker(interval)
		defer ticker.Stop()
		do := func() {
			n, err := run(context.Background())
			if err != nil && log != nil {
				log.Warn(failMsg, zap.Error(err))
				return
			}
			if n > 0 && log != nil {
				log.Info(okMsg, zap.Int("count", n))
			}
		}
		select {
		case <-ctx.Done():
			return
		case <-time.After(firstDelay):
			do()
		}
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				do()
			}
		}
	}()
	return cancel
}
