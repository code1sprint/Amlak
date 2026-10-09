package livelocation

import "time"

// ShouldSample decides whether a live update should be persisted to Mongo.
// Sampling is by time OR meaningful distance (whichever triggers first).
func ShouldSample(last *HistoryPoint, lat, lng float64, ts time.Time, minInterval time.Duration, minDistanceM float64) bool {
	if last == nil {
		return true
	}
	if minInterval > 0 && ts.Sub(last.Timestamp) >= minInterval {
		return true
	}
	if minDistanceM > 0 && HaversineMeters(last.Lat, last.Lng, lat, lng) >= minDistanceM {
		return true
	}
	return false
}

// DownsampleHistory reduces points for map polylines while keeping endpoints.
func DownsampleHistory(points []HistoryPoint, maxPoints int) ([]HistoryPoint, bool) {
	if maxPoints <= 2 || len(points) <= maxPoints {
		return points, false
	}
	out := make([]HistoryPoint, 0, maxPoints)
	out = append(out, points[0])
	step := float64(len(points)-1) / float64(maxPoints-1)
	for i := 1; i < maxPoints-1; i++ {
		idx := int(float64(i) * step)
		if idx <= 0 {
			idx = 1
		}
		if idx >= len(points)-1 {
			idx = len(points) - 2
		}
		out = append(out, points[idx])
	}
	out = append(out, points[len(points)-1])
	return out, true
}
