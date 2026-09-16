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
