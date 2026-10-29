package storage

import (
	"fmt"
	"path"
	"strings"
	"unicode"
)

// Object key layout (MinIO / local), keyed by the same business ids stored in Mongo:
//
//	properties/{propertyPublicId}/{file}
//	users/{userPublicId}/avatar.webp
//	agency/logo-{light|dark}.webp
//	agency/favicon-{16|32|180}.webp
//	agency/favicon-{16|32}.png   (browser tab icons)
//	landing/{kind}/{mediaId}.webp
//	deals/{dealCodeOrId}/{file}
//
// Lookup: read the entity id from Mongo → list/open that prefix in the bucket.

const (
	PrefixProperties = "properties"
	PrefixUsers      = "users"
	PrefixAgency     = "agency"
	PrefixLanding    = "landing"
	PrefixDeals      = "deals"
	PrefixChat       = "chat"
)

// SanitizeKeySegment validates a single path segment used as an entity folder name.
// Allows letters, digits, '-', '_' (covers publicId hex and codes like P-12 / D-0001).
func SanitizeKeySegment(id string) (string, error) {
	id = strings.TrimSpace(id)
	if id == "" {
		return "", fmt.Errorf("id is required")
	}
	if len(id) > 64 {
		return "", fmt.Errorf("id too long")
	}
	if strings.Contains(id, "..") || strings.ContainsAny(id, "/\\") {
		return "", fmt.Errorf("invalid id")
	}
	for _, r := range id {
		if unicode.IsLetter(r) || unicode.IsDigit(r) || r == '-' || r == '_' {
			continue
		}
		return "", fmt.Errorf("invalid id")
	}
	return id, nil
}

func PropertyPrefix(propertyID string) (string, error) {
	id, err := SanitizeKeySegment(propertyID)
	if err != nil {
		return "", err
	}
	return path.Join(PrefixProperties, id), nil
}

func PropertyObjectKey(propertyID, filename string) (string, error) {
	prefix, err := PropertyPrefix(propertyID)
	if err != nil {
		return "", err
	}
	filename = path.Base(strings.TrimSpace(filename))
	if filename == "" || filename == "." || filename == ".." {
		return "", fmt.Errorf("invalid filename")
	}
	return path.Join(prefix, filename), nil
}

func UserAvatarKey(userID string) (string, error) {
	id, err := SanitizeKeySegment(userID)
	if err != nil {
		return "", err
	}
	return path.Join(PrefixUsers, id, "avatar.webp"), nil
}

func UserAvatarPrefix(userID string) (string, error) {
	id, err := SanitizeKeySegment(userID)
	if err != nil {
		return "", err
	}
	return path.Join(PrefixUsers, id) + "/", nil
}

func AgencyLogoKey(variant string) (string, error) {
	variant = strings.ToLower(strings.TrimSpace(variant))
	if variant != "light" && variant != "dark" {
		return "", fmt.Errorf("invalid logo variant")
	}
	return path.Join(PrefixAgency, "logo-"+variant+".webp"), nil
}

// AgencyFaviconKey returns the object key for a standard square favicon size.
func AgencyFaviconKey(edge int) (string, error) {
	switch edge {
	case 16, 32, 180:
		return path.Join(PrefixAgency, fmt.Sprintf("favicon-%d.webp", edge)), nil
	default:
		return "", fmt.Errorf("invalid favicon size")
	}
}

// AgencyFaviconPNGKey returns the PNG object key for browser tab favicon sizes.
func AgencyFaviconPNGKey(edge int) (string, error) {
	switch edge {
	case 16, 32:
		return path.Join(PrefixAgency, fmt.Sprintf("favicon-%d.png", edge)), nil
	default:
		return "", fmt.Errorf("invalid favicon png size")
	}
}

func LandingObjectKey(kind, mediaID string) (string, error) {
	kind = strings.ToLower(strings.TrimSpace(kind))
	if kind == "" {
		kind = "general"
	}
	kind, err := SanitizeKeySegment(kind)
	if err != nil {
		return "", err
	}
	id, err := SanitizeKeySegment(mediaID)
	if err != nil {
		return "", err
	}
	return path.Join(PrefixLanding, kind, id+".webp"), nil
}

