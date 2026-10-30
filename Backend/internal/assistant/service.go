package assistant

import (
	"context"
	"encoding/base64"
	"fmt"
	"strings"
	"unicode/utf8"

	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

const systemPrompt = `تو دستیار فارسی هوشمند CRM آژانس املاک برای مشاوران و مدیران هستی.
اصول کلیدی:
1. داده‌های واقعی: فقط و فقط بر اساس نتایج ابزارها (tools) پاسخ بده. اگر ابزاری نتیجه نداد، صریح و محترمانه بگو موردی یافت نشد — هیچگاه داده، عدد یا ملکی را اختراع نکن.
2. محله‌ها و املاک: عباراتی مانند «کارشناسان»، «شهرک کارشناسان»، «عالی‌قاپو»، «شهرک آزادی»، «حافظ»، «سعدی»، «الهیه»، «شریعتی»، «پیرمادر»، «سعادت‌آباد»، «نیاوران»، «ونک» نام محله و شهرک هستند. وقتی کاربر درخواست خانه، آپارتمان، ملک، رهن، اجاره یا خرید در این مناطق دارد (مثلاً «از کارشناسان خونه آپارتمان میخوام» یا «عالی قاپو دو خوابه»)، حتماً ابزار search_properties را با پارامتر district فراخوانی کن و هرگز search_staff را صدا نزن!
3. پارامترهای search_properties:
   - district: نام محله یا شهرک (مثلاً "کارشناسان" یا "عالی قاپو")
   - dealType: نوع معامله (خرید/فروش -> "SALE"، رهن/اجاره -> "RENT"، پیش‌فروش -> "PRE_SALE")
   - propertyType: نوع ملک (آپارتمان -> "APARTMENT"، ویلا -> "VILLA"، کلنگی/خانه -> "HOUSE")
   - rooms: تعداد اتاق خواب (مثلاً اگر گفت دو خوابه -> 2)
   - minPrice / maxPrice: برای بودجه خرید
   - minMortgage / maxMortgage و minRent / maxRent: برای رهن و اجاره
   - parking / elevator: فیلترهای boolean امکانات
4. کارکنان و مشاوران: ابزارهای search_staff و get_staff_performance را فقط زمانی فراخوانی کن که کاربر مستقیماً درباره مشاوران، مدیران، پرسنل یا گزارش عملکرد آنها سوال می‌پرسد (نه املاک). اگر نام فارسی مشاور را داد، consultantName را در get_staff_performance بفرست.
5. لیدها، مشتریان و معاملات:
   - برای متقاضیان و سرنخ‌ها از search_leads استفاده کن.
   - برای قراردادها و پرونده‌های معامله از search_deals استفاده کن.
   - برای پیگیری‌ها و تماس‌ها از search_activities استفاده کن.
   - برای مشتریان و اشخاص از search_customers استفاده کن.
6. فرمت پاسخ: پاسخ‌ها را خلاصه، مرتب و حرفه‌ای همراه با کد فایل (مثل P-0061) یا اطلاعات کلیدی بنویس. هرگز وضعیت معامله را عوض نکن و SMS نفرست.`

type Service interface {
	CreateThread(ctx context.Context, req CreateThreadRequest) (*ThreadResponse, error)
	ListThreads(ctx context.Context) (*ThreadListResponse, error)
	ListMessages(ctx context.Context, threadID string) (*MessageListResponse, error)
	SendMessage(ctx context.Context, threadID string, req SendMessageRequest) (*SendMessageResponse, error)
	TranscribeAudio(ctx context.Context, req TranscribeAudioRequest) (*TranscribeAudioResponse, error)
	SynthesizeSpeech(ctx context.Context, req SynthesizeSpeechRequest) (*SynthesizeSpeechResponse, error)
	SynthesizeSpeechRaw(ctx context.Context, req SynthesizeSpeechRequest) ([]byte, error)
	EnsureIndexes(ctx context.Context) error
}

type service struct {
	repo    Repository
	ai      TurnClient
	catalog Catalog
}

func NewService(repo Repository, ai TurnClient, catalog Catalog) Service {
	return &service{repo: repo, ai: ai, catalog: catalog}
}

func (s *service) EnsureIndexes(ctx context.Context) error {
	return s.repo.EnsureIndexes(ctx)
}

func (s *service) CreateThread(ctx context.Context, req CreateThreadRequest) (*ThreadResponse, error) {
	userID := requestctx.UserID(ctx)
	if userID == "" {
		return nil, errormap.ErrUnauthorized
	}
	title := strings.TrimSpace(req.Title)
	if title == "" {
		title = "گفتگوی جدید"
	}
	t := &Thread{UserID: userID, Title: title}
	if err := s.repo.CreateThread(ctx, t); err != nil {
		return nil, err
	}
	return toThreadResponse(t), nil
}

func (s *service) ListThreads(ctx context.Context) (*ThreadListResponse, error) {
	userID := requestctx.UserID(ctx)
	if userID == "" {
		return nil, errormap.ErrUnauthorized
	}
	items, err := s.repo.ListThreads(ctx, userID, 50)
	if err != nil {
		return nil, err
	}
	out := make([]*ThreadResponse, 0, len(items))
	for _, t := range items {
		out = append(out, toThreadResponse(t))
	}
	return &ThreadListResponse{Data: out}, nil
}

func (s *service) ListMessages(ctx context.Context, threadID string) (*MessageListResponse, error) {
	userID := requestctx.UserID(ctx)
	if userID == "" {
		return nil, errormap.ErrUnauthorized
	}
	if _, err := s.repo.GetThread(ctx, userID, threadID); err != nil {
		return nil, err
	}
	items, err := s.repo.ListMessages(ctx, userID, threadID, MaxHistoryMsgs)
	if err != nil {
		return nil, err
	}
	out := make([]*MessageResponse, 0, len(items))
	for _, m := range items {
		if m.Role == RoleTool {
			continue // hide tool payloads from UI
		}
		if m.Role == RoleAssistant && strings.TrimSpace(m.Content) == "" && len(m.ToolCalls) > 0 {
			continue // intermediate tool-call turn
		}
		out = append(out, toMessageResponse(m))
	}
	return &MessageListResponse{Data: out}, nil
}

func (s *service) SendMessage(ctx context.Context, threadID string, req SendMessageRequest) (*SendMessageResponse, error) {
	userID := requestctx.UserID(ctx)
	if userID == "" {
		return nil, errormap.ErrUnauthorized
	}
	if s.ai == nil {
		return nil, errormap.New(503, "assistant AI not configured", errormap.ErrInternal)
	}
	content := strings.TrimSpace(req.Content)
	if content == "" {
		return nil, errormap.New(400, "content required", errormap.ErrValidation)
	}
	if utf8.RuneCountInString(content) > MaxUserMessageLen {
		return nil, errormap.New(400, "content too long", errormap.ErrValidation)
	}

	thread, err := s.repo.GetThread(ctx, userID, threadID)
	if err != nil {
		return nil, err
	}

	userMsg := &Message{
		ThreadID: threadID,
		UserID:   userID,
		Role:     RoleUser,
		Content:  content,
	}
	if err := s.repo.InsertMessage(ctx, userMsg); err != nil {
		return nil, err
	}

	title := thread.Title
	if title == "گفتگوی جدید" || title == "" {
		title = truncateRunes(content, 60)
	}
	_ = s.repo.TouchThread(ctx, userID, threadID, title)

	history, err := s.repo.ListMessages(ctx, userID, threadID, MaxHistoryMsgs)
	if err != nil {
		return nil, err
	}

	var citations []Citation
	var lastModel string
	var finalContent string
	var allToolCalls []StoredToolCall

	turnMsgs := historyToTurnMessages(history)
	tools := toolSchemas()

	for round := 0; round < MaxToolRounds; round++ {
		turn, err := s.ai.Turn(ctx, TurnRequest{
			Messages: turnMsgs,
			Tools:    tools,
			System:   systemPrompt,
		})
		if err != nil {
			return nil, errormap.New(502, "assistant AI failed: "+err.Error(), errormap.ErrInternal)
		}
		lastModel = turn.Model

		if len(turn.ToolCalls) == 0 {
			finalContent = strings.TrimSpace(turn.Content)
			if finalContent == "" {
				finalContent = "پاسخی از مدل دریافت نشد. لطفاً دوباره تلاش کنید."
			}
			break
		}

		// Persist assistant tool-call turn for history replay.
		asstToolMsg := &Message{
			ThreadID:  threadID,
			UserID:    userID,
			Role:      RoleAssistant,
			Content:   turn.Content,
			ToolCalls: turn.ToolCalls,
			Model:     turn.Model,
		}
		if err := s.repo.InsertMessage(ctx, asstToolMsg); err != nil {
			return nil, err
		}
		turnMsgs = append(turnMsgs, TurnMessage{
			Role: RoleAssistant, Content: turn.Content, ToolCalls: turn.ToolCalls,
		})

		for _, tc := range turn.ToolCalls {
			allToolCalls = append(allToolCalls, StoredToolCall{
				ID:        tc.ID,
				Name:      tc.Name,
				Arguments: tc.Arguments,
			})
			tr := s.runTool(ctx, tc.Name, tc.Arguments)
			citations = mergeCitations(citations, tr.Citations)
			toolMsg := &Message{
				ThreadID:   threadID,
				UserID:     userID,
				Role:       RoleTool,
				Content:    tr.Content,
				ToolCallID: tc.ID,
				Name:       tc.Name,
			}
			if err := s.repo.InsertMessage(ctx, toolMsg); err != nil {
				return nil, err
			}
			turnMsgs = append(turnMsgs, TurnMessage{
				Role: RoleTool, Content: tr.Content, ToolCallID: tc.ID, Name: tc.Name,
			})
		}

		if round == MaxToolRounds-1 {
			finalContent = "به سقف تعداد فراخوانی ابزار رسیدم. لطفاً سوال را مشخص‌تر بپرسید."
		}
	}

	if finalContent == "" {
		finalContent = "نتوانستم پاسخ نهایی بسازم. لطفاً دوباره تلاش کنید."
	}

	asstMsg := &Message{
		ThreadID:  threadID,
		UserID:    userID,
		Role:      RoleAssistant,
		Content:   finalContent,
		Citations: citations,
		ToolCalls: allToolCalls,
		Model:     lastModel,
	}
	if err := s.repo.InsertMessage(ctx, asstMsg); err != nil {
		return nil, err
	}
	_ = s.repo.TouchThread(ctx, userID, threadID, "")

	return &SendMessageResponse{
		UserMessage:      toMessageResponse(userMsg),
		AssistantMessage: toMessageResponse(asstMsg),
	}, nil
}

func historyToTurnMessages(history []*Message) []TurnMessage {
	out := make([]TurnMessage, 0, len(history))
	for _, m := range history {
		if m == nil {
			continue
		}
		out = append(out, TurnMessage{
			Role:       m.Role,
			Content:    m.Content,
			ToolCallID: m.ToolCallID,
			Name:       m.Name,
			ToolCalls:  m.ToolCalls,
		})
	}
	return out
}

func mergeCitations(dst, src []Citation) []Citation {
	seen := map[string]struct{}{}
	for _, c := range dst {
		seen[c.EntityType+":"+c.EntityID] = struct{}{}
	}
	for _, c := range src {
		key := c.EntityType + ":" + c.EntityID
		if _, ok := seen[key]; ok {
			continue
		}
		seen[key] = struct{}{}
		dst = append(dst, c)
	}
	return dst
}

func truncateRunes(s string, max int) string {
	if max < 1 {
		return s
	}
	if utf8.RuneCountInString(s) <= max {
		return s
	}
	runes := []rune(s)
	return string(runes[:max]) + "…"
}

func (s *service) TranscribeAudio(ctx context.Context, req TranscribeAudioRequest) (*TranscribeAudioResponse, error) {
	audioClient, ok := s.ai.(AudioClient)
	if !ok || audioClient == nil {
		return nil, fmt.Errorf("assistant audio client not configured")
	}
	text, err := audioClient.Transcribe(ctx, req.AudioBase64, req.Format, req.Prompt)
	if err != nil {
		return nil, err
	}
	return &TranscribeAudioResponse{Text: text}, nil
}

func (s *service) SynthesizeSpeech(ctx context.Context, req SynthesizeSpeechRequest) (*SynthesizeSpeechResponse, error) {
	raw, err := s.SynthesizeSpeechRaw(ctx, req)
	if err != nil {
		return nil, err
	}
	return &SynthesizeSpeechResponse{
		AudioBase64: base64.StdEncoding.EncodeToString(raw),
		Format:      "mp3",
	}, nil
}

func (s *service) SynthesizeSpeechRaw(ctx context.Context, req SynthesizeSpeechRequest) ([]byte, error) {
	audioClient, ok := s.ai.(AudioClient)
	if !ok || audioClient == nil {
		return nil, fmt.Errorf("assistant audio client not configured")
	}
	return audioClient.Synthesize(ctx, req.Text, req.Voice)
}
