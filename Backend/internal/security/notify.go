package security

import (
	"context"

	"go.uber.org/zap"
)

// EventType identifies a security notification hook.
type EventType string

const (
	EventNewLogin       EventType = "new_login"
	EventPasswordChange EventType = "password_change"
)

// Event is a placeholder for future email delivery.
type Event struct {
	Type      EventType
	UserID    string
	Email     string
	IP        string
	UserAgent string
}

// Notifier delivers (or logs) security alerts. SMTP is phase-2.
type Notifier interface {
	Notify(ctx context.Context, ev Event) error
}

type logNotifier struct {
	log *zap.Logger
}

// NewLogNotifier returns a Notifier that only logs (no SMTP).
func NewLogNotifier(log *zap.Logger) Notifier {
	if log == nil {
		log = zap.NewNop()
	}
	return &logNotifier{log: log}
}

func (n *logNotifier) Notify(_ context.Context, ev Event) error {
	n.log.Info("security_notification",
		zap.String("type", string(ev.Type)),
		zap.String("userId", ev.UserID),
		zap.String("email", ev.Email),
		zap.String("ip", ev.IP),
		zap.String("userAgent", ev.UserAgent),
		zap.String("delivery", "log_only"),
	)
	return nil
}
