package customer

import "testing"

func TestNormalizeOptionalEmail(t *testing.T) {
	t.Parallel()

	got, err := normalizeOptionalEmail("")
	if err != nil || got != "" {
		t.Fatalf("empty: got %q err=%v", got, err)
	}

	got, err = normalizeOptionalEmail("   ")
	if err != nil || got != "" {
		t.Fatalf("whitespace: got %q err=%v", got, err)
	}

	got, err = normalizeOptionalEmail("Name@Example.COM")
	if err != nil || got != "name@example.com" {
		t.Fatalf("valid: got %q err=%v", got, err)
	}

	if _, err := normalizeOptionalEmail("not-an-email"); err == nil {
		t.Fatal("expected invalid email error")
	}
}
