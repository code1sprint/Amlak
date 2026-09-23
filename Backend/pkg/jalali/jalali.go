// Package jalali provides Persian (Jalali / Shamsi) calendar helpers.
// Month lengths: 1–6 = 31 days, 7–11 = 30 days, 12 = 29 (or 30 in leap years).
package jalali

import "time"

// Date is a calendar date in the Jalali system (no time-of-day).
type Date struct {
	Year  int
	Month int // 1–12
	Day   int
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
	jy, jm, jd := gregorianToJalali(gy, int(gm), gd)
	return Date{Year: jy, Month: jm, Day: jd}
}

// ToTime converts a Jalali date to UTC midnight of the equivalent Gregorian day.
func ToTime(d Date) time.Time {
	gy, gm, gd := jalaliToGregorian(d.Year, d.Month, d.Day)
	return time.Date(gy, time.Month(gm), gd, 0, 0, 0, 0, time.UTC)
}

// MonthsAgo returns the Gregorian instant that is exactly `months` Jalali months
// before t (same clock time), clamping the day when needed.
func MonthsAgo(t time.Time, months int) time.Time {
	jd := FromTime(t)
	y, m, d := AddMonths(jd.Year, jd.Month, jd.Day, -months)
	gy, gm, gd := jalaliToGregorian(y, m, d)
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

func gregorianToJalali(gy, gm, gd int) (jy, jm, jd int) {
	gdm := []int{0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334}
	gy2 := gy - 1600
	gm2 := gm - 1
	gd2 := gd - 1

	gDayNo := 365*gy2 + (gy2+3)/4 - (gy2+99)/100 + (gy2+399)/400
	gDayNo += gdm[gm2] + gd2
	if gm2 > 1 && ((gy%4 == 0 && gy%100 != 0) || gy%400 == 0) {
		gDayNo++
	}

	jDayNo := gDayNo - 79
	jNp := jDayNo / 12053
	jDayNo %= 12053
	jy = 979 + 33*jNp + 4*(jDayNo/1461)
	jDayNo %= 1461

	if jDayNo >= 366 {
		jy += (jDayNo - 1) / 365
		jDayNo = (jDayNo - 1) % 365
	}

	var jmOut int
	if jDayNo < 186 {
		jmOut = 1 + jDayNo/31
		jd = 1 + jDayNo%31
	} else {
		jmOut = 7 + (jDayNo-186)/30
		jd = 1 + (jDayNo-186)%30
	}
	return jy, jmOut, jd
}

func jalaliToGregorian(jy, jm, jd int) (gy, gm, gd int) {
	jy2 := jy - 979
	jm2 := jm - 1
	jd2 := jd - 1

	jDayNo := 365*jy2 + (jy2/33)*8 + (jy2%33+3)/4
	for i := 0; i < jm2; i++ {
		if i < 6 {
			jDayNo += 31
		} else {
			jDayNo += 30
		}
	}
	jDayNo += jd2

	gDayNo := jDayNo + 79

	gy = 1600 + 400*(gDayNo/146097)
	gDayNo %= 146097

	leap := true
	if gDayNo >= 36525 {
		gDayNo--
		gy += 100 * (gDayNo / 36524)
		gDayNo %= 36524
		if gDayNo >= 365 {
			gDayNo++
		} else {
			leap = false
		}
	}

	gy += 4 * (gDayNo / 1461)
	gDayNo %= 1461

	if gDayNo >= 366 {
		leap = false
		gDayNo--
		gy += gDayNo / 365
		gDayNo %= 365
	}

	gdm := []int{31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31}
	if leap {
		gdm[1] = 29
	}
	gm = 0
	for gDayNo >= gdm[gm] {
		gDayNo -= gdm[gm]
		gm++
	}
	gd = gDayNo + 1
	gm++
	return gy, gm, gd
}
