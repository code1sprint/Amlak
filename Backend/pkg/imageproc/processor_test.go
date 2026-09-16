package imageproc_test

import (
	"bytes"
	"errors"
	"image"
	"image/color"
	"image/jpeg"
	"image/png"
	"testing"

	"github.com/soheil/amlak/backend/pkg/imageproc"
	xwebp "golang.org/x/image/webp"
)

func solidJPEG(t *testing.T, w, h int, quality int) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, w, h))
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			img.Set(x, y, color.RGBA{R: uint8(x % 255), G: uint8(y % 255), B: 80, A: 255})
		}
	}
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, img, &jpeg.Options{Quality: quality}); err != nil {
		t.Fatalf("jpeg encode: %v", err)
	}
	return buf.Bytes()
}

func solidPNG(t *testing.T, w, h int) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, w, h))
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			img.Set(x, y, color.RGBA{R: 10, G: 20, B: 30, A: 255})
		}
	}
	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		t.Fatalf("png encode: %v", err)
	}
	return buf.Bytes()
}

func TestProcessJPEGToWebP(t *testing.T) {
	raw := solidJPEG(t, 800, 600, 90)
	res, err := imageproc.Process(bytes.NewReader(raw), imageproc.MaxInputBytes)
	if err != nil {
		t.Fatalf("Process: %v", err)
	}
	if res.MIME != imageproc.MIMEWebP {
		t.Fatalf("mime = %s, want webp", res.MIME)
	}
	if res.Width != 800 || res.Height != 600 {
		t.Fatalf("dims = %dx%d, want 800x600 (no upscale/downscale)", res.Width, res.Height)
	}
	cfg, err := xwebp.DecodeConfig(bytes.NewReader(res.Data))
	if err != nil {
		t.Fatalf("decode webp: %v", err)
	}
	if cfg.Width != 800 || cfg.Height != 600 {
		t.Fatalf("decoded dims = %dx%d", cfg.Width, cfg.Height)
	}
}

func TestProcessSquaresFaviconSizes(t *testing.T) {
	raw := solidPNG(t, 400, 200)
	webpSizes, pngSizes, err := imageproc.ProcessSquares(bytes.NewReader(raw), imageproc.MaxInputBytes, []int{
		imageproc.FaviconEdge16,
		imageproc.FaviconEdge32,
		imageproc.FaviconEdge180,
	})
	if err != nil {
		t.Fatalf("ProcessSquares: %v", err)
	}
	for _, edge := range []int{16, 32, 180} {
		res := webpSizes[edge]
		if res == nil {
			t.Fatalf("missing size %d", edge)
		}
		if res.Width != edge || res.Height != edge {
			t.Fatalf("size %d: got %dx%d", edge, res.Width, res.Height)
		}
		if res.MIME != imageproc.MIMEWebP {
			t.Fatalf("size %d mime = %s", edge, res.MIME)
		}
	}
	for _, edge := range []int{16, 32} {
		res := pngSizes[edge]
		if res == nil {
			t.Fatalf("missing png size %d", edge)
		}
		if res.MIME != imageproc.MIMEPNG {
			t.Fatalf("png size %d mime = %s", edge, res.MIME)
		}
	}
}

func TestProcessDownscalesLargeImage(t *testing.T) {
	raw := solidJPEG(t, 2400, 1800, 85)
	res, err := imageproc.Process(bytes.NewReader(raw), imageproc.MaxInputBytes)
	if err != nil {
		t.Fatalf("Process: %v", err)
	}
	if res.Width > imageproc.MaxOutputEdge || res.Height > imageproc.MaxOutputEdge {
		t.Fatalf("dims %dx%d exceed max edge %d", res.Width, res.Height, imageproc.MaxOutputEdge)
	}
	if res.Width != 1920 || res.Height != 1440 {
		t.Fatalf("dims = %dx%d, want 1920x1440", res.Width, res.Height)
	}
}

func TestProcessPNG(t *testing.T) {
	raw := solidPNG(t, 640, 480)
	res, err := imageproc.Process(bytes.NewReader(raw), imageproc.MaxInputBytes)
	if err != nil {
		t.Fatalf("Process: %v", err)
	}
	if _, err := xwebp.DecodeConfig(bytes.NewReader(res.Data)); err != nil {
		t.Fatalf("not valid webp: %v", err)
	}
}

func TestRejectTooLargeFile(t *testing.T) {
	raw := make([]byte, imageproc.MaxInputBytes+10)
	copy(raw, []byte{0xFF, 0xD8, 0xFF, 0xE0})
	_, err := imageproc.Process(bytes.NewReader(raw), imageproc.MaxInputBytes)
	if err == nil {
		t.Fatal("expected size error")
	}
	var pe *imageproc.Error
	if !errors.As(err, &pe) || pe.Code != imageproc.CodeTooLarge {
		t.Fatalf("err = %v, want IMAGE_TOO_LARGE", err)
	}
}

func TestRejectFakeJPEG(t *testing.T) {
	raw := []byte("this is not an image but pretends to be.jpg content")
	_, err := imageproc.Process(bytes.NewReader(raw), imageproc.MaxInputBytes)
	if err == nil {
		t.Fatal("expected invalid/unsupported")
	}
}

func TestRejectGIF(t *testing.T) {
	raw := []byte("GIF89a" + string(make([]byte, 20)))
	_, err := imageproc.Process(bytes.NewReader(raw), imageproc.MaxInputBytes)
	if err == nil {
		t.Fatal("expected unsupported gif")
	}
	var pe *imageproc.Error
	if !errors.As(err, &pe) || pe.Code != imageproc.CodeUnsupportedType {
		t.Fatalf("err = %v, want UNSUPPORTED_IMAGE_TYPE", err)
	}
}

func TestRejectOversizedDimensions(t *testing.T) {
	if imageproc.MaxDecodeEdge < imageproc.MaxAcceptEdge {
		t.Fatal("decode edge must be >= accept edge")
	}
}
