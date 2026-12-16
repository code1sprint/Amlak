package license

import (
	"crypto/ed25519"
	"crypto/rand"
	"crypto/x509"
	"encoding/pem"
	"strings"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

func generateTestEd25519(t *testing.T) (ed25519.PrivateKey, string) {
	t.Helper()
	pub, priv, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		t.Fatalf("GenerateKey: %v", err)
	}
	der, err := x509.MarshalPKIXPublicKey(pub)
	if err != nil {
		t.Fatalf("MarshalPKIXPublicKey: %v", err)
	}
	pemBytes := pem.EncodeToMemory(&pem.Block{Type: "PUBLIC KEY", Bytes: der})
	return priv, string(pemBytes)
}

func signTestJWT(t *testing.T, priv ed25519.PrivateKey, claims jwt.MapClaims) string {
	t.Helper()
	tok := jwt.NewWithClaims(jwt.SigningMethodEdDSA, claims)
	s, err := tok.SignedString(priv)
	if err != nil {
		t.Fatalf("SignedString: %v", err)
	}
	return s
}

func TestVerifyToken_Valid(t *testing.T) {
	priv, pubPEM := generateTestEd25519(t)
	now := time.Unix(1_700_000_000, 0).UTC()
	periodEnd := now.Add(30 * 24 * time.Hour)
	exp := periodEnd.Add(7 * 24 * time.Hour)

	tokenStr := signTestJWT(t, priv, jwt.MapClaims{
		"iss":          "karapardaz-control",
		"aud":          "amlak-crm",
		"sub":          "cust_1",
		"tid":          "tenant_1",
		"iid":          "inst_1",
		"plan":         "professional",
		"features":     []string{FeatureTrash, FeatureSmartMatching},
		"limits":       map[string]int64{"maxUsers": 10, "smsSegments": 3000, "chatbotMessages": 0, "divarRegions": 2},
		"creditsRemaining": map[string]int64{"smsSegments": 1000},
		"status":       "active",
		"period_start": now.Unix(),
		"period_end":   periodEnd.Unix(),
		"grace_end":    nil,
		"issued_at":    now.Unix(),
		"exp":          exp.Unix(),
	})

	claims, err := VerifyToken(tokenStr, pubPEM, "inst_1", now.Add(time.Hour))
	if err != nil {
		t.Fatalf("VerifyToken unexpected error: %v", err)
	}
	if claims.Plan != "professional" || claims.Status != "active" {
		t.Fatalf("unexpected plan/status: %+v", claims)
	}
	if claims.Limits["maxUsers"] != 10 || claims.CreditsRemaining["smsSegments"] != 1000 {
		t.Fatalf("unexpected limits/credits: %+v / %+v", claims.Limits, claims.CreditsRemaining)
	}
}

func TestVerifyToken_InvalidAudienceOrInstance(t *testing.T) {
	priv, pubPEM := generateTestEd25519(t)
	now := time.Unix(1_700_000_000, 0).UTC()
	exp := now.Add(24 * time.Hour).Unix()

	wrongAud := signTestJWT(t, priv, jwt.MapClaims{
		"iss": "karapardaz-control", "aud": "other-app", "sub": "c1", "tid": "t1", "iid": "inst_1",
		"plan": "core", "status": "active", "period_start": now.Unix(), "period_end": exp, "issued_at": now.Unix(), "exp": exp,
	})
	if _, err := VerifyToken(wrongAud, pubPEM, "inst_1", now); err == nil {
		t.Fatal("expected error for wrong audience")
	}

	wrongIID := signTestJWT(t, priv, jwt.MapClaims{
		"iss": "karapardaz-control", "aud": "amlak-crm", "sub": "c1", "tid": "t1", "iid": "inst_other",
		"plan": "core", "status": "active", "period_start": now.Unix(), "period_end": exp, "issued_at": now.Unix(), "exp": exp,
	})
	if _, err := VerifyToken(wrongIID, pubPEM, "inst_1", now); err == nil {
		t.Fatal("expected error for mismatched iid")
	}
}

func TestVerifyToken_ExpiredAndOfflineBuffer(t *testing.T) {
	priv, pubPEM := generateTestEd25519(t)
	now := time.Unix(1_700_000_000, 0).UTC()
	periodEnd := now.Add(24 * time.Hour)
	exp := periodEnd.Add(7 * 24 * time.Hour)

	tokenStr := signTestJWT(t, priv, jwt.MapClaims{
		"iss": "karapardaz-control", "aud": "amlak-crm", "sub": "c1", "tid": "t1", "iid": "inst_1",
		"plan": "core", "status": "active", "period_start": now.Unix(), "period_end": periodEnd.Unix(), "issued_at": now.Unix(), "exp": exp.Unix(),
	})

	// Within 7-day offline buffer (after period_end, before exp) -> succeeds
	if _, err := VerifyToken(tokenStr, pubPEM, "inst_1", periodEnd.Add(2*24*time.Hour)); err != nil {
		t.Fatalf("expected valid within offline buffer: %v", err)
	}
	// Past exp -> fails
	if _, err := VerifyToken(tokenStr, pubPEM, "inst_1", exp.Add(time.Second)); err == nil {
		t.Fatal("expected error past exp")
	}
}

func TestCountSMSSegments(t *testing.T) {
	if got := CountSMSSegments(""); got != 0 {
		t.Fatalf("empty = %d, want 0", got)
	}
	if got := CountSMSSegments(strings.Repeat("س", 70)); got != 1 {
		t.Fatalf("70 Persian chars = %d, want 1", got)
	}
	if got := CountSMSSegments(strings.Repeat("س", 71)); got != 2 {
		t.Fatalf("71 Persian chars = %d, want 2", got)
	}
	if got := CountSMSSegments(strings.Repeat("a", 160)); got != 1 {
		t.Fatalf("160 ASCII chars = %d, want 1", got)
	}
	if got := CountSMSSegments(strings.Repeat("a", 161)); got != 2 {
		t.Fatalf("161 ASCII chars = %d, want 2", got)
	}
}
