package config

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

type Config struct {
	App    AppConfig
	Mongo  MongoConfig
	Redis  RedisConfig
	JWT    JWTConfig
	Log    LogConfig
	Upload UploadConfig
	CORS   CORSConfig
}

type AppConfig struct {
	Name string
	Env  string
	Host string
	Port string
}

type CORSConfig struct {
	// Origins is the allow-list for browser CORS. Empty means allow all (dev only).
	Origins []string
}

func (a AppConfig) Addr() string {
	return fmt.Sprintf("%s:%s", a.Host, a.Port)
}

type MongoConfig struct {
	URI      string
	Database string
}

type RedisConfig struct {
	Addr     string
	Password string
	DB       int
}

type JWTConfig struct {
	Secret     string
	AccessTTL  time.Duration
	RefreshTTL time.Duration
}

type LogConfig struct {
	Level  string
	Format string
}

type UploadConfig struct {
	Driver     string // local | minio
	Dir        string // local only
	MaxBytes   int64
	PublicPath string
	MinIO      MinIOConfig
}

type MinIOConfig struct {
	Endpoint  string
	AccessKey string
	SecretKey string
	Bucket    string
	UseSSL    bool
	Region    string
}

func Load(envFiles ...string) (*Config, error) {
	_ = godotenv.Load(envFiles...)

	accessTTL, err := time.ParseDuration(getEnv("JWT_ACCESS_TTL", "15m"))
	if err != nil {
		return nil, fmt.Errorf("invalid JWT_ACCESS_TTL: %w", err)
	}

	refreshTTL, err := time.ParseDuration(getEnv("JWT_REFRESH_TTL", "168h"))
	if err != nil {
		return nil, fmt.Errorf("invalid JWT_REFRESH_TTL: %w", err)
	}

	redisDB, err := strconv.Atoi(getEnv("REDIS_DB", "0"))
	if err != nil {
		return nil, fmt.Errorf("invalid REDIS_DB: %w", err)
	}

	maxUploadMB, err := strconv.ParseInt(getEnv("UPLOAD_MAX_MB", "5"), 10, 64)
	if err != nil {
		return nil, fmt.Errorf("invalid UPLOAD_MAX_MB: %w", err)
	}

	useSSL := strings.EqualFold(getEnv("MINIO_USE_SSL", "false"), "true")
	appEnv := getEnv("APP_ENV", "development")
	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" && !isProduction(appEnv) {
		jwtSecret = "change-me-in-production"
	}

	cfg := &Config{
		App: AppConfig{
			Name: getEnv("APP_NAME", "amlak-api"),
			Env:  appEnv,
			Host: getEnv("APP_HOST", "0.0.0.0"),
			Port: getEnv("APP_PORT", "8080"),
		},
		Mongo: MongoConfig{
			URI:      getEnv("MONGO_URI", "mongodb://localhost:27017"),
			Database: getEnv("MONGO_DATABASE", "amlak"),
		},
		Redis: RedisConfig{
			Addr:     getEnv("REDIS_ADDR", "localhost:6379"),
			Password: getEnv("REDIS_PASSWORD", ""),
			DB:       redisDB,
		},
		JWT: JWTConfig{
			Secret:     jwtSecret,
			AccessTTL:  accessTTL,
			RefreshTTL: refreshTTL,
		},
		Log: LogConfig{
			Level:  getEnv("LOG_LEVEL", "debug"),
			Format: getEnv("LOG_FORMAT", "console"),
		},
		Upload: UploadConfig{
			Driver:     getEnv("STORAGE_DRIVER", "local"),
			Dir:        getEnv("UPLOAD_DIR", "./uploads"),
			MaxBytes:   maxUploadMB * 1024 * 1024,
			PublicPath: getEnv("UPLOAD_PUBLIC_PATH", "/uploads"),
			MinIO: MinIOConfig{
				Endpoint:  getEnv("MINIO_ENDPOINT", "localhost:9000"),
				AccessKey: getEnv("MINIO_ACCESS_KEY", ""),
				SecretKey: getEnv("MINIO_SECRET_KEY", ""),
				Bucket:    getEnv("MINIO_BUCKET", "amlak"),
				UseSSL:    useSSL,
				Region:    getEnv("MINIO_REGION", "us-east-1"),
			},
		},
		CORS: CORSConfig{
			Origins: splitCSV(getEnv("CORS_ORIGINS", "")),
		},
	}

	if err := cfg.validate(); err != nil {
		return nil, err
	}

	return cfg, nil
}

func isProduction(env string) bool {
	switch strings.ToLower(strings.TrimSpace(env)) {
	case "production", "prod":
		return true
	default:
		return false
	}
}

func splitCSV(raw string) []string {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil
	}
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p != "" {
			out = append(out, p)
		}
	}
	return out
}

func (c *Config) validate() error {
	if !isProduction(c.App.Env) {
		return nil
	}
	secret := strings.TrimSpace(c.JWT.Secret)
	if secret == "" || secret == "change-me-in-production" {
		return fmt.Errorf("JWT_SECRET must be set to a strong non-default value when APP_ENV=production")
	}
	if len(c.CORS.Origins) == 0 {
		return fmt.Errorf("CORS_ORIGINS must be set (comma-separated allow-list) when APP_ENV=production")
	}
	for _, o := range c.CORS.Origins {
		if o == "*" {
			return fmt.Errorf("CORS_ORIGINS must not include '*' when APP_ENV=production")
		}
	}
	if strings.EqualFold(c.Upload.Driver, "minio") {
		if strings.TrimSpace(c.Upload.MinIO.AccessKey) == "" || strings.TrimSpace(c.Upload.MinIO.SecretKey) == "" {
			return fmt.Errorf("MINIO_ACCESS_KEY and MINIO_SECRET_KEY are required when STORAGE_DRIVER=minio in production")
		}
	}
	return nil
}

func getEnv(key, fallback string) string {
	if value, ok := os.LookupEnv(key); ok && value != "" {
		return value
	}
	return fallback
}
