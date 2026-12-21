package marketing

import "testing"

func TestResolveAgencyPlaceholders_ReplacesInMessageText(t *testing.T) {
	in := "{{customerName}} عزیز، فایل جدید در {{agencyName}} ({{agencyShortName}}) ثبت شد."
	got := resolveAgencyPlaceholders(in, "املاک البرز", "البرز")
	want := "{{customerName}} عزیز، فایل جدید در املاک البرز (البرز) ثبت شد."
	if got != want {
		t.Fatalf("got %q, want %q", got, want)
	}
}

func TestResolveAgencyPlaceholders_ShortNameFallsBackToName(t *testing.T) {
	in := "تیم {{agencyShortName}} آماده پاسخگویی است."
	got := resolveAgencyPlaceholders(in, "املاک البرز", "")
	want := "تیم املاک البرز آماده پاسخگویی است."
	if got != want {
		t.Fatalf("got %q, want %q", got, want)
	}
}
