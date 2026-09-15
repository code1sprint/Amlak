package storage

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/pkg/config"
)

type LocalStore struct {
	dir        string
	publicPath string
	maxBytes   int64
}

func NewLocal(cfg config.UploadConfig) (*LocalStore, error) {
	dir := cfg.Dir
	if dir == "" {
		dir = "./uploads"
	}
	if err := os.MkdirAll(filepath.Join(dir, "avatars"), 0o755); err != nil {
		return nil, fmt.Errorf("create upload dir: %w", err)
	}
	if err := os.MkdirAll(filepath.Join(dir, "properties"), 0o755); err != nil {
		return nil, fmt.Errorf("create property upload dir: %w", err)
	}
	if err := os.MkdirAll(filepath.Join(dir, "logos"), 0o755); err != nil {
		return nil, fmt.Errorf("create logos dir: %w", err)
	}
	if err := os.MkdirAll(filepath.Join(dir, "landing"), 0o755); err != nil {
		return nil, fmt.Errorf("create landing dir: %w", err)
	}
	if err := os.MkdirAll(filepath.Join(dir, "deals"), 0o755); err != nil {
		return nil, fmt.Errorf("create deals dir: %w", err)
	}
	public := cfg.PublicPath
	if public == "" {
		public = "/uploads"
	}
	return &LocalStore{
		dir:        dir,
		publicPath: strings.TrimRight(public, "/"),
		maxBytes:   cfg.MaxBytes,
	}, nil
}

func (s *LocalStore) Dir() string {
	return s.dir
}

func (s *LocalStore) PublicPath() string {
	return s.publicPath
}

func (s *LocalStore) MaxBytes() int64 {
	return s.maxBytes
}

// SaveAvatar writes avatar bytes for a user and returns the public URL path.
// contentTypeOrExt may be a MIME type (image/jpeg) or an extension (.jpg).
func (s *LocalStore) SaveAvatar(userID, contentTypeOrExt string, r io.Reader) (string, error) {
	ext := ExtFromContentType(contentTypeOrExt)
	if ext == "" {
		ext = normalizeExt(contentTypeOrExt)
	}
	filename := userID + ext
	rel := filepath.ToSlash(filepath.Join("avatars", filename))
	abs := filepath.Join(s.dir, "avatars", filename)

	// Remove previous extensions for this user.
	_ = s.RemoveAvatarFiles(userID)

	f, err := os.Create(abs)
	if err != nil {
		return "", err
	}
	defer f.Close()

	limited := r
	if s.maxBytes > 0 {
		limited = io.LimitReader(r, s.maxBytes+1)
	}
	n, err := io.Copy(f, limited)
	if err != nil {
		_ = os.Remove(abs)
		return "", err
	}
	if s.maxBytes > 0 && n > s.maxBytes {
		_ = os.Remove(abs)
		return "", fmt.Errorf("file too large")
	}

	return s.publicPath + "/" + rel, nil
}

// RemoveByPublicPath deletes a file given its public URL path (e.g. /uploads/avatars/id.jpg).
func (s *LocalStore) RemoveByPublicPath(public string) error {
	public = strings.TrimSpace(public)
	if public == "" {
		return nil
	}
	prefix := s.publicPath + "/"
	if !strings.HasPrefix(public, prefix) {
		return nil
	}
	rel := strings.TrimPrefix(public, prefix)
	rel = filepath.Clean("/" + rel)
	rel = strings.TrimPrefix(rel, "/")
	if rel == "" || strings.Contains(rel, "..") {
		return nil
	}
	abs := filepath.Join(s.dir, filepath.FromSlash(rel))
	return os.Remove(abs)
}

// SaveLogo writes a brand logo (light or dark) and returns the public URL path.
func (s *LocalStore) SaveLogo(variant, contentTypeOrExt string, r io.Reader) (string, error) {
	variant = strings.ToLower(strings.TrimSpace(variant))
	if variant != "light" && variant != "dark" {
		return "", fmt.Errorf("invalid logo variant")
	}
	ext := ExtFromContentType(contentTypeOrExt)
	if ext == "" {
		ext = normalizeExt(contentTypeOrExt)
	}
	filename := "logo-" + variant + ext
	rel := filepath.ToSlash(filepath.Join("logos", filename))
	abs := filepath.Join(s.dir, "logos", filename)

	_ = s.RemoveLogoFiles(variant)

	f, err := os.Create(abs)
	if err != nil {
		return "", err
	}
	defer f.Close()

	limited := r
	if s.maxBytes > 0 {
		limited = io.LimitReader(r, s.maxBytes+1)
	}
	n, err := io.Copy(f, limited)
	if err != nil {
		_ = os.Remove(abs)
		return "", err
	}
	if s.maxBytes > 0 && n > s.maxBytes {
		_ = os.Remove(abs)
		return "", fmt.Errorf("file too large")
	}

	return s.publicPath + "/" + rel, nil
}

