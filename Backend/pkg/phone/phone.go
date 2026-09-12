package phone

import (
	"strings"
	"unicode"
)

// ToLatinDigits converts Persian/Arabic-Indic digits to ASCII 0-9.
func ToLatinDigits(s string) string {
	var b strings.Builder
	b.Grow(len(s))
	for _, r := range s {
		switch {
		case r >= '۰' && r <= '۹':
			b.WriteRune('0' + (r - '۰'))
		case r >= '٠' && r <= '٩':
			b.WriteRune('0' + (r - '٠'))
		default:
			b.WriteRune(r)
		}
	}
	return b.String()
}

// Sanitize keeps optional leading + and digits only (after latinizing).
func Sanitize(raw string) string {
	s := ToLatinDigits(raw)
	s = strings.Map(func(r rune) rune {
		switch r {
		case ' ', '-', '(', ')', '\u200c', '\u200e', '\u200f', '\t', '\n':
			return -1
		default:
			return r
		}
	}, s)
	if strings.HasPrefix(s, "+") {
		var b strings.Builder
		b.WriteByte('+')
		for _, r := range s[1:] {
			if unicode.IsDigit(r) {
				b.WriteRune(r)
			}
		}
		return b.String()
	}
	var b strings.Builder
	for _, r := range s {
		if unicode.IsDigit(r) {
			b.WriteRune(r)
		}
	}
	return b.String()
}

func isLocalMobile(s string) bool {
	if len(s) != 10 {
		return false
	}
	if s[0] != '9' {
		return false
	}
	for i := 1; i < 10; i++ {
		if s[i] < '0' || s[i] > '9' {
			return false
		}
	}
	return true
}

// ExtractLocalMobile peels +98/0098/98/0 prefixes (also stacked, e.g. 098…)
// and returns 9XXXXXXXXX when valid.
func ExtractLocalMobile(raw string) (string, bool) {
	s := Sanitize(raw)
	if s == "" {
		return "", false
	}
	for i := 0; i < 4; i++ {
		if isLocalMobile(s) {
			return s, true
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
			return "", false
		}
	}
	if isLocalMobile(s) {
		return s, true
	}
	return "", false
}

// IsValidIranMobile reports whether raw is an Iranian mobile in accepted forms:
// 0914…, 914…, +98914…, 0098914…, 98914…, 098914…, and Persian digits.
func IsValidIranMobile(raw string) bool {
	_, ok := ExtractLocalMobile(raw)
	return ok
}

// NormalizeIranMobile returns Latin 09XXXXXXXXX when valid; "" if empty/invalid.
func NormalizeIranMobile(raw string) string {
	local, ok := ExtractLocalMobile(raw)
	if !ok {
		return ""
	}
	return "0" + local
}
