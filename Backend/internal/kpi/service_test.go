package kpi

import (
	"context"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/bizhours"
	"github.com/soheil/amlak/backend/pkg/jalali"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

func TestMedian(t *testing.T) {
	if got := median(nil); got != 0 {
		t.Fatalf("empty = %v", got)
	}
	if got := median([]float64{3, 1, 2}); got != 2 {
		t.Fatalf("odd = %v, want 2", got)
	}
	if got := median([]float64{1, 3, 2, 4}); got != 2.5 {
		t.Fatalf("even = %v, want 2.5", got)
	}
}

func TestResolveRange_DefaultJalaliMonth(t *testing.T) {
	loc := bizhours.Location()
	now := time.Date(2026, time.September, 23, 12, 0, 0, 0, loc)
	from, to, err := resolveRange("", "", now)
	if err != nil {
		t.Fatal(err)
	}
	if from.In(loc).Day() != 23 || from.In(loc).Month() != time.September {
		t.Fatalf("from = %v", from.In(loc))
	}
	if to.In(loc).Day() != 22 || to.In(loc).Month() != time.October {
		t.Fatalf("to = %v", to.In(loc))
	}
}

func TestResolveRange_AllTime(t *testing.T) {
	loc := bizhours.Location()
	now := time.Date(2026, time.October, 23, 12, 0, 0, 0, loc)
	from, to, err := resolveRange("all", "", now)
	if err != nil {
		t.Fatal(err)
	}
	if !from.IsZero() {
		t.Fatalf("expected zero from for all-time, got %v", from)
	}
	if !to.Equal(now.UTC()) {
		t.Fatalf("expected to=%v, got %v", now.UTC(), to)
	}
}

func TestResolveRange_PreviousMonth(t *testing.T) {
	loc := bizhours.Location()
	// 1 Aban 1405 -> Prev month should be Mehr 1405 (23 Sept to 22 Oct)
	now := time.Date(2026, time.October, 23, 12, 0, 0, 0, loc)
	from, to, err := resolveRange("prev_month", "", now)
	if err != nil {
		t.Fatal(err)
	}
	if from.In(loc).Day() != 23 || from.In(loc).Month() != time.September {
		t.Fatalf("from = %v, want 23 Sept", from.In(loc))
	}
	if to.In(loc).Day() != 22 || to.In(loc).Month() != time.October {
		t.Fatalf("to = %v, want 22 Oct", to.In(loc))
	}
}

func TestComputeLeadKPIs(t *testing.T) {
	loc := bizhours.Location()
	created := time.Date(2026, time.September, 26, 10, 0, 0, 0, loc)
	onTime := created.Add(30 * time.Minute)
	late := created.Add(3 * time.Hour)
	visit := created.Add(4 * time.Hour)

	leads := []cohortLead{
		{CreatedAt: created, FirstEffectiveContactAt: &onTime, FirstVisitAt: &visit, ConvertedDealID: "d1"},
		{CreatedAt: created, FirstEffectiveContactAt: &late, KPIEstimated: true},
		{CreatedAt: created},
	}
	ok := map[string]struct{}{"d1": {}}
	rt, conv, estimated := computeLeadKPIs(leads, ok)
	if !estimated {
		t.Fatal("expected estimated")
	}
	if rt.SampleSize != 2 || rt.ExcludedWithoutContact != 1 {
		t.Fatalf("response sample=%d excluded=%d", rt.SampleSize, rt.ExcludedWithoutContact)
	}
	if rt.OnTimeRate != 0.5 {
		t.Fatalf("onTimeRate=%v", rt.OnTimeRate)
	}
	if conv.CohortSize != 3 || conv.VisitRate != 1.0/3.0 || conv.DealRate != 1.0/3.0 {
		t.Fatalf("conversion %+v", conv)
	}
	if conv.VisitToDealRate != 1 {
		t.Fatalf("visitToDeal=%v", conv.VisitToDealRate)
	}
}

func hist(stages ...string) []lead.StageHistoryEntry {
	base := time.Date(2026, time.September, 1, 10, 0, 0, 0, time.UTC)
	out := make([]lead.StageHistoryEntry, 0, len(stages))
	for i, s := range stages {
		out = append(out, lead.StageHistoryEntry{
			Stage:     s,
			EnteredAt: base.Add(time.Duration(i) * time.Hour),
		})
	}
	return out
}

func TestFunnelDropOff_SkipPath(t *testing.T) {
	leads := []cohortLead{
		{StageHistory: hist(lead.StageNew, lead.StageNegotiation)},
		{StageHistory: hist(lead.StageNew, lead.StageContacted, lead.StageInterested)},
	}
	f := computeFunnel(leads)
	if f.CohortSize != 2 {
		t.Fatalf("cohort=%d", f.CohortSize)
	}
	if f.Entered[lead.StageNew] != 2 || f.Entered[lead.StageContacted] != 1 ||
		f.Entered[lead.StageInterested] != 1 || f.Entered[lead.StageNegotiation] != 1 {
		t.Fatalf("entered %+v", f.Entered)
	}
	if f.DropOff["NEW_TO_CONTACTED"] != 0.5 {
		t.Fatalf("NEW_TO_CONTACTED=%v, jump must count as drop-off from CONTACTED", f.DropOff["NEW_TO_CONTACTED"])
	}
	if _, ok := f.DropOff["NEW_TO_CONTACTED"]; !ok {
		t.Fatal("expected NEW_TO_CONTACTED")
	}
	if f.Entered[lead.StageContacted] != 1 {
		t.Fatal("skip path must not mark jumper as CONTACTED")
	}
}

func TestFunnel_TerminalFromNegotiation(t *testing.T) {
	leads := []cohortLead{
		{StageHistory: hist(lead.StageNew, lead.StageNegotiation, lead.StageClosed)},
		{StageHistory: hist(lead.StageNew, lead.StageNegotiation, lead.StageLost)},
		{StageHistory: hist(lead.StageNew, lead.StageNegotiation)},
		{StageHistory: hist(lead.StageNew, lead.StageClosed)},
	}
	f := computeFunnel(leads)
	if f.ClosedFromCohort != 0.5 || f.LostFromCohort != 0.25 {
		t.Fatalf("from cohort closed=%v lost=%v", f.ClosedFromCohort, f.LostFromCohort)
	}
	if f.ClosedFromNegotiation != 1.0/3.0 || f.LostFromNegotiation != 1.0/3.0 || f.OpenFromNegotiation != 1.0/3.0 {
		t.Fatalf("from negotiation closed=%v lost=%v open=%v", f.ClosedFromNegotiation, f.LostFromNegotiation, f.OpenFromNegotiation)
	}
}

func TestFunnel_DropOffOmittedWhenDenomZero(t *testing.T) {
	leads := []cohortLead{
		{StageHistory: hist(lead.StageNegotiation)},
	}
	f := computeFunnel(leads)
	if _, ok := f.DropOff["NEW_TO_CONTACTED"]; ok {
		t.Fatal("denom 0 must omit NEW_TO_CONTACTED")
	}
}

func TestCycleMedian(t *testing.T) {
	loc := jalali.Location()
	created := time.Date(2026, time.September, 20, 18, 0, 0, 0, loc)
	visit := time.Date(2026, time.September, 20, 22, 0, 0, 0, loc) // same day = 0
	close1 := time.Date(2026, time.September, 22, 9, 0, 0, 0, loc) // 2 days
	close2 := time.Date(2026, time.September, 24, 9, 0, 0, 0, loc) // 4 days
	close3 := time.Date(2026, time.September, 26, 9, 0, 0, 0, loc) // 6 days
	leads := []cohortLead{
		{CreatedAt: created, FirstVisitAt: &visit, ConvertedDealID: "d1"},
		{CreatedAt: created, ConvertedDealID: "d2", KPIEstimated: true},
		{CreatedAt: created, ConvertedDealID: "d3"},
		{CreatedAt: created}, // open — excluded from lead cycle
	}
	closeTimes := map[string]time.Time{"d1": close1, "d2": close2, "d3": close3}
	deals := []closedDealCycle{
		{CreatedAt: created, ClosedAt: close1, AgreedAt: ptrTime(time.Date(2026, time.September, 21, 10, 0, 0, 0, loc))},
		{CreatedAt: created, ClosedAt: close3},
	}
	c := computeCycle(leads, closeTimes, deals)
	if c.LeadSample != 3 || c.VisitSample != 1 || c.DealSample != 2 {
		t.Fatalf("samples lead=%d visit=%d deal=%d", c.LeadSample, c.VisitSample, c.DealSample)
	}
	if c.LeadDaysMedian == nil || *c.LeadDaysMedian != 4 {
		t.Fatalf("lead median=%v want 4", c.LeadDaysMedian)
	}
	if c.VisitLagDaysMedian == nil || *c.VisitLagDaysMedian != 0 {
		t.Fatalf("visit lag=%v want 0", c.VisitLagDaysMedian)
	}
	if c.DealDaysMedian == nil || *c.DealDaysMedian != 4 {
		t.Fatalf("deal median=%v want 4", c.DealDaysMedian)
	}
	if c.AgreeLagDaysMedian == nil || *c.AgreeLagDaysMedian != 1 {
		t.Fatalf("agree lag=%v", c.AgreeLagDaysMedian)
	}
	if !c.Estimated {
		t.Fatal("expected cycle estimated from kpiEstimated lead in sample")
	}
}

func TestFollowUpOnTimeRate(t *testing.T) {
	got := computeFollowUpOnTime(1, 2, 3)
	if got.OnTimeRate != 0.5 || got.SampleSize != 2 || got.ExcludedIncomplete != 3 {
		t.Fatalf("%+v", got)
	}
	empty := computeFollowUpOnTime(0, 0, 4)
	if empty.OnTimeRate != 0 || empty.SampleSize != 0 || empty.ExcludedIncomplete != 4 {
		t.Fatalf("empty %+v", empty)
	}
}

func TestIncompleteHistory_EstimatedFlag(t *testing.T) {
	created := time.Date(2026, time.January, 2, 10, 0, 0, 0, time.UTC)
	changed := created.Add(24 * time.Hour)
	rows := lead.IncompleteStageHistory(lead.StageNegotiation, created, &changed)
	leads := []cohortLead{{StageHistory: rows, KPIEstimated: true}}
	f := computeFunnel(leads)
	if !f.Estimated {
		t.Fatal("funnel must be estimated when backfill rows are used")
	}
	if f.Entered[lead.StageNew] != 1 || f.Entered[lead.StageNegotiation] != 1 {
		t.Fatalf("entered %+v", f.Entered)
	}
	if f.Entered[lead.StageContacted] != 0 || f.Entered[lead.StageInterested] != 0 {
		t.Fatal("backfill must not invent middle stages")
	}
}

func ptrTime(t time.Time) *time.Time { return &t }

type stubPerms struct {
	ok  bool
	err error
}

func (s stubPerms) HasPermission(_ context.Context, _, _, _ string) (bool, error) {
	return s.ok, s.err
}

func TestCanViewOrg(t *testing.T) {
	t.Parallel()
	cases := []struct {
		name string
		role string
		uid  string
		perm *stubPerms
		want bool
	}{
		{name: "manager_always", role: user.RoleManager, uid: "m1", want: true},
		{name: "super_admin_always", role: user.RoleSuperAdmin, uid: "sa", want: true},
		{name: "assistant_without_perm", role: user.RoleAssistant, uid: "a1", perm: &stubPerms{ok: false}, want: false},
		{name: "assistant_with_view_org", role: user.RoleAssistant, uid: "a1", perm: &stubPerms{ok: true}, want: true},
		{name: "consultant_with_view_org", role: user.RoleConsultant, uid: "c1", perm: &stubPerms{ok: true}, want: true},
		{name: "nil_perms_non_manager", role: user.RoleAssistant, uid: "a1", want: false},
	}
	for _, tc := range cases {
		tc := tc
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			var checker PermissionChecker
			if tc.perm != nil {
				checker = tc.perm
			}
			svc := &service{perms: checker}
			ctx := requestctx.WithUserRole(requestctx.WithUserID(context.Background(), tc.uid), tc.role)
			if got := svc.canViewOrg(ctx); got != tc.want {
				t.Fatalf("canViewOrg=%v, want %v", got, tc.want)
			}
		})
	}
}

