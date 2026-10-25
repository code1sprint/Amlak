package kpi

import (
	"strings"
	"time"

	"github.com/soheil/amlak/backend/pkg/bizhours"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/jalali"
)

func resolveRange(fromRaw, toRaw string, now time.Time) (from, to time.Time, err error) {
	loc := bizhours.Location()
	fromRaw = strings.TrimSpace(fromRaw)
	toRaw = strings.TrimSpace(toRaw)

	if fromRaw == "" && toRaw == "" {
		from, to = jalali.CurrentMonth(now, loc)
		return from.UTC(), to.UTC(), nil
	}

	if strings.EqualFold(fromRaw, "all") || strings.EqualFold(fromRaw, "all_time") {
		from = time.Time{}
		if toRaw != "" {
			to, err = parseBound(toRaw, loc, true)
			if err != nil {
				return time.Time{}, time.Time{}, err
			}
			return from, to.UTC(), nil
		}
		return from, now.UTC(), nil
	}

	if strings.EqualFold(fromRaw, "prev_month") || strings.EqualFold(fromRaw, "last_month") {
		from, to = jalali.PreviousMonth(now, loc)
		return from.UTC(), to.UTC(), nil
	}

	if fromRaw == "" || toRaw == "" {
		return time.Time{}, time.Time{}, errormap.New(400, "هر دو پارامتر from و to لازم است", errormap.ErrValidation)
	}

	from, err = parseBound(fromRaw, loc, false)
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	to, err = parseBound(toRaw, loc, true)
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	if to.Before(from) {
		return time.Time{}, time.Time{}, errormap.New(400, "بازهٔ تاریخ نامعتبر است", errormap.ErrValidation)
	}
	return from.UTC(), to.UTC(), nil
}

func parseBound(raw string, loc *time.Location, endOfDay bool) (time.Time, error) {
	if t, err := time.Parse(time.RFC3339, raw); err == nil {
		return t, nil
	}
	if t, err := time.ParseInLocation("2006-01-02", raw, loc); err == nil {
		if endOfDay {
			return t.Add(24*time.Hour - time.Nanosecond), nil
		}
		return t, nil
	}
	return time.Time{}, errormap.New(400, "تاریخ نامعتبر است", errormap.ErrValidation)
}
