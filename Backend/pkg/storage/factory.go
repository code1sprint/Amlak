package storage

import (
	"fmt"
	"strings"

	"github.com/soheil/amlak/backend/pkg/config"
)

const (
	DriverLocal = "local"
	DriverMinIO = "minio"
)

// New creates the configured storage backend (local disk or MinIO).
func New(cfg config.UploadConfig) (Store, error) {
	driver := strings.ToLower(strings.TrimSpace(cfg.Driver))
	if driver == "" {
		driver = DriverLocal
	}
	switch driver {
	case DriverLocal:
		return NewLocal(cfg)
	case DriverMinIO:
		return NewMinIO(cfg)
	default:
		return nil, fmt.Errorf("unsupported STORAGE_DRIVER %q (use local or minio)", cfg.Driver)
	}
}
