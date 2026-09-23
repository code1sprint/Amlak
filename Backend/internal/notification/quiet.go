package notification

import (
	"strconv"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/pkg/bizhours"
)

func locationFor(name string) *time.Location {
	name = strings.TrimSpace(name)
	if name == "" {
		name = DefaultTimezone
	}
	loc, err := time.LoadLocation(name)
	if err != nil {
		return bizhours.Location()
	}
	return loc
}

func parseHHMM(raw string) (int, bool) {
	raw = strings.TrimSpace(raw)
	parts := strings.Split(raw, ":")
	if len(parts) != 2 {
		return 0, false
	}
	h, err1 := strconv.Atoi(parts[0])
	m, err2 := strconv.Atoi(parts[1])
	if err1 != nil || err2 != nil || h < 0 || h > 23 || m < 0 || m > 59 {
		return 0, false
	}
	return h*60 + m, true
}

// InDeliveryWindow reports whether t falls inside the user's active push window.
// When quiet hours are disabled, always true.
func InDeliveryWindow(q QuietHours, t time.Time) bool {
	if !q.Enabled {
		return true
	}
	loc := locationFor(q.Timezone)
	local := t.In(loc)
	wd := int(local.Weekday())
	allowed := false
	for _, d := range q.Days {
		if d == wd {
			allowed = true
			break
		}
	}
	if !allowed {
		return false
	}
	start, ok1 := parseHHMM(q.Start)
	end, ok2 := parseHHMM(q.End)
	if !ok1 || !ok2 {
		start, _ = parseHHMM(DefaultQuietStart)
		end, _ = parseHHMM(DefaultQuietEnd)
	}
	nowM := local.Hour()*60 + local.Minute()
	if end <= start {
		// overnight window (not the default, but honor override)
		return nowM >= start || nowM < end
	}
	return nowM >= start && nowM < end
}
