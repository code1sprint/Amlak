package customer

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
)

// NewPublicID returns a cryptographically random hex id (32 chars / 128-bit).
// This is the external customer id used in API paths — not the MongoDB ObjectID.
func NewPublicID() (string, error) {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "", fmt.Errorf("generate public id: %w", err)
	}
	return hex.EncodeToString(b), nil
}
