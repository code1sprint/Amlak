package notification

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"go.uber.org/zap"
)

type pushPayload struct {
	Title string `json:"title"`
	Body  string `json:"body"`
	Href  string `json:"href"`
	Tag   string `json:"tag,omitempty"`
}

func (s *service) vapidReady() bool {
	return strings.TrimSpace(s.vapidPublic) != "" && strings.TrimSpace(s.vapidPrivate) != ""
}

// maybeSendPush is a no-op until VAPID is configured (Phase B). Inbox still works.
func (s *service) maybeSendPush(ctx context.Context, pref *Preferences, n *Notification) {
	if n == nil || !n.Push {
		return
	}
	if !s.vapidReady() {
		if s.log != nil {
			s.log.Debug("web push skipped — VAPID not configured")
		}
		return
	}
	if pref != nil && !BypassQuiet(n.Type) && !InDeliveryWindow(pref.Quiet, time.Now()) {
		return
	}
	subs, err := s.repo.ListPushSubscriptions(ctx, n.UserID)
	if err != nil {
		if s.log != nil {
			s.log.Warn("list push subscriptions failed", zap.String("userId", n.UserID), zap.Error(err))
		}
		return
	}
	if len(subs) == 0 {
		return
	}
	body, err := json.Marshal(pushPayload{
		Title: n.Title,
		Body:  n.Body,
		Href:  n.Href,
		Tag:   n.DedupeKey,
	})
	if err != nil {
		return
	}
	sent := false
	for _, sub := range subs {
		if err := s.sendWebPush(ctx, sub, body); err != nil {
			if errors.Is(err, errPushGone) {
				continue
			}
			if s.log != nil {
				s.log.Warn("web push send failed", zap.String("userId", n.UserID), zap.Error(err))
			}
			continue
		}
		sent = true
	}
	if sent {
		_ = s.repo.MarkPushSent(ctx, n.ID, time.Now().UTC())
	}
}
