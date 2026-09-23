package bizhours

import (
	"testing"
	"time"
)

func tehranDate(y int, m time.Month, d, h, min int) time.Time {
	return time.Date(y, m, d, h, min, 0, 0, Location())
}

func TestWorkingDuration_SameDay(t *testing.T) {
	// Saturday 10:00 → 12:00 = 2h
	start := tehranDate(2026, time.September, 26, 10, 0)
	end := tehranDate(2026, time.September, 26, 12, 0)
	got := WorkingDuration(start, end)
	if got != 2*time.Hour {
		t.Fatalf("same-day duration = %v, want 2h", got)
	}
}

func TestWorkingDuration_Overnight(t *testing.T) {
	// Saturday 17:00 → Sunday 10:00 = 1h + 1h
	start := tehranDate(2026, time.September, 26, 17, 0)
	end := tehranDate(2026, time.September, 27, 10, 0)
	got := WorkingDuration(start, end)
	if got != 2*time.Hour {
		t.Fatalf("overnight duration = %v, want 2h", got)
	}
}

func TestWorkingDuration_FridaySpan(t *testing.T) {
	// Thursday 17:00 → Saturday 10:00; Friday does not count = 1h + 1h
	start := tehranDate(2026, time.September, 24, 17, 0)
	end := tehranDate(2026, time.September, 26, 10, 0)
	got := WorkingDuration(start, end)
	if got != 2*time.Hour {
		t.Fatalf("friday-span duration = %v, want 2h", got)
	}
}

func TestFirstReply_Thu1730_Sat1030_OnTime(t *testing.T) {
	// 30m Thursday + 90m Saturday = 2h exactly
	start := tehranDate(2026, time.September, 24, 17, 30)
	end := tehranDate(2026, time.September, 26, 10, 30)
	got := WorkingDuration(start, end)
	if got != 2*time.Hour {
		t.Fatalf("duration = %v, want 2h", got)
	}
	if !FirstReplyOnTime(start, end) {
		t.Fatal("Thu 17:30 → Sat 10:30 should be on time")
	}
}

func TestFirstReply_Thu1730_Sat1100_Late(t *testing.T) {
	// 30m Thursday + 2h Saturday = 2.5h
	start := tehranDate(2026, time.September, 24, 17, 30)
	end := tehranDate(2026, time.September, 26, 11, 0)
	got := WorkingDuration(start, end)
	if got != 2*time.Hour+30*time.Minute {
		t.Fatalf("duration = %v, want 2h30m", got)
	}
	if FirstReplyOnTime(start, end) {
		t.Fatal("Thu 17:30 → Sat 11:00 should be late")
	}
}

func TestWorkingDuration_OutsideHoursIgnored(t *testing.T) {
	// Saturday 18:30 → Sunday 08:30: no overlapping work window
	start := tehranDate(2026, time.September, 26, 18, 30)
	end := tehranDate(2026, time.September, 27, 8, 30)
	if got := WorkingDuration(start, end); got != 0 {
		t.Fatalf("outside-hours duration = %v, want 0", got)
	}
}
