package auth

import (
	"sync"
	"time"
)

const (
	passwordChangeMaxFails = 5
	passwordChangeWindow   = 15 * time.Minute
)

// passwordAttemptLimiter rate-limits failed change-password attempts per user.
type passwordAttemptLimiter struct {
	mu   sync.Mutex
	fails map[string][]time.Time
}

func newPasswordAttemptLimiter() *passwordAttemptLimiter {
	return &passwordAttemptLimiter{fails: make(map[string][]time.Time)}
}

func (l *passwordAttemptLimiter) prune(now time.Time, times []time.Time) []time.Time {
	out := times[:0]
	cutoff := now.Add(-passwordChangeWindow)
	for _, t := range times {
		if t.After(cutoff) {
			out = append(out, t)
		}
	}
	return out
}

func (l *passwordAttemptLimiter) Allow(userID string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := time.Now().UTC()
	l.fails[userID] = l.prune(now, l.fails[userID])
	return len(l.fails[userID]) < passwordChangeMaxFails
}

func (l *passwordAttemptLimiter) Fail(userID string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := time.Now().UTC()
	l.fails[userID] = append(l.prune(now, l.fails[userID]), now)
}

func (l *passwordAttemptLimiter) Reset(userID string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.fails, userID)
}
