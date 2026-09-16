package auth

import "testing"

func TestHashTokenStable(t *testing.T) {
	a := hashToken("refresh-abc")
	b := hashToken("refresh-abc")
	c := hashToken("refresh-xyz")
	if a == "" || a != b {
		t.Fatalf("hash should be stable, got %q vs %q", a, b)
	}
	if a == c {
		t.Fatal("different tokens must not collide")
	}
	if len(a) != 64 {
		t.Fatalf("sha256 hex length want 64, got %d", len(a))
	}
}

func TestLoginAttemptLimiter(t *testing.T) {
	l := newLoginAttemptLimiter()
	ip, email := "1.2.3.4", "a@b.com"
	for i := 0; i < loginMaxFails; i++ {
		if !l.Allow(ip, email) {
			t.Fatalf("attempt %d should be allowed", i)
		}
		l.Fail(ip, email)
	}
	if l.Allow(ip, email) {
		t.Fatal("should be rate limited after max fails")
	}
	if !l.Allow(ip, "other@b.com") {
		t.Fatal("other email should not share the same bucket")
	}
	l.Reset(ip, email)
	if !l.Allow(ip, email) {
		t.Fatal("reset should clear limiter")
	}
}
