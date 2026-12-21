package landing

import (
	"reflect"
	"strings"
	"unicode"
	"unicode/utf8"
)

const (
	placeholderAgencyName      = "{{agencyName}}"
	placeholderAgencyShortName = "{{agencyShortName}}"
)

// resolveLandingPlaceholders replaces {{agencyName}} and {{agencyShortName}}
// across all string fields of l in place.
func resolveLandingPlaceholders(l *Landing, name, shortName string) {
	if l == nil {
		return
	}
	resolvedName := strings.TrimSpace(name)
	if resolvedName == "" {
		resolvedName = "املاک پالیز"
	}
	resolvedShort := strings.TrimSpace(shortName)
	if resolvedShort == "" {
		resolvedShort = resolvedName
	}

	walkStrings(reflect.ValueOf(l), func(s string) (string, bool) {
		if !strings.Contains(s, "{{agency") {
			return s, false
		}
		out := strings.ReplaceAll(s, placeholderAgencyName, resolvedName)
		out = strings.ReplaceAll(out, placeholderAgencyShortName, resolvedShort)
		return out, out != s
	})
}

// migrateLegacyBranding converts hardcoded Paliz branding in seeded landing
// documents to {{agencyName}} and {{agencyShortName}} placeholders idempotently.
func migrateLegacyBranding(l *Landing) bool {
	if l == nil {
		return false
	}
	changed := false
	walkStrings(reflect.ValueOf(l), func(s string) (string, bool) {
		if !strings.Contains(s, "پالیز") {
			return s, false
		}
		out := replaceWholePersianWord(s, "املاک پالیز", placeholderAgencyName)
		out = replaceWholePersianWord(out, "پالیز", placeholderAgencyShortName)
		if out != s {
			changed = true
			return out, true
		}
		return s, false
	})
	return changed
}

func isPersianLetter(r rune) bool {
	return unicode.Is(unicode.Arabic, r) || r == '\u200c'
}

func replaceWholePersianWord(s, word, replacement string) string {
	var b strings.Builder
	i := 0
	for i < len(s) {
		idx := strings.Index(s[i:], word)
		if idx < 0 {
			b.WriteString(s[i:])
			break
		}
		start := i + idx
		end := start + len(word)
		prevOK := true
		if start > 0 {
			r, _ := utf8.DecodeLastRuneInString(s[:start])
			prevOK = !isPersianLetter(r)
		}
		nextOK := true
		if end < len(s) {
			r, _ := utf8.DecodeRuneInString(s[end:])
			nextOK = !isPersianLetter(r)
		}
		b.WriteString(s[i:start])
		if prevOK && nextOK {
			b.WriteString(replacement)
		} else {
			b.WriteString(word)
		}
		i = end
	}
	return b.String()
}

func walkStrings(v reflect.Value, fn func(string) (string, bool)) {
	if !v.IsValid() {
		return
	}
	switch v.Kind() {
	case reflect.Ptr:
		if !v.IsNil() {
			walkStrings(v.Elem(), fn)
		}
	case reflect.Struct:
		for i := 0; i < v.NumField(); i++ {
			f := v.Field(i)
			if f.CanSet() {
				walkStrings(f, fn)
			}
		}
	case reflect.Slice:
		for i := 0; i < v.Len(); i++ {
			walkStrings(v.Index(i), fn)
		}
	case reflect.String:
		if v.CanSet() {
			if next, ok := fn(v.String()); ok {
				v.SetString(next)
			}
		}
	}
}
