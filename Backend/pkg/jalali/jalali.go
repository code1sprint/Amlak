// Package jalali converts Gregorian dates to Solar Hijri (Jalali) and
// computes month bounds in a given location. Algorithm matches jalaali-js.
package jalali

import "time"

const LocationName = "Asia/Tehran"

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

func jalaliDate(jy, jm, jd int, loc *time.Location) time.Time {
	gy, gm, gd := ToGregorian(jy, jm, jd)
	return time.Date(gy, time.Month(gm), gd, 0, 0, 0, 0, loc)
}
