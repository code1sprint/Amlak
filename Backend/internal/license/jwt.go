package license

import (
	"crypto/ed25519"
	"crypto/x509"
	"encoding/pem"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const (
	ExpectedIssuer   = "karapardaz-control"
	ExpectedAudience = "amlak-crm"
)

type rawClaims struct {
	TenantID         string           `json:"tid"`
	InstanceID       string           `json:"iid"`
	Plan             string           `json:"plan"`
	Features         []string         `json:"features"`
	Limits           map[string]int64 `json:"limits"`
	CreditsRemaining map[string]int64 `json:"creditsRemaining,omitempty"`
	Status           string           `json:"status"`
	PeriodStart      int64            `json:"period_start"`
	PeriodEnd        int64            `json:"period_end"`
	GraceEnd         *int64           `json:"grace_end,omitempty"`
	IssuedAt         int64            `json:"issued_at"`
	jwt.RegisteredClaims
}

func ParseEd25519PublicKey(pemStr string) (ed25519.PublicKey, error) {
	normalized := strings.ReplaceAll(strings.TrimSpace(pemStr), `\n`, "\n")
	if normalized == "" {
		return nil, errors.New("empty Ed25519 public key PEM")
	}
	block, _ := pem.Decode([]byte(normalized))
	if block == nil {
		return nil, errors.New("invalid PEM block for Ed25519 public key")
	}
	pub, err := x509.ParsePKIXPublicKey(block.Bytes)
	if err != nil {
		return nil, fmt.Errorf("parse PKIX public key: %w", err)
	}
	edPub, ok := pub.(ed25519.PublicKey)
	if !ok {
		return nil, errors.New("public key is not Ed25519")
	}
	return edPub, nil
}

// VerifyToken validates an Ed25519-signed license JWT against the expected public key,
// issuer, audience, instance ID, and expiration time (including offline buffer).
func VerifyToken(tokenStr, publicKeyPEM, expectedInstanceID string, now time.Time) (*Claims, error) {
	pubKey, err := ParseEd25519PublicKey(publicKeyPEM)
	if err != nil {
		return nil, err
	}

	rc := &rawClaims{}
	parser := jwt.NewParser(
		jwt.WithValidMethods([]string{jwt.SigningMethodEdDSA.Alg()}),
		jwt.WithIssuer(ExpectedIssuer),
		jwt.WithAudience(ExpectedAudience),
		jwt.WithExpirationRequired(),
		jwt.WithTimeFunc(func() time.Time { return now }),
	)

	tok, err := parser.ParseWithClaims(strings.TrimSpace(tokenStr), rc, func(t *jwt.Token) (any, error) {
		return pubKey, nil
	})
	if err != nil {
		return nil, fmt.Errorf("verify license jwt: %w", err)
	}
	if !tok.Valid {
		return nil, errors.New("invalid license token")
	}

	if expectedInstanceID != "" && rc.InstanceID != expectedInstanceID {
		return nil, fmt.Errorf("instance id mismatch: got %q, want %q", rc.InstanceID, expectedInstanceID)
	}
	if rc.TenantID == "" || rc.Plan == "" || rc.Status == "" {
		return nil, errors.New("license token missing required claims (tid, plan, or status)")
	}

	var expUnix int64
	if rc.ExpiresAt != nil {
		expUnix = rc.ExpiresAt.Time.Unix()
	}
	issuedAt := rc.IssuedAt
	if issuedAt == 0 && rc.RegisteredClaims.IssuedAt != nil {
		issuedAt = rc.RegisteredClaims.IssuedAt.Time.Unix()
	}
	periodStart := rc.PeriodStart
	if periodStart == 0 {
		periodStart = rc.PeriodEnd
	}

	limits := rc.Limits
	if limits == nil {
		limits = map[string]int64{}
	}

	return &Claims{
		Issuer:           ExpectedIssuer,
		Audience:         ExpectedAudience,
		Subject:          rc.Subject,
		TenantID:         rc.TenantID,
		InstanceID:       rc.InstanceID,
		Plan:             rc.Plan,
		Features:         rc.Features,
		Limits:           limits,
		CreditsRemaining: rc.CreditsRemaining,
		Status:           rc.Status,
		PeriodStart:      periodStart,
		PeriodEnd:        rc.PeriodEnd,
		GraceEnd:         rc.GraceEnd,
		IssuedAt:         issuedAt,
		ExpiresAt:        expUnix,
	}, nil
}
