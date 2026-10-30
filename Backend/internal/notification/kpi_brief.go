package notification

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"strings"
	"time"

	"go.uber.org/zap"
)

// templateKPI is a loose decode of GET /reports/kpi for fallback copy (no LLM).
type templateKPI struct {
	Estimated            bool `json:"estimated"`
	PropertiesRegistered struct {
		Count int64 `json:"count"`
	} `json:"propertiesRegistered"`
	ClosedDeals struct {
		ByType map[string]struct {
			Count      int64   `json:"count"`
			VolumeRial float64 `json:"volumeRial"`
		} `json:"byType"`
	} `json:"closedDeals"`
	ResponseTime struct {
		MedianMinutes float64 `json:"medianMinutes"`
		OnTimeRate    float64 `json:"onTimeRate"`
		SampleSize    int64   `json:"sampleSize"`
	} `json:"responseTime"`
	Conversion struct {
		CohortSize int64   `json:"cohortSize"`
		VisitRate  float64 `json:"visitRate"`
		DealRate   float64 `json:"dealRate"`
	} `json:"conversion"`
	FollowUpOnTime struct {
		OnTimeRate float64 `json:"onTimeRate"`
		SampleSize int64   `json:"sampleSize"`
	} `json:"followUpOnTime"`
	ActivitiesByType []struct {
		Type  string `json:"type"`
		Count int64  `json:"count"`
	} `json:"activitiesByType"`
}

// TemplateKPIBrief builds a short Persian inbox brief from precomputed KPI JSON.
func TemplateKPIBrief(kpiJSON []byte) (title, body string) {
	title = "بریف صبح هوش مصنوعی"
	var k templateKPI
	if err := json.Unmarshal(kpiJSON, &k); err != nil {
		return title, "خلاصه با هوش مصنوعی از شاخص‌های ماه جاری در گزارش‌ها در دسترس است."
	}

	var closedCount int64
	var volume float64
	for _, row := range k.ClosedDeals.ByType {
		closedCount += row.Count
		volume += row.VolumeRial
	}
	var actTotal int64
	for _, row := range k.ActivitiesByType {
		actTotal += row.Count
	}

	parts := make([]string, 0, 4)
	if k.ResponseTime.SampleSize > 0 {
		parts = append(parts, fmt.Sprintf(
			"پاسخ اول میانه %s دقیقه با نرخ به‌موقع %s٪ (نمونه %s)",
			fmtFloat(k.ResponseTime.MedianMinutes),
			fmtPct(k.ResponseTime.OnTimeRate),
			persianCount(int(k.ResponseTime.SampleSize)),
		))
	}
	if k.Conversion.CohortSize > 0 {
		parts = append(parts, fmt.Sprintf(
			"در کوهورت، بازدید %s٪ و تبدیل به معامله %s٪",
			fmtPct(k.Conversion.VisitRate),
			fmtPct(k.Conversion.DealRate),
		))
	}
	if closedCount > 0 {
		if volume > 0 {
			parts = append(parts, fmt.Sprintf(
				"%s معامله بسته‌شده با حجم حدود %s ریال",
				persianCount(int(closedCount)),
				fmtCompactRial(volume),
			))
		} else {
			parts = append(parts, fmt.Sprintf("%s معامله بسته‌شده", persianCount(int(closedCount))))
		}
	}
	if k.FollowUpOnTime.SampleSize > 0 {
		parts = append(parts, fmt.Sprintf(
			"پیگیری به‌موقع %s٪",
			fmtPct(k.FollowUpOnTime.OnTimeRate),
		))
	}
	if len(parts) == 0 {
		body = fmt.Sprintf(
			"خلاصه با هوش مصنوعی از ماه جاری: %s فعالیت و %s فایل جدید. جزئیات در گزارش‌ها.",
			persianCount(int(actTotal)),
			persianCount(int(k.PropertiesRegistered.Count)),
		)
	} else {
		body = "خلاصه با هوش مصنوعی از عملکرد ماه جاری: " + strings.Join(parts, "؛ ") + "."
		if k.Estimated {
			body += " بخشی از شاخص‌ها تخمینی است."
		}
	}
	return title, clampRunes(body, KPIBriefBodyMax)
}

