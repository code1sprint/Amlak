package match

import (
	"context"
	"sort"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/permission"
	"github.com/soheil/amlak/backend/internal/property"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

// LeadLoader loads a lead entity for matching.
type LeadLoader interface {
	FindByID(ctx context.Context, id string) (*lead.Lead, error)
}

// PropertyMatcher lists candidate properties for hard-filter matching.
type PropertyMatcher interface {
	ListForMatch(ctx context.Context, q property.MatchCandidatesQuery) ([]*property.Property, error)
}

// PermissionChecker looks up module actions for the caller's role.
type PermissionChecker interface {
	HasPermission(ctx context.Context, role, module, action string) (bool, error)
}

type Service interface {
	Suggest(ctx context.Context, leadID string, req SuggestRequest) (*SuggestResponse, error)
}

// LeadEmbedder embeds lead query text once per match (properties use precomputed vectors).
type LeadEmbedder interface {
	Embed(ctx context.Context, texts []string) (vectors [][]float64, model string, err error)
}

type service struct {
	leads     LeadLoader
	props     PropertyMatcher
	perms     PermissionChecker
	ai        AIExplainer
	embedder  LeadEmbedder
	aiEnabled bool
}

func NewService(leads LeadLoader, props PropertyMatcher, perms PermissionChecker) Service {
	return &service{leads: leads, props: props, perms: perms}
}

// ConfigureAI wires the optional M1 sidecar. aiEnabled is the default when
// the request omits includeAi; an explicit includeAi=true still calls when ai != nil.
func ConfigureAI(svc Service, ai AIExplainer, enabled bool) {
	if s, ok := svc.(*service); ok {
		s.ai = ai
		s.aiEnabled = enabled
		if client, ok := ai.(*Client); ok && client != nil {
			s.embedder = client
		}
	}
}

// ConfigureEmbedder sets the M3 lead-query embedder (usually the same AI Client).
func ConfigureEmbedder(svc Service, emb LeadEmbedder) {
	if s, ok := svc.(*service); ok {
		s.embedder = emb
	}
}

func (s *service) Suggest(ctx context.Context, leadID string, req SuggestRequest) (*SuggestResponse, error) {
	leadID = strings.TrimSpace(leadID)
	if leadID == "" {
		return nil, errormap.ErrBadRequest
	}

	l, err := s.leads.FindByID(ctx, leadID)
	if err != nil {
		return nil, err
	}
	viewerID := requestctx.UserID(ctx)
	viewerRole := requestctx.UserRole(ctx)
	if !lead.CanViewLead(viewerID, viewerRole, l.AssignedConsultantID) {
		return nil, errormap.New(403, "lead access denied", errormap.ErrForbidden)
	}
	if s.perms != nil {
		ok, err := s.perms.HasPermission(ctx, viewerRole, permission.ModuleProperties, permission.ActionView)
		if err != nil {
			return nil, err
		}
		if !ok {
			return nil, errormap.New(403, "properties view denied", errormap.ErrForbidden)
		}
	}

	limit := DefaultLimit
	if req.Limit != nil {
		limit = *req.Limit
	}
	if limit < 1 {
		limit = 1
	}
	if limit > MaxLimit {
		limit = MaxLimit
	}

	tol := DefaultTolerancePct
	if req.PriceTolerancePct != nil {
		tol = *req.PriceTolerancePct
	}
	if tol < 0 {
		tol = 0
	}
	if tol > 50 {
		tol = 50
	}

	includeReserved := false
	if req.IncludeReserved != nil {
		includeReserved = *req.IncludeReserved
	}
	statuses := []string{property.StatusAvailable}
	if includeReserved {
		statuses = append(statuses, property.StatusReserved)
	}

	dealTypes := DealTypesForIntent(l.Intent)
	if len(dealTypes) == 0 {
		return nil, errormap.New(400, "intent نامعتبر است", errormap.ErrValidation)
	}

	originalAreas := normalizePreferredAreas(l.PreferredAreas)
	expandedAreas := ExpandPreferredAreas(originalAreas, DefaultAreaSynonyms())

	scoreIn := ScoreInput{
		Intent:                 l.Intent,
		PropertyTypes:          append([]string(nil), l.PropertyTypes...),
		PreferredAreas:         append([]string(nil), expandedAreas...),
		PreferredAreasOriginal: append([]string(nil), originalAreas...),
		BudgetMin:              l.BudgetMin,
		BudgetMax:              l.BudgetMax,
		MortgageMax:            l.MortgageMax,
		RentMax:                l.RentMax,
		AreaMin:                l.AreaMin,
		AreaMax:                l.AreaMax,
		RoomsMin:               l.RoomsMin,
		TolerancePct:           tol,
		Now:                    time.Now().UTC(),
	}

	queryAreas := ExpandAreaQueryLabels(expandedAreas)
	q := property.MatchCandidatesQuery{
		DealTypes:      dealTypes,
		PropertyTypes:  ExpandPropertyTypes(l.PropertyTypes),
		Statuses:       statuses,
		PreferredAreas: queryAreas,
		MinArea:        l.AreaMin,
		MaxArea:        l.AreaMax,
		RoomsMin:       l.RoomsMin,
		Limit:          DefaultScanCap,
	}
	switch l.Intent {
	case lead.IntentBuy:
		buy := BuyBudgetBand(l.BudgetMin, l.BudgetMax, tol)
		// Always exclude zero-price SALE rows from the Mongo scan (matches hard filter).
		minPrice := 0.01
		if buy.SoftMin != nil && *buy.SoftMin > minPrice {
			q.MinPrice = buy.SoftMin
		} else {
			q.MinPrice = &minPrice
		}
		q.MaxPrice = buy.SoftMax
	case lead.IntentRent:
		rent := RentBudgetBand(l.MortgageMax, l.RentMax, tol)
		q.MaxMortgage = rent.SoftMortgageMax
		q.MaxRent = rent.SoftRentMax
	}

	items, err := s.props.ListForMatch(ctx, q)
	if err != nil {
		return nil, err
	}

	var kept []scoredRow
	for _, p := range items {
		if !PassesHardFilter(scoreIn, p, statuses, dealTypes) {
			continue
		}
		kept = append(kept, scoredRow{p: p, res: ScoreProperty(scoreIn, p)})
	}
	sortScoredRows(kept)

	meta := Meta{
		Scanned: len(kept),
		Engine:  EngineRulesV1,
	}
	if lead.BuyBudgetLooksLikeTypoScale(l.Intent, l.BudgetMin, l.BudgetMax) {
		meta.BudgetScaleIssue = "بودجه لید در مقیاس غیرواقعی است (احتمالاً واحد اشتباه). بودجه را به تومان اصلاح کنید."
	}
	if len(kept) == 0 {
		if counts, near, ok := s.diagnoseEmpty(ctx, scoreIn, statuses, dealTypes); ok {
			meta.RejectCounts = &counts
			if len(near) > 0 {
				meta.NearMisses = near
			}
		}
	}

	// Truncate by rules score first so flaky embed/AI cannot change the returned ID set.
	if len(kept) > limit {
		kept = kept[:limit]
	}

	// M3: soft cosine bonus only reorders within the already-chosen top-N.
	if s.embedder != nil && len(kept) > 0 {
		hasStored := false
		for _, row := range kept {
			if row.p != nil && len(row.p.Embedding) > 0 {
				hasStored = true
				break
			}
		}
		if hasStored {
			leadText := BuildLeadEmbedText(l)
			if strings.TrimSpace(leadText) != "" {
				vecs, _, err := s.embedder.Embed(ctx, []string{leadText})
				if err == nil && len(vecs) == 1 && len(vecs[0]) > 0 {
					var applied bool
					kept, applied = ApplyEmbedBonus(kept, vecs[0])
					meta.EmbedBonusApplied = applied
					if applied {
						sortScoredRows(kept)
					}
				}
			}
		}
	}

	candidates := make([]Candidate, 0, len(kept))
	for _, row := range kept {
		p := row.p
		reasons := row.res.Reasons
		if reasons == nil {
			reasons = []string{}
		}
		candidates = append(candidates, Candidate{
			PropertyID:   p.ID,
			Code:         p.Code,
			Title:        p.Title,
			PropertyType: p.PropertyType,
			DealType:     p.DealType,
			Status:       p.Status,
			Price:      p.Price,
			Mortgage:   p.Mortgage,
			Rent:       p.Rent,
			District:   p.District,
			City:       p.City,
			Area:       p.Area,
			Rooms:      p.Rooms,
			HasImages:  len(p.Images) > 0,
			Score:      row.res.Score,
			Reasons:    reasons,
		})
	}

	wantAI := shouldCallAI(s.ai != nil, s.aiEnabled, req.IncludeAi) && len(candidates) > 0

	if wantAI {
		summary := AILeadSummary{
			LeadID:         l.ID,
			Intent:         l.Intent,
			PreferredAreas: append([]string(nil), l.PreferredAreas...),
			PropertyTypes:  append([]string(nil), l.PropertyTypes...),
			BudgetMin:      l.BudgetMin,
			BudgetMax:      l.BudgetMax,
			MortgageMax:    l.MortgageMax,
			RentMax:        l.RentMax,
			AreaMin:        l.AreaMin,
			AreaMax:        l.AreaMax,
			RoomsMin:       l.RoomsMin,
			Notes:          l.Notes,
		}
		rulesCandidates := candidates
		aiRes, err := s.ai.Explain(ctx, summary, candidates)
		if err == nil && aiRes != nil {
			merged := MergeAIExplain(rulesCandidates, aiRes)
			// Defense in depth: never accept a shrunk/partial replacement.
			if sameIDSet(rulesCandidates, merged) {
				candidates = merged
				meta.Engine = EngineRulesV1LLM
				ms := aiRes.Latency.Milliseconds()
				meta.AiLatencyMs = &ms
			}
		}
		// On any AI failure/timeout/bad merge: keep rules candidates (never fewer).
		if len(candidates) < len(rulesCandidates) {
			candidates = rulesCandidates
			meta.Engine = EngineRulesV1
			meta.AiLatencyMs = nil
		}
	}

	meta.Returned = len(candidates)

	return &SuggestResponse{
		LeadID: l.ID,
		Criteria: CriteriaEcho{
			Intent:            l.Intent,
			DealTypes:         dealTypes,
			PropertyTypes:     append([]string(nil), l.PropertyTypes...),
			PreferredAreas:    append([]string(nil), originalAreas...),
			ExpandedAreas:     append([]string(nil), expandedAreas...),
			BudgetMin:         l.BudgetMin,
			BudgetMax:         l.BudgetMax,
			MortgageMax:       l.MortgageMax,
			RentMax:           l.RentMax,
			AreaMin:           l.AreaMin,
			AreaMax:           l.AreaMax,
			RoomsMin:          l.RoomsMin,
			PriceTolerancePct: tol,
			Statuses:          statuses,
		},
		Candidates: candidates,
		Meta:       meta,
	}, nil
}

func shouldCallAI(aiConfigured, envEnabled bool, includeAi *bool) bool {
	if !aiConfigured {
		return false
	}
	if includeAi != nil {
		return *includeAi
	}
	return envEnabled
}

const maxNearMisses = 3

// diagnoseEmpty tallies why hard filters removed candidates. When the lead has
// preferred areas, the pool is area-scoped first so rooms/budget/size dominate
// the tallies (not every unrelated district). Also collects up to 3 near-miss
// samples when type/rooms/size dominate.
func (s *service) diagnoseEmpty(ctx context.Context, scoreIn ScoreInput, statuses, dealTypes []string) (RejectCounts, []NearMiss, bool) {
	diagQ := property.MatchCandidatesQuery{
		DealTypes: dealTypes,
		Statuses:  statuses,
		Limit:     DefaultScanCap,
	}
	areaScoped := false
	if len(scoreIn.PreferredAreas) > 0 {
		diagQ.PreferredAreas = ExpandAreaQueryLabels(scoreIn.PreferredAreas)
		areaScoped = true
	}
	pool, err := s.props.ListForMatch(ctx, diagQ)
	if err != nil {
		return RejectCounts{}, nil, false
	}
	if len(pool) == 0 && len(diagQ.PreferredAreas) > 0 {
		// No district hits at all — broaden to status+dealType to surface area rejects.
		diagQ.PreferredAreas = nil
		areaScoped = false
		pool, err = s.props.ListForMatch(ctx, diagQ)
		if err != nil || len(pool) == 0 {
			return RejectCounts{}, nil, false
		}
	}
	if len(pool) == 0 {
		return RejectCounts{}, nil, false
	}
	counts := CountHardFilterRejects(scoreIn, pool, statuses, dealTypes)
	near := collectNearMisses(scoreIn, pool, statuses, dealTypes, counts, areaScoped)
	return counts, near, true
}

// collectNearMisses returns same-district (or area-scoped pool) apartments that
// failed only on type/rooms/size when those reasons dominate rejectCounts.
func collectNearMisses(
	in ScoreInput,
	pool []*property.Property,
	statuses, dealTypes []string,
	counts RejectCounts,
	areaScoped bool,
) []NearMiss {
	if counts.Examined == 0 {
		return nil
	}
	dom := dominantReject(counts)
	if dom != HardRejectType && dom != HardRejectRooms && dom != HardRejectSize {
		return nil
	}
	// Relax type / rooms / size one at a time depending on dominant reason.
	relaxed := in
	switch dom {
	case HardRejectType:
		relaxed.PropertyTypes = nil
	case HardRejectRooms:
		relaxed.RoomsMin = nil
	case HardRejectSize:
		relaxed.AreaMin = nil
		relaxed.AreaMax = nil
	}
	var out []NearMiss
	for _, p := range pool {
		if p == nil {
			continue
		}
		reason := HardFilterRejectReason(in, p, statuses, dealTypes)
		if reason != dom {
			continue
		}
		if !PassesHardFilter(relaxed, p, statuses, dealTypes) {
			continue
		}
		// Prefer APARTMENT near-misses when the lead asked for a rare type.
		if dom == HardRejectType && p.PropertyType != property.TypeApartment && len(out) > 0 {
			continue
		}
		if !areaScoped && len(in.PreferredAreas) > 0 && !AreaMatches(in.PreferredAreas, p.District, p.City) {
			continue
		}
		out = append(out, NearMiss{
			PropertyID:   p.ID,
			Code:         p.Code,
			Title:        p.Title,
			District:     p.District,
			PropertyType: p.PropertyType,
			Area:         p.Area,
			Rooms:        p.Rooms,
			Price:        p.Price,
			RejectReason: string(dom),
		})
		if len(out) >= maxNearMisses {
			break
		}
	}
	return out
}

func dominantReject(c RejectCounts) HardRejectReason {
	type pair struct {
		r HardRejectReason
		n int
	}
	pairs := []pair{
		{HardRejectType, c.Type},
		{HardRejectRooms, c.Rooms},
		{HardRejectSize, c.Size},
		{HardRejectBudget, c.Budget},
		{HardRejectArea, c.Area},
		{HardRejectStatus, c.Status},
		{HardRejectDealType, c.DealType},
	}
	best := HardRejectNone
	bestN := 0
	for _, p := range pairs {
		if p.n > bestN {
			bestN = p.n
			best = p.r
		}
	}
	return best
}

func normalizePreferredAreas(areas []string) []string {
	var out []string
	seen := make(map[string]struct{})
	for _, a := range areas {
		n := strings.TrimSpace(a)
		if n == "" {
			continue
		}
		key := strings.ToLower(n)
		if _, ok := seen[key]; ok {
			continue
		}
		seen[key] = struct{}{}
		out = append(out, n)
	}
	return out
}

// sortScoredRows is deterministic: score DESC, updatedAt DESC, property ID ASC.
func sortScoredRows(rows []scoredRow) {
	sort.SliceStable(rows, func(i, j int) bool {
		if rows[i].res.Score != rows[j].res.Score {
			return rows[i].res.Score > rows[j].res.Score
		}
		ti, tj := rows[i].p.UpdatedAt, rows[j].p.UpdatedAt
		if !ti.Equal(tj) {
			return ti.After(tj)
		}
		return rows[i].p.ID < rows[j].p.ID
	})
}
