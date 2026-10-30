package property

import (
	"regexp"
	"testing"
)

func TestPersianFlexibleRegex(t *testing.T) {
	tests := []struct {
		input    string
		target   string
		shouldOK bool
	}{
		{"عالی قاپو", "آپارتمان در عالی‌قاپو", true},
		{"عالی‌قاپو", "آپارتمان در عالی قاپو", true},
		{"کارشناسان", "شهرک کارشناسان فاز ۲", true},
		{"شهرک کارشناسان", "شهرک‌کارشناسان", true},
		{"سعادت اباد", "سعادت‌آباد", true},
		{"آزادی", "شهرک آزادی", true},
		{"ازادی", "شهرک آزادی", true},
		{"الهیه", "الهیه خیابان فرشته", true},
	}

	for _, tt := range tests {
		pattern := persianFlexibleRegex(tt.input)
		if pattern == "" {
			t.Fatalf("persianFlexibleRegex(%q) returned empty", tt.input)
		}
		re, err := regexp.Compile("(?i)" + pattern)
		if err != nil {
			t.Fatalf("regex compile error for %q (%s): %v", tt.input, pattern, err)
		}
		matched := re.MatchString(tt.target)
		if matched != tt.shouldOK {
			t.Errorf("match %q against %q: got %v, want %v (pattern: %s)", tt.input, tt.target, matched, tt.shouldOK, pattern)
		}
	}
}
