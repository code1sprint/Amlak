package auth

import (
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/security"
)

func TestLastSeenTouchInterval_RespectsShortIdleTimeout(t *testing.T) {
	t.Parallel()

	pol := &security.Policy{SessionIdleTimeoutMinutes: 1}
	got := lastSeenTouchInterval(pol)
	if got != 20*time.Second {
		t.Fatalf("1m idle: got %v, want 20s so active users renew before expiry", got)
	}
	if got >= time.Duration(pol.SessionIdleTimeoutMinutes)*time.Minute {
		t.Fatalf("touch interval %v must be shorter than idle timeout", got)
	}
}

func TestLastSeenTouchInterval_CapsAtOneMinute(t *testing.T) {
	t.Parallel()

	pol := &security.Policy{SessionIdleTimeoutMinutes: 30}
	got := lastSeenTouchInterval(pol)
	if got != time.Minute {
		t.Fatalf("30m idle: got %v, want 1m cap", got)
	}
}

func TestLastSeenTouchInterval_DisabledIdle(t *testing.T) {
	t.Parallel()

	if got := lastSeenTouchInterval(&security.Policy{SessionIdleTimeoutMinutes: 0}); got != time.Minute {
		t.Fatalf("disabled idle: got %v, want 1m", got)
	}
	if got := lastSeenTouchInterval(nil); got != time.Minute {
		t.Fatalf("nil policy: got %v, want 1m", got)
	}
}

func TestIdleExpired_ActiveWithinWindow(t *testing.T) {
	t.Parallel()

	now := time.Now().UTC()
	sess := &Session{LastSeenAt: now.Add(-50 * time.Second)}
	pol := &security.Policy{SessionIdleTimeoutMinutes: 1}
	if idleExpired(sess, pol) {
		t.Fatal("session with activity 50s ago should not be idle-expired at 1m timeout")
	}
}

func TestIdleExpired_PastTimeout(t *testing.T) {
	t.Parallel()

	now := time.Now().UTC()
	sess := &Session{LastSeenAt: now.Add(-2 * time.Minute)}
	pol := &security.Policy{SessionIdleTimeoutMinutes: 1}
	if !idleExpired(sess, pol) {
		t.Fatal("session idle for 2m should expire at 1m timeout")
	}
}
