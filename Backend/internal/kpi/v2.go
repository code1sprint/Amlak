package kpi

import (
	"math"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/pkg/jalali"
)

var funnelDropPairs = [][3]string{
	{"NEW_TO_CONTACTED", lead.StageNew, lead.StageContacted},
	{"CONTACTED_TO_INTERESTED", lead.StageContacted, lead.StageInterested},
	{"INTERESTED_TO_NEGOTIATION", lead.StageInterested, lead.StageNegotiation},
}

func emptyEntered() map[string]int64 {
	return map[string]int64{
		lead.StageNew:         0,
		lead.StageContacted:   0,
		lead.StageInterested:  0,
		lead.StageNegotiation: 0,
		lead.StageClosed:      0,
		lead.StageLost:        0,
	}
}

func computeFunnel(leads []cohortLead) FunnelKPI {
	entered := emptyEntered()
	var estimated bool
	var closedFromCohort, lostFromCohort int64
	var enteredNeg, closedFromNeg, lostFromNeg, openFromNeg int64

	for _, l := range leads {
		seen := map[string]struct{}{}
		for _, e := range l.StageHistory {
			if e.Estimated {
				estimated = true
			}
			if _, ok := seen[e.Stage]; ok {
				continue
			}
			seen[e.Stage] = struct{}{}
			entered[e.Stage]++
		}
		if _, ok := seen[lead.StageClosed]; ok {
			closedFromCohort++
		}
		if _, ok := seen[lead.StageLost]; ok {
			lostFromCohort++
		}
		if _, ok := seen[lead.StageNegotiation]; ok {
			enteredNeg++
			switch firstTerminalAfterNegotiation(l.StageHistory) {
			case lead.StageClosed:
				closedFromNeg++
			case lead.StageLost:
				lostFromNeg++
			default:
				openFromNeg++
			}
		}
	}

	dropOff := map[string]float64{}
	for _, pair := range funnelDropPairs {
		key, from, to := pair[0], pair[1], pair[2]
		denom := entered[from]
		if denom == 0 {
			continue
		}
		dropOff[key] = 1 - float64(entered[to])/float64(denom)
	}

	out := FunnelKPI{
		CohortSize: int64(len(leads)),
		Entered:    entered,
		DropOff:    dropOff,
		Estimated:  estimated,
	}
	if out.CohortSize > 0 {
		out.ClosedFromCohort = float64(closedFromCohort) / float64(out.CohortSize)
		out.LostFromCohort = float64(lostFromCohort) / float64(out.CohortSize)
	}
	if enteredNeg > 0 {
		out.ClosedFromNegotiation = float64(closedFromNeg) / float64(enteredNeg)
		out.LostFromNegotiation = float64(lostFromNeg) / float64(enteredNeg)
		out.OpenFromNegotiation = float64(openFromNeg) / float64(enteredNeg)
	}
	return out
}

func firstTerminalAfterNegotiation(hist []lead.StageHistoryEntry) string {
	negIdx := -1
	var negAt time.Time
	for i, e := range hist {
		if e.Stage != lead.StageNegotiation {
			continue
		}
		if negIdx < 0 || e.EnteredAt.Before(negAt) {
			negIdx = i
			negAt = e.EnteredAt
		}
	}
	if negIdx < 0 {
		return ""
	}
	bestIdx := -1
	for i, e := range hist {
		if e.Stage != lead.StageClosed && e.Stage != lead.StageLost {
			continue
		}
		if e.EnteredAt.Before(negAt) {
			continue
		}
		if e.EnteredAt.Equal(negAt) && i <= negIdx {
			continue
		}
		if bestIdx < 0 {
			bestIdx = i
			continue
		}
		best := hist[bestIdx]
		if e.EnteredAt.Before(best.EnteredAt) || (e.EnteredAt.Equal(best.EnteredAt) && i < bestIdx) {
			bestIdx = i
		}
	}
	if bestIdx < 0 {
		return ""
	}
	return hist[bestIdx].Stage
}

func computeCycle(leads []cohortLead, closeTimes map[string]time.Time, deals []closedDealCycle) CycleKPI {
	loc := jalali.Location()
	var leadDays, visitDays []float64
	var estimated bool

	for _, l := range leads {
		if l.FirstVisitAt != nil {
			if d, ok := calendarDaysIfValid(l.CreatedAt, *l.FirstVisitAt, loc); ok {
				visitDays = append(visitDays, d)
				if l.KPIEstimated {
					estimated = true
				}
			}
		}
		dealID := strings.TrimSpace(l.ConvertedDealID)
		if dealID == "" {
			continue
		}
		closedAt, ok := closeTimes[dealID]
		if !ok {
			continue
		}
		if d, ok := calendarDaysIfValid(l.CreatedAt, closedAt, loc); ok {
			leadDays = append(leadDays, d)
			if l.KPIEstimated {
				estimated = true
			}
		}
	}

	var dealDays, agreeLag, closeAfterAgree []float64
	for _, d := range deals {
		if days, ok := calendarDaysIfValid(d.CreatedAt, d.ClosedAt, loc); ok {
			dealDays = append(dealDays, days)
		}
		if d.AgreedAt == nil {
			continue
		}
		if days, ok := calendarDaysIfValid(d.CreatedAt, *d.AgreedAt, loc); ok {
			agreeLag = append(agreeLag, days)
		}
		if days, ok := calendarDaysIfValid(*d.AgreedAt, d.ClosedAt, loc); ok {
			closeAfterAgree = append(closeAfterAgree, days)
		}
	}

	return CycleKPI{
		LeadDaysMedian:            medianPtr(leadDays),
		VisitLagDaysMedian:        medianPtr(visitDays),
		DealDaysMedian:            medianPtr(dealDays),
		AgreeLagDaysMedian:        medianPtr(agreeLag),
		CloseAfterAgreeDaysMedian: medianPtr(closeAfterAgree),
		LeadSample:                int64(len(leadDays)),
		VisitSample:               int64(len(visitDays)),
		DealSample:                int64(len(dealDays)),
		Estimated:                 estimated,
	}
}

func calendarDaysIfValid(from, to time.Time, loc *time.Location) (float64, bool) {
	if from.IsZero() || to.IsZero() {
		return 0, false
	}
	d := jalali.CalendarDays(from, to, loc)
	if d < 0 {
		return 0, false
	}
	return d, true
}

func medianPtr(values []float64) *float64 {
	if len(values) == 0 {
		return nil
	}
	v := math.Round(median(values)*10) / 10
	return &v
}

func computeFollowUpOnTime(onTime, sample, excluded int64) FollowUpOnTimeKPI {
	out := FollowUpOnTimeKPI{
		SampleSize:         sample,
		ExcludedIncomplete: excluded,
	}
	if sample > 0 {
		out.OnTimeRate = float64(onTime) / float64(sample)
	}
	return out
}
