package imageproc

import (
	"errors"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

// MapError converts an imageproc.Error into an errormap AppError for handlers.
func MapError(err error) error {
	if err == nil {
		return nil
	}
	var pe *Error
	if errors.As(err, &pe) {
		msg := pe.Code
		if pe.Message != "" {
			msg = pe.Code + ": " + pe.Message
		}
		return errormap.New(400, msg, errormap.ErrValidation)
	}
	return err
}
