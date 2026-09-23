package jalali

import (
	"testing"
	"time"
)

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
	// 31 Farvardin -> 31 Tir (ok), then +5 months from 31 Farvardin -> 30 Shahrivar? 
	// 1403/01/31 + 5 months = 1403/06/31 → clamp to 1403/06/31 (Shahrivar has 31)
	y, m, d := AddMonths(1403, 1, 31, 5)
	if y != 1403 || m != 6 || d != 31 {
		t.Fatalf("got %d/%d/%d", y, m, d)
	}
	// 31 Farvardin + 6 months = 1403/07/31 → Mehr has 30 → clamp 30
	y, m, d = AddMonths(1403, 1, 31, 6)
	if y != 1403 || m != 7 || d != 30 {
		t.Fatalf("expected clamp to 30 Mehr, got %d/%d/%d", y, m, d)
	}
	// Leap: 30 Esfand 1408 - 1 month = 30 Bahman 1408
	y, m, d = AddMonths(1408, 12, 30, -1)
	if y != 1408 || m != 11 || d != 30 {
		t.Fatalf("got %d/%d/%d", y, m, d)
	}
	// Non-leap: 29 Esfand 1407 - 0 → same; +1 month → 29 Farvardin 1408, clamp if needed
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
	// 1404/06/15 10:00 → cutoff 1404/03/15 10:00
	now := ToTime(Date{Year: 1404, Month: 6, Day: 15}).Add(10 * time.Hour)
	cut := RetentionCutoff(now, 3)
	jd := FromTime(cut)
	if jd.Year != 1404 || jd.Month != 3 || jd.Day != 15 {
		t.Fatalf("expected 1404/03/15, got %d/%d/%d", jd.Year, jd.Month, jd.Day)
	}
	if cut.Hour() != 10 {
		t.Fatalf("expected clock preserved, got hour %d", cut.Hour())
	}

	// Day clamp: 1404/07/31 does not exist → use 30 for Mehr when going back from Day=31
	// Start 1403/01/31, three months ago = 1402/10/30 (Dey has 30)
	start := ToTime(Date{Year: 1403, Month: 1, Day: 31}).Add(8 * time.Hour)
	cut = RetentionCutoff(start, 3)
	jd = FromTime(cut)
	if jd.Month != 10 || jd.Day != 30 {
		t.Fatalf("expected clamp to Dey 30, got %d/%d/%d", jd.Year, jd.Month, jd.Day)
	}
}

func TestMonthsAgo1408Leap(t *testing.T) {
	// From 30 Farvardin 1409 back 1 month → 30 Esfand 1408 (leap)
	t0 := ToTime(Date{Year: 1409, Month: 1, Day: 30})
	ago := MonthsAgo(t0, 1)
	jd := FromTime(ago)
	if jd.Year != 1408 || jd.Month != 12 || jd.Day != 30 {
		t.Fatalf("expected 1408/12/30, got %d/%d/%d", jd.Year, jd.Month, jd.Day)
	}
	// Day clamp into leap Esfand from a 31-day month
	y, m, d := AddMonths(1408, 1, 31, 11)
	if y != 1408 || m != 12 || d != 30 {
		t.Fatalf("expected clamp to 1408/12/30, got %d/%d/%d", y, m, d)
	}
}
