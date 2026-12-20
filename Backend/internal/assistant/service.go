package assistant

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/jalali"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

func buildSystemPrompt(now time.Time) string {
	loc := jalali.Location()
	t := now.In(loc)
	jy, jm, jd := jalali.FromGregorian(t.Year(), int(t.Month()), t.Day())
	weekdaysFa := [...]string{"یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه", "شنبه"}
	wd := weekdaysFa[t.Weekday()]
	dateLine := fmt.Sprintf("تاریخ و زمان فعلی: %s %04d/%02d/%02d (میلادی %s) ساعت %02d:%02d به وقت تهران.",
		wd, jy, jm, jd, t.Format("2006-01-02"), t.Hour(), t.Minute())

	return dateLine + "\n" + `تو دستیار فارسی هوشمند CRM آژانس املاک برای مشاوران و مدیران هستی.
اصول کلیدی:
1. داده‌های واقعی: فقط و فقط بر اساس نتایج ابزارها (tools) پاسخ بده. اگر ابزاری نتیجه نداد، صریح و محترمانه بگو موردی یافت نشد — هیچگاه داده، عدد یا ملکی را اختراع نکن.
2. سوالات تحلیلی و آماری:
   - برای آمار کلی (تعداد لیدها، فایل‌ها، معاملات، پیگیری‌ها و مشتریان) حتماً از get_crm_summary استفاده کن؛ روی ۱۰ نتیجه search_properties شمارش نکن!
   - برای پیگیری‌های عقب‌افتاده، کارهای امروز و لیدهای بی‌تماس از list_overdue_followups استفاده کن.
   - برای عملکرد مشاوران و گزارش دوره‌ای از get_staff_performance استفاده کن.
   - برای پیشنهاد ملک مناسب یک لید مشخص از match_lead_properties استفاده کن.
3. جستجوی املاک:
   - برای فیلتر دقیق (محله، قیمت، رهن/اجاره، متراژ، خواب، پارکینگ/آسانسور) از search_properties استفاده کن.
   - برای توصیف کیفی و معنایی (مثلاً «ملک دنج و نورگیر»، «سوله با برق سه‌فاز») از semantic_search_properties استفاده کن.
   - مقادیر propertyType: APARTMENT (آپارتمان)، VILLA (ویلا)، HOUSE (خانه/کلنگی)، LAND (زمین)، OFFICE (اداری)، SHOP (تجاری/مغازه)، OLD_BUILDING، INDUSTRIAL (صنعتی/سوله/کارخانه).
   - مقادیر dealType: SALE (خرید/فروش)، RENT (رهن/اجاره)، PRE_SALE (پیش‌فروش)، PARTICIPATION (مشارکت).
4. کارکنان و مشاوران: ابزارهای search_staff و get_staff_performance را فقط زمانی صدا بزن که کاربر مستقیماً درباره مشاوران یا عملکرد آنها بپرسد (نه نام محله‌ها).
5. لیدها، مشتریان و معاملات: از search_leads، search_deals، search_activities و search_customers استفاده کن.
6. عملیات ثبت، ویرایش و حذف (CRUD):
   - برای ساخت، ویرایش یا حذف (مشتری، لید، پیگیری، ملک یا تغییر وضعیت معامله)، از ابزارهای propose_* استفاده کن.
   - اگر شناسه رکورد (id) را نداری، ابتدا با ابزارهای search_* پیدایش کن و سپس ابزار propose_* را صدا بزن.
   - برای ثبت ملک (propose_create_property): اگر کاربر فقط نام مالک را داد بدون شماره موبایل، ابتدا با search_customers نام مالک را جستجو کن؛ اگر مشتری پیدا شد با همان ownerCustomerId و ownerName کارت را بساز (سیستم خودش شماره را از پروفایل مشتری استخراج می‌کند) و فقط اگر در مشتریان پیدا نشد شماره موبایل را از کاربر بپرس.
   - اگر در این نوبت ابزار propose_* را صدا نزدی (مثلاً چون اطلاعاتی مثل نام یا موبایل مالک ناقص است)، هرگز نگو «کارت آماده شد» یا «روی دکمه تایید بزنید» — فقط اطلاعات ناقص را بپرس.
   - اگر کاربر خواست فیلدی را قبل از تایید به کارت اضافه/اصلاح کند یا دوباره کارت تایید بسازی، حتماً ابزار propose_* را با مقادیر جدید در همین نوبت صدا بزن تا کارت دکمه‌دار جدید ساخته شود.
   - ابزارهای propose_* بلافاصله تغییری ایجاد نمی‌کنند، بلکه کارت تایید برای کاربر می‌سازند؛ پس هرگز نگو «انجام شد»، بگو «کارت تایید آماده شد، لطفاً تایید کنید».
7. فرمت پاسخ: تمام پاسخ‌ها، جدول‌ها و برچسب‌ها را کاملاً به فارسی روان بنویس و هرگز نام‌های انگلیسی enum (مثل SALE، RENT، APARTMENT، NEW، NEGOTIATION، BUYER، PENDING) را در متن پاسخ به کاربر نیاور (فقط معادل فارسی مثل «فروش»، «آپارتمان»، «در حال مذاکره» بنویس). پاسخ‌ها را خلاصه و همراه با کد فایل (مثل P-0061) بنویس و هرگز SMS نفرست.`
}

