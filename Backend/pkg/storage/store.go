package storage

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"io"
	"time"
)

// Store is the upload/storage backend used by all image/document upload paths.
// MongoDB stores only the returned public path/URL; binary content lives in the Store.
//
// Object keys are namespaced by business entity id (see paths.go) so a Mongo lookup
// of publicId / code maps 1:1 to a MinIO prefix.
type Store interface {
	PublicPath() string
	MaxBytes() int64

	SaveAvatar(userID string, r io.Reader) (string, error)
	SaveLogo(variant string, r io.Reader) (string, error)
	// SaveFavicon writes standard favicon sizes (16 / 32 / 180) and returns
	// public URLs for the 32px (browser) and 180px (apple-touch) icons.
	SaveFavicon(r io.Reader) (url32, url180 string, err error)
	SaveLandingMedia(kind, id string, r io.Reader) (string, error)
	SavePropertyImage(propertyID string, r io.Reader) (string, error)
	SaveDealFile(dealID string, r io.Reader) (*DealFileResult, error)
	SaveChatFile(conversationID, originalName string, r io.Reader) (*ChatFileResult, error)

	RemoveByPublicPath(public string) error
	RemoveAvatarFiles(userID string) error
	RemoveLogoFiles(variant string) error
	RemoveFaviconFiles() error
	RemovePropertyFiles(propertyID string) error
	RemoveDealFiles(dealID string) error

	// Open returns a reader for a previously stored public path (for HTTP serving).
	// mime may be empty when unknown.
	Open(ctx context.Context, public string) (rc io.ReadCloser, mime string, err error)
}

// DealFileResult describes a stored deal attachment.
type DealFileResult struct {
	URL      string
	MIME     string
	Size     int64
	FileName string
}

// ChatFileResult describes a stored chat attachment.
type ChatFileResult struct {
	URL      string
	MIME     string
	Size     int64
	FileName string
}

func randomHex(n int) string {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		return fmt.Sprintf("%d", time.Now().UnixNano())
	}
	return hex.EncodeToString(b)
}

func serverFilename(ext string) string {
	return fmt.Sprintf("%d_%s%s", time.Now().UnixNano(), randomHex(6), ext)
}
