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
	App       AppConfig
	Mongo     MongoConfig
	Redis     RedisConfig
	JWT       JWTConfig
	Log       LogConfig
	Upload    UploadConfig
	CORS      CORSConfig
	Bootstrap BootstrapConfig
	SMS       SMSConfig
	VAPID     VAPIDConfig
	Location  LocationConfig
	AI        AIConfig
	Marketing MarketingConfig
	IndexNow  IndexNowConfig
	License   LicenseConfig
}

// LicenseConfig configures the KaraPardaz Control Plane license & heartbeat client.
// When ControlPlaneURL or InstanceID is empty, enforcement runs in disabled/dev mode.
type LicenseConfig struct {
	ControlPlaneURL   string
	InstanceID        string
	InstanceKey       string
	PublicKeyPEM      string
	RefreshInterval   time.Duration
	HeartbeatInterval time.Duration
	CRMVersion        string
	FailClosed        bool
}

func (l LicenseConfig) IsConfigured() bool {
	return strings.TrimSpace(l.ControlPlaneURL) != "" && strings.TrimSpace(l.InstanceID) != ""
}

// IndexNowConfig notifies Bing/Yandex/etc when public listing URLs change.
// Empty Key disables submissions (safe for local/dev).
type IndexNowConfig struct {
	Key    string
	Origin string // marketing site, e.g. https://amlakepaliz.ir
}

type MarketingConfig struct {
	APIKey      string
	BaseURL     string
	DefaultLine string
}

// AIConfig points at the optional Match AI sidecar (no OpenRouter key on Go).
type AIConfig struct {
	ServiceURL      string
	AvalaiAPIKey    string
	MatchAIEnabled  bool
	MatchAITimeout  time.Duration
	KPIBriefEnabled     bool
	KPIBriefTimeout     time.Duration
	KPIBriefAfterHour   int           // Asia/Tehran hour (0–23); default 9
	KPIBriefAfterMinute int           // Asia/Tehran minute (0–59); default 0
	KPIBriefPoll        time.Duration // worker interval; default 5m
	AssistantEnabled bool
	AssistantTimeout time.Duration
}

// VAPIDConfig holds Web Push keys (Phase B). Empty keys disable send; inbox still works.
type VAPIDConfig struct {
	PublicKey  string
	PrivateKey string
	Subject    string
}

// LocationConfig controls staff live-location realtime + retention behavior.
type LocationConfig struct {
	UpdateIntervalSec  int
	StaleAfter         time.Duration
	OfflineAfter       time.Duration
	RedisTTL           time.Duration
	SampleMinInterval  time.Duration
	SampleMinDistanceM float64
	RetentionMonths    int
	HistoryMaxPoints   int
}

// SMSConfig holds sms.ir provider defaults. APIKey from SMS_API_KEY is a fallback
// when the Super Admin panel has not stored a key in sms_settings.
type SMSConfig struct {
	APIKey          string
	BaseURL         string
	TemplateID      int // customer template (default 292972)
	StaffTemplateID int // staff/consultant/super-admin template (default 233799)
	AllowedIP       string
	Enabled         bool
}

type AppConfig struct {
	Name string
	Env  string
	Host string
	Port string
}

// BootstrapConfig holds one-time bootstrap secrets (e.g. first SUPER_ADMIN password).
type BootstrapConfig struct {
	// SuperAdminPassword creates the first SUPER_ADMIN on API start when none exist.
	// Leave empty to skip auto-create (safe if an admin already exists).
	SuperAdminPassword string
}

func (a AppConfig) Addr() string {
	return fmt.Sprintf("%s:%s", a.Host, a.Port)
}

