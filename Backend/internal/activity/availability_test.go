package activity

import (
	"testing"
	"time"
)

func TestFindFreeSlots_AfterBusyBlock(t *testing.T) {
	loc := time.FixedZone("IRST", 3*3600+30*60)
	windowStart := time.Date(2026, 9, 21, 8, 0, 0, 0, loc).UTC()
	windowEnd := time.Date(2026, 9, 21, 22, 0, 0, 0, loc).UTC()

	busyEnd := time.Date(2026, 9, 21, 17, 0, 0, 0, loc).UTC()
	busy := []timeInterval{{
		Start: time.Date(2026, 9, 21, 15, 30, 0, 0, loc).UTC(),
		End:   busyEnd,
	}}

	duration := 60 * time.Minute
	notBefore := busyEnd
	slots := findFreeSlots(busy, windowStart, windowEnd, duration, notBefore, 15*time.Minute, 5, loc)
	if len(slots) == 0 {
		t.Fatal("expected free slots after busy block")
	}
	first, err := time.Parse(time.RFC3339, slots[0].Start)
	if err != nil {
		t.Fatal(err)
	}
	firstLocal := first.In(loc)
	if firstLocal.Before(time.Date(2026, 9, 21, 17, 0, 0, 0, loc)) {
		t.Fatalf("first slot too early: %s", firstLocal)
	}
	end, _ := time.Parse(time.RFC3339, slots[0].End)
	if end.Sub(first) != duration {
		t.Fatalf("slot duration = %v, want %v", end.Sub(first), duration)
	}
	if slots[0].Label != "17:00" {
		t.Fatalf("label = %q, want 17:00 (local)", slots[0].Label)
	}
}

func TestOverlaps_EdgeCases(t *testing.T) {
	cases := []struct {
		name              string
		a0, a1, b0, b1    string
		want              bool
	}{
		{"partial overlap start inside", "10:00", "11:00", "10:30", "11:30", true},
		{"touching endpoints allowed", "10:00", "11:00", "11:00", "12:00", false},
		{"exact same window", "10:00", "11:00", "10:00", "11:00", true},
		{"new inside existing", "10:00", "12:00", "10:30", "11:30", true},
		{"new covers existing", "10:30", "11:30", "10:00", "12:00", true},
		{"before no overlap", "08:00", "09:00", "10:00", "11:00", false},
		{"exactly between two", "09:00", "10:00", "10:00", "11:00", false},
		{"end inside existing", "09:30", "10:30", "10:00", "11:00", true},
	}

	day := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	parse := func(hm string) time.Time {
		t0, err := time.Parse("15:04", hm)
		if err != nil {
			t.Fatal(err)
		}
		return time.Date(day.Year(), day.Month(), day.Day(), t0.Hour(), t0.Minute(), 0, 0, time.UTC)
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := overlaps(parse(tc.a0), parse(tc.a1), parse(tc.b0), parse(tc.b1))
			if got != tc.want {
				t.Fatalf("overlaps(%s-%s, %s-%s)=%v want %v", tc.a0, tc.a1, tc.b0, tc.b1, got, tc.want)
			}
			// Symmetry
			got2 := overlaps(parse(tc.b0), parse(tc.b1), parse(tc.a0), parse(tc.a1))
			if got2 != tc.want {
				t.Fatalf("symmetric overlaps failed: got %v want %v", got2, tc.want)
			}
		})
	}
}

func TestFindFreeSlots_BetweenBackToBackAndGap(t *testing.T) {
	loc := time.FixedZone("IRST", 3*3600+30*60)
	day := time.Date(2026, 9, 21, 0, 0, 0, 0, loc)
	at := func(h, m int) time.Time {
		return time.Date(day.Year(), day.Month(), day.Day(), h, m, 0, 0, loc).UTC()
	}
	busy := []timeInterval{
		{Start: at(17, 0), End: at(18, 0)},
		{Start: at(18, 30), End: at(19, 30)},
	}
	windowStart := at(8, 0)
	windowEnd := at(22, 0)
	duration := 60 * time.Minute

	// Proposed 18:00 conflicts with 18:30-19:30; suggestions should include 16:00 and 19:30.
	proposed := at(18, 0)
	raw := findFreeSlots(busy, windowStart, windowEnd, duration, windowStart, 15*time.Minute, 48, loc)
	ranked := rankSlotsByProximity(raw, proposed, 8)

	has := func(h, m int) bool {
		want := at(h, m)
		for _, s := range ranked {
			st, _ := time.Parse(time.RFC3339, s.Start)
			if st.Equal(want) {
				return true
			}
		}
		return false
	}
	if !has(16, 0) {
		t.Fatalf("expected suggestion 16:00 among %+v", ranked)
	}
	if !has(19, 30) {
		t.Fatalf("expected suggestion 19:30 among %+v", ranked)
	}
	// 18:00 itself must NOT be free (conflicts with 18:30).
	if has(18, 0) {
		t.Fatal("18:00 must not be suggested — overlaps 18:30-19:30")
	}
}