func fmtPct(rate float64) string {
	if rate < 0 {
		rate = 0
	}
	if rate > 1 {
		return fmtFloat(rate)
	}
	return fmtFloat(rate * 100)
}

func fmtFloat(v float64) string {
	if math.IsNaN(v) || math.IsInf(v, 0) {
		return "0"
	}
	rounded := math.Round(v*10) / 10
	if math.Abs(rounded-math.Round(rounded)) < 1e-9 {
		return persianCount(int(math.Round(rounded)))
	}
	return fmt.Sprintf("%.1f", rounded)
}

func fmtCompactRial(v float64) string {
	if v <= 0 {
		return "0"
	}
	switch {
	case v >= 1e12:
		return fmtFloat(v/1e12) + " هزار میلیارد"
	case v >= 1e9:
		return fmtFloat(v/1e9) + " میلیارد"
	case v >= 1e6:
		return fmtFloat(v/1e6) + " میلیون"
	default:
		return persianCount(int(math.Round(v)))
	}
}

func (s *service) SetKPIBriefSource(src KPIBriefSource) { s.kpiBriefSrc = src }
func (s *service) SetKPIBriefAI(ai KPIBriefAI)          { s.kpiBriefAI = ai }

func (s *service) SetKPIBriefSchedule(afterHour, afterMinute int) {
	if afterHour < 0 || afterHour > 23 {
		afterHour = 9
	}
	if afterMinute < 0 || afterMinute > 59 {
		afterMinute = 0
	}
	s.kpiBriefAfterHour = afterHour
	s.kpiBriefAfterMinute = afterMinute
}

// kpiBriefClock is overridable in tests.
var kpiBriefClock = func() time.Time { return time.Now().UTC() }

func (s *service) ProcessKPIBrief(ctx context.Context) (int, error) {
	if s.managers == nil || s.kpiBriefSrc == nil {
		return 0, nil
	}
	now := kpiBriefClock()
	if !kpiBriefDue(now, s.kpiBriefAfterHour, s.kpiBriefAfterMinute) {
		return 0, nil
	}

	day := tehranDate(now)
	s.kpiBriefMu.Lock()
	if s.kpiBriefLastDate == day {
		s.kpiBriefMu.Unlock()
		return 0, nil
	}
	s.kpiBriefMu.Unlock()

	ids, err := s.managers.ListManagerIDs(ctx)
	if err != nil {
		return 0, err
	}
	if len(ids) == 0 {
		return 0, nil
	}

	kpiJSON, err := s.kpiBriefSrc.OrgKPIJSON(ctx)
	if err != nil {
		return 0, err
	}
	if len(kpiJSON) == 0 {
		return 0, nil
	}

	title, body, source := "", "", "template"
	if s.kpiBriefAI != nil {
		t, b, model, aiErr := s.kpiBriefAI.KPIBrief(ctx, kpiJSON)
		if aiErr == nil && strings.TrimSpace(b) != "" {
			title, body = t, b
			source = "llm"
			if strings.TrimSpace(model) != "" {
				source = "llm:" + model
			}
		} else if aiErr != nil && s.log != nil {
			s.log.Warn("kpi brief AI failed; using template", zap.Error(aiErr))
		}
	}
	if strings.TrimSpace(body) == "" {
		title, body = TemplateKPIBrief(kpiJSON)
		source = "template"
	}

	n := 0
	for _, mid := range ids {
		if err := s.Emit(ctx, ManagerKPIBrief(mid, title, body, source, now)); err != nil {
			if s.log != nil {
				s.log.Warn("kpi brief emit failed", zap.String("userId", mid), zap.Error(err))
			}
			continue
		}
		n++
	}

	if n > 0 {
		s.kpiBriefMu.Lock()
		s.kpiBriefLastDate = day
		s.kpiBriefMu.Unlock()
	}

	return n, nil
}
