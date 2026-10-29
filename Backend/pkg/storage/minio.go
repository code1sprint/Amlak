package storage

import (
	"bytes"
	"context"
	"fmt"
	"io"
	"path"
	"strings"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
	"github.com/soheil/amlak/backend/pkg/config"
	"github.com/soheil/amlak/backend/pkg/imageproc"
)

// MinIOStore stores processed files in a private MinIO bucket.
// MongoDB keeps only public path URLs like /uploads/properties/{id}/....webp;
// the API serves objects via Open() (bucket stays private).
type MinIOStore struct {
	client     *minio.Client
	bucket     string
	publicPath string
	maxBytes   int64
}

func NewMinIO(cfg config.UploadConfig) (*MinIOStore, error) {
	endpoint := strings.TrimSpace(cfg.MinIO.Endpoint)
	access := strings.TrimSpace(cfg.MinIO.AccessKey)
	secret := strings.TrimSpace(cfg.MinIO.SecretKey)
	bucket := strings.TrimSpace(cfg.MinIO.Bucket)
	if endpoint == "" || access == "" || secret == "" || bucket == "" {
		return nil, fmt.Errorf("minio requires MINIO_ENDPOINT, MINIO_ACCESS_KEY, MINIO_SECRET_KEY, MINIO_BUCKET")
	}
	endpoint = strings.TrimPrefix(endpoint, "https://")
	endpoint = strings.TrimPrefix(endpoint, "http://")

	client, err := minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(access, secret, ""),
		Secure: cfg.MinIO.UseSSL,
		Region: cfg.MinIO.Region,
	})
	if err != nil {
		return nil, fmt.Errorf("minio client: %w", err)
	}

	public := cfg.PublicPath
	if public == "" {
		public = "/uploads"
	}
	maxBytes := cfg.MaxBytes
	if maxBytes <= 0 {
		maxBytes = imageproc.MaxInputBytes
	}

	s := &MinIOStore{
		client:     client,
		bucket:     bucket,
		publicPath: strings.TrimRight(public, "/"),
		maxBytes:   maxBytes,
	}

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	exists, err := client.BucketExists(ctx, bucket)
	if err != nil {
		return nil, fmt.Errorf("minio bucket check: %w", err)
	}
	if !exists {
		if err := client.MakeBucket(ctx, bucket, minio.MakeBucketOptions{Region: cfg.MinIO.Region}); err != nil {
			return nil, fmt.Errorf("minio create bucket: %w", err)
		}
	}
	return s, nil
}

func (s *MinIOStore) PublicPath() string { return s.publicPath }
func (s *MinIOStore) MaxBytes() int64    { return s.maxBytes }

func (s *MinIOStore) SaveAvatar(userID string, r io.Reader) (string, error) {
	processed, err := imageproc.Process(r, s.maxBytes)
	if err != nil {
		return "", err
	}
	_ = s.RemoveAvatarFiles(userID)
	key, err := UserAvatarKey(userID)
	if err != nil {
		return "", err
	}
	if err := s.put(key, processed.Data, imageproc.MIMEWebP); err != nil {
		return "", err
	}
	return s.publicURL(key), nil
}

func (s *MinIOStore) SaveLogo(variant string, r io.Reader) (string, error) {
	processed, err := imageproc.Process(r, s.maxBytes)
	if err != nil {
		return "", err
	}
	_ = s.RemoveLogoFiles(variant)
	key, err := AgencyLogoKey(variant)
	if err != nil {
		return "", err
	}
	if err := s.put(key, processed.Data, imageproc.MIMEWebP); err != nil {
		return "", err
	}
	return s.publicURL(key), nil
}

func (s *MinIOStore) SaveFavicon(r io.Reader) (url32, url180 string, err error) {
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
		if putErr := s.put(key, res.Data, imageproc.MIMEWebP); putErr != nil {
			return "", "", putErr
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
		if putErr := s.put(key, res.Data, imageproc.MIMEPNG); putErr != nil {
			return "", "", putErr
		}
	}
	key32, _ := AgencyFaviconPNGKey(imageproc.FaviconEdge32)
	key180, _ := AgencyFaviconKey(imageproc.FaviconEdge180)
	return s.publicURL(key32), s.publicURL(key180), nil
}

func (s *MinIOStore) SaveLandingMedia(kind, id string, r io.Reader) (string, error) {
	processed, err := imageproc.Process(r, s.maxBytes)
	if err != nil {
		return "", err
	}
	key, err := LandingObjectKey(kind, id)
	if err != nil {
		return "", err
	}
	if err := s.put(key, processed.Data, imageproc.MIMEWebP); err != nil {
		return "", err
	}
	return s.publicURL(key), nil
}

func (s *MinIOStore) SavePropertyImage(propertyID string, r io.Reader) (string, error) {
	processed, err := imageproc.Process(r, s.maxBytes)
	if err != nil {
		return "", err
	}
	key, err := PropertyObjectKey(propertyID, serverFilename(imageproc.ExtWebP))
	if err != nil {
		return "", err
	}
	if err := s.put(key, processed.Data, imageproc.MIMEWebP); err != nil {
		return "", err
	}
	return s.publicURL(key), nil
}

