package sms

import (
	"regexp"
	"strings"
	"unicode"
)

var localMobileRe = regexp.MustCompile(`^9\d{9}$`)

// NormalizeIranMobile returns 09XXXXXXXXX or empty if invalid.
func NormalizeIranMobile(raw string) string {
	local := extractLocal(raw)
	if local == "" {
		return ""
	}
	return "0" + local
}

// ToAPIMobile returns the form preferred by sms.ir verify (9XXXXXXXXX without leading 0).
func ToAPIMobile(raw string) string {
	return extractLocal(raw)
}

func extractLocal(raw string) string {
	s := sanitizeDigits(raw)
	if s == "" {
		return ""
	}
	for i := 0; i < 4; i++ {
		if localMobileRe.MatchString(s) {
			return s
		}
		switch {
		case strings.HasPrefix(s, "+98"):
			s = s[3:]
		case strings.HasPrefix(s, "0098"):
			s = s[4:]
		case strings.HasPrefix(s, "98") && len(s) > 10:
			s = s[2:]
		case strings.HasPrefix(s, "0") && len(s) > 10:
			s = s[1:]
		default:
			return ""
		}
	}
	if localMobileRe.MatchString(s) {
		return s
	}
	return ""
}

func sanitizeDigits(raw string) string {
	var b strings.Builder
	b.Grow(len(raw))
	startedPlus := false
	for i, r := range raw {
		if r == '+' && i == 0 {
			startedPlus = true
			b.WriteRune('+')
			continue
		}
		switch {
		case r >= '0' && r <= '9':
			b.WriteRune(r)
		case r >= '۰' && r <= '۹':
			b.WriteRune(rune('0' + (r - '۰')))
		case r >= '٠' && r <= '٩':
			b.WriteRune(rune('0' + (r - '٠')))
		case unicode.IsSpace(r) || r == '-' || r == '(' || r == ')':
			continue
		default:
			continue
		}
	}
	out := b.String()
	if startedPlus && !strings.HasPrefix(out, "+") {
		return out
	}
	return out
}

// TruncateParam enforces sms.ir verify parameter max length (25).
func TruncateParam(v string, max int) string {
	if max <= 0 {
		max = 25
	}
	runes := []rune(strings.TrimSpace(v))
	if len(runes) <= max {
		return string(runes)
	}
	return string(runes[:max])
}
