package property

import (
	"archive/zip"
	"bytes"
	"context"
	"fmt"
	"io"
	"path"
	"strings"
	"unicode"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
	"github.com/soheil/amlak/backend/pkg/storage"
)

const ImagesZipMaxIDs = 40

func (s *service) DownloadImagesZip(ctx context.Context, id string) ([]byte, string, error) {
	return s.DownloadImagesZipMany(ctx, []string{id})
}

func (s *service) DownloadImagesZipMany(ctx context.Context, ids []string) ([]byte, string, error) {
	if s.store == nil {
		return nil, "", errormap.ErrInternal
	}
	ids = normalizeIDs(ids, ImagesZipMaxIDs)
	if len(ids) == 0 {
		return nil, "", errormap.New(400, "at least one property id is required", errormap.ErrValidation)
	}
	items, err := s.repo.FindByIDs(ctx, ids)
	if err != nil {
		return nil, "", err
	}

	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	added := 0
	usedFolders := make(map[string]struct{}, len(items))
	var lastCode string
	for _, p := range items {
		if p == nil {
			continue
		}
		if p.Status == StatusDraft && requestctx.UserRole(ctx) != user.RoleSuperAdmin {
			continue
		}
		if err := requireCanView(ctx, accessFromProperty(p)); err != nil {
			continue
		}
		if err := requireCanFullManage(ctx, p.ConsultantID); err != nil {
			continue
		}
		folder := uniqueZipFolder(p.Code, p.ID, usedFolders)
		n, writeErr := s.writePropertyImagesToZip(ctx, zw, p, folder)
		if writeErr != nil {
			_ = zw.Close()
			return nil, "", writeErr
		}
		if n > 0 {
			added += n
			lastCode = p.Code
		}
	}
	if err := zw.Close(); err != nil {
		return nil, "", err
	}
	if added == 0 {
		return nil, "", errormap.New(404, "this property has no downloadable images", errormap.ErrNotFound)
	}
	filename := "selected-images.zip"
	if len(ids) == 1 {
		filename = zipDownloadFilename(lastCode)
	}
	return buf.Bytes(), filename, nil
}

func (s *service) writePropertyImagesToZip(ctx context.Context, zw *zip.Writer, p *Property, folder string) (int, error) {
	images := ownPropertyImages(s.store.PublicPath(), p.ID, orderedPropertyImages(p.Images, p.CoverImageIndex))
	added := 0
	for i, img := range images {
		rc, _, openErr := s.store.Open(ctx, img)
		if openErr != nil {
			continue
		}
		name := zipImageName(i, img)
		if folder != "" {
			name = folder + "/" + name
		}
		w, createErr := zw.Create(name)
		if createErr != nil {
			_ = rc.Close()
			return added, createErr
		}
		_, copyErr := io.Copy(w, rc)
		_ = rc.Close()
		if copyErr != nil {
			return added, copyErr
		}
		added++
	}
	return added, nil
}

func orderedPropertyImages(images []string, coverIndex int) []string {
	clean := make([]string, 0, len(images))
	seen := make(map[string]struct{}, len(images))
	for _, img := range images {
		img = strings.TrimSpace(img)
		if img == "" {
			continue
		}
		if _, ok := seen[img]; ok {
			continue
		}
		seen[img] = struct{}{}
		clean = append(clean, img)
	}
	if len(clean) == 0 {
		return nil
	}
	if coverIndex < 0 || coverIndex >= len(images) {
		return clean
	}
	cover := strings.TrimSpace(images[coverIndex])
	if cover == "" {
		return clean
	}
	out := make([]string, 0, len(clean))
	out = append(out, cover)
	for _, img := range clean {
		if img != cover {
			out = append(out, img)
		}
	}
	return out
}

func ownPropertyImages(publicPrefix, propertyID string, images []string) []string {
	out := make([]string, 0, len(images))
	for _, img := range images {
		if storage.PublicPathBelongsToProperty(publicPrefix, img, propertyID) {
			out = append(out, img)
		}
	}
	return out
}

func zipImageName(index int, public string) string {
	base := path.Base(strings.TrimSpace(public))
	if q := strings.IndexAny(base, "?#"); q >= 0 {
		base = base[:q]
	}
	base = strings.TrimSpace(base)
	if base == "" || base == "." || base == ".." {
		base = "image.webp"
	}
	return fmt.Sprintf("%02d-%s", index+1, base)
}

func zipSafeToken(raw, fallback string) string {
	raw = strings.TrimSpace(raw)
	var b strings.Builder
	for _, r := range raw {
		if unicode.IsLetter(r) || unicode.IsDigit(r) || r == '-' || r == '_' {
			b.WriteRune(r)
		}
	}
	if b.Len() == 0 {
		return fallback
	}
	return b.String()
}

func zipDownloadFilename(code string) string {
	return zipSafeToken(code, "property") + "-images.zip"
}

func uniqueZipFolder(code, id string, used map[string]struct{}) string {
	base := zipSafeToken(code, zipSafeToken(id, "property"))
	name := base
	for i := 2; ; i++ {
		if _, ok := used[name]; !ok {
			used[name] = struct{}{}
			return name
		}
		name = fmt.Sprintf("%s-%d", base, i)
	}
}
