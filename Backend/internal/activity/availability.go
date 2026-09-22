package activity

import (
	"fmt"
	"sort"
	"time"
)

const (
	saWorkdayStartHour = 8
	saWorkdayEndHour   = 22
	saSuggestStep      = 15 * time.Minute
	saDaysAhead        = 7
	saSuggestScanLimit = 48
	saSuggestReturn    = 8
)

type timeInterval struct {
	Start time.Time
	End   time.Time
}

func overlaps(aStart, aEnd, bStart, bEnd time.Time) bool {
	// Half-open style: touching endpoints (newStart == existingEnd) is NOT overlap.
	return aStart.Before(bEnd) && bStart.Before(aEnd)
}

func mergeIntervals(items []timeInterval) []timeInterval {
	if len(items) == 0 {
		return nil
	}
	sort.Slice(items, func(i, j int) bool {
		return items[i].Start.Before(items[j].Start)
	})
	out := []timeInterval{items[0]}
	for _, cur := range items[1:] {
		last := &out[len(out)-1]
		if !cur.Start.After(last.End) {
			if cur.End.After(last.End) {
				last.End = cur.End
			}
			continue
		}
		out = append(out, cur)
	}
	return out
}

func roundUpToStep(t time.Time, step time.Duration) time.Time {
	if step <= 0 {
		return t
	}
	unix := t.Unix()
	stepSec := int64(step / time.Second)
	if stepSec <= 0 {
		return t
	}
	rem := unix % stepSec
	if rem == 0 && t.Nanosecond() == 0 {
		return t.Truncate(time.Second)
	}
	return time.Unix(unix-rem+stepSec, 0).UTC()
}

func absDuration(d time.Duration) time.Duration {
	if d < 0 {
		return -d
	}
	return d
}

func tehranLocation() *time.Location {
	loc, err := time.LoadLocation("Asia/Tehran")
	if err != nil {
		return time.FixedZone("IRST", 3*3600+30*60)
	}
	return loc
}

func formatSlotLabel(t time.Time, loc *time.Location) string {
	local := t.In(loc)
	return fmt.Sprintf("%02d:%02d", local.Hour(), local.Minute())
}

// findFreeSlots scans for gaps of at least `duration` within [windowStart, windowEnd),
// starting suggestions at/after `notBefore`, rounded to `step`.
func findFreeSlots(
	busy []timeInterval,
	windowStart, windowEnd time.Time,
	duration time.Duration,
	notBefore time.Time,
	step time.Duration,
	limit int,
	loc *time.Location,
) []FreeSlot {
	if limit <= 0 {
		limit = saSuggestReturn
	}
	if step <= 0 {
		step = saSuggestStep
	}
	if loc == nil {
		loc = time.UTC
	}
	merged := mergeIntervals(busy)
	cursor := windowStart
	if notBefore.After(cursor) {
		cursor = notBefore
	}
	cursor = roundUpToStep(cursor, step)

	var slots []FreeSlot
	mi := 0
	for cursor.Add(duration).Before(windowEnd) || cursor.Add(duration).Equal(windowEnd) {
		for mi < len(merged) && !merged[mi].End.After(cursor) {
			mi++
		}
		slotEnd := cursor.Add(duration)
		if mi < len(merged) && overlaps(cursor, slotEnd, merged[mi].Start, merged[mi].End) {
			next := roundUpToStep(merged[mi].End, step)
			if !next.After(cursor) {
				next = cursor.Add(step)
			}
			cursor = next
			continue
		}
		slots = append(slots, FreeSlot{
			Start: cursor.UTC().Format(time.RFC3339),
			End:   slotEnd.UTC().Format(time.RFC3339),
			Label: formatSlotLabel(cursor, loc),
		})
		if len(slots) >= limit {
			break
		}
		cursor = cursor.Add(step)
	}
	return slots
}

// rankSlotsByProximity sorts free slots by absolute distance to the proposed start.
func rankSlotsByProximity(slots []FreeSlot, proposed time.Time, limit int) []FreeSlot {
	if len(slots) == 0 {
		return slots
	}
	type ranked struct {
		slot FreeSlot
		dist time.Duration
		at   time.Time
	}
	items := make([]ranked, 0, len(slots))
	for _, s := range slots {
		at, err := time.Parse(time.RFC3339, s.Start)
		if err != nil {
			continue
		}
		items = append(items, ranked{slot: s, dist: absDuration(at.Sub(proposed)), at: at})
	}
	sort.SliceStable(items, func(i, j int) bool {
		if items[i].dist == items[j].dist {
			return items[i].at.Before(items[j].at)
		}
		return items[i].dist < items[j].dist
	})
	if limit <= 0 || limit > len(items) {
		limit = len(items)
	}
	out := make([]FreeSlot, 0, limit)
	for i := 0; i < limit; i++ {
		out = append(out, items[i].slot)
	}
	return out
}