type StreamEvent struct {
	Type    string               `json:"type"`
	Message string               `json:"message,omitempty"`
	Tool    string               `json:"tool,omitempty"`
	Result  *SendMessageResponse `json:"result,omitempty"`
	Error   string               `json:"error,omitempty"`
}

type Service interface {
	CreateThread(ctx context.Context, req CreateThreadRequest) (*ThreadResponse, error)
	ListThreads(ctx context.Context) (*ThreadListResponse, error)
	ListMessages(ctx context.Context, threadID string) (*MessageListResponse, error)
	SendMessage(ctx context.Context, threadID string, req SendMessageRequest) (*SendMessageResponse, error)
	SendMessageStream(ctx context.Context, threadID string, req SendMessageRequest, emit func(StreamEvent)) (*SendMessageResponse, error)
	ConfirmAction(ctx context.Context, actionID string) (*ActionProposalResponse, error)
	CancelAction(ctx context.Context, actionID string) (*ActionProposalResponse, error)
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
	actions, err := s.repo.ListActionsByThread(ctx, userID, threadID)
	if err != nil {
		return nil, err
	}
	byMsg := map[string][]ActionProposal{}
	for _, act := range actions {
		if act != nil && act.MessageID != "" {
			byMsg[act.MessageID] = append(byMsg[act.MessageID], *act)
		}
	}
	out := make([]*MessageResponse, 0, len(items))
	for _, m := range items {
		if m.Role == RoleTool {
			continue // hide tool payloads from UI
		}
		if m.Role == RoleAssistant && strings.TrimSpace(m.Content) == "" && len(m.ToolCalls) > 0 {
			continue // intermediate tool-call turn
		}
		if len(byMsg[m.ID]) > 0 {
			m.Actions = byMsg[m.ID]
		}
		out = append(out, toMessageResponse(m))
	}
	return &MessageListResponse{Data: out}, nil
}

func (s *service) SendMessage(ctx context.Context, threadID string, req SendMessageRequest) (*SendMessageResponse, error) {
	return s.SendMessageStream(ctx, threadID, req, nil)
}

