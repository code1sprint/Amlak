// Package bizhours implements KPI v1 working-time math.
// Hours: Asia/Tehran, Saturday–Thursday 09:00–18:00. Friday and outside
// hours do not count. Official holidays are out of scope for v1.
package bizhours

import "time"

const (
	LocationName  = "Asia/Tehran"
	WorkStartHour = 9
	WorkEndHour   = 18
	SLAFirstReply = 2 * time.Hour
)

// Location returns Asia/Tehran, or a fixed +03:30 zone if tzdata is missing.
func Location() *time.Location {
	loc, err := time.LoadLocation(LocationName)
	if err != nil {
		return time.FixedZone("IRST", 3*3600+30*60)
	}
	return loc
}

func isWorkday(t time.Time) bool {
	return t.Weekday() != time.Friday
}

func workWindow(day time.Time, loc *time.Location) (start, end time.Time) {
	y, m, d := day.In(loc).Date()
	start = time.Date(y, m, d, WorkStartHour, 0, 0, 0, loc)
	end = time.Date(y, m, d, WorkEndHour, 0, 0, 0, loc)
	return start, end
}

func startOfDay(t time.Time, loc *time.Location) time.Time {
	y, m, d := t.In(loc).Date()
	return time.Date(y, m, d, 0, 0, 0, 0, loc)
}

func maxTime(a, b time.Time) time.Time {
	if a.After(b) {
		return a
	}
	return b
}

func minTime(a, b time.Time) time.Time {
	if a.Before(b) {
		return a
	}
	return b
}

// WorkingDuration is the overlapping business time between start and end.
func WorkingDuration(start, end time.Time) time.Duration {
	loc := Location()
	start = start.In(loc)
	end = end.In(loc)
	if !end.After(start) {
		return 0
	}

	var total time.Duration
	day := startOfDay(start, loc)
	last := startOfDay(end, loc)
	for !day.After(last) {
		if isWorkday(day) {
			winStart, winEnd := workWindow(day, loc)
			segStart := maxTime(start, winStart)
			segEnd := minTime(end, winEnd)
			if segEnd.After(segStart) {
				total += segEnd.Sub(segStart)
			}
		}
		day = day.AddDate(0, 0, 1)
	}
	return total
}

// OnTime reports whether the working delay from start to end is at most max.
func OnTime(start, end time.Time, max time.Duration) bool {
	if max <= 0 {
		max = SLAFirstReply
	}
	return WorkingDuration(start, end) <= max
}

// FirstReplyOnTime is firstEffectiveContactAt − createdAt ≤ 2 business hours.
func FirstReplyOnTime(createdAt, firstEffectiveContactAt time.Time) bool {
	return OnTime(createdAt, firstEffectiveContactAt, SLAFirstReply)
}
