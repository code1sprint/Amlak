package storage

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"mime"
	"os"
	"path/filepath"
	"strings"

	"github.com/soheil/amlak/backend/pkg/config"
	"github.com/soheil/amlak/backend/pkg/imageproc"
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
	for _, sub := range []string{PrefixProperties, PrefixUsers, PrefixAgency, PrefixLanding, PrefixDeals} {
		if err := os.MkdirAll(filepath.Join(dir, sub), 0o755); err != nil {
			return nil, fmt.Errorf("create upload dir %s: %w", sub, err)
		}
	}
	public := cfg.PublicPath
	if public == "" {
		public = "/uploads"
	}
	maxBytes := cfg.MaxBytes
	if maxBytes <= 0 {
		maxBytes = imageproc.MaxInputBytes
	}
	return &LocalStore{
		dir:        dir,
		publicPath: strings.TrimRight(public, "/"),
		maxBytes:   maxBytes,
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

func (s *LocalStore) SaveAvatar(userID string, r io.Reader) (string, error) {
	processed, err := imageproc.Process(r, s.maxBytes)
	if err != nil {
		return "", err
	}
	_ = s.RemoveAvatarFiles(userID)

	key, err := UserAvatarKey(userID)
	if err != nil {
		return "", err
	}
	if err := s.writeKey(key, processed.Data); err != nil {
		return "", err
	}
	return s.publicURL(key), nil
}

func (s *LocalStore) RemoveByPublicPath(public string) error {
	rel, ok := s.relFromPublic(public)
	if !ok {
		return nil
	}
	abs := filepath.Join(s.dir, filepath.FromSlash(rel))
	return os.Remove(abs)
}

func (s *LocalStore) SaveLogo(variant string, r io.Reader) (string, error) {
	processed, err := imageproc.Process(r, s.maxBytes)
	if err != nil {
		return "", err
	}
	_ = s.RemoveLogoFiles(variant)

	key, err := AgencyLogoKey(variant)
	if err != nil {
		return "", err
	}
	if err := s.writeKey(key, processed.Data); err != nil {
		return "", err
	}
	return s.publicURL(key), nil
}

func (s *LocalStore) SaveFavicon(r io.Reader) (url32, url180 string, err error) {
	webpSizes, pngSizes, err := imageproc.ProcessSquares(r, s.maxBytes, []int{
		imageproc.FaviconEdge16,
		imageproc.FaviconEdge32,
		imageproc.FaviconEdge180,
	})
	if err != nil {
		return "", "", err
	}
	_ = s.RemoveFaviconFiles()

	for _, edge := range []int{imageproc.FaviconEdge16, imageproc.FaviconEdge32, imageproc.FaviconEdge180} {
		res := webpSizes[edge]
		if res == nil {
			return "", "", fmt.Errorf("missing favicon size %d", edge)
		}
		key, keyErr := AgencyFaviconKey(edge)
		if keyErr != nil {
			return "", "", keyErr
		}
		if writeErr := s.writeKey(key, res.Data); writeErr != nil {
			return "", "", writeErr
		}
	}
	for _, edge := range []int{imageproc.FaviconEdge16, imageproc.FaviconEdge32} {
		res := pngSizes[edge]
		if res == nil {
			return "", "", fmt.Errorf("missing favicon png size %d", edge)
		}
		key, keyErr := AgencyFaviconPNGKey(edge)
		if keyErr != nil {
			return "", "", keyErr
		}
		if writeErr := s.writeKey(key, res.Data); writeErr != nil {
			return "", "", writeErr
		}
	}
	key32, _ := AgencyFaviconPNGKey(imageproc.FaviconEdge32)
	key180, _ := AgencyFaviconKey(imageproc.FaviconEdge180)
	return s.publicURL(key32), s.publicURL(key180), nil
}

func (s *LocalStore) SaveLandingMedia(kind, id string, r io.Reader) (string, error) {
	processed, err := imageproc.Process(r, s.maxBytes)
	if err != nil {
		return "", err
	}
	key, err := LandingObjectKey(kind, id)
	if err != nil {
		return "", err
	}
	if err := s.writeKey(key, processed.Data); err != nil {
		return "", err
	}
	return s.publicURL(key), nil
}

func (s *LocalStore) RemoveLogoFiles(variant string) error {
	key, err := AgencyLogoKey(variant)
	if err != nil {
		return err
	}
	return os.Remove(filepath.Join(s.dir, filepath.FromSlash(key)))
}

func (s *LocalStore) RemoveFaviconFiles() error {
	var first error
	for _, edge := range []int{imageproc.FaviconEdge16, imageproc.FaviconEdge32, imageproc.FaviconEdge180} {
		key, err := AgencyFaviconKey(edge)
		if err != nil {
			if first == nil {
				first = err
			}
			continue
		}
		if remErr := os.Remove(filepath.Join(s.dir, filepath.FromSlash(key))); remErr != nil && !os.IsNotExist(remErr) && first == nil {
			first = remErr
		}
	}
	for _, edge := range []int{imageproc.FaviconEdge16, imageproc.FaviconEdge32} {
		key, err := AgencyFaviconPNGKey(edge)
		if err != nil {
			if first == nil {
				first = err
			}
			continue
		}
		if remErr := os.Remove(filepath.Join(s.dir, filepath.FromSlash(key))); remErr != nil && !os.IsNotExist(remErr) && first == nil {
			first = remErr
		}
	}
	return first
}

func (s *LocalStore) RemoveAvatarFiles(userID string) error {
	prefix, err := UserAvatarPrefix(userID)
	if err != nil {
		return err
	}
	dir := filepath.Join(s.dir, filepath.FromSlash(strings.TrimSuffix(prefix, "/")))
	return os.RemoveAll(dir)
}

func (s *LocalStore) SavePropertyImage(propertyID string, r io.Reader) (string, error) {
	processed, err := imageproc.Process(r, s.maxBytes)
	if err != nil {
		return "", err
	}
	key, err := PropertyObjectKey(propertyID, serverFilename(imageproc.ExtWebP))
	if err != nil {
		return "", err
	}
	if err := s.writeKey(key, processed.Data); err != nil {
		return "", err
	}
	return s.publicURL(key), nil
}

func (s *LocalStore) SaveDealFile(dealID string, r io.Reader) (*DealFileResult, error) {
	raw, err := imageproc.ReadAllLimited(r, s.maxBytes)
	if err != nil {
		return nil, err
	}

	if imageproc.IsPDF(raw) {
		filename := serverFilename(".pdf")
		key, err := DealObjectKey(dealID, filename)
		if err != nil {
			return nil, err
		}
		if err := s.writeKey(key, raw); err != nil {
			return nil, err
		}
		return &DealFileResult{
			URL:      s.publicURL(key),
			MIME:     "application/pdf",
			Size:     int64(len(raw)),
			FileName: filename,
		}, nil
	}

	processed, err := imageproc.Process(bytes.NewReader(raw), s.maxBytes)
	if err != nil {
		return nil, err
	}
	filename := serverFilename(imageproc.ExtWebP)
	key, err := DealObjectKey(dealID, filename)
	if err != nil {
		return nil, err
	}
	if err := s.writeKey(key, processed.Data); err != nil {
		return nil, err
	}
	return &DealFileResult{
		URL:      s.publicURL(key),
		MIME:     imageproc.MIMEWebP,
		Size:     int64(len(processed.Data)),
		FileName: filename,
	}, nil
}

func (s *LocalStore) SaveChatFile(conversationID, originalName string, r io.Reader) (*ChatFileResult, error) {
	raw, err := imageproc.ReadAllLimited(r, s.maxBytes)
	if err != nil {
		return nil, err
	}

	ext := strings.ToLower(filepath.Ext(originalName))

	// If image, compress and convert to WebP
	if processed, procErr := imageproc.Process(bytes.NewReader(raw), s.maxBytes); procErr == nil {
		filename := serverFilename(imageproc.ExtWebP)
		key, err := ChatObjectKey(conversationID, filename)
		if err != nil {
			return nil, err
		}
		if err := s.writeKey(key, processed.Data); err != nil {
			return nil, err
		}
		return &ChatFileResult{
			URL:      s.publicURL(key),
			MIME:     imageproc.MIMEWebP,
			Size:     int64(len(processed.Data)),
			FileName: filename,
		}, nil
	}

	mimeType := "application/octet-stream"
	switch ext {
	case ".webm":
		mimeType = "audio/webm"
	case ".ogg":
		mimeType = "audio/ogg"
	case ".mp3":
		mimeType = "audio/mpeg"
	case ".wav":
		mimeType = "audio/wav"
	case ".m4a":
		mimeType = "audio/mp4"
	case ".pdf":
		mimeType = "application/pdf"
	case ".zip":
		mimeType = "application/zip"
	case ".docx":
		mimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
	case ".xlsx":
		mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
	}

	filename := serverFilename(ext)
	key, err := ChatObjectKey(conversationID, filename)
	if err != nil {
		return nil, err
	}
	if err := s.writeKey(key, raw); err != nil {
		return nil, err
	}

	return &ChatFileResult{
		URL:      s.publicURL(key),
		MIME:     mimeType,
		Size:     int64(len(raw)),
		FileName: filename,
	}, nil
}

func (s *LocalStore) RemovePropertyFiles(propertyID string) error {
	prefix, err := PropertyPrefix(propertyID)
	if err != nil {
		return err
	}
	return os.RemoveAll(filepath.Join(s.dir, filepath.FromSlash(prefix)))
}

func (s *LocalStore) RemoveDealFiles(dealID string) error {
	prefix, err := DealPrefix(dealID)
	if err != nil {
		return err
	}
	return os.RemoveAll(filepath.Join(s.dir, filepath.FromSlash(prefix)))
}

func (s *LocalStore) Open(ctx context.Context, public string) (io.ReadCloser, string, error) {
	_ = ctx
	rel, ok := s.relFromPublic(public)
	if !ok {
		return nil, "", os.ErrNotExist
	}
	abs := filepath.Join(s.dir, filepath.FromSlash(rel))
	f, err := os.Open(abs)
	if err != nil {
		return nil, "", err
	}
	ct := mime.TypeByExtension(filepath.Ext(abs))
	if ct == "" {
		ct = "application/octet-stream"
	}
	return f, ct, nil
}

func (s *LocalStore) publicURL(key string) string {
	key = strings.TrimPrefix(strings.ReplaceAll(key, "\\", "/"), "/")
	return s.publicPath + "/" + key
}

func (s *LocalStore) writeKey(key string, data []byte) error {
	abs := filepath.Join(s.dir, filepath.FromSlash(key))
	if err := os.MkdirAll(filepath.Dir(abs), 0o755); err != nil {
		return err
	}
	return s.writeBytes(abs, data)
}

func (s *LocalStore) relFromPublic(public string) (string, bool) {
	public = strings.TrimSpace(public)
	if public == "" {
		return "", false
	}
	prefix := s.publicPath + "/"
	if !strings.HasPrefix(public, prefix) {
		return "", false
	}
	rel := strings.TrimPrefix(public, prefix)
	rel = filepath.Clean("/" + rel)
	rel = strings.TrimPrefix(rel, "/")
	if rel == "" || strings.Contains(rel, "..") {
		return "", false
	}
	return rel, true
}

func (s *LocalStore) writeBytes(abs string, data []byte) error {
	f, err := os.Create(abs)
	if err != nil {
		return err
	}
	defer f.Close()
	if _, err := f.Write(data); err != nil {
		_ = os.Remove(abs)
		return err
	}
	return nil
}