func (a AppConfig) IsProduction() bool {
	env := strings.ToLower(strings.TrimSpace(a.Env))
	return env == "production" || env == "prod"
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

type CORSConfig struct {
	// Origins is the allow-list for browser CORS.
	// Empty falls back to localhost in middleware (dev). Production requires an explicit list.
	Origins []string
}

const defaultJWTSecret = "change-me-in-production"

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

	maxUploadMB, err := strconv.ParseInt(getEnv("UPLOAD_MAX_MB", "20"), 10, 64)
	if err != nil {
		return nil, fmt.Errorf("invalid UPLOAD_MAX_MB: %w", err)
	}

	smsTemplateID, err := strconv.Atoi(getEnv("SMS_TEMPLATE_ID", "292972"))
	if err != nil {
		return nil, fmt.Errorf("invalid SMS_TEMPLATE_ID: %w", err)
	}
	smsStaffTemplateID, err := strconv.Atoi(getEnv("SMS_STAFF_TEMPLATE_ID", "233799"))
	if err != nil {
		return nil, fmt.Errorf("invalid SMS_STAFF_TEMPLATE_ID: %w", err)
	}

	locInterval, err := strconv.Atoi(getEnv("LOCATION_UPDATE_INTERVAL", "30"))
	if err != nil {
		return nil, fmt.Errorf("invalid LOCATION_UPDATE_INTERVAL: %w", err)
	}
	staleAfter, err := time.ParseDuration(getEnv("LOCATION_STALE_AFTER", "90s"))
	if err != nil {
		return nil, fmt.Errorf("invalid LOCATION_STALE_AFTER: %w", err)
	}
	offlineAfter, err := time.ParseDuration(getEnv("LOCATION_OFFLINE_AFTER", "3m"))
	if err != nil {
		return nil, fmt.Errorf("invalid LOCATION_OFFLINE_AFTER: %w", err)
	}
	redisTTL, err := time.ParseDuration(getEnv("LOCATION_REDIS_TTL", "5m"))
	if err != nil {
		return nil, fmt.Errorf("invalid LOCATION_REDIS_TTL: %w", err)
	}
	sampleInterval, err := time.ParseDuration(getEnv("LOCATION_SAMPLE_MIN_INTERVAL", "2m"))
	if err != nil {
		return nil, fmt.Errorf("invalid LOCATION_SAMPLE_MIN_INTERVAL: %w", err)
	}
	sampleDistance, err := strconv.ParseFloat(getEnv("LOCATION_SAMPLE_MIN_DISTANCE_M", "50"), 64)
	if err != nil {
		return nil, fmt.Errorf("invalid LOCATION_SAMPLE_MIN_DISTANCE_M: %w", err)
	}
	historyMaxPoints, err := strconv.Atoi(getEnv("LOCATION_HISTORY_MAX_POINTS", "500"))
	if err != nil {
		return nil, fmt.Errorf("invalid LOCATION_HISTORY_MAX_POINTS: %w", err)
	}

	matchAITimeout, err := time.ParseDuration(getEnv("MATCH_AI_TIMEOUT", "5s"))
	if err != nil {
		return nil, fmt.Errorf("invalid MATCH_AI_TIMEOUT: %w", err)
	}
	kpiBriefTimeout, err := time.ParseDuration(getEnv("KPI_BRIEF_TIMEOUT", "15s"))
	if err != nil {
		return nil, fmt.Errorf("invalid KPI_BRIEF_TIMEOUT: %w", err)
	}
	kpiBriefPoll, err := time.ParseDuration(getEnv("KPI_BRIEF_POLL", "5m"))
	if err != nil {
		return nil, fmt.Errorf("invalid KPI_BRIEF_POLL: %w", err)
	}
	kpiBriefAfterHour, err := strconv.Atoi(getEnv("KPI_BRIEF_AFTER_HOUR", "9"))
	if err != nil || kpiBriefAfterHour < 0 || kpiBriefAfterHour > 23 {
		return nil, fmt.Errorf("invalid KPI_BRIEF_AFTER_HOUR (want 0–23)")
	}
	kpiBriefAfterMinute, err := strconv.Atoi(getEnv("KPI_BRIEF_AFTER_MINUTE", "0"))
	if err != nil || kpiBriefAfterMinute < 0 || kpiBriefAfterMinute > 59 {
		return nil, fmt.Errorf("invalid KPI_BRIEF_AFTER_MINUTE (want 0–59)")
	}
	assistantTimeout, err := time.ParseDuration(getEnv("ASSISTANT_TIMEOUT", "30s"))
	if err != nil {
		return nil, fmt.Errorf("invalid ASSISTANT_TIMEOUT: %w", err)
	}

	useSSL := strings.EqualFold(getEnv("MINIO_USE_SSL", "false"), "true")
	appEnv := getEnv("APP_ENV", "development")
	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" && !isProductionEnv(appEnv) {
		jwtSecret = defaultJWTSecret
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
			Origins: splitCSV(getEnv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")),
		},
		Bootstrap: BootstrapConfig{
			SuperAdminPassword: os.Getenv("BOOTSTRAP_SUPERADMIN_PASSWORD"),
		},
		SMS: SMSConfig{
			APIKey:          os.Getenv("SMS_API_KEY"),
			BaseURL:         getEnv("SMS_BASE_URL", "https://api.sms.ir/v1"),
			TemplateID:      smsTemplateID,
			StaffTemplateID: smsStaffTemplateID,
			AllowedIP:       getEnv("SMS_ALLOWED_IP", "192.168.1.1"),
			Enabled:         !strings.EqualFold(getEnv("SMS_ENABLED", "true"), "false"),
		},
		VAPID: VAPIDConfig{
			PublicKey:  os.Getenv("VAPID_PUBLIC_KEY"),
			PrivateKey: os.Getenv("VAPID_PRIVATE_KEY"),
			Subject:    getEnv("VAPID_SUBJECT", "mailto:crm@amlakepaliz.ir"),
		},
		Location: LocationConfig{
			UpdateIntervalSec:  locInterval,
			StaleAfter:         staleAfter,
			OfflineAfter:       offlineAfter,
			RedisTTL:           redisTTL,
			SampleMinInterval:  sampleInterval,
			SampleMinDistanceM: sampleDistance,
			RetentionMonths:    3, // exactly 3 Jalali months (not 90 days)
			HistoryMaxPoints:   historyMaxPoints,
		},
		AI: AIConfig{
			ServiceURL:          strings.TrimSpace(os.Getenv("AI_SERVICE_URL")),
			AvalaiAPIKey:        strings.TrimSpace(os.Getenv("AVALAI_API_KEY")),
			MatchAIEnabled:      strings.EqualFold(getEnv("MATCH_AI_ENABLED", "false"), "true"),
			MatchAITimeout:      matchAITimeout,
			KPIBriefEnabled:     strings.EqualFold(getEnv("KPI_BRIEF_ENABLED", "false"), "true"),
			KPIBriefTimeout:     kpiBriefTimeout,
			KPIBriefAfterHour:   kpiBriefAfterHour,
			KPIBriefAfterMinute: kpiBriefAfterMinute,
			KPIBriefPoll:        kpiBriefPoll,
			AssistantEnabled:    strings.EqualFold(getEnv("ASSISTANT_ENABLED", "false"), "true"),
			AssistantTimeout:    assistantTimeout,
		},
		Marketing: MarketingConfig{
			APIKey:      getEnvAny([]string{"SMS_IR_API_KEY", "SMS_API_KEY"}, ""),
			BaseURL:     getEnvAny([]string{"SMS_IR_BASE_URL", "SMS_BASE_URL"}, "https://api.sms.ir/v1"),
			DefaultLine: getEnvAny([]string{"SMS_IR_DEFAULT_LINE", "SMS_DEFAULT_LINE"}, "30004505000017"),
		},
		IndexNow: IndexNowConfig{
			Key:    strings.TrimSpace(os.Getenv("INDEXNOW_KEY")),
			Origin: getEnv("PUBLIC_SITE_ORIGIN", "https://amlakepaliz.ir"),
		},
		License: loadLicenseConfig(),
	}

	if err := cfg.Validate(); err != nil {
		return nil, err
	}

	return cfg, nil
}

