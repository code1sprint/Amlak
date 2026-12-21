package sms

import (
	"testing"
)

func TestFormatActivityType(t *testing.T) {
	tests := []struct {
		input    string
		expected string
	}{
		{"MEETING", "جلسه"},
		{"meeting", "جلسه"},
		{"Meeting", "جلسه"},
		{"جلسه", "جلسه"},
		{"CALL", "تماس"},
		{"call", "تماس"},
		{"Call", "تماس"},
		{"تماس", "تماس"},
		{"VISIT", "بازدید"},
		{"visit", "بازدید"},
		{"Visit", "بازدید"},
		{"بازدید", "بازدید"},
		// Unknown or empty
		{"", ""},
		{"   ", ""},
		{"REMINDER", ""},
		{"NOTE", ""},
		{"EMAIL", ""},
		{"WHATSAPP", ""},
		{"UNKNOWN_TYPE", ""},
	}

	for _, tc := range tests {
		t.Run(tc.input, func(t *testing.T) {
			got := FormatActivityType(tc.input)
			if got != tc.expected {
				t.Errorf("FormatActivityType(%q) = %q, expected %q", tc.input, got, tc.expected)
			}
		})
	}
}

func TestBuildBodyPreview(t *testing.T) {
	// Default when activity type is omitted
	pDefault := BuildBodyPreview("علی رضایی", "1403/08/10", "15:00", "املاک پالیز")
	if !contains(pDefault, "یادآوری می‌کنیم که جلسه شما در تاریخ 1403/08/10 ساعت 15:00 برگزار خواهد شد.") {
		t.Errorf("default preview mismatch: %s", pDefault)
	}

	// Dynamic activity type: تماس
	pCall := BuildBodyPreview("علی رضایی", "1403/08/10", "15:00", "املاک پالیز", "تماس")
	if !contains(pCall, "یادآوری می‌کنیم که تماس شما در تاریخ 1403/08/10 ساعت 15:00 برگزار خواهد شد.") {
		t.Errorf("call preview mismatch: %s", pCall)
	}

	// Dynamic activity type: بازدید
	pVisit := BuildBodyPreview("علی رضایی", "1403/08/10", "15:00", "املاک پالیز", "بازدید")
	if !contains(pVisit, "یادآوری می‌کنیم که بازدید شما در تاریخ 1403/08/10 ساعت 15:00 برگزار خواهد شد.") {
		t.Errorf("visit preview mismatch: %s", pVisit)
	}

	// Dynamic activity type: جلسه
	pMeeting := BuildBodyPreview("علی رضایی", "1403/08/10", "15:00", "املاک پالیز", "جلسه")
	if !contains(pMeeting, "یادآوری می‌کنیم که جلسه شما در تاریخ 1403/08/10 ساعت 15:00 برگزار خواهد شد.") {
		t.Errorf("meeting preview mismatch: %s", pMeeting)
	}
}

func TestBuildBodyPreview_UsesProvidedSender(t *testing.T) {
	p := BuildBodyPreview("علی رضایی", "1403/08/10", "15:00", "املاک البرز", "جلسه")
	if !contains(p, "املاک البرز") {
		t.Errorf("expected custom sender in preview, got: %s", p)
	}
}

func TestBuildBodyPreview_EmptySenderUsesDefaultFallback(t *testing.T) {
	p := BuildBodyPreview("علی رضایی", "1403/08/10", "15:00", "", "جلسه")
	if !contains(p, "آژانس املاک") {
		t.Errorf("expected neutral fallback sender in preview, got: %s", p)
	}
}

func TestBuildStaffBodyPreview(t *testing.T) {
	// Dynamic activity type in staff preview
	pCall := BuildStaffBodyPreview("مهندس احمدی", "1403/08/10", "15:00", "علی رضایی", "املاک پالیز", "تماس")
	if !contains(pCall, "یادآوری می‌کنیم که تماس شما در تاریخ 1403/08/10 ساعت 15:00 برگزار خواهد شد.") {
		t.Errorf("staff call preview mismatch: %s", pCall)
	}
	if !contains(pCall, "طرف جلسه: علی رضایی") {
		t.Errorf("staff customer name mismatch: %s", pCall)
	}

	pVisit := BuildStaffBodyPreview("مهندس احمدی", "1403/08/10", "15:00", "علی رضایی", "املاک پالیز", "بازدید")
	if !contains(pVisit, "یادآوری می‌کنیم که بازدید شما در تاریخ 1403/08/10 ساعت 15:00 برگزار خواهد شد.") {
		t.Errorf("staff visit preview mismatch: %s", pVisit)
	}
}

func TestReplaceTemplateVariables(t *testing.T) {
	tpl := "سلام #NAME#، #ACTIVITY_TYPE# شما در تاریخ #DATE# ساعت #TIME# با طرف #CUSTOMER_NAME# تنظیم شد."
	params := map[string]string{
		"NAME":          "احمدی",
		"DATE":          "1403/08/10",
		"TIME":          "16:00",
		"CUSTOMER_NAME": "رضایی",
		"ACTIVITY_TYPE": "بازدید",
	}
	res := ReplaceTemplateVariables(tpl, params)
	expected := "سلام احمدی، بازدید شما در تاریخ 1403/08/10 ساعت 16:00 با طرف رضایی تنظیم شد."
	if res != expected {
		t.Errorf("ReplaceTemplateVariables got %q, expected %q", res, expected)
	}
}

func contains(s, substr string) bool {
	return len(s) >= len(substr) && (s == substr || len(substr) == 0 || (len(s) > 0 && len(substr) > 0 && containsSubstr(s, substr)))
}

func containsSubstr(s, sub string) bool {
	for i := 0; i+len(sub) <= len(s); i++ {
		if s[i:i+len(sub)] == sub {
			return true
		}
	}
	return false
}
