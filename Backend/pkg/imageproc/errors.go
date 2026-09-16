package imageproc

import "fmt"

// Stable error codes returned to API clients (via errormap messages).
const (
	CodeTooLarge           = "IMAGE_TOO_LARGE"
	CodeInvalid            = "INVALID_IMAGE"
	CodeUnsupportedType    = "UNSUPPORTED_IMAGE_TYPE"
	CodeProcessingFailed   = "IMAGE_PROCESSING_FAILED"
	CodeUploadFailed       = "IMAGE_UPLOAD_FAILED"
	CodeTooManyImages      = "TOO_MANY_IMAGES"
	CodeDimensionsTooLarge = "IMAGE_DIMENSIONS_TOO_LARGE"
)

// Error is a typed image-processing failure with a stable code.
type Error struct {
	Code    string
	Message string
	Err     error
}

func (e *Error) Error() string {
	if e.Message != "" {
		return e.Code + ": " + e.Message
	}
	return e.Code
}

func (e *Error) Unwrap() error {
	return e.Err
}

func newError(code, message string, err error) *Error {
	return &Error{Code: code, Message: message, Err: err}
}

func (e *Error) WithErr(err error) *Error {
	return &Error{Code: e.Code, Message: e.Message, Err: err}
}

func formatPixels(w, h int) string {
	return fmt.Sprintf("%dx%d", w, h)
}
