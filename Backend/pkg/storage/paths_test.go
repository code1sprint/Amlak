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
		t.Fatalf("DealObjectKey: %v %q", err, k)
	}
}

func TestDealFolderFromObjectKey(t *testing.T) {
	folder, ok := DealFolderFromObjectKey("deals/D-0001/file.pdf")
	if !ok || folder != "D-0001" {
		t.Fatalf("got %q ok=%v", folder, ok)
	}
	folder, ok = DealFolderFromPublicPath("/uploads", "/uploads/deals/abc123/x.webp")
	if !ok || folder != "abc123" {
		t.Fatalf("public path got %q ok=%v", folder, ok)
	}
	if _, ok := DealFolderFromObjectKey("users/u1/avatar.webp"); ok {
		t.Fatal("users prefix must not parse as deal folder")
	}
	if _, ok := DealFolderFromObjectKey("deals/"); ok {
		t.Fatal("empty folder must fail")
	}
}

func TestPublicPathBelongsToProperty(t *testing.T) {
	id := "abc123"
	okPaths := []string{
		"/uploads/properties/abc123/1.webp",
		"properties/abc123/cover.webp",
		"https://cdn.example/uploads/properties/abc123/x.webp",
	}
	for _, p := range okPaths {
		if !PublicPathBelongsToProperty("/uploads", p, id) {
			t.Fatalf("expected own image: %q", p)
		}
	}
	bad := []string{
		"/uploads/properties/other/1.webp",
		"/uploads/users/abc123/avatar.webp",
		"/uploads/properties/abc123/../other/x.webp",
		"",
	}
	for _, p := range bad {
		if PublicPathBelongsToProperty("/uploads", p, id) {
			t.Fatalf("foreign/invalid path must be rejected: %q", p)
		}
	}
}
