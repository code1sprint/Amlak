package activitylog

import (
	"encoding/json"
	"fmt"
	"reflect"
	"strings"
)

var sensitiveFieldNames = map[string]struct{}{
	"password":              {},
	"passwordhash":          {},
	"passwordplain":         {},
	"passwordplaintex":      {},
	"currentpassword":       {},
	"newpassword":           {},
	"confirmpassword":       {},
	"token":                 {},
	"accesstoken":           {},
	"refreshtoken":          {},
	"apikey":                {},
	"api_key":               {},
	"apisecret":             {},
	"secret":                {},
	"jwtsecret":             {},
	"smsapikey":             {},
	"sms_api_key":           {},
	"minioaccesskey":        {},
	"miniosecretkey":        {},
	"mongouri":              {},
	"redispassword":         {},
	"authorization":         {},
	"cookie":                {},
	"credentials":           {},
	"privatekey":            {},
	"secretkey":             {},
	"clientsecret":          {},
	"bootstrapsuperadminpassword": {},
}

const maxStringLen = 500
const maxChanges = 40
const redacted = "[REDACTED]"

func normalizeFieldKey(field string) string {
	f := strings.ToLower(strings.TrimSpace(field))
	f = strings.ReplaceAll(f, "_", "")
	f = strings.ReplaceAll(f, "-", "")
	return f
}

// IsSensitiveField reports whether a field must never be persisted in activity logs.
func IsSensitiveField(field string) bool {
	_, ok := sensitiveFieldNames[normalizeFieldKey(field)]
	return ok
}

// SanitizeValue redacts secrets and truncates oversized values.
func SanitizeValue(field string, v any) any {
	if IsSensitiveField(field) {
		return redacted
	}
	if v == nil {
		return nil
	}
	switch t := v.(type) {
	case string:
		return truncateString(t)
	case []byte:
		return truncateString(string(t))
	case fmt.Stringer:
		return truncateString(t.String())
	case map[string]any:
		out := make(map[string]any, len(t))
		for k, val := range t {
			if IsSensitiveField(k) {
				out[k] = redacted
				continue
			}
			out[k] = SanitizeValue(k, val)
		}
		return out
	case []any:
		if len(t) > 50 {
			t = t[:50]
		}
		out := make([]any, len(t))
		for i, val := range t {
			out[i] = SanitizeValue(field, val)
		}
		return out
	default:
		rv := reflect.ValueOf(v)
		if !rv.IsValid() {
			return nil
		}
		switch rv.Kind() {
		case reflect.Slice, reflect.Array:
			n := rv.Len()
			if n > 50 {
				n = 50
			}
			out := make([]any, n)
			for i := 0; i < n; i++ {
				out[i] = SanitizeValue(field, rv.Index(i).Interface())
			}
			return out
		case reflect.Map:
			out := map[string]any{}
			for _, key := range rv.MapKeys() {
				ks := fmt.Sprint(key.Interface())
				if IsSensitiveField(ks) {
					out[ks] = redacted
					continue
				}
				out[ks] = SanitizeValue(ks, rv.MapIndex(key).Interface())
			}
			return out
		case reflect.Ptr, reflect.Interface:
			if rv.IsNil() {
				return nil
			}
			return SanitizeValue(field, rv.Elem().Interface())
		default:
			return v
		}
	}
}

func truncateString(s string) string {
	s = strings.TrimSpace(s)
	if len(s) <= maxStringLen {
		return s
	}
	return s[:maxStringLen] + "…"
}

// SanitizeChanges removes sensitive fields and caps the change list size.
func SanitizeChanges(changes []FieldChange) []FieldChange {
	if len(changes) == 0 {
		return nil
	}
	out := make([]FieldChange, 0, len(changes))
	for _, ch := range changes {
		field := strings.TrimSpace(ch.Field)
		if field == "" || IsSensitiveField(field) {
			continue
		}
		out = append(out, FieldChange{
			Field:    field,
			OldValue: SanitizeValue(field, ch.OldValue),
			NewValue: SanitizeValue(field, ch.NewValue),
		})
		if len(out) >= maxChanges {
			break
		}
	}
	if len(out) == 0 {
		return nil
	}
	return out
}

// DiffMaps compares two flat field maps and returns changed fields.
func DiffMaps(before, after map[string]any) []FieldChange {
	if before == nil {
		before = map[string]any{}
	}
	if after == nil {
		after = map[string]any{}
	}
	seen := map[string]struct{}{}
	var changes []FieldChange
	for k, newVal := range after {
		seen[k] = struct{}{}
		oldVal, ok := before[k]
		if !ok {
			if isEmptyValue(newVal) {
				continue
			}
			changes = append(changes, FieldChange{Field: k, NewValue: newVal})
			continue
		}
		if equalValues(oldVal, newVal) {
			continue
		}
		changes = append(changes, FieldChange{Field: k, OldValue: oldVal, NewValue: newVal})
	}
	for k, oldVal := range before {
		if _, ok := seen[k]; ok {
			continue
		}
		if isEmptyValue(oldVal) {
			continue
		}
		changes = append(changes, FieldChange{Field: k, OldValue: oldVal, NewValue: nil})
	}
	return SanitizeChanges(changes)
}

// SnapshotFields builds a CREATE-oriented change list from a field map.
func SnapshotFields(fields map[string]any) []FieldChange {
	if len(fields) == 0 {
		return nil
	}
	out := make([]FieldChange, 0, len(fields))
	for k, v := range fields {
		if IsSensitiveField(k) || isEmptyValue(v) {
			continue
		}
		out = append(out, FieldChange{Field: k, NewValue: SanitizeValue(k, v)})
		if len(out) >= maxChanges {
			break
		}
	}
	return out
}

func isEmptyValue(v any) bool {
	if v == nil {
		return true
	}
	switch t := v.(type) {
	case string:
		return strings.TrimSpace(t) == ""
	case bool:
		return false
	case []string:
		return len(t) == 0
	case []any:
		return len(t) == 0
	default:
		rv := reflect.ValueOf(v)
		if !rv.IsValid() {
			return true
		}
		switch rv.Kind() {
		case reflect.Slice, reflect.Map, reflect.Array:
			return rv.Len() == 0
		case reflect.Ptr, reflect.Interface:
			return rv.IsNil()
		default:
			return false
		}
	}
}

func equalValues(a, b any) bool {
	if a == nil && b == nil {
		return true
	}
	aj, errA := json.Marshal(a)
	bj, errB := json.Marshal(b)
	if errA != nil || errB != nil {
		return fmt.Sprint(a) == fmt.Sprint(b)
	}
	return string(aj) == string(bj)
}
