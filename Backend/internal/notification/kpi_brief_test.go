package notification

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"
)

func TestManagerKPIBrief_DedupeAndHref(t *testing.T) {
	now := time.Date(2026, 10, 11, 8, 0, 0, 0, time.UTC) // 11:30 Tehran roughly → same calendar day
	ev := ManagerKPIBrief("mgr1", "عنوان", "متن بریف", "template", now)
	if ev.Type != TypeManagerKPIBrief {
		t.Fatalf("type: %s", ev.Type)
	}
	if ev.Href != "/reports" {
		t.Fatalf("href: %s", ev.Href)
	}
	day := tehranDate(now)
	want := "kpi.brief:mgr1:" + day
	if ev.DedupeKey != want {
		t.Fatalf("dedupe: got %q want %q", ev.DedupeKey, want)
	}
	if len(ev.Recipients) != 1 || ev.Recipients[0] != "mgr1" {
		t.Fatalf("recipients: %#v", ev.Recipients)
	}
}

func TestManagerKPIBrief_Clamps(t *testing.T) {
	ev := ManagerKPIBrief("m", strings.Repeat("ت", 100), strings.Repeat("ب", 400), "", time.Now())
	if len([]rune(ev.Title)) > KPIBriefTitleMax {
		t.Fatalf("title too long: %d", len([]rune(ev.Title)))
	}
	if len([]rune(ev.Body)) > KPIBriefBodyMax {
		t.Fatalf("body too long: %d", len([]rune(ev.Body)))
	}
}

func TestTemplateKPIBrief_FromFixtureNumbers(t *testing.T) {
	raw := []byte(`{
		"responseTime":{"medianMinutes":45,"onTimeRate":0.72,"sampleSize":25},
		"conversion":{"cohortSize":40,"visitRate":0.35,"dealRate":0.1},
		"closedDeals":{"byType":{"SALE":{"count":2,"volumeRial":15000000000}}},
		"followUpOnTime":{"onTimeRate":0.8,"sampleSize":50},
		"propertiesRegistered":{"count":8},
		"activitiesByType":[{"type":"CALL","count":42}]
	}`)
	title, body := TemplateKPIBrief(raw)
	if title == "" || body == "" {
		t.Fatal("empty template")
	}
	if title != "بریف صبح هوش مصنوعی" {
		t.Fatalf("title %q", title)
	}
	if !strings.Contains(body, "هوش مصنوعی") {
		t.Fatalf("expected هوش مصنوعی in body: %s", body)
	}
	if !strings.Contains(body, "72") && !strings.Contains(body, "۷۲") {
		// persianCount uses ASCII digits today
		if !strings.Contains(body, "72") {
			t.Fatalf("expected on-time rate in body: %s", body)
		}
	}
	if !strings.Contains(body, "معامله") {
		t.Fatalf("expected closed deals mention: %s", body)
	}
}

func TestTemplateKPIBrief_InvalidJSON(t *testing.T) {
	title, body := TemplateKPIBrief([]byte(`not-json`))
	if title == "" || body == "" {
		t.Fatal("expected fallback copy")
	}
	if title != "بریف صبح هوش مصنوعی" {
		t.Fatalf("title %q", title)
	}
	if !strings.Contains(body, "هوش مصنوعی") {
		t.Fatalf("expected هوش مصنوعی in body: %s", body)
	}
}

type stubManagers struct{ ids []string }

func (s stubManagers) ListManagerIDs(context.Context) ([]string, error) { return s.ids, nil }

type stubKPISrc struct {
	raw []byte
	err error
}

func (s stubKPISrc) OrgKPIJSON(context.Context) ([]byte, error) { return s.raw, s.err }

type stubBriefAI struct {
	title, body, model string
	err                error
	calls              int
}

func (s *stubBriefAI) KPIBrief(context.Context, []byte) (string, string, string, error) {
	s.calls++
	return s.title, s.body, s.model, s.err
}

func withKPIBriefClock(t *testing.T, now time.Time) {
	t.Helper()
	prev := kpiBriefClock
	kpiBriefClock = func() time.Time { return now }
	t.Cleanup(func() { kpiBriefClock = prev })
}

func tehranMorningSaturday() time.Time {
	loc, err := time.LoadLocation(DefaultTimezone)
	if err != nil {
		loc = time.FixedZone("IRST", 3*3600+30*60)
	}
	// 2026-10-10 Saturday 10:00 Tehran
	return time.Date(2026, 10, 10, 10, 0, 0, 0, loc).UTC()
}

