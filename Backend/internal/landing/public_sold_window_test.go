package landing

import (
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/property"
)

func TestIsPubliclyListable_SoldUnder5Days(t *testing.T) {
	now := time.Now().UTC()
	fourDaysAgo := now.Add(-4 * 24 * time.Hour)
	p := &property.Property{
		Status:        property.StatusSold,
		PublishToSite: true,
		SoldAt:        &fourDaysAgo,
	}
	if !isPubliclyListable(p) {
		t.Fatalf("expected sold property under 5 days to be publicly listable")
	}
}

func TestIsPubliclyListable_SoldOver5Days(t *testing.T) {
	now := time.Now().UTC()
	sixDaysAgo := now.Add(-6 * 24 * time.Hour)
	p := &property.Property{
		Status:        property.StatusSold,
		PublishToSite: true,
		SoldAt:        &sixDaysAgo,
	}
	if isPubliclyListable(p) {
		t.Fatalf("expected sold property over 5 days NOT to be publicly listable")
	}
}

func TestIsPubliclyListable_PublishToSiteFalse(t *testing.T) {
	p := &property.Property{
		Status:        property.StatusAvailable,
		PublishToSite: false,
	}
	if isPubliclyListable(p) {
		t.Fatalf("expected property with PublishToSite=false NOT to be publicly listable")
	}
}

func TestIsPubliclyListable_AvailableWithPublishTrue(t *testing.T) {
	p := &property.Property{
		Status:        property.StatusAvailable,
		PublishToSite: true,
	}
	if !isPubliclyListable(p) {
		t.Fatalf("expected property with StatusAvailable and PublishToSite=true to be listable")
	}
}