func (s *MinIOStore) SaveDealFile(dealID string, r io.Reader) (*DealFileResult, error) {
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
		if err := s.put(key, raw, "application/pdf"); err != nil {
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
	if err := s.put(key, processed.Data, imageproc.MIMEWebP); err != nil {
		return nil, err
	}
	return &DealFileResult{
		URL:      s.publicURL(key),
		MIME:     imageproc.MIMEWebP,
		Size:     int64(len(processed.Data)),
		FileName: filename,
	}, nil
}

func (s *MinIOStore) SaveChatFile(conversationID, originalName string, r io.Reader) (*ChatFileResult, error) {
	raw, err := imageproc.ReadAllLimited(r, s.maxBytes)
	if err != nil {
		return nil, err
	}

	ext := strings.ToLower(path.Ext(originalName))

	// If image, compress and convert to WebP
	if processed, procErr := imageproc.Process(bytes.NewReader(raw), s.maxBytes); procErr == nil {
		filename := serverFilename(imageproc.ExtWebP)
		key, err := ChatObjectKey(conversationID, filename)
		if err != nil {
			return nil, err
		}
		if err := s.put(key, processed.Data, imageproc.MIMEWebP); err != nil {
			return nil, err
		}
		return &ChatFileResult{
			URL:      s.publicURL(key),
			MIME:     imageproc.MIMEWebP,
			Size:     int64(len(processed.Data)),
			FileName: filename,
		}, nil
	}

	// Audio or general documents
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
	if err := s.put(key, raw, mimeType); err != nil {
		return nil, err
	}

	return &ChatFileResult{
		URL:      s.publicURL(key),
		MIME:     mimeType,
		Size:     int64(len(raw)),
		FileName: filename,
	}, nil
}

func (s *MinIOStore) RemoveByPublicPath(public string) error {
	key, ok := s.keyFromPublic(public)
	if !ok {
		return nil
	}
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	return s.client.RemoveObject(ctx, s.bucket, key, minio.RemoveObjectOptions{})
}

func (s *MinIOStore) RemoveAvatarFiles(userID string) error {
	prefix, err := UserAvatarPrefix(userID)
	if err != nil {
		return err
	}
	return s.removePrefix(prefix)
}

func (s *MinIOStore) RemoveLogoFiles(variant string) error {
	key, err := AgencyLogoKey(variant)
	if err != nil {
		return err
	}
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	return s.client.RemoveObject(ctx, s.bucket, key, minio.RemoveObjectOptions{})
}

func (s *MinIOStore) RemoveFaviconFiles() error {
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	var first error
	for _, edge := range []int{imageproc.FaviconEdge16, imageproc.FaviconEdge32, imageproc.FaviconEdge180} {
		key, err := AgencyFaviconKey(edge)
		if err != nil {
			if first == nil {
				first = err
			}
			continue
		}
		if remErr := s.client.RemoveObject(ctx, s.bucket, key, minio.RemoveObjectOptions{}); remErr != nil && first == nil {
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
		if remErr := s.client.RemoveObject(ctx, s.bucket, key, minio.RemoveObjectOptions{}); remErr != nil && first == nil {
			first = remErr
		}
	}
	return first
}

func (s *MinIOStore) RemovePropertyFiles(propertyID string) error {
	prefix, err := PropertyPrefix(propertyID)
	if err != nil {
		return err
	}
	return s.removePrefix(prefix + "/")
}

func (s *MinIOStore) RemoveDealFiles(dealID string) error {
	prefix, err := DealPrefix(dealID)
	if err != nil {
		return err
	}
	return s.removePrefix(prefix + "/")
}

func (s *MinIOStore) Open(ctx context.Context, public string) (io.ReadCloser, string, error) {
	key, ok := s.keyFromPublic(public)
	if !ok {
		return nil, "", fmt.Errorf("not found")
	}
	obj, err := s.client.GetObject(ctx, s.bucket, key, minio.GetObjectOptions{})
	if err != nil {
		return nil, "", err
	}
	info, err := obj.Stat()
	if err != nil {
		_ = obj.Close()
		return nil, "", err
	}
	ct := info.ContentType
	if ct == "" {
		ct = "application/octet-stream"
	}
	return obj, ct, nil
}

func (s *MinIOStore) put(key string, data []byte, contentType string) error {
	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer cancel()
	_, err := s.client.PutObject(
		ctx,
		s.bucket,
		key,
		bytes.NewReader(data),
		int64(len(data)),
		minio.PutObjectOptions{ContentType: contentType},
	)
	return err
}

func (s *MinIOStore) removePrefix(prefix string) error {
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	opts := minio.ListObjectsOptions{Prefix: prefix, Recursive: true}
	for obj := range s.client.ListObjects(ctx, s.bucket, opts) {
		if obj.Err != nil {
			return obj.Err
		}
		_ = s.client.RemoveObject(ctx, s.bucket, obj.Key, minio.RemoveObjectOptions{})
	}
	return nil
}

func (s *MinIOStore) publicURL(key string) string {
	key = strings.TrimPrefix(key, "/")
	return s.publicPath + "/" + key
}

func (s *MinIOStore) keyFromPublic(public string) (string, bool) {
	public = strings.TrimSpace(public)
	if public == "" {
		return "", false
	}
	prefix := s.publicPath + "/"
	if !strings.HasPrefix(public, prefix) {
		return "", false
	}
	key := strings.TrimPrefix(public, prefix)
	key = path.Clean("/" + key)
	key = strings.TrimPrefix(key, "/")
	if key == "" || key == "." || strings.HasPrefix(key, "..") || strings.Contains(key, "..") {
		return "", false
	}
	return key, true
}
