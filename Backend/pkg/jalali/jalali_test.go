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
	// Mehr has 30 days → last instant of 30 Mehr 1405 = 22 Oct 2026 23:59:59.999…
	if !from.Equal(wantFrom) {
		t.Fatalf("from = %v, want %v", from, wantFrom)
	}
	if to.Year() != 2026 || to.Month() != time.October || to.Day() != 22 {
		t.Fatalf("to date = %v, want 2026-10-22", to)
	}
}

func TestPreviousMonth_AbanToMehr(t *testing.T) {
	loc := time.FixedZone("IRST", 3*3600+30*60)
	// 1 Aban 1405 = 23 October 2026
	now := time.Date(2026, time.October, 23, 12, 0, 0, 0, loc)
	from, to := PreviousMonth(now, loc)
	wantFrom := time.Date(2026, time.September, 23, 0, 0, 0, 0, loc) // 1 Mehr 1405
	if !from.Equal(wantFrom) {
		t.Fatalf("from = %v, want %v", from, wantFrom)
	}
	if to.Year() != 2026 || to.Month() != time.October || to.Day() != 22 {
		t.Fatalf("to date = %v, want 2026-10-22 (30 Mehr)", to)
	}
}

func TestPreviousMonth_FarvardinToEsfand(t *testing.T) {
	loc := time.FixedZone("IRST", 3*3600+30*60)
	// 5 Farvardin 1405 = 25 March 2026
	now := time.Date(2026, time.March, 25, 12, 0, 0, 0, loc)
	from, to := PreviousMonth(now, loc)
	// Previous month is Esfand 1404: 1 Esfand 1404 = 20 February 2026
	wantFrom := time.Date(2026, time.February, 20, 0, 0, 0, 0, loc)
	if !from.Equal(wantFrom) {
		t.Fatalf("from = %v, want %v", from, wantFrom)
	}
	// 1 Farvardin 1405 = 21 March 2026, so Esfand ends 20 March 2026 23:59:59
	if to.Year() != 2026 || to.Month() != time.March || to.Day() != 20 {
		t.Fatalf("to date = %v, want 2026-03-20", to)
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

func TestIsLeapYear1408(t *testing.T) {
	if !IsLeapYear(1408) {
		t.Fatalf("expected 1408 to be a Jalali leap year")
	}
	if IsLeapYear(1407) {
		t.Fatalf("expected 1407 not to be a leap year")
	}
	if DaysInMonth(1408, 12) != 30 {
		t.Fatalf("Esfand 1408 should have 30 days")
	}
	if DaysInMonth(1407, 12) != 29 {
		t.Fatalf("Esfand 1407 should have 29 days")
	}
}

func TestDaysInMonthLengths(t *testing.T) {
	for m := 1; m <= 6; m++ {
		if DaysInMonth(1403, m) != 31 {
			t.Fatalf("month %d should have 31 days", m)
		}
	}
	for m := 7; m <= 11; m++ {
		if DaysInMonth(1403, m) != 30 {
			t.Fatalf("month %d should have 30 days", m)
		}
	}
}

func TestAddMonthsClampsDay(t *testing.T) {
	y, m, d := AddMonths(1403, 1, 31, 5)
	if y != 1403 || m != 6 || d != 31 {
		t.Fatalf("got %d/%d/%d", y, m, d)
	}
	y, m, d = AddMonths(1403, 1, 31, 6)
	if y != 1403 || m != 7 || d != 30 {
		t.Fatalf("expected clamp to 30 Mehr, got %d/%d/%d", y, m, d)
	}
	y, m, d = AddMonths(1408, 12, 30, -1)
	if y != 1408 || m != 11 || d != 30 {
		t.Fatalf("got %d/%d/%d", y, m, d)
	}
	y, m, d = AddMonths(1407, 12, 29, 1)
	if y != 1408 || m != 1 || d != 29 {
		t.Fatalf("got %d/%d/%d", y, m, d)
	}
}

func TestRoundTripKnownDate(t *testing.T) {
	// 2025-03-21 ≈ Nowruz 1404
	tt := time.Date(2025, 3, 21, 12, 0, 0, 0, time.UTC)
	jd := FromTime(tt)
	if jd.Year != 1404 || jd.Month != 1 || jd.Day != 1 {
		t.Fatalf("expected 1404/01/01, got %d/%d/%d", jd.Year, jd.Month, jd.Day)
	}
	back := ToTime(jd)
	if back.Year() != 2025 || back.Month() != time.March || back.Day() != 21 {
		t.Fatalf("round-trip failed: %v", back)
	}
}

func TestRetentionExactlyThreeJalaliMonths(t *testing.T) {
	now := ToTime(Date{Year: 1404, Month: 6, Day: 15}).Add(10 * time.Hour)
	cut := RetentionCutoff(now, 3)
	jd := FromTime(cut)
	if jd.Year != 1404 || jd.Month != 3 || jd.Day != 15 {
		t.Fatalf("expected 1404/03/15, got %d/%d/%d", jd.Year, jd.Month, jd.Day)
	}
	if cut.Hour() != 10 {
		t.Fatalf("expected clock preserved, got hour %d", cut.Hour())
	}

	start := ToTime(Date{Year: 1403, Month: 1, Day: 31}).Add(8 * time.Hour)
	cut = RetentionCutoff(start, 3)
	jd = FromTime(cut)
	if jd.Month != 10 || jd.Day != 30 {
		t.Fatalf("expected clamp to Dey 30, got %d/%d/%d", jd.Year, jd.Month, jd.Day)
	}
}

func TestMonthsAgo1408Leap(t *testing.T) {
	t0 := ToTime(Date{Year: 1409, Month: 1, Day: 30})
	ago := MonthsAgo(t0, 1)
	jd := FromTime(ago)
	if jd.Year != 1408 || jd.Month != 12 || jd.Day != 30 {
		t.Fatalf("expected 1408/12/30, got %d/%d/%d", jd.Year, jd.Month, jd.Day)
	}
	y, m, d := AddMonths(1408, 1, 31, 11)
	if y != 1408 || m != 12 || d != 30 {
		t.Fatalf("expected clamp to 1408/12/30, got %d/%d/%d", y, m, d)
	}
}
