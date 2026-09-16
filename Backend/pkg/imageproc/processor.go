package imageproc

import (
	"bytes"
	"fmt"
	"image"
	"image/jpeg"
	"image/png"
	"io"

	"github.com/disintegration/imaging"
	"github.com/mayahiro/go-webp"
	_ "golang.org/x/image/webp"
)

// Result holds a processed WebP image ready for storage.
type Result struct {
	Data   []byte
	Width  int
	Height int
	MIME   string
}

// Process validates, optionally resizes, and converts an image to lossy WebP.
//
// The reader is fully consumed (bounded by maxBytes). Caller-provided MIME /
// filename are intentionally ignored — content is sniffed and decoded.
func Process(r io.Reader, maxBytes int64) (*Result, error) {
	if maxBytes <= 0 {
		maxBytes = MaxInputBytes
	}

	raw, err := readLimited(r, maxBytes)
	if err != nil {
		return nil, err
	}

	format, err := sniffImageFormat(raw)
	if err != nil {
		return nil, err
	}

	cfg, _, err := image.DecodeConfig(bytes.NewReader(raw))
	if err != nil {
		return nil, newError(CodeInvalid, "file is not a decodable image", err)
	}
	if cfg.Width <= 0 || cfg.Height <= 0 {
		return nil, newError(CodeInvalid, "image has invalid dimensions", nil)
	}
	if cfg.Width > MaxDecodeEdge || cfg.Height > MaxDecodeEdge {
		return nil, newError(
			CodeDimensionsTooLarge,
			fmt.Sprintf("image dimensions %s exceed safe decode limit", formatPixels(cfg.Width, cfg.Height)),
			nil,
		)
	}
	if int64(cfg.Width)*int64(cfg.Height) > int64(MaxDecodeEdge)*int64(MaxDecodeEdge) {
		return nil, newError(CodeDimensionsTooLarge, "image pixel count exceeds safe limit", nil)
	}

	img, decodedFormat, err := image.Decode(bytes.NewReader(raw))
	if err != nil {
		return nil, newError(CodeInvalid, "failed to decode image", err)
	}
	_ = decodedFormat
	_ = format

	resized := fitWithin(img, MaxOutputEdge)
	bounds := resized.Bounds()
	out, err := encodeWebP(resized, Quality)
	if err != nil {
		return nil, newError(CodeProcessingFailed, "failed to encode WebP", err)
	}

	return &Result{
		Data:   out,
		Width:  bounds.Dx(),
		Height: bounds.Dy(),
		MIME:   MIMEWebP,
	}, nil
}

// EncodeThumbnail creates a smaller WebP from an already-decoded image.
// This is an extensibility hook; callers may persist the result alongside
// the main image when UI paths are ready to consume thumbnails.
func EncodeThumbnail(img image.Image) (*Result, error) {
	if img == nil {
		return nil, newError(CodeInvalid, "image is nil", nil)
	}
	thumb := fitWithin(img, ThumbnailEdge)
	bounds := thumb.Bounds()
	out, err := encodeWebP(thumb, ThumbnailQuality)
	if err != nil {
		return nil, newError(CodeProcessingFailed, "failed to encode thumbnail WebP", err)
	}
	return &Result{
		Data:   out,
		Width:  bounds.Dx(),
		Height: bounds.Dy(),
		MIME:   MIMEWebP,
	}, nil
}

// DecodeForThumbnail re-decodes processed WebP bytes for thumbnail generation.
func DecodeForThumbnail(data []byte) (image.Image, error) {
	img, _, err := image.Decode(bytes.NewReader(data))
	if err != nil {
		return nil, newError(CodeInvalid, "failed to decode processed image", err)
	}
	return img, nil
}

func encodeWebP(img image.Image, quality int) ([]byte, error) {
	var buf bytes.Buffer
	err := webp.Encode(&buf, img, &webp.Options{
		Compression: webp.CompressionLossy,
		Quality:     quality,
		Mode:        webp.ModeFast,
	})
	if err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

// fitWithin downscales so the longest edge is at most maxEdge. Never upscales.
func fitWithin(img image.Image, maxEdge int) image.Image {
	b := img.Bounds()
	w, h := b.Dx(), b.Dy()
	if w <= maxEdge && h <= maxEdge {
		return img
	}
	return imaging.Fit(img, maxEdge, maxEdge, imaging.Lanczos)
}

func readLimited(r io.Reader, maxBytes int64) ([]byte, error) {
	limited := io.LimitReader(r, maxBytes+1)
	data, err := io.ReadAll(limited)
	if err != nil {
		return nil, newError(CodeUploadFailed, "failed to read upload", err)
	}
	if int64(len(data)) > maxBytes {
		return nil, newError(CodeTooLarge, fmt.Sprintf("maximum file size is %d bytes", maxBytes), nil)
	}
	if len(data) == 0 {
		return nil, newError(CodeInvalid, "empty file", nil)
	}
	return data, nil
}

func sniffImageFormat(data []byte) (string, error) {
	if len(data) < 12 {
		return "", newError(CodeInvalid, "file too small to be an image", nil)
	}
	switch {
	case bytes.HasPrefix(data, []byte{0xFF, 0xD8, 0xFF}):
		return "jpeg", nil
	case bytes.HasPrefix(data, []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}):
		return "png", nil
	case len(data) >= 12 && bytes.Equal(data[0:4], []byte("RIFF")) && bytes.Equal(data[8:12], []byte("WEBP")):
		return "webp", nil
	case bytes.HasPrefix(data, []byte("GIF87a")) || bytes.HasPrefix(data, []byte("GIF89a")):
		return "", newError(CodeUnsupportedType, "GIF is not allowed", nil)
	default:
		// Fallback: try standard library sniff via DecodeConfig later; reject obvious non-images early.
		if looksLikePDF(data) {
			return "", newError(CodeUnsupportedType, "PDF is not an image", nil)
		}
		// Allow DecodeConfig to make the final call for uncommon but valid formats we don't sniff.
		// Still restrict to jpeg/png/webp by attempting those decoders first.
		if _, err := jpeg.DecodeConfig(bytes.NewReader(data)); err == nil {
			return "jpeg", nil
		}
		if _, err := png.DecodeConfig(bytes.NewReader(data)); err == nil {
			return "png", nil
		}
		return "", newError(CodeUnsupportedType, "only JPEG, PNG, and WebP are allowed", nil)
	}
}

func looksLikePDF(data []byte) bool {
	return bytes.HasPrefix(data, []byte("%PDF"))
}

// IsPDF reports whether the buffered bytes look like a PDF document.
func IsPDF(data []byte) bool {
	return looksLikePDF(data)
}

// ReadAllLimited reads at most maxBytes (+1 to detect overflow).
func ReadAllLimited(r io.Reader, maxBytes int64) ([]byte, error) {
	return readLimited(r, maxBytes)
}
