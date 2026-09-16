package imageproc

import (
	"bytes"
	"fmt"
	"image"
	"image/png"
	"io"

	"github.com/disintegration/imaging"
)

// Standard favicon / apple-touch sizes (square, pixels).
const (
	FaviconEdge16  = 16
	FaviconEdge32  = 32
	FaviconEdge180 = 180

	// FaviconQuality is slightly higher than gallery images so tiny icons stay crisp.
	FaviconQuality = 90
)

// ProcessSquares validates an image, center-crops to a square, then encodes
// WebP versions at each requested edge length (exact WxH, may upscale).
// Browser tab icons (16 / 32) are also encoded as PNG for wider favicon support.
func ProcessSquares(r io.Reader, maxBytes int64, edges []int) (webp map[int]*Result, png map[int]*Result, err error) {
	if maxBytes <= 0 {
		maxBytes = MaxInputBytes
	}
	if len(edges) == 0 {
		return nil, nil, newError(CodeInvalid, "at least one favicon size is required", nil)
	}

	raw, err := readLimited(r, maxBytes)
	if err != nil {
		return nil, nil, err
	}
	if _, err := sniffImageFormat(raw); err != nil {
		return nil, nil, err
	}

	cfg, _, err := image.DecodeConfig(bytes.NewReader(raw))
	if err != nil {
		return nil, nil, newError(CodeInvalid, "file is not a decodable image", err)
	}
	if cfg.Width <= 0 || cfg.Height <= 0 {
		return nil, nil, newError(CodeInvalid, "image has invalid dimensions", nil)
	}
	if cfg.Width > MaxDecodeEdge || cfg.Height > MaxDecodeEdge {
		return nil, nil, newError(
			CodeDimensionsTooLarge,
			fmt.Sprintf("image dimensions %s exceed safe decode limit", formatPixels(cfg.Width, cfg.Height)),
			nil,
		)
	}

	img, _, err := image.Decode(bytes.NewReader(raw))
	if err != nil {
		return nil, nil, newError(CodeInvalid, "failed to decode image", err)
	}

	square := centerSquare(img)
	out := make(map[int]*Result, len(edges))
	pngOut := make(map[int]*Result)
	for _, edge := range edges {
		if edge <= 0 {
			return nil, nil, newError(CodeInvalid, "favicon size must be positive", nil)
		}
		resized := imaging.Resize(square, edge, edge, imaging.Lanczos)
		data, err := encodeWebP(resized, FaviconQuality)
		if err != nil {
			return nil, nil, newError(CodeProcessingFailed, "failed to encode favicon WebP", err)
		}
		out[edge] = &Result{
			Data:   data,
			Width:  edge,
			Height: edge,
			MIME:   MIMEWebP,
		}
		if edge == FaviconEdge16 || edge == FaviconEdge32 {
			pngData, pngErr := encodePNG(resized)
			if pngErr != nil {
				return nil, nil, newError(CodeProcessingFailed, "failed to encode favicon PNG", pngErr)
			}
			pngOut[edge] = &Result{
				Data:   pngData,
				Width:  edge,
				Height: edge,
				MIME:   MIMEPNG,
			}
		}
	}
	return out, pngOut, nil
}

func encodePNG(img image.Image) ([]byte, error) {
	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func centerSquare(img image.Image) image.Image {
	b := img.Bounds()
	w, h := b.Dx(), b.Dy()
	side := w
	if h < w {
		side = h
	}
	x0 := b.Min.X + (w-side)/2
	y0 := b.Min.Y + (h-side)/2
	return imaging.Crop(img, image.Rect(x0, y0, x0+side, y0+side))
}
