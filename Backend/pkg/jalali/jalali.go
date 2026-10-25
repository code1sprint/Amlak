// Package jalali converts Gregorian dates to Solar Hijri (Jalali) and
// provides month/retention helpers. Conversion algorithm matches jalaali-js.
package jalali

import "time"

const LocationName = "Asia/Tehran"

// Date is a calendar date in the Jalali system (no time-of-day).
type Date struct {
	Year  int
	Month int // 1–12
	Day   int
}

// Location returns Asia/Tehran, or a fixed +03:30 zone if tzdata is missing.
func Location() *time.Location {
	loc, err := time.LoadLocation(LocationName)
	if err != nil {
		return time.FixedZone("IRST", 3*3600+30*60)
	}
	return loc
}

// CalendarDays is the signed difference in calendar dates in loc.
// Same calendar date = 0; spanning local midnight = 1. Not business hours.
func CalendarDays(from, to time.Time, loc *time.Location) float64 {
	if loc == nil {
		loc = time.UTC
	}
	ay, am, ad := from.In(loc).Date()
	by, bm, bd := to.In(loc).Date()
	a := time.Date(ay, am, ad, 0, 0, 0, 0, loc)
	b := time.Date(by, bm, bd, 0, 0, 0, 0, loc)
	return b.Sub(a).Hours() / 24
}

func div(a, b int) int {
	return a / b
}

// FromGregorian returns Jalali year, month (1–12), day for a Gregorian date.
func FromGregorian(gy, gm, gd int) (jy, jm, jd int) {
	gdm := [12]int{0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334}
	gy2 := gy
	if gm > 2 {
		gy2 = gy + 1
	}
	days := 355666 + (365 * gy) + div(gy2+3, 4) - div(gy2+99, 100) + div(gy2+399, 400) + gd + gdm[gm-1]
	jy = -1595 + (33 * div(days, 12053))
	days %= 12053
	jy += 4 * div(days, 1461)
	days %= 1461
	if days > 365 {
		jy += div(days-1, 365)
		days = (days - 1) % 365
	}
	if days < 186 {
		jm = 1 + div(days, 31)
		jd = 1 + (days % 31)
	} else {
		jm = 7 + div(days-186, 30)
		jd = 1 + ((days - 186) % 30)
	}
	return jy, jm, jd
}

// ToGregorian returns Gregorian year, month (1–12), day for a Jalali date.
func ToGregorian(jy, jm, jd int) (gy, gm, gd int) {
	jy += 1595
	days := -355668 + (365 * jy) + (div(jy, 33) * 8) + div((jy%33)+3, 4) + jd
	if jm < 7 {
		days += (jm - 1) * 31
	} else {
		days += (jm-7)*30 + 186
	}
	gy = 400 * div(days, 146097)
	days %= 146097
	if days > 36524 {
		days--
		gy += 100 * div(days, 36524)
		days %= 36524
		if days >= 365 {
			days++
		}
	}
	gy += 4 * div(days, 1461)
	days %= 1461
	if days > 365 {
		gy += div(days-1, 365)
		days = (days - 1) % 365
	}
	gd = days + 1
	leap := 28
	if (gy%4 == 0 && gy%100 != 0) || gy%400 == 0 {
		leap = 29
	}
	sal := [13]int{0, 31, leap, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31}
	gm = 0
	for gm < 13 && gd > sal[gm] {
		gd -= sal[gm]
		gm++
	}
	return gy, gm, gd
}

// MonthBounds returns the inclusive start and exclusive next-month start
// of the Jalali month containing t, in loc.
func MonthBounds(t time.Time, loc *time.Location) (from, next time.Time) {
	if loc == nil {
		loc = time.UTC
	}
	local := t.In(loc)
	jy, jm, _ := FromGregorian(local.Year(), int(local.Month()), local.Day())
	from = jalaliDate(jy, jm, 1, loc)
	njm := jm + 1
	njy := jy
	if njm > 12 {
		njm = 1
		njy++
	}
	next = jalaliDate(njy, njm, 1, loc)
	return from, next
}

