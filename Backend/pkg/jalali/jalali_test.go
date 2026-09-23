package jalali

import (
	"testing"
	"time"
)

func TestFromGregorian_SpecLockDate(t *testing.T) {
	// 1 Mehr 1405 = 23 September 2026 (Nowruz 1405 = 21 March 2026)
	jy, jm, jd := FromGregorian(2026, 9, 23)
	if jy != 1405 || jm != 7 || jd != 1 {
		t.Fatalf("got %d/%02d/%02d, want 1405/07/01", jy, jm, jd)
	}
}

func TestToGregorian_RoundTrip(t *testing.T) {
	gy, gm, gd := ToGregorian(1405, 7, 1)
	if gy != 2026 || gm != 9 || gd != 23 {
		t.Fatalf("got %d-%02d-%02d, want 2026-09-23", gy, gm, gd)
	}
}

func TestCurrentMonth_Mehr1405(t *testing.T) {
	loc := time.FixedZone("IRST", 3*3600+30*60)
	now := time.Date(2026, time.September, 23, 12, 0, 0, 0, loc)
	from, to := CurrentMonth(now, loc)
	wantFrom := time.Date(2026, time.September, 23, 0, 0, 0, 0, loc)
	// Mehr has 30 days → last instant of 30 Mehr 1404 = 22 Oct 2026 23:59:59.999…
	if !from.Equal(wantFrom) {
		t.Fatalf("from = %v, want %v", from, wantFrom)
	}
	if to.Year() != 2026 || to.Month() != time.October || to.Day() != 22 {
		t.Fatalf("to date = %v, want 2026-10-22", to)
	}
}

func TestCalendarDays_SameDayZero(t *testing.T) {
	loc := Location()
	from := time.Date(2026, time.September, 23, 0, 15, 0, 0, loc)
	to := time.Date(2026, time.September, 23, 23, 45, 0, 0, loc)
	if got := CalendarDays(from, to, loc); got != 0 {
		t.Fatalf("same calendar date = %v, want 0", got)
	}
}

func TestCalendarDays_SpansMidnightTehran(t *testing.T) {
	loc := Location()
	from := time.Date(2026, time.September, 22, 23, 30, 0, 0, loc)
	to := time.Date(2026, time.September, 23, 0, 30, 0, 0, loc)
	if got := CalendarDays(from, to, loc); got != 1 {
		t.Fatalf("span midnight Tehran = %v, want 1", got)
	}
	// UTC instants that are the same civil day in Tehran must still be 0.
	utcFrom := time.Date(2026, time.September, 22, 21, 0, 0, 0, time.UTC) // 00:30 IRST 23rd
	utcTo := time.Date(2026, time.September, 23, 19, 0, 0, 0, time.UTC)   // 22:30 IRST 23rd
	if got := CalendarDays(utcFrom, utcTo, loc); got != 0 {
		t.Fatalf("same Tehran date via UTC = %v, want 0", got)
	}
}
