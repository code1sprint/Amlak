package lead

import (
	"testing"
	"time"
)

func TestStageHistory_JumpNewToNegotiation(t *testing.T) {
	created := time.Date(2026, time.September, 1, 9, 0, 0, 0, time.UTC)
	l := &Lead{Stage: StageNew, CreatedAt: created}
	AppendStageHistory(l, StageNew, "u1", created, false)

	later := created.Add(2 * time.Hour)
	RecordStageChange(l, StageNegotiation, "u1", later)

	if l.Stage != StageNegotiation {
		t.Fatalf("stage = %s", l.Stage)
	}
	if l.StageChangedAt == nil || !l.StageChangedAt.Equal(later) {
		t.Fatalf("stageChangedAt = %v", l.StageChangedAt)
	}
	if len(l.StageHistory) != 2 {
		t.Fatalf("history len = %d, want 2 (NEW + NEGOTIATION)", len(l.StageHistory))
	}
	if l.StageHistory[0].Stage != StageNew || l.StageHistory[1].Stage != StageNegotiation {
		t.Fatalf("history stages = %s → %s", l.StageHistory[0].Stage, l.StageHistory[1].Stage)
	}
	for _, e := range l.StageHistory {
		if e.Stage == StageContacted || e.Stage == StageInterested {
			t.Fatalf("jump must not invent middle stage %s", e.Stage)
		}
		if e.Estimated {
			t.Fatal("live history must not be estimated")
		}
	}
}

func TestRecordStageChange_NoRewriteOnSameStage(t *testing.T) {
	now := time.Now().UTC()
	l := &Lead{Stage: StageNew}
	AppendStageHistory(l, StageNew, "u1", now, false)
	RecordStageChange(l, StageNew, "u1", now.Add(time.Minute))
	if len(l.StageHistory) != 1 {
		t.Fatalf("same-stage rewrite: len = %d", len(l.StageHistory))
	}
}

func TestIncompleteStageHistory_DoesNotInventMiddle(t *testing.T) {
	created := time.Date(2026, time.January, 2, 10, 0, 0, 0, time.UTC)
	changed := created.Add(48 * time.Hour)
	got := IncompleteStageHistory(StageNegotiation, created, &changed)
	if len(got) != 2 {
		t.Fatalf("len = %d, want 2", len(got))
	}
	if got[0].Stage != StageNew || !got[0].Estimated {
		t.Fatalf("first = %+v", got[0])
	}
	if got[1].Stage != StageNegotiation || !got[1].Estimated || !got[1].EnteredAt.Equal(changed.UTC()) {
		t.Fatalf("second = %+v", got[1])
	}
	for _, e := range got {
		if e.Stage == StageContacted || e.Stage == StageInterested {
			t.Fatal("incomplete backfill must not invent middle stages")
		}
	}
}
