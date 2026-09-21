package sms

import (
	"context"
	"time"

	"go.uber.org/zap"
)

// StartReminderWorker polls for due appointment reminder SMS messages.
func StartReminderWorker(parent context.Context, svc Service, log *zap.Logger, interval time.Duration) context.CancelFunc {
	ctx, cancel := context.WithCancel(parent)
	if interval <= 0 {
		interval = 30 * time.Second
	}
	go func() {
		ticker := time.NewTicker(interval)
		defer ticker.Stop()
		run := func() {
			n, err := svc.ProcessDueReminders(context.Background())
			if err != nil && log != nil {
				log.Warn("sms reminder worker failed", zap.Error(err))
				return
			}
			if n > 0 && log != nil {
				log.Info("sms reminders sent", zap.Int("count", n))
			}
		}
		// first pass shortly after boot
		select {
		case <-ctx.Done():
			return
		case <-time.After(5 * time.Second):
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
