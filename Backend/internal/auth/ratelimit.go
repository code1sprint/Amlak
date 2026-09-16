package auth

import (
	"strings"
	"sync"
	"time"
)

const (
	passwordChangeMaxFails = 5
	passwordChangeWindow   = 15 * time.Minute

	loginMaxFails  = 10
	loginWindow    = 15 * time.Minute
)

// passwordAttemptLimiter rate-limits failed change-password attempts per user.
type passwordAttemptLimiter struct {
	mu    sync.Mutex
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

// loginAttemptLimiter rate-limits failed logins by IP + email.
type loginAttemptLimiter struct {
	mu    sync.Mutex
	fails map[string][]time.Time
}

func newLoginAttemptLimiter() *loginAttemptLimiter {
	return &loginAttemptLimiter{fails: make(map[string][]time.Time)}
}

func loginKey(ip, email string) string {
	return strings.ToLower(strings.TrimSpace(ip)) + "|" + strings.ToLower(strings.TrimSpace(email))
}

func (l *loginAttemptLimiter) prune(now time.Time, times []time.Time) []time.Time {
	out := times[:0]
	cutoff := now.Add(-loginWindow)
	for _, t := range times {
		if t.After(cutoff) {
			out = append(out, t)
		}
	}
	return out
}

func (l *loginAttemptLimiter) Allow(ip, email string) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	key := loginKey(ip, email)
	now := time.Now().UTC()
	l.fails[key] = l.prune(now, l.fails[key])
	return len(l.fails[key]) < loginMaxFails
}

func (l *loginAttemptLimiter) Fail(ip, email string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	key := loginKey(ip, email)
	now := time.Now().UTC()
	l.fails[key] = append(l.prune(now, l.fails[key]), now)
}

func (l *loginAttemptLimiter) Reset(ip, email string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.fails, loginKey(ip, email))
}