func TestFindFreeSlots_BackToBackChain(t *testing.T) {
	loc := time.UTC
	at := func(h int) time.Time {
		return time.Date(2026, 9, 21, h, 0, 0, 0, loc)
	}
	busy := []timeInterval{
		{Start: at(17), End: at(18)},
		{Start: at(18), End: at(19)},
		{Start: at(19), End: at(20)},
	}
	slots := findFreeSlots(busy, at(8), at(22), time.Hour, at(8), 15*time.Minute, 20, loc)
	for _, s := range slots {
		st, _ := time.Parse(time.RFC3339, s.Start)
		en, _ := time.Parse(time.RFC3339, s.End)
		for _, b := range busy {
			if overlaps(st, en, b.Start, b.End) {
				t.Fatalf("suggested %s-%s overlaps busy %s-%s", st, en, b.Start, b.End)
			}
		}
	}
}

func TestFilterFutureBusy_DropsPast(t *testing.T) {
	now := time.Date(2026, 9, 21, 16, 0, 0, 0, time.UTC)
	busy := []timeInterval{
		{Start: now.Add(-2 * time.Hour), End: now.Add(-time.Hour)}, // past
		{Start: now.Add(-30 * time.Minute), End: now.Add(30 * time.Minute)}, // ongoing
		{Start: now.Add(time.Hour), End: now.Add(2 * time.Hour)}, // future
	}
	got := filterFutureBusy(busy, now)
	if len(got) != 2 {
		t.Fatalf("len=%d want 2", len(got))
	}
	if got[0].End.Before(now) || !got[0].End.After(now) && got[0].End.Equal(now) {
		// first should be ongoing (end after now)
	}
	if !got[0].End.After(now) {
		t.Fatalf("first remaining should be ongoing, end=%s", got[0].End)
	}
}

func TestBuildDaySchedules_SkipsPastDaysAndMarksFreeBusy(t *testing.T) {
	loc := time.FixedZone("IRST", 3*3600+30*60)
	now := time.Date(2026, 9, 21, 10, 0, 0, 0, loc)
	anchor := now
	busy := []timeInterval{
		{
			Start: time.Date(2026, 9, 20, 15, 0, 0, 0, loc).UTC(), // yesterday — must not appear
			End:   time.Date(2026, 9, 20, 16, 0, 0, 0, loc).UTC(),
		},
		{
			Start: time.Date(2026, 9, 21, 15, 0, 0, 0, loc).UTC(),
			End:   time.Date(2026, 9, 21, 16, 0, 0, 0, loc).UTC(),
		},
	}
	meta := []BusyBlock{{
		ActivityID:  "a1",
		Title:       "بازدید",
		ScheduledAt: busy[1].Start.Format(time.RFC3339),
		EndsAt:      busy[1].End.Format(time.RFC3339),
		CustomerID:  "c1",
	}}
	days := buildDaySchedules(busy, meta, anchor, loc, now.UTC(), 2)
	if len(days) == 0 {
		t.Fatal("expected days")
	}
	if days[0].Date != "2026-09-21" {
		t.Fatalf("first day=%s want 2026-09-21", days[0].Date)
	}
	foundBusy := false
	for _, seg := range days[0].Segments {
		if seg.Kind == "busy" {
			foundBusy = true
			if seg.Title != "بازدید" {
				t.Fatalf("busy title=%q", seg.Title)
			}
			if seg.CustomerID != "c1" {
				t.Fatalf("customerId=%q", seg.CustomerID)
			}
		}
	}
	if !foundBusy {
		t.Fatal("expected a busy segment today")
	}
}

func TestOverlaps_DifferentDaysDoNotConflict(t *testing.T) {
	day1Start := time.Date(2026, 9, 21, 17, 0, 0, 0, time.UTC)
	day1End := time.Date(2026, 9, 21, 18, 0, 0, 0, time.UTC)
	day2Start := time.Date(2026, 9, 22, 17, 0, 0, 0, time.UTC)
	day2End := time.Date(2026, 9, 22, 18, 0, 0, 0, time.UTC)
	if overlaps(day1Start, day1End, day2Start, day2End) {
		t.Fatal("meetings on different days must not overlap")
	}
}

func TestOverlaps_NewCoversAndIdentical(t *testing.T) {
	// Edge case 4 from requirements: new fully covers existing
	existingStart := time.Date(2026, 9, 21, 18, 0, 0, 0, time.UTC)
	existingEnd := time.Date(2026, 9, 21, 20, 0, 0, 0, time.UTC)
	newStart := time.Date(2026, 9, 21, 17, 0, 0, 0, time.UTC)
	newEnd := time.Date(2026, 9, 21, 21, 0, 0, 0, time.UTC)
	if !overlaps(newStart, newEnd, existingStart, existingEnd) {
		t.Fatal("covering range must overlap")
	}
}