// dayWindowInLoc returns local workday bounds covering `daysAhead` days from ref's local calendar day.
func dayWindowInLoc(ref time.Time, loc *time.Location, daysAhead int) (time.Time, time.Time) {
	if loc == nil {
		loc = time.UTC
	}
	if daysAhead < 0 {
		daysAhead = 0
	}
	local := ref.In(loc)
	startLocal := time.Date(local.Year(), local.Month(), local.Day(), saWorkdayStartHour, 0, 0, 0, loc)
	lastDay := startLocal.AddDate(0, 0, daysAhead)
	endLocal := time.Date(lastDay.Year(), lastDay.Month(), lastDay.Day(), saWorkdayEndHour, 0, 0, 0, loc)
	return startLocal.UTC(), endLocal.UTC()
}

// clipIntervalToDay returns the overlap of busy with [dayStart, dayEnd), or false if none.
func clipIntervalToDay(busy timeInterval, dayStart, dayEnd time.Time) (timeInterval, bool) {
	start := busy.Start
	end := busy.End
	if start.Before(dayStart) {
		start = dayStart
	}
	if end.After(dayEnd) {
		end = dayEnd
	}
	if !start.Before(end) {
		return timeInterval{}, false
	}
	return timeInterval{Start: start, End: end}, true
}

// buildDaySchedules builds free/busy timelines per local calendar day (today + future only).
// Busy rows stay as individual meetings (touching endpoints are not merged) so titles stay visible.
func buildDaySchedules(
	_ []timeInterval,
	meta []BusyBlock,
	anchor time.Time,
	loc *time.Location,
	now time.Time,
	daysAhead int,
) []SADaySchedule {
	if loc == nil {
		loc = time.UTC
	}
	if daysAhead < 0 {
		daysAhead = 0
	}

	type datedBusy struct {
		start, end time.Time
		block      BusyBlock
	}
	parsed := make([]datedBusy, 0, len(meta))
	for _, b := range meta {
		start, err1 := time.Parse(time.RFC3339, b.ScheduledAt)
		end, err2 := time.Parse(time.RFC3339, b.EndsAt)
		if err1 != nil || err2 != nil {
			continue
		}
		if !end.After(now) {
			continue
		}
		parsed = append(parsed, datedBusy{start: start, end: end, block: b})
	}
	sort.Slice(parsed, func(i, j int) bool {
		return parsed[i].start.Before(parsed[j].start)
	})

	anchorLocal := anchor.In(loc)
	todayLocal := now.In(loc)
	todayStart := time.Date(todayLocal.Year(), todayLocal.Month(), todayLocal.Day(), 0, 0, 0, 0, loc)

	firstDay := time.Date(anchorLocal.Year(), anchorLocal.Month(), anchorLocal.Day(), 0, 0, 0, 0, loc)
	if firstDay.Before(todayStart) {
		firstDay = todayStart
	}

	out := make([]SADaySchedule, 0, daysAhead+1)
	for d := 0; d <= daysAhead; d++ {
		day := firstDay.AddDate(0, 0, d)
		dayWorkStart := time.Date(day.Year(), day.Month(), day.Day(), saWorkdayStartHour, 0, 0, 0, loc)
		dayWorkEnd := time.Date(day.Year(), day.Month(), day.Day(), saWorkdayEndHour, 0, 0, 0, loc)

		cursor := dayWorkStart
		if day.Equal(todayStart) && now.After(cursor) {
			cursor = roundUpToStep(now.UTC(), saSuggestStep).In(loc)
			if cursor.Before(dayWorkStart) {
				cursor = dayWorkStart
			}
			if !cursor.Before(dayWorkEnd) {
				continue
			}
		}

		var dayItems []datedBusy
		for _, item := range parsed {
			clipped, ok := clipIntervalToDay(timeInterval{Start: item.start, End: item.end}, cursor, dayWorkEnd)
			if !ok {
				continue
			}
			dayItems = append(dayItems, datedBusy{start: clipped.Start, end: clipped.End, block: item.block})
		}

		segments := make([]SATimeSegment, 0, len(dayItems)*2+1)
		segCursor := cursor
		for _, item := range dayItems {
			if segCursor.Before(item.start) {
				segments = append(segments, SATimeSegment{
					Start: segCursor.UTC().Format(time.RFC3339),
					End:   item.start.UTC().Format(time.RFC3339),
					Kind:  "free",
				})
			}
			segments = append(segments, SATimeSegment{
				Start:        item.start.UTC().Format(time.RFC3339),
				End:          item.end.UTC().Format(time.RFC3339),
				Kind:         "busy",
				ActivityID:   item.block.ActivityID,
				Title:        item.block.Title,
				CustomerID:   item.block.CustomerID,
				ConsultantID: item.block.ConsultantID,
			})
			if item.end.After(segCursor) {
				segCursor = item.end
			}
		}
		if segCursor.Before(dayWorkEnd) {
			segments = append(segments, SATimeSegment{
				Start: segCursor.UTC().Format(time.RFC3339),
				End:   dayWorkEnd.UTC().Format(time.RFC3339),
				Kind:  "free",
			})
		}

		out = append(out, SADaySchedule{
			Date:     day.Format("2006-01-02"),
			Segments: segments,
		})
	}
	return out
}

// filterFutureBusy drops intervals that have already ended at/before now.
func filterFutureBusy(busy []timeInterval, now time.Time) []timeInterval {
	out := make([]timeInterval, 0, len(busy))
	for _, b := range busy {
		if b.End.After(now) {
			out = append(out, b)
		}
	}
	return out
}
