package storage

import "testing"

func TestIsPrivateObjectKey(t *testing.T) {
	cases := []struct {
		key  string
		want bool
	}{
		{"deals/abc/file.pdf", true},
		{"/deals/abc/file.pdf", true},
		{"users/u1/avatar.webp", false},
		{"agency/logo-light.webp", false},
		{"properties/p1/img.webp", false},
		{"landing/hero/x.webp", false},
		{"", false},
	}
	for _, tc := range cases {
		if got := IsPrivateObjectKey(tc.key); got != tc.want {
			t.Fatalf("IsPrivateObjectKey(%q)=%v want %v", tc.key, got, tc.want)
		}
	}
}
