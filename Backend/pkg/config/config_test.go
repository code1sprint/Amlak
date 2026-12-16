package config

import "testing"

func TestValidateRejectsDefaultJWTSecretInProduction(t *testing.T) {
	cfg := &Config{
		App: AppConfig{Env: "production"},
		JWT: JWTConfig{Secret: defaultJWTSecret},
		CORS: CORSConfig{Origins: []string{"https://app.example.com"}},
	}
	if err := cfg.Validate(); err == nil {
		t.Fatal("expected error for default JWT secret in production")
	}
}

func TestValidateRejectsWildcardCORSInProduction(t *testing.T) {
	cfg := &Config{
		App: AppConfig{Env: "production"},
		JWT: JWTConfig{Secret: "this-is-a-long-enough-production-secret-key"},
		CORS: CORSConfig{Origins: []string{"*"}},
	}
	if err := cfg.Validate(); err == nil {
		t.Fatal("expected error for CORS * in production")
	}
}

func TestValidateAllowsDefaultSecretInDevelopment(t *testing.T) {
	cfg := &Config{
		App: AppConfig{Env: "development"},
		JWT: JWTConfig{Secret: defaultJWTSecret},
		CORS: CORSConfig{Origins: []string{"*"}},
	}
	if err := cfg.Validate(); err != nil {
		t.Fatalf("development should allow defaults: %v", err)
	}
}

func TestLicenseConfig_IsConfigured(t *testing.T) {
	if (LicenseConfig{}).IsConfigured() {
		t.Fatal("empty LicenseConfig should not be configured")
	}
	if (LicenseConfig{ControlPlaneURL: "http://localhost:3000"}).IsConfigured() {
		t.Fatal("missing InstanceID should not be configured")
	}
	cfg := LicenseConfig{
		ControlPlaneURL: "http://localhost:3000",
		InstanceID:      "inst_1",
	}
	if !cfg.IsConfigured() {
		t.Fatal("ControlPlaneURL + InstanceID should be configured")
	}
}

func TestLoadLicenseConfigNormalizesPEM(t *testing.T) {
	t.Setenv("CONTROL_PLANE_URL", "http://localhost:3000")
	t.Setenv("INSTANCE_ID", "inst_seed_active_pro")
	t.Setenv("INSTANCE_KEY", "secret-key")
	t.Setenv("LICENSE_ED25519_PUBLIC_KEY", `-----BEGIN PUBLIC KEY-----\nABC\n-----END PUBLIC KEY-----`)
	t.Setenv("LICENSE_FAIL_CLOSED", "true")

	cfg, err := Load("")
	if err != nil {
		t.Fatalf("Load failed: %v", err)
	}
	if !cfg.License.IsConfigured() {
		t.Fatal("expected License.IsConfigured() == true")
	}
	if cfg.License.PublicKeyPEM != "-----BEGIN PUBLIC KEY-----\nABC\n-----END PUBLIC KEY-----" {
		t.Fatalf("unexpected PublicKeyPEM: %q", cfg.License.PublicKeyPEM)
	}
	if !cfg.License.FailClosed {
		t.Fatal("expected FailClosed == true")
	}
}