func TestProcessKPIBrief_TemplateFallbackAndEmit(t *testing.T) {
	now := tehranMorningSaturday()
	withKPIBriefClock(t, now)
	repo := newMemRepo()
	svc := NewService(repo, nil).(*service)
	svc.SetManagers(stubManagers{ids: []string{"mgr-a", "mgr-b"}})
	svc.SetKPIBriefSource(stubKPISrc{raw: []byte(`{
		"responseTime":{"medianMinutes":30,"onTimeRate":0.5,"sampleSize":10},
		"conversion":{"cohortSize":0},
		"closedDeals":{"byType":{}},
		"followUpOnTime":{"sampleSize":0},
		"propertiesRegistered":{"count":1},
		"activitiesByType":[]
	}`)})
	ai := &stubBriefAI{err: errors.New("down")}
	svc.SetKPIBriefAI(ai)

	n, err := svc.ProcessKPIBrief(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if n != 2 {
		t.Fatalf("emitted %d want 2", n)
	}
	if ai.calls != 1 {
		t.Fatalf("AI calls %d", ai.calls)
	}
	day := tehranDate(now)
	for _, id := range []string{"mgr-a", "mgr-b"} {
		found := false
		for _, row := range repo.inbox {
			if row.UserID == id && row.DedupeKey == "kpi.brief:"+id+":"+day {
				found = true
				if row.Type != TypeManagerKPIBrief {
					t.Fatalf("type %s", row.Type)
				}
				if row.Href != "/reports" {
					t.Fatalf("href %s", row.Href)
				}
				if row.Meta["source"] != "template" {
					t.Fatalf("source %#v", row.Meta["source"])
				}
			}
		}
		if !found {
			t.Fatalf("missing inbox for %s", id)
		}
	}
}

func TestProcessKPIBrief_UsesAIWhenAvailable(t *testing.T) {
	withKPIBriefClock(t, tehranMorningSaturday())
	repo := newMemRepo()
	svc := NewService(repo, nil).(*service)
	svc.SetManagers(stubManagers{ids: []string{"mgr-a"}})
	svc.SetKPIBriefSource(stubKPISrc{raw: []byte(`{"responseTime":{"sampleSize":1,"onTimeRate":1,"medianMinutes":1}}`)})
	svc.SetKPIBriefAI(&stubBriefAI{title: "بریف AI", body: "متن از مدل", model: "test-model"})

	n, err := svc.ProcessKPIBrief(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if n != 1 {
		t.Fatalf("emitted %d", n)
	}
	var row *Notification
	for _, x := range repo.inbox {
		row = x
	}
	if row == nil || row.Title != "بریف AI" || row.Body != "متن از مدل" {
		t.Fatalf("row %#v", row)
	}
	if row.Meta["source"] != "llm:test-model" {
		t.Fatalf("source %#v", row.Meta)
	}
}

func TestProcessKPIBrief_SkipsBeforeWindow(t *testing.T) {
	loc, _ := time.LoadLocation(DefaultTimezone)
	withKPIBriefClock(t, time.Date(2026, 10, 10, 8, 0, 0, 0, loc).UTC())
	repo := newMemRepo()
	svc := NewService(repo, nil).(*service)
	svc.SetManagers(stubManagers{ids: []string{"mgr-a"}})
	svc.SetKPIBriefSource(stubKPISrc{raw: []byte(`{"responseTime":{"sampleSize":1}}`)})
	n, err := svc.ProcessKPIBrief(context.Background())
	if err != nil || n != 0 {
		t.Fatalf("n=%d err=%v", n, err)
	}
}

func TestProcessKPIBrief_NoopWithoutSource(t *testing.T) {
	svc := NewService(newMemRepo(), nil).(*service)
	svc.SetManagers(stubManagers{ids: []string{"m"}})
	n, err := svc.ProcessKPIBrief(context.Background())
	if err != nil || n != 0 {
		t.Fatalf("n=%d err=%v", n, err)
	}
}

func TestMorningDigestDue_FridayOff(t *testing.T) {
	loc, err := time.LoadLocation(DefaultTimezone)
	if err != nil {
		t.Fatal(err)
	}
	// 2026-10-09 is Friday in Tehran
	fri := time.Date(2026, 10, 9, 10, 0, 0, 0, loc)
	if morningDigestDue(fri) {
		t.Fatal("Friday should be off")
	}
	sat := time.Date(2026, 10, 10, 9, 0, 0, 0, loc)
	if !morningDigestDue(sat) {
		t.Fatal("Saturday 09:00 should be due")
	}
	early := time.Date(2026, 10, 10, 8, 59, 0, 0, loc)
	if morningDigestDue(early) {
		t.Fatal("before 09:00 should not be due")
	}
}

func TestKPIBriefDue_AfterHourMinute(t *testing.T) {
	loc, err := time.LoadLocation(DefaultTimezone)
	if err != nil {
		t.Fatal(err)
	}
	sat := time.Date(2026, 10, 10, 17, 44, 0, 0, loc)
	if kpiBriefDue(sat, 17, 45) {
		t.Fatal("17:44 should be before 17:45")
	}
	if !kpiBriefDue(time.Date(2026, 10, 10, 17, 45, 0, 0, loc), 17, 45) {
		t.Fatal("17:45 should be due")
	}
	fri := time.Date(2026, 10, 9, 18, 0, 0, 0, loc)
	if kpiBriefDue(fri, 17, 45) {
		t.Fatal("Friday should be off")
	}
}

func TestProcessKPIBrief_RespectsCustomSchedule(t *testing.T) {
	loc, _ := time.LoadLocation(DefaultTimezone)
	withKPIBriefClock(t, time.Date(2026, 10, 10, 17, 44, 0, 0, loc).UTC())
	repo := newMemRepo()
	svc := NewService(repo, nil).(*service)
	svc.SetManagers(stubManagers{ids: []string{"mgr-a"}})
	svc.SetKPIBriefSchedule(17, 45)
	svc.SetKPIBriefSource(stubKPISrc{raw: []byte(`{"responseTime":{"sampleSize":1}}`)})
	n, err := svc.ProcessKPIBrief(context.Background())
	if err != nil || n != 0 {
		t.Fatalf("before window: n=%d err=%v", n, err)
	}
	withKPIBriefClock(t, time.Date(2026, 10, 10, 17, 45, 0, 0, loc).UTC())
	n, err = svc.ProcessKPIBrief(context.Background())
	if err != nil || n != 1 {
		t.Fatalf("at window: n=%d err=%v", n, err)
	}
}
