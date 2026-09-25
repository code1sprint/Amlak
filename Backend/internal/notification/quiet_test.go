package notification

import (
	"testing"
	"time"
)

func mustParse(s string) time.Time {
	t, err := time.Parse(time.RFC3339, s)
	if err != nil {
		panic(err)
	}
	return t
}

func TestInDeliveryWindowDefault(t *testing.T) {
	q := DefaultQuietHours()
	// Wednesday 12:00 Tehran (UTC+3:30) = 08:30Z
	wedNoon := mustParse("2026-09-23T08:30:00Z")
	if !InDeliveryWindow(q, wedNoon) {
		t.Fatal("Wed 12:00 Tehran should be in window")
	}
	// Wednesday 20:00 Tehran = 16:30Z
	wedNight := mustParse("2026-09-23T16:30:00Z")
	if InDeliveryWindow(q, wedNight) {
		t.Fatal("Wed 20:00 Tehran should be quiet")
	}
	// Friday 12:00 Tehran = 08:30Z on 2026-09-25
	fri := mustParse("2026-09-25T08:30:00Z")
	if InDeliveryWindow(q, fri) {
		t.Fatal("Friday should be quiet")
	}
}

func TestInDeliveryWindowDisabled(t *testing.T) {
	q := DefaultQuietHours()
	q.Enabled = false
	fri := mustParse("2026-09-25T08:30:00Z")
	if !InDeliveryWindow(q, fri) {
		t.Fatal("disabled quiet hours should always deliver")
	}
}
