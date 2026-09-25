package notification

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"

	webpush "github.com/SherClockHolmes/webpush-go"
)

var errPushGone = errors.New("push subscription gone")

func (s *service) sendWebPush(ctx context.Context, sub *PushSubscription, payload []byte) error {
	if !s.vapidReady() {
		return errors.New("vapid not configured")
	}
	if sub == nil {
		return errors.New("missing subscription")
	}

	resp, err := webpush.SendNotificationWithContext(ctx, payload, &webpush.Subscription{
		Endpoint: sub.Endpoint,
		Keys: webpush.Keys{
			P256dh: sub.P256dh,
			Auth:   sub.Auth,
		},
	}, &webpush.Options{
		Subscriber:      s.vapidSubject,
		VAPIDPublicKey:  s.vapidPublic,
		VAPIDPrivateKey: s.vapidPrivate,
		TTL:             60,
	})
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	_, _ = io.Copy(io.Discard, resp.Body)

	if resp.StatusCode == http.StatusNotFound || resp.StatusCode == http.StatusGone {
		_ = s.repo.DeletePushSubscription(ctx, sub.UserID, sub.Endpoint)
		return errPushGone
	}
	if resp.StatusCode >= 400 {
		return fmt.Errorf("web push status %d", resp.StatusCode)
	}
	return nil
}