func DealPrefix(dealID string) (string, error) {
	id, err := SanitizeKeySegment(dealID)
	if err != nil {
		return "", err
	}
	return path.Join(PrefixDeals, id), nil
}

func DealObjectKey(dealID, filename string) (string, error) {
	prefix, err := DealPrefix(dealID)
	if err != nil {
		return "", err
	}
	filename = path.Base(strings.TrimSpace(filename))
	if filename == "" || filename == "." || filename == ".." {
		return "", fmt.Errorf("invalid filename")
	}
	return path.Join(prefix, filename), nil
}

// DealFolderFromObjectKey extracts the deal storage folder (code or id) from an
// object key such as "deals/D-0001/file.pdf". Returns false if not a deal object.
func DealFolderFromObjectKey(objectKey string) (string, bool) {
	key := strings.TrimPrefix(strings.TrimSpace(objectKey), "/")
	if !strings.HasPrefix(key, PrefixDeals+"/") {
		return "", false
	}
	rest := strings.TrimPrefix(key, PrefixDeals+"/")
	folder, _, ok := strings.Cut(rest, "/")
	if !ok || folder == "" {
		// Exact "deals/{folder}" with no file segment — still a folder id.
		folder = rest
	}
	folder = strings.TrimSpace(folder)
	if folder == "" || folder == "." || folder == ".." {
		return "", false
	}
	if _, err := SanitizeKeySegment(folder); err != nil {
		return "", false
	}
	return folder, true
}

// DealFolderFromPublicPath extracts the deal folder from a public URL path
// (e.g. "/uploads/deals/D-0001/x.pdf").
// ObjectKeyFromPublicPath turns a stored public URL/path into a bucket key
// (e.g. "/uploads/properties/abc/1.webp" → "properties/abc/1.webp").
func ObjectKeyFromPublicPath(publicPrefix, public string) (string, bool) {
	public = strings.TrimSpace(public)
	if public == "" {
		return "", false
	}
	prefix := strings.TrimRight(strings.TrimSpace(publicPrefix), "/")
	if prefix == "" {
		prefix = "/uploads"
	}
	if i := strings.Index(public, "://"); i >= 0 {
		if slash := strings.Index(public[i+3:], "/"); slash >= 0 {
			public = public[i+3+slash:]
		}
	}
	if idx := strings.Index(public, prefix+"/"); idx >= 0 {
		public = public[idx+len(prefix)+1:]
	} else {
		public = strings.TrimPrefix(public, prefix)
		public = strings.TrimPrefix(public, "/")
	}
	public = strings.TrimPrefix(public, "/")
	if public == "" || strings.Contains(public, "..") {
		return "", false
	}
	return public, true
}

// PublicPathBelongsToProperty reports whether the stored image lives under
// properties/{propertyID}/ — used so a zip cannot pull another listing's files.
func PublicPathBelongsToProperty(publicPrefix, public, propertyID string) bool {
	key, ok := ObjectKeyFromPublicPath(publicPrefix, public)
	if !ok {
		return false
	}
	want, err := PropertyPrefix(propertyID)
	if err != nil {
		return false
	}
	return key == want || strings.HasPrefix(key, want+"/")
}

func DealFolderFromPublicPath(publicPrefix, reqPath string) (string, bool) {
	prefix := strings.TrimRight(strings.TrimSpace(publicPrefix), "/")
	if prefix == "" {
		prefix = "/uploads"
	}
	reqPath = strings.TrimSpace(reqPath)
	rel := strings.TrimPrefix(reqPath, prefix)
	rel = strings.TrimPrefix(rel, "/")
	return DealFolderFromObjectKey(rel)
}

func ChatObjectKey(conversationID, filename string) (string, error) {
	seg, err := SanitizeKeySegment(conversationID)
	if err != nil {
		return "", err
	}
	filename = strings.TrimSpace(filename)
	filename = path.Base(filename)
	if filename == "" || filename == "." || filename == "/" {
		return "", fmt.Errorf("invalid filename")
	}
	return path.Join(PrefixChat, seg, filename), nil
}
