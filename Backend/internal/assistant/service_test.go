package assistant

import (
	"context"
	"encoding/json"
	"strings"
	"testing"

	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type scriptedAI struct {
	turns []TurnResponse
	i     int
	calls int
}

func (a *scriptedAI) Turn(_ context.Context, _ TurnRequest) (*TurnResponse, error) {
	a.calls++
	if a.i >= len(a.turns) {
		return &TurnResponse{Content: "پایان اسکریپت", Model: "test"}, nil
	}
	t := a.turns[a.i]
	a.i++
	cp := t
	return &cp, nil
}

func (a *scriptedAI) Transcribe(_ context.Context, audioBase64 string, _ string, _ string) (string, error) {
	a.calls++
	if audioBase64 == "" {
		return "", context.DeadlineExceeded
	}
	return "آزمایش تبدیل صوت به متن ملکی", nil
}

func (a *scriptedAI) Synthesize(_ context.Context, text string, _ string) ([]byte, error) {
	a.calls++
	if text == "" {
		return nil, context.DeadlineExceeded
	}
	return []byte("fake-synthesized-mp3"), nil
}

type fakeCatalog struct {
	leads       []map[string]any
	properties  []map[string]any
	denyLeadID  string
	searchCalls int
	getCalls    int
}

func (f *fakeCatalog) SearchLeads(_ context.Context, q SearchLeadsArgs) toolResult {
	f.searchCalls++
	items := f.leads
	if q.Stage != "" {
		var filtered []map[string]any
		for _, it := range items {
			if it["stage"] == q.Stage {
				filtered = append(filtered, it)
			}
		}
		items = filtered
	}
	cites := make([]Citation, 0, len(items))
	for _, it := range items {
		id, _ := it["id"].(string)
		cites = append(cites, Citation{EntityType: "lead", EntityID: id, Label: "لید " + id, Href: "/leads/" + id})
	}
	return toolResult{Content: mustJSON(map[string]any{"total": len(items), "items": items}), Citations: cites}
}

func (f *fakeCatalog) GetLead(_ context.Context, id string) toolResult {
	f.getCalls++
	if id == f.denyLeadID {
		return toolResult{Content: `{"error":"lead access denied"}`}
	}
	for _, it := range f.leads {
		if it["id"] == id {
			return toolResult{
				Content:   mustJSON(it),
				Citations: []Citation{{EntityType: "lead", EntityID: id, Label: "لید", Href: "/leads/" + id}},
			}
		}
	}
	return toolResult{Content: `{"error":"not found"}`}
}

func (f *fakeCatalog) SearchProperties(_ context.Context, q SearchPropertiesArgs) toolResult {
	f.searchCalls++
	items := f.properties
	if q.District != "" {
		var filtered []map[string]any
		for _, it := range items {
			if it["district"] == q.District {
				filtered = append(filtered, it)
			}
		}
		items = filtered
	}
	cites := make([]Citation, 0, len(items))
	for _, it := range items {
		id, _ := it["id"].(string)
		code, _ := it["code"].(string)
		cites = append(cites, Citation{EntityType: "property", EntityID: id, Label: code, Href: "/properties/" + id})
	}
	return toolResult{Content: mustJSON(map[string]any{"total": len(items), "items": items}), Citations: cites}
}

func (f *fakeCatalog) GetProperty(context.Context, string) toolResult {
	return toolResult{Content: `{"error":"not implemented in fake"}`}
}
func (f *fakeCatalog) SearchDeals(context.Context, SearchDealsArgs) toolResult {
	return toolResult{Content: `{"total":0,"items":[]}`}
}
func (f *fakeCatalog) GetDeal(context.Context, string) toolResult {
	return toolResult{Content: `{"error":"not found"}`}
}
func (f *fakeCatalog) SearchActivities(context.Context, SearchActivitiesArgs) toolResult {
	return toolResult{Content: `{"total":0,"items":[]}`}
}
func (f *fakeCatalog) SearchCustomers(context.Context, SearchCustomersArgs) toolResult {
	return toolResult{Content: `{"total":0,"items":[]}`}
}
func (f *fakeCatalog) GetCustomer(context.Context, string) toolResult {
	return toolResult{Content: `{"error":"not found"}`}
}

func (f *fakeCatalog) GetStaffPerformance(_ context.Context, q StaffPerformanceArgs) toolResult {
	f.searchCalls++
	id := q.ConsultantID
	if id == "" && q.ConsultantName != "" {
		if normalizePersonName(q.ConsultantName) == normalizePersonName("سهیل فیضی") {
			id = "soheil-id"
		}
	}
	return toolResult{
		Content: mustJSON(map[string]any{
			"scope":          "personal",
			"preset":         q.Preset,
			"consultantId":   id,
			"consultantName": q.ConsultantName,
			"responseTime":   map[string]any{"onTimeRate": 0.72, "sampleSize": 10},
			"closedDeals":    map[string]any{"byType": map[string]any{"SALE": map[string]any{"count": 3, "volumeRial": 1e10}}},
			"propertiesRegistered": map[string]any{
				"count": 5,
				"byConsultant": []map[string]any{
					{"consultantId": "c1", "consultantName": "علی", "count": 3},
					{"consultantId": "c2", "consultantName": "سارا", "count": 2},
				},
			},
		}),
		Citations: []Citation{{EntityType: "report", EntityID: "kpi", Label: "گزارش عملکرد", Href: "/reports"}},
	}
}

func (f *fakeCatalog) SearchStaff(_ context.Context, q SearchStaffArgs) toolResult {
	f.searchCalls++
	return toolResult{Content: mustJSON(map[string]any{
		"total": 1,
		"items": []map[string]any{{"id": "soheil-id", "name": "سهیل فیضی", "role": "CONSULTANT"}},
	})}
}

func userCtx(userID, role string) context.Context {
	return requestctx.WithUserRole(requestctx.WithUserID(context.Background(), userID), role)
}

func TestScenario_ListMyLeadsInNegotiation(t *testing.T) {
	cat := &fakeCatalog{
		leads: []map[string]any{
			{"id": "L1", "stage": "NEGOTIATION", "intent": "BUY"},
			{"id": "L2", "stage": "NEW", "intent": "RENT"},
		},
	}
	ai := &scriptedAI{turns: []TurnResponse{
		{
			Model: "test-model",
			ToolCalls: []StoredToolCall{
				{ID: "c1", Name: "search_leads", Arguments: `{"stage":"NEGOTIATION"}`},
			},
		},
		{
			Model:   "test-model",
			Content: "یک لید در مذاکره دارید: L1",
		},
	}}
	svc := NewService(newMemRepo(), ai, cat)
	ctx := userCtx("u1", "CONSULTANT")

	th, err := svc.CreateThread(ctx, CreateThreadRequest{})
	if err != nil {
		t.Fatal(err)
	}
	res, err := svc.SendMessage(ctx, th.ID, SendMessageRequest{Content: "لیدهای من در مذاکره کدام‌اند؟"})
	if err != nil {
		t.Fatal(err)
	}
	if res.AssistantMessage == nil || !strings.Contains(res.AssistantMessage.Content, "L1") {
		t.Fatalf("unexpected reply: %#v", res.AssistantMessage)
	}
	if len(res.AssistantMessage.Citations) != 1 || res.AssistantMessage.Citations[0].EntityID != "L1" {
		t.Fatalf("citations: %#v", res.AssistantMessage.Citations)
	}
	if cat.searchCalls != 1 {
		t.Fatalf("searchCalls=%d", cat.searchCalls)
	}
	if ai.calls != 2 {
		t.Fatalf("ai calls=%d", ai.calls)
	}
}

func TestScenario_PropertiesByDistrict(t *testing.T) {
	cat := &fakeCatalog{
		properties: []map[string]any{
			{"id": "P1", "code": "A-101", "district": "سعادت آباد", "price": 1e10},
			{"id": "P2", "code": "B-202", "district": "ونک", "price": 2e10},
		},
	}
	ai := &scriptedAI{turns: []TurnResponse{
		{
			ToolCalls: []StoredToolCall{
				{ID: "c1", Name: "search_properties", Arguments: `{"district":"سعادت آباد"}`},
			},
		},
		{Content: "فایل A-101 در سعادت آباد موجود است."},
	}}
	svc := NewService(newMemRepo(), ai, cat)
	ctx := userCtx("u1", "CONSULTANT")
	th, _ := svc.CreateThread(ctx, CreateThreadRequest{Title: "املاک"})
	res, err := svc.SendMessage(ctx, th.ID, SendMessageRequest{Content: "فایل‌های سعادت آباد"})
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(res.AssistantMessage.Content, "A-101") {
		t.Fatalf("reply: %s", res.AssistantMessage.Content)
	}
	if len(res.AssistantMessage.Citations) != 1 || res.AssistantMessage.Citations[0].Href != "/properties/P1" {
		t.Fatalf("citations: %#v", res.AssistantMessage.Citations)
	}
}

func TestScenario_AccessDeniedLead(t *testing.T) {
	cat := &fakeCatalog{denyLeadID: "Lsecret", leads: []map[string]any{{"id": "Lsecret", "stage": "NEW"}}}
	ai := &scriptedAI{turns: []TurnResponse{
		{ToolCalls: []StoredToolCall{{ID: "c1", Name: "get_lead", Arguments: `{"id":"Lsecret"}`}}},
		{Content: "دسترسی به این لید ندارید یا یافت نشد."},
	}}
	svc := NewService(newMemRepo(), ai, cat)
	ctx := userCtx("u2", "CONSULTANT")
	th, _ := svc.CreateThread(ctx, CreateThreadRequest{})
	res, err := svc.SendMessage(ctx, th.ID, SendMessageRequest{Content: "جزئیات لید Lsecret"})
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(res.AssistantMessage.Content, "دسترسی") && !strings.Contains(res.AssistantMessage.Content, "یافت") {
		t.Fatalf("expected access/not-found phrasing: %s", res.AssistantMessage.Content)
	}
	if cat.getCalls != 1 {
		t.Fatalf("getCalls=%d", cat.getCalls)
	}
}

func TestScenario_PlainGreetingNoTools(t *testing.T) {
	cat := &fakeCatalog{}
	ai := &scriptedAI{turns: []TurnResponse{
		{Content: "سلام! بپرسید مثلاً لیدهای امروز یا فایل‌های یک محله."},
	}}
	svc := NewService(newMemRepo(), ai, cat)
	ctx := userCtx("u1", "MANAGER")
	th, _ := svc.CreateThread(ctx, CreateThreadRequest{})
	res, err := svc.SendMessage(ctx, th.ID, SendMessageRequest{Content: "سلام"})
	if err != nil {
		t.Fatal(err)
	}
	if cat.searchCalls != 0 {
		t.Fatal("tools should not run for greeting")
	}
	if ai.calls != 1 {
		t.Fatalf("ai calls=%d", ai.calls)
	}
	if res.AssistantMessage.Content == "" {
		t.Fatal("empty content")
	}
}

func TestScenario_MaxToolRounds(t *testing.T) {
	cat := &fakeCatalog{leads: []map[string]any{{"id": "L1", "stage": "NEW"}}}
	turns := make([]TurnResponse, 0, MaxToolRounds)
	for i := 0; i < MaxToolRounds; i++ {
		turns = append(turns, TurnResponse{
			ToolCalls: []StoredToolCall{{ID: "c", Name: "search_leads", Arguments: `{}`}},
		})
	}
	ai := &scriptedAI{turns: turns}
	svc := NewService(newMemRepo(), ai, cat)
	ctx := userCtx("u1", "CONSULTANT")
	th, _ := svc.CreateThread(ctx, CreateThreadRequest{})
	res, err := svc.SendMessage(ctx, th.ID, SendMessageRequest{Content: "همه لیدها"})
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(res.AssistantMessage.Content, "سقف") {
		t.Fatalf("expected round-limit message: %s", res.AssistantMessage.Content)
	}
	if ai.calls != MaxToolRounds {
		t.Fatalf("ai calls=%d want %d", ai.calls, MaxToolRounds)
	}
}

func TestScenario_ThreadIsolation(t *testing.T) {
	cat := &fakeCatalog{}
	ai := &scriptedAI{turns: []TurnResponse{{Content: "ok"}}}
	repo := newMemRepo()
	svc := NewService(repo, ai, cat)

	ctx1 := userCtx("u1", "CONSULTANT")
	ctx2 := userCtx("u2", "CONSULTANT")
	th1, _ := svc.CreateThread(ctx1, CreateThreadRequest{Title: "u1"})
	_, err := svc.ListMessages(ctx2, th1.ID)
	if err == nil {
		t.Fatal("user2 must not read user1 thread")
	}
	_, err = svc.SendMessage(ctx2, th1.ID, SendMessageRequest{Content: "hack"})
	if err == nil {
		t.Fatal("user2 must not send to user1 thread")
	}
}

func TestScenario_MultiTurnHistory(t *testing.T) {
	cat := &fakeCatalog{
		leads: []map[string]any{{"id": "L9", "stage": "INTERESTED", "intent": "BUY"}},
	}
	ai := &scriptedAI{turns: []TurnResponse{
		{Content: "بله، بگویید کدام لید."},
		{
			ToolCalls: []StoredToolCall{{ID: "c1", Name: "get_lead", Arguments: `{"id":"L9"}`}},
		},
		{Content: "لید L9 در مرحله INTERESTED است."},
	}}
	svc := NewService(newMemRepo(), ai, cat)
	ctx := userCtx("u1", "CONSULTANT")
	th, _ := svc.CreateThread(ctx, CreateThreadRequest{})
	_, err := svc.SendMessage(ctx, th.ID, SendMessageRequest{Content: "یک لید دارم"})
	if err != nil {
		t.Fatal(err)
	}
	res, err := svc.SendMessage(ctx, th.ID, SendMessageRequest{Content: "جزئیات L9 را بده"})
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(res.AssistantMessage.Content, "L9") {
		t.Fatalf("reply: %s", res.AssistantMessage.Content)
	}
	msgs, err := svc.ListMessages(ctx, th.ID)
	if err != nil {
		t.Fatal(err)
	}
	// user + asst, user + asst (tool turns hidden)
	if len(msgs.Data) < 4 {
		t.Fatalf("expected >=4 visible messages, got %d", len(msgs.Data))
	}
}

func TestUnknownToolReturnsErrorJSON(t *testing.T) {
	svc := &service{catalog: &fakeCatalog{}}
	tr := svc.runTool(context.Background(), "delete_everything", `{}`)
	var parsed map[string]any
	if err := json.Unmarshal([]byte(tr.Content), &parsed); err != nil {
		t.Fatal(err)
	}
	if parsed["error"] == nil {
		t.Fatalf("want error, got %s", tr.Content)
	}
}

func TestSendMessage_RequiresAI(t *testing.T) {
	svc := NewService(newMemRepo(), nil, &fakeCatalog{})
	ctx := userCtx("u1", "CONSULTANT")
	th, _ := svc.CreateThread(ctx, CreateThreadRequest{})
	_, err := svc.SendMessage(ctx, th.ID, SendMessageRequest{Content: "hi"})
	if err == nil {
		t.Fatal("expected error without AI")
	}
}

func TestScenario_StaffPerformanceReport(t *testing.T) {
	cat := &fakeCatalog{}
	ai := &scriptedAI{turns: []TurnResponse{
		{
			ToolCalls: []StoredToolCall{
				{ID: "c1", Name: "get_staff_performance", Arguments: `{"preset":"current_month"}`},
			},
		},
		{Content: "در ماه جاری علی ۳ فایل و سارا ۲ فایل ثبت کرده‌اند. نرخ پاسخ به‌موقع ۷۲٪ است."},
	}}
	svc := NewService(newMemRepo(), ai, cat)
	ctx := userCtx("mgr1", "MANAGER")
	th, _ := svc.CreateThread(ctx, CreateThreadRequest{})
	res, err := svc.SendMessage(ctx, th.ID, SendMessageRequest{Content: "گزارش عملکرد مشاوران این ماه"})
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(res.AssistantMessage.Content, "علی") {
		t.Fatalf("reply: %s", res.AssistantMessage.Content)
	}
	if len(res.AssistantMessage.Citations) != 1 || res.AssistantMessage.Citations[0].Href != "/reports" {
		t.Fatalf("citations: %#v", res.AssistantMessage.Citations)
	}
	if cat.searchCalls != 1 {
		t.Fatalf("performance tool calls=%d", cat.searchCalls)
	}
}

func TestScenario_StaffPerformanceByName(t *testing.T) {
	cat := &fakeCatalog{}
	ai := &scriptedAI{turns: []TurnResponse{
		{
			ToolCalls: []StoredToolCall{
				{ID: "c1", Name: "get_staff_performance", Arguments: `{"consultantName":"سهیل فیضی","preset":"current_month"}`},
			},
		},
		{Content: "عملکرد سهیل فیضی در ماه جاری: نرخ پاسخ ۷۲٪."},
	}}
	svc := NewService(newMemRepo(), ai, cat)
	ctx := userCtx("mgr1", "MANAGER")
	th, _ := svc.CreateThread(ctx, CreateThreadRequest{})
	res, err := svc.SendMessage(ctx, th.ID, SendMessageRequest{Content: "عملکرد سهیل فیضی رو بهم گزارش بده"})
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(res.AssistantMessage.Content, "سهیل") {
		t.Fatalf("reply: %s", res.AssistantMessage.Content)
	}
}

func TestStaffNameMatches(t *testing.T) {
	if !staffNameMatches("سهیل فیضی", normalizePersonName("سهیل فیضی")) {
		t.Fatal("exact")
	}
	if !staffNameMatches("سهیل  فیضی", normalizePersonName("سهیل فیضی")) {
		t.Fatal("collapsed spaces")
	}
	if !staffNameMatches("مهندس سهیل فیضی", normalizePersonName("سهیل فیضی")) {
		t.Fatal("contains")
	}
}

func TestResolvePerformanceRange_Presets(t *testing.T) {
	from, to, err := resolvePerformanceRange("last_7_days", "", "")
	if err != nil {
		t.Fatal(err)
	}
	if from == "" || to == "" {
		t.Fatal("empty bounds")
	}
	_, _, err = resolvePerformanceRange("nope", "", "")
	if err == nil {
		t.Fatal("expected invalid preset error")
	}
}

func TestAudioSTTAndTTS(t *testing.T) {
	ctx := requestctx.WithUserID(context.Background(), "u1")
	repo := newMemRepo()
	ai := &scriptedAI{}
	svc := NewService(repo, ai, &fakeCatalog{})

	sttRes, err := svc.TranscribeAudio(ctx, TranscribeAudioRequest{
		AudioBase64: "dGVzdC1hdWRpbw==",
		Format:      "webm",
	})
	if err != nil {
		t.Fatalf("unexpected transcribe error: %v", err)
	}
	if sttRes.Text != "آزمایش تبدیل صوت به متن ملکی" {
		t.Fatalf("unexpected text: %s", sttRes.Text)
	}

	ttsRes, err := svc.SynthesizeSpeech(ctx, SynthesizeSpeechRequest{
		Text: "سلام روز بخیر",
	})
	if err != nil {
		t.Fatalf("unexpected synthesize error: %v", err)
	}
	if ttsRes.AudioBase64 == "" || ttsRes.Format != "mp3" {
		t.Fatalf("unexpected tts response: %+v", ttsRes)
	}

	rawAudio, err := svc.SynthesizeSpeechRaw(ctx, SynthesizeSpeechRequest{
		Text: "تست خام صوت",
	})
	if err != nil {
		t.Fatalf("unexpected raw audio error: %v", err)
	}
	if string(rawAudio) != "fake-synthesized-mp3" {
		t.Fatalf("unexpected raw audio: %s", string(rawAudio))
	}
}
