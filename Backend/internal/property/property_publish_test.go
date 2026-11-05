package property

import (
	"testing"
	"time"
)

func TestPropertyPublishAndSoldFields(t *testing.T) {
	now := time.Now().UTC()
	p := &Property{
		ID:             "prop_test_1",
		PublishToSite:  true,
		SoldAt:         &now,
		ConsultantName: "علی رضایی",
	}

	resp := ToResponse(p)
	if !resp.PublishToSite {
		t.Fatalf("expected PublishToSite to be true")
	}
	if resp.SoldAt == nil || !resp.SoldAt.Equal(now) {
		t.Fatalf("expected SoldAt to match %v, got %v", now, resp.SoldAt)
	}
	if resp.ConsultantName != "علی رضایی" {
		t.Fatalf("expected ConsultantName to be 'علی رضایی', got %q", resp.ConsultantName)
	}
}
