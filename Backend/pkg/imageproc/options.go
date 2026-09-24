package imageproc

// Processing defaults shared across all upload paths.
const (
	// MaxInputBytes is the maximum accepted upload size per image (20 MiB).
	MaxInputBytes int64 = 20 << 20

	// MaxDecodeEdge rejects images larger than this on either side before
	// full decode (image-bomb protection). Images between MaxAcceptEdge and
	// this limit are resized down.
	MaxDecodeEdge = 8192

	// MaxAcceptEdge is the documented maximum acceptable dimension; larger
	// images are resized when within MaxDecodeEdge.
	MaxAcceptEdge = 4096

	// MaxOutputEdge is the longest edge of the stored WebP (no upscale).
	MaxOutputEdge = 1920

	// ThumbnailEdge is the longest edge for optional thumbnails.
	ThumbnailEdge = 400

	// Quality is the lossy WebP quality for the main image.
	Quality = 80

	// ThumbnailQuality is the lossy WebP quality for thumbnails.
	ThumbnailQuality = 70

	// MaxFilesPerRequest caps how many images may be uploaded in one request.
	MaxFilesPerRequest = 20

	// MIMEWebP is the content type of every processed image result.
	MIMEWebP = "image/webp"

	MIMEPNG = "image/png"

	// ExtWebP is the storage extension for every processed image.
	ExtWebP = ".webp"
)