func (c *Config) Validate() error {
	if c == nil {
		return fmt.Errorf("nil config")
	}
	secret := strings.TrimSpace(c.JWT.Secret)
	if c.App.IsProduction() {
		if secret == "" || secret == defaultJWTSecret {
			return fmt.Errorf("JWT_SECRET must be set to a strong non-default value when APP_ENV=production")
		}
		if len(secret) < 32 {
			return fmt.Errorf("JWT_SECRET must be at least 32 characters in production")
		}
		if len(c.CORS.Origins) == 0 {
			return fmt.Errorf("CORS_ORIGINS must be set (comma-separated allow-list) when APP_ENV=production")
		}
		for _, o := range c.CORS.Origins {
			if o == "*" {
				return fmt.Errorf("CORS_ORIGINS must not be '*' in production")
			}
		}
		if strings.EqualFold(c.Upload.Driver, "minio") {
			if strings.TrimSpace(c.Upload.MinIO.AccessKey) == "" || strings.TrimSpace(c.Upload.MinIO.SecretKey) == "" {
				return fmt.Errorf("MINIO_ACCESS_KEY and MINIO_SECRET_KEY are required when STORAGE_DRIVER=minio in production")
			}
		}
	}
	return nil
}

func isProductionEnv(env string) bool {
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

func getEnv(key, fallback string) string {
	if value, ok := os.LookupEnv(key); ok && value != "" {
		return value
	}
	return fallback
}

func getEnvAny(keys []string, fallback string) string {
	for _, key := range keys {
		if value, ok := os.LookupEnv(key); ok && strings.TrimSpace(value) != "" {
			return strings.TrimSpace(value)
		}
	}
	return fallback
}

func loadLicenseConfig() LicenseConfig {
	refreshInterval, err := time.ParseDuration(getEnv("LICENSE_REFRESH_INTERVAL", "15m"))
	if err != nil || refreshInterval <= 0 {
		refreshInterval = 15 * time.Minute
	}
	heartbeatInterval, err := time.ParseDuration(getEnv("HEARTBEAT_INTERVAL", "15m"))
	if err != nil || heartbeatInterval <= 0 {
		heartbeatInterval = 15 * time.Minute
	}
	pubPEM := strings.TrimSpace(os.Getenv("LICENSE_ED25519_PUBLIC_KEY"))
	pubPEM = strings.ReplaceAll(pubPEM, `\n`, "\n")
	return LicenseConfig{
		ControlPlaneURL:   strings.TrimRight(strings.TrimSpace(os.Getenv("CONTROL_PLANE_URL")), "/"),
		InstanceID:        strings.TrimSpace(os.Getenv("INSTANCE_ID")),
		InstanceKey:       strings.TrimSpace(os.Getenv("INSTANCE_KEY")),
		PublicKeyPEM:      pubPEM,
		RefreshInterval:   refreshInterval,
		HeartbeatInterval: heartbeatInterval,
		CRMVersion:        getEnv("CRM_VERSION", "1.0.0"),
		FailClosed:        strings.EqualFold(getEnv("LICENSE_FAIL_CLOSED", "false"), "true"),
	}
}
