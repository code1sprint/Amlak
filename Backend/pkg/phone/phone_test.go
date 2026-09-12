package phone_test

import (
	"testing"

	"github.com/soheil/amlak/backend/pkg/phone"
)

func TestIsValidIranMobile(t *testing.T) {
	cases := []struct {
		in   string
		want bool
	}{
		{"09149008000", true},
		{"9149008000", true},
		{"+989149008000", true},
		{"00989149008000", true},
		{"989149008000", true},
		{"0989149008000", true},
		{"۰۹۱۴۹۰۰۸۰۰۰", true},
		{"0912", false},
		{"", false},
		{"02188776655", false},
	}
	for _, tc := range cases {
		if got := phone.IsValidIranMobile(tc.in); got != tc.want {
			t.Fatalf("%q: got %v want %v", tc.in, got, tc.want)
		}
	}
}

func TestNormalizeIranMobile(t *testing.T) {
	cases := []struct {
		in, want string
	}{
		{"09149008000", "09149008000"},
		{"9149008000", "09149008000"},
		{"+989149008000", "09149008000"},
		{"00989149008000", "09149008000"},
		{"989149008000", "09149008000"},
		{"0989149008000", "09149008000"},
		{"۰۹۱۴۹۰۰۸۰۰۰", "09149008000"},
	}
	for _, tc := range cases {
		if got := phone.NormalizeIranMobile(tc.in); got != tc.want {
			t.Fatalf("%q: got %q want %q", tc.in, got, tc.want)
		}
	}
}