// CurrentMonth returns inclusive [from, to] covering the current Jalali
// month of now in loc (to is the last instant of the month).
func CurrentMonth(now time.Time, loc *time.Location) (from, to time.Time) {
	from, next := MonthBounds(now, loc)
	return from, next.Add(-time.Nanosecond)
}

// PreviousMonth returns inclusive [from, to] covering the Jalali month immediately
// preceding now in loc (e.g. Mehr if now is in Aban, or Esfand of previous year if now is in Farvardin).
func PreviousMonth(now time.Time, loc *time.Location) (from, to time.Time) {
	if loc == nil {
		loc = time.UTC
	}
	local := now.In(loc)
	jy, jm, _ := FromGregorian(local.Year(), int(local.Month()), local.Day())
	pjm := jm - 1
	pjy := jy
	if pjm < 1 {
		pjm = 12
		pjy--
	}
	from = jalaliDate(pjy, pjm, 1, loc)
	next := jalaliDate(jy, jm, 1, loc)
	return from, next.Add(-time.Nanosecond)
}

func jalaliDate(jy, jm, jd int, loc *time.Location) time.Time {
	gy, gm, gd := ToGregorian(jy, jm, jd)
	return time.Date(gy, time.Month(gm), gd, 0, 0, 0, 0, loc)
}

// IsLeapYear reports whether jy is a Jalali leap year (Esfand has 30 days).
// Uses the 2820-year cycle algorithm (correct for year 1408 among others).
func IsLeapYear(jy int) bool {
	a := jy - 474
	if jy <= 0 {
		a = jy - 473
	}
	b := a%2820 + 474
	return ((b+38)*682)%2816 < 682
}

// DaysInMonth returns the number of days in Jalali month m of year jy.
func DaysInMonth(jy, m int) int {
	if m < 1 || m > 12 {
		return 0
	}
	if m <= 6 {
		return 31
	}
	if m <= 11 {
		return 30
	}
	if IsLeapYear(jy) {
		return 30
	}
	return 29
}

// ClampDay returns the last valid day of the month if day exceeds it.
func ClampDay(jy, m, d int) int {
	max := DaysInMonth(jy, m)
	if max <= 0 {
		return d
	}
	if d > max {
		return max
	}
	if d < 1 {
		return 1
	}
	return d
}

// AddMonths adds delta months to a Jalali date. If the day does not exist in
// the target month, it is clamped to the last valid day.
func AddMonths(y, m, d, delta int) (ny, nm, nd int) {
	total := (y*12 + (m - 1)) + delta
	ny = total / 12
	nm = total%12 + 1
	if nm <= 0 {
		nm += 12
		ny--
	}
	nd = ClampDay(ny, nm, d)
	return ny, nm, nd
}

// FromTime converts a civil time (in its Location) to a Jalali date.
func FromTime(t time.Time) Date {
	gy, gm, gd := t.Date()
	jy, jm, jd := FromGregorian(gy, int(gm), gd)
	return Date{Year: jy, Month: jm, Day: jd}
}

// ToTime converts a Jalali date to UTC midnight of the equivalent Gregorian day.
func ToTime(d Date) time.Time {
	gy, gm, gd := ToGregorian(d.Year, d.Month, d.Day)
	return time.Date(gy, time.Month(gm), gd, 0, 0, 0, 0, time.UTC)
}

// MonthsAgo returns the Gregorian instant that is exactly `months` Jalali months
// before t (same clock time), clamping the day when needed.
func MonthsAgo(t time.Time, months int) time.Time {
	jd := FromTime(t)
	y, m, d := AddMonths(jd.Year, jd.Month, jd.Day, -months)
	gy, gm, gd := ToGregorian(y, m, d)
	h, min, sec := t.Clock()
	ns := t.Nanosecond()
	return time.Date(gy, time.Month(gm), gd, h, min, sec, ns, t.Location())
}

// RetentionCutoff returns the earliest timestamp still within a Jalali retention
// window of `months` months ending at `now`.
func RetentionCutoff(now time.Time, months int) time.Time {
	if months <= 0 {
		months = 3
	}
	return MonthsAgo(now, months)
}