func (s *service) SendMessageStream(ctx context.Context, threadID string, req SendMessageRequest, emit func(StreamEvent)) (*SendMessageResponse, error) {
	notify := func(ev StreamEvent) {
		if emit != nil {
			emit(ev)
		}
	}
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
	var pendingActions []*ActionProposal

	turnMsgs := historyToTurnMessages(history)
	tools := toolSchemas()

	for round := 0; round < MaxToolRounds; round++ {
		if round == 0 {
			notify(StreamEvent{Type: "status", Message: "در حال تحلیل درخواست..."})
		} else {
			notify(StreamEvent{Type: "status", Message: "در حال جمع‌بندی پاسخ..."})
		}
		turn, err := s.ai.Turn(ctx, TurnRequest{
			Messages: turnMsgs,
			Tools:    tools,
			System:   buildSystemPrompt(time.Now()),
		})
		if err != nil {
			errStr := strings.ToLower(err.Error())
			if strings.Contains(errStr, "credit") || strings.Contains(errStr, "exhaust") || strings.Contains(err.Error(), "اعتبار") || strings.Contains(err.Error(), "شارژ") {
				msg := "اعتبار مالی حساب هوش مصنوعی به پایان رسیده است. لطفاً نسبت به شارژ حساب اقدام فرمایید."
				return nil, errormap.New(402, msg, errors.New(msg))
			}
			return nil, errormap.New(502, "ارتباط با سرویس هوش مصنوعی برقرار نشد: "+err.Error(), errormap.ErrInternal)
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
			notify(StreamEvent{Type: "tool", Tool: tc.Name, Message: "در حال اجرای " + tc.Name + "..."})
			allToolCalls = append(allToolCalls, StoredToolCall{
				ID:        tc.ID,
				Name:      tc.Name,
				Arguments: tc.Arguments,
			})
			var tr toolResult
			if isProposalTool(tc.Name) {
				act, propErr := buildActionProposal(userID, threadID, tc.Name, tc.Arguments)
				if propErr != nil {
					tr = toolResult{Content: mustJSON(map[string]any{"error": propErr.Error()})}
				} else {
					pendingActions = append(pendingActions, act)
					tr = toolResult{Content: mustJSON(map[string]any{
						"status":  "PENDING_CONFIRMATION",
						"title":   act.Title,
						"summary": act.Summary,
						"message": "کارت تایید برای کاربر آماده شد. از کاربر بخواه دکمه تایید را بزند.",
					})}
				}
			} else {
				tr = s.runTool(ctx, tc.Name, tc.Arguments)
			}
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
	if len(pendingActions) > 0 {
		persisted := make([]ActionProposal, 0, len(pendingActions))
		for _, act := range pendingActions {
			act.MessageID = asstMsg.ID
			if err := s.repo.InsertAction(ctx, act); err != nil {
				return nil, err
			}
			persisted = append(persisted, *act)
		}
		asstMsg.Actions = persisted
	}
	_ = s.repo.TouchThread(ctx, userID, threadID, "")

	res := &SendMessageResponse{
		UserMessage:      toMessageResponse(userMsg),
		AssistantMessage: toMessageResponse(asstMsg),
	}
	notify(StreamEvent{Type: "done", Result: res})
	return res, nil
}

func (s *service) ConfirmAction(ctx context.Context, actionID string) (*ActionProposalResponse, error) {
	userID := requestctx.UserID(ctx)
	if userID == "" {
		return nil, errormap.ErrUnauthorized
	}
	act, err := s.repo.GetAction(ctx, userID, actionID)
	if err != nil {
		return nil, err
	}
	if act.Status != ActionStatusPending {
		return nil, errormap.New(409, "این عملیات قبلاً "+act.Status+" شده است", errormap.ErrConflict)
	}
	cite, execErr := s.catalog.ExecuteAction(ctx, act)
	if execErr != nil {
		msg := localizeActionError(execErr)
		failed, upErr := s.repo.UpdateActionStatus(ctx, userID, actionID, ActionStatusPending, ActionStatusFailed, msg, nil)
		if upErr != nil {
			return nil, errormap.New(400, msg, execErr)
		}
		_ = failed
		return nil, errormap.New(400, msg, execErr)
	}
	updated, err := s.repo.UpdateActionStatus(ctx, userID, actionID, ActionStatusPending, ActionStatusExecuted, "", cite)
	if err != nil {
		return nil, err
	}
	return toActionProposalResponse(updated), nil
}

func (s *service) CancelAction(ctx context.Context, actionID string) (*ActionProposalResponse, error) {
	userID := requestctx.UserID(ctx)
	if userID == "" {
		return nil, errormap.ErrUnauthorized
	}
	updated, err := s.repo.UpdateActionStatus(ctx, userID, actionID, ActionStatusPending, ActionStatusCancelled, "", nil)
	if err != nil {
		return nil, err
	}
	return toActionProposalResponse(updated), nil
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

func localizeActionError(err error) string {
	if err == nil {
		return ""
	}
	raw := strings.TrimSpace(err.Error())
	lower := strings.ToLower(raw)
	replacements := []struct {
		substr string
		fa     string
	}{
		{"city is required", "نام شهر الزامی است."},
		{"district is required", "نام محله الزامی است."},
		{"title is required", "عنوان الزامی است."},
		{"area is required", "متراژ ملک الزامی است."},
		{"dealtype is required", "نوع معامله الزامی است."},
		{"propertytype is required", "نوع ملک الزامی است."},
		{"price or pricepermeter is required", "قیمت فروش الزامی است."},
		{"at least one payment method is required", "حداقل یک روش پرداخت الزامی است."},
		{"ownername is required", "نام مالک الزامی است."},
		{"ownermobile is required", "شماره موبایل مالک الزامی است."},
		{"mobile is required", "شماره موبایل الزامی است."},
		{"name is required", "نام الزامی است."},
		{"customerid is required", "انتخاب مشتری الزامی است."},
		{"scheduledat is required", "زمان برنامه‌ریزی الزامی است."},
	}
	for _, r := range replacements {
		if strings.Contains(lower, r.substr) {
			return r.fa
		}
	}
	return raw
}
