package livelocation

import (
	"fmt"
	"math"
	"time"
)

const maxAccuracyMeters = 50000.0
const maxTimestampSkew = 5 * time.Minute

func ValidateUpdate(p UpdatePayload, now time.Time) error {
	if math.IsNaN(p.Lat) || math.IsInf(p.Lat, 0) || p.Lat < -90 || p.Lat > 90 {
		return fmt.Errorf("lat must be between -90 and 90")
	}
	if math.IsNaN(p.Lng) || math.IsInf(p.Lng, 0) || p.Lng < -180 || p.Lng > 180 {
		return fmt.Errorf("lng must be between -180 and 180")
	}
	if math.IsNaN(p.Accuracy) || math.IsInf(p.Accuracy, 0) || p.Accuracy < 0 || p.Accuracy > maxAccuracyMeters {
		return fmt.Errorf("accuracy must be between 0 and %.0f meters", maxAccuracyMeters)
	}
	if p.Timestamp <= 0 {
		return fmt.Errorf("timestamp is required")
	}
	ts := time.UnixMilli(p.Timestamp)
	if ts.After(now.Add(maxTimestampSkew)) {
		return fmt.Errorf("timestamp is in the future")
	}
	if ts.Before(now.Add(-24 * time.Hour)) {
		return fmt.Errorf("timestamp is too old")
	}
	return nil
}

// HaversineMeters returns great-circle distance in meters.
func HaversineMeters(lat1, lng1, lat2, lng2 float64) float64 {
	const earthRadius = 6371000.0
	φ1 := lat1 * math.Pi / 180
	φ2 := lat2 * math.Pi / 180
	Δφ := (lat2 - lat1) * math.Pi / 180
	Δλ := (lng2 - lng1) * math.Pi / 180
	a := math.Sin(Δφ/2)*math.Sin(Δφ/2) +
		math.Cos(φ1)*math.Cos(φ2)*math.Sin(Δλ/2)*math.Sin(Δλ/2)
	c := 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
	return earthRadius * c
}

func DeriveStatus(enabled bool, lastSeen time.Time, now time.Time, staleAfter, offlineAfter time.Duration) string {
	if !enabled {
		return StatusDisabled
	}
	if lastSeen.IsZero() {
		return StatusOffline
	}
	age := now.Sub(lastSeen)
	if age <= staleAfter {
		return StatusLive
	}
	if age <= offlineAfter {
		return StatusStale
	}
	return StatusOffline
}
