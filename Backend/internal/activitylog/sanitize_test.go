package activitylog

import "testing"

func TestIsSensitiveField(t *testing.T) {
	cases := []struct {
		field string
		want  bool
	}{
		{"password", true},
		{"passwordHash", true},
		{"apiKey", true},
		{"smsApiKey", true},
		{"status", false},
		{"name", false},
	}
	for _, tc := range cases {
		if got := IsSensitiveField(tc.field); got != tc.want {
			t.Fatalf("%s: got %v want %v", tc.field, got, tc.want)
		}
	}
}

func TestDiffMaps(t *testing.T) {
	before := map[string]any{"status": "pending", "name": "A", "password": "secret"}
	after := map[string]any{"status": "completed", "name": "A", "password": "new-secret", "notes": "x"}
	changes := DiffMaps(before, after)
	fields := map[string]FieldChange{}
	for _, ch := range changes {
		fields[ch.Field] = ch
	}
	if _, ok := fields["password"]; ok {
		t.Fatal("password must not appear in changes")
	}
	st, ok := fields["status"]
	if !ok {
		t.Fatal("expected status change")
	}
	if st.OldValue != "pending" || st.NewValue != "completed" {
		t.Fatalf("unexpected status change: %+v", st)
	}
	if _, ok := fields["notes"]; !ok {
		t.Fatal("expected notes change")
	}
	if _, ok := fields["name"]; ok {
		t.Fatal("unchanged name must not appear")
	}
}

func TestSanitizeChangesRedacts(t *testing.T) {
	out := SanitizeChanges([]FieldChange{
		{Field: "token", OldValue: "a", NewValue: "b"},
		{Field: "status", OldValue: "a", NewValue: "b"},
	})
	if len(out) != 1 || out[0].Field != "status" {
		t.Fatalf("unexpected: %+v", out)
	}
}
