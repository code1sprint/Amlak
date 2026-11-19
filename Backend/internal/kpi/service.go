package kpi

import (
	"context"
	"sort"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/deal"
	"github.com/soheil/amlak/backend/internal/permission"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/bizhours"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

const (
	scopeOrg      = "org"
	scopePersonal = "personal"
)

// PermissionChecker looks up module actions for the caller's role.
type PermissionChecker interface {
	HasPermission(ctx context.Context, role, module, action string) (bool, error)
}

type Service interface {
	Get(ctx context.Context, q Query) (*Response, error)
	EnsureIndexes(ctx context.Context) error
	Backfill(ctx context.Context) error
}

type service struct {
	repo  Repository
	perms PermissionChecker
}

func NewService(repo Repository, perms PermissionChecker) Service {
	return &service{repo: repo, perms: perms}
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) Backfill(ctx context.Context) error {
	return s.repo.Backfill(ctx)
}

func isManagerRole(role string) bool {
	return role == user.RoleSuperAdmin || role == user.RoleManager
}

func (s *service) canViewOrg(ctx context.Context) bool {
	role := requestctx.UserRole(ctx)
	if isManagerRole(role) {
		return true
	}
	if s.perms == nil {
		return false
	}
	ok, err := s.perms.HasPermission(ctx, role, permission.ModuleReports, permission.ActionViewOrg)
	return err == nil && ok
}

func (s *service) Get(ctx context.Context, q Query) (*Response, error) {
	from, to, err := resolveRange(q.From, q.To, time.Now())
	if err != nil {
		return nil, err
	}

	consultantID := strings.TrimSpace(q.ConsultantID)
	scope := scopeOrg
	if !s.canViewOrg(ctx) {
		consultantID = strings.TrimSpace(requestctx.UserID(ctx))
		scope = scopePersonal
	} else if consultantID != "" {
		scope = scopePersonal
	}

	includeBreakdown := scope == scopeOrg

	acts, actsByCons, err := s.repo.CountActivities(ctx, from, to, consultantID, includeBreakdown)
	if err != nil {
		return nil, err
	}

	props, propsByCons, err := s.repo.CountProperties(ctx, from, to, consultantID, includeBreakdown)
	if err != nil {
		return nil, err
	}

	dealsByType, dealsByCons, err := s.repo.ClosedDeals(ctx, from, to, consultantID, includeBreakdown)
	if err != nil {
		return nil, err
	}

	leads, err := s.repo.ListCohortLeads(ctx, from, to, consultantID)
	if err != nil {
		return nil, err
	}

	convertedOK, err := s.repo.ClosedDemandDealIDs(ctx, convertedDealIDs(leads))
	if err != nil {
		return nil, err
	}

	respTime, conv, estimated := computeLeadKPIs(leads, convertedOK)

	closeTimes, err := s.repo.ClosedDealCloseTimes(ctx, convertedDealIDs(leads))
	if err != nil {
		return nil, err
	}
	dealCycles, err := s.repo.ListClosedDealCycles(ctx, from, to, consultantID)
	if err != nil {
		return nil, err
	}
	fuOnTime, fuSample, fuExcluded, err := s.repo.CountFollowUpOnTime(ctx, from, to, consultantID)
	if err != nil {
		return nil, err
	}

	if acts == nil {
		acts = []TypeCount{}
	}
	if dealsByType == nil {
		dealsByType = emptyDealTypes()
	} else {
		dealsByType = fillDealTypes(dealsByType)
	}

	fromStr := "all"
	if !from.IsZero() {
		fromStr = from.UTC().Format(time.RFC3339)
	}

	out := &Response{
		From:                 fromStr,
		To:                   to.UTC().Format(time.RFC3339),
		Scope:                scope,
		ConsultantID:         consultantID,
		Estimated:            estimated,
		ActivitiesByType:     acts,
		PropertiesRegistered: PropertiesKPI{Count: props},
		ClosedDeals:          ClosedDealsKPI{ByType: dealsByType},
		ResponseTime:         respTime,
		Conversion:           conv,
		Funnel:               computeFunnel(leads),
		Cycle:                computeCycle(leads, closeTimes, dealCycles),
		FollowUpOnTime:       computeFollowUpOnTime(fuOnTime, fuSample, fuExcluded),
	}
	if includeBreakdown {
		out.ActivitiesByConsultant = actsByCons
		out.PropertiesRegistered.ByConsultant = propsByCons
		out.ClosedDeals.ByConsultant = dealsByCons
	}
	return out, nil
}

func emptyDealTypes() map[string]DealTypeKPI {
	return map[string]DealTypeKPI{
		deal.TypeSale:          {},
		deal.TypePreSale:       {},
		deal.TypeRent:          {},
		deal.TypeParticipation: {},
	}
}

func fillDealTypes(in map[string]DealTypeKPI) map[string]DealTypeKPI {
	out := emptyDealTypes()
	for k, v := range in {
		out[k] = v
	}
	return out
}

func convertedDealIDs(leads []cohortLead) []string {
	seen := map[string]struct{}{}
	var ids []string
	for _, l := range leads {
		id := strings.TrimSpace(l.ConvertedDealID)
		if id == "" {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		ids = append(ids, id)
	}
	return ids
}

func computeLeadKPIs(leads []cohortLead, convertedOK map[string]struct{}) (ResponseTimeKPI, ConversionKPI, bool) {
	cohort := int64(len(leads))
	var withVisit, withDeal, visitToDeal int64
	var estimated bool
	var delays []float64
	var onTime int64

	for _, l := range leads {
		if l.KPIEstimated {
			estimated = true
		}
		_, converted := convertedOK[strings.TrimSpace(l.ConvertedDealID)]
		if converted {
			withDeal++
		}
		if l.FirstVisitAt != nil {
			withVisit++
			if converted {
				visitToDeal++
			}
		}
		if l.FirstEffectiveContactAt == nil {
			continue
		}
		d := bizhours.WorkingDuration(l.CreatedAt, *l.FirstEffectiveContactAt)
		delays = append(delays, d.Minutes())
		if bizhours.FirstReplyOnTime(l.CreatedAt, *l.FirstEffectiveContactAt) {
			onTime++
		}
	}

	sample := int64(len(delays))
	rt := ResponseTimeKPI{
		SampleSize:             sample,
		ExcludedWithoutContact: cohort - sample,
	}
	if sample > 0 {
		rt.MedianMinutes = median(delays)
		rt.OnTimeRate = float64(onTime) / float64(sample)
	}

	conv := ConversionKPI{CohortSize: cohort}
	if cohort > 0 {
		conv.VisitRate = float64(withVisit) / float64(cohort)
		conv.DealRate = float64(withDeal) / float64(cohort)
	}
	if withVisit > 0 {
		conv.VisitToDealRate = float64(visitToDeal) / float64(withVisit)
	}
	return rt, conv, estimated
}

func median(values []float64) float64 {
	if len(values) == 0 {
		return 0
	}
	cp := append([]float64(nil), values...)
	sort.Float64s(cp)
	n := len(cp)
	if n%2 == 1 {
		return cp[n/2]
	}
	return (cp[n/2-1] + cp[n/2]) / 2
}