// SaveLandingMedia writes a landing CMS image and returns the public URL path.
func (s *LocalStore) SaveLandingMedia(kind, id, contentTypeOrExt string, r io.Reader) (string, error) {
	kind = strings.ToLower(strings.TrimSpace(kind))
	if kind == "" {
		kind = "general"
	}
	id = strings.TrimSpace(id)
	if id == "" {
		return "", fmt.Errorf("id is required")
	}
	ext := ExtFromContentType(contentTypeOrExt)
	if ext == "" {
		ext = normalizeExt(contentTypeOrExt)
	}
	subdir := filepath.Join("landing", kind)
	if err := os.MkdirAll(filepath.Join(s.dir, subdir), 0o755); err != nil {
		return "", err
	}
	filename := id + ext
	rel := filepath.ToSlash(filepath.Join(subdir, filename))
	abs := filepath.Join(s.dir, subdir, filename)

	f, err := os.Create(abs)
	if err != nil {
		return "", err
	}
	defer f.Close()

	limited := r
	if s.maxBytes > 0 {
		limited = io.LimitReader(r, s.maxBytes+1)
	}
	n, err := io.Copy(f, limited)
	if err != nil {
		_ = os.Remove(abs)
		return "", err
	}
	if s.maxBytes > 0 && n > s.maxBytes {
		_ = os.Remove(abs)
		return "", fmt.Errorf("file too large")
	}

	return s.publicPath + "/" + rel, nil
}

func (s *LocalStore) RemoveLogoFiles(variant string) error {
	pattern := filepath.Join(s.dir, "logos", "logo-"+variant+".*")
	matches, err := filepath.Glob(pattern)
	if err != nil {
		return err
	}
	for _, m := range matches {
		_ = os.Remove(m)
	}
	return nil
}

func (s *LocalStore) RemoveAvatarFiles(userID string) error {
	pattern := filepath.Join(s.dir, "avatars", userID+".*")
	matches, err := filepath.Glob(pattern)
	if err != nil {
		return err
	}
	for _, m := range matches {
		_ = os.Remove(m)
	}
	return nil
}

func normalizeExt(ext string) string {
	ext = strings.ToLower(strings.TrimSpace(ext))
	if ext == "" {
		return ".jpg"
	}
	if !strings.HasPrefix(ext, ".") {
		ext = "." + ext
	}
	switch ext {
	case ".jpeg":
		return ".jpg"
	case ".jpg", ".png", ".webp", ".gif":
		return ext
	default:
		return ".jpg"
	}
}

func ExtFromContentType(ct string) string {
	switch strings.ToLower(ct) {
	case "image/jpeg", "image/jpg":
		return ".jpg"
	case "image/png":
		return ".png"
	case "image/webp":
		return ".webp"
	case "image/gif":
		return ".gif"
	case "application/pdf":
		return ".pdf"
	default:
		return ""
	}
}

func randomHex(n int) string {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		return fmt.Sprintf("%d", time.Now().UnixNano())
	}
	return hex.EncodeToString(b)
}

// SavePropertyImage writes a property gallery image and returns the public URL path.
func (s *LocalStore) SavePropertyImage(contentTypeOrExt string, r io.Reader) (string, error) {
	ext := ExtFromContentType(contentTypeOrExt)
	if ext == "" {
		ext = normalizeExt(contentTypeOrExt)
	}
	switch ext {
	case ".jpg", ".png", ".webp", ".gif":
	default:
		return "", fmt.Errorf("unsupported image type")
	}

	filename := fmt.Sprintf("%d_%s%s", time.Now().UnixNano(), randomHex(6), ext)
	rel := filepath.ToSlash(filepath.Join("properties", filename))
	abs := filepath.Join(s.dir, "properties", filename)

	f, err := os.Create(abs)
	if err != nil {
		return "", err
	}
	defer f.Close()

	limited := r
	if s.maxBytes > 0 {
		limited = io.LimitReader(r, s.maxBytes+1)
	}
	n, err := io.Copy(f, limited)
	if err != nil {
		_ = os.Remove(abs)
		return "", err
	}
	if s.maxBytes > 0 && n > s.maxBytes {
		_ = os.Remove(abs)
		return "", fmt.Errorf("file too large")
	}

	return s.publicPath + "/" + rel, nil
}

// SaveDealFile writes a deal document (PDF/image) and returns the public URL path.
func (s *LocalStore) SaveDealFile(contentTypeOrExt string, r io.Reader) (string, error) {
	ext := ExtFromContentType(contentTypeOrExt)
	if ext == "" {
		ext = normalizeExt(contentTypeOrExt)
	}
	ct := strings.ToLower(strings.TrimSpace(contentTypeOrExt))
	if ct == "application/pdf" {
		ext = ".pdf"
	}
	switch ext {
	case ".jpg", ".png", ".webp", ".gif", ".pdf":
	default:
		return "", fmt.Errorf("unsupported deal file type")
	}

	if err := os.MkdirAll(filepath.Join(s.dir, "deals"), 0o755); err != nil {
		return "", err
	}

	filename := fmt.Sprintf("%d_%s%s", time.Now().UnixNano(), randomHex(6), ext)
	rel := filepath.ToSlash(filepath.Join("deals", filename))
	abs := filepath.Join(s.dir, "deals", filename)

	f, err := os.Create(abs)
	if err != nil {
		return "", err
	}
	defer f.Close()

	limited := r
	if s.maxBytes > 0 {
		limited = io.LimitReader(r, s.maxBytes+1)
	}
	n, err := io.Copy(f, limited)
	if err != nil {
		_ = os.Remove(abs)
		return "", err
	}
	if s.maxBytes > 0 && n > s.maxBytes {
		_ = os.Remove(abs)
		return "", fmt.Errorf("file too large")
	}

	return s.publicPath + "/" + rel, nil
}
