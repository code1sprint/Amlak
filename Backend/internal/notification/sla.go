package notification

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/pkg/bizhours"
	"go.uber.org/zap"
)

const (
	slaWarnAfter  = 90 * time.Minute
	slaBreachAfter = bizhours.SLAFirstReply
)

func (s *service) ProcessSLA(ctx context.Context) (int, error) {
	if s.leads == nil {
		return 0, nil
	}
	now := time.Now().UTC()
	leads, err := s.leads.ListNewWithoutFirstContact(ctx, 500)
	if err != nil {
		return 0, err
	}
	n := 0
	breachByManager := 0
	for _, l := range leads {
		if strings.TrimSpace(l.ID) == "" {
			continue
		}
		worked := bizhours.WorkingDuration(l.CreatedAt, now)
		if worked >= slaBreachAfter {
			breachByManager++
			continue
		}
		if worked >= slaWarnAfter && strings.TrimSpace(l.AssignedConsultantID) != "" {
			if err := s.Emit(ctx, LeadSLAWarning(l.ID, l.AssignedConsultantID)); err != nil {
				if s.log != nil {
					s.log.Warn("sla warning emit failed", zap.String("leadId", l.ID), zap.Error(err))
				}
				continue
			}
			n++
		}
	}
	if breachByManager > 0 && s.managers != nil {
		ids, err := s.managers.ListManagerIDs(ctx)
		if err != nil && s.log != nil {
			s.log.Warn("list managers failed", zap.Error(err))
		} else {
			for _, mid := range ids {
				if err := s.Emit(ctx, LeadSLABreachDigest(mid, breachByManager, now)); err != nil {
					if s.log != nil {
						s.log.Warn("sla breach digest failed", zap.String("userId", mid), zap.Error(err))
					}
					continue
				}
				n++
			}
		}
	}
	return n, nil
}

func (s *service) ProcessMorningDigest(ctx context.Context) (int, error) {
	if s.managers == nil || s.digest == nil {
		return 0, nil
	}
	now := time.Now().UTC()
	if !morningDigestDue(now) {
		return 0, nil
	}
	counts, err := s.digest.CountYesterdayExceptions(ctx, now)
	if err != nil {
		return 0, err
	}
	if counts.SLABreaches == 0 && counts.LostLeads == 0 && counts.LostDeals == 0 && counts.SMSFailures == 0 {
		return 0, nil
	}
	ids, err := s.managers.ListManagerIDs(ctx)
	if err != nil {
		return 0, err
	}
	n := 0
	for _, mid := range ids {
		if err := s.Emit(ctx, ManagerMorningDigest(mid, counts, now)); err != nil {
			if s.log != nil {
				s.log.Warn("morning digest emit failed", zap.String("userId", mid), zap.Error(err))
			}
			continue
		}
		n++
	}
	return n, nil
}

func morningDigestDue(now time.Time) bool {
	loc := locationFor(DefaultTimezone)
	local := now.In(loc)
	if local.Weekday() == time.Friday {
		return false
	}
	return local.Hour() >= 9
}

// kpiBriefDue is true after the configured Asia/Tehran wall clock (inclusive),
// except Fridays (same off-day as morning digest). Independent of morningDigestDue.
func kpiBriefDue(now time.Time, afterHour, afterMinute int) bool {
	loc := locationFor(DefaultTimezone)
	local := now.In(loc)
	if local.Weekday() == time.Friday {
		return false
	}
	if afterHour < 0 || afterHour > 23 {
		afterHour = 9
	}
	if afterMinute < 0 || afterMinute > 59 {
		afterMinute = 0
	}
	mins := local.Hour()*60 + local.Minute()
	threshold := afterHour*60 + afterMinute
	return mins >= threshold
}
