package storage

import "testing"

func TestSanitizeKeySegment(t *testing.T) {
	ok := []string{"abc123", "P-12", "D-0001", "a1b2c3d4e5f6789012345678abcdef01", "logo-light"}
	for _, in := range ok {
		out, err := SanitizeKeySegment(in)
		if err != nil || out != in {
			t.Fatalf("%q: got %q err=%v", in, out, err)
		}
	}
	bad := []string{"", "../x", "a/b", "a\\b", "has space", "dot..dot", string(make([]byte, 65))}
	for _, in := range bad {
		if _, err := SanitizeKeySegment(in); err == nil {
			t.Fatalf("%q: expected error", in)
		}
	}
}

func TestObjectKeys(t *testing.T) {
	k, err := PropertyObjectKey("abc", "1_ff.webp")
	if err != nil || k != "properties/abc/1_ff.webp" {
		t.Fatalf("property key: %q %v", k, err)
	}
	k, err = UserAvatarKey("user1")
	if err != nil || k != "users/user1/avatar.webp" {
		t.Fatalf("avatar key: %q %v", k, err)
	}
	k, err = AgencyLogoKey("light")
	if err != nil || k != "agency/logo-light.webp" {
		t.Fatalf("logo key: %q %v", k, err)
	}
	k, err = AgencyFaviconKey(32)
	if err != nil || k != "agency/favicon-32.webp" {
		t.Fatalf("favicon key: %q %v", k, err)
	}
	k, err = LandingObjectKey("hero", "background")
	if err != nil || k != "landing/hero/background.webp" {
		t.Fatalf("landing key: %q %v", k, err)
	}
	k, err = DealObjectKey("D-0001", "x.pdf")
	if err != nil || k != "deals/D-0001/x.pdf" {
		t.Fatalf("deal key: %q %v", k, err)
	}
}
