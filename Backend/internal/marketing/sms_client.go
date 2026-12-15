package marketing

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"
)

const (
	DefaultBaseURL = "https://api.sms.ir/v1"
	DefaultTimeout = 25 * time.Second
)

type SMSClient interface {
	SendBulk(ctx context.Context, apiKey string, req BulkSendPayload) (*BulkSendResult, error)
	SendLikeToLike(ctx context.Context, apiKey string, req LikeToLikePayload) (*LikeToLikeResult, error)
	SendVerify(ctx context.Context, apiKey string, req VerifySendPayload) (*VerifySendResult, error)
	GetTemplates(ctx context.Context, apiKey string, pageNumber, pageSize, status int) ([]SMSIrTemplate, error)
	GetTemplateByID(ctx context.Context, apiKey string, templateID int) (*SMSIrTemplate, error)
	GetCredit(ctx context.Context, apiKey string) (float64, error)
	GetLines(ctx context.Context, apiKey string) ([]string, error)
	GetMessageReport(ctx context.Context, apiKey string, messageID int64) (*MessageReportItem, error)
	GetPackReport(ctx context.Context, apiKey string, packID string) ([]MessageReportItem, error)
	CancelScheduledPack(ctx context.Context, apiKey string, packID string) error
}

type httpClient struct {
	baseURL    string
	httpClient *http.Client
}

func NewSMSClient(baseURL string) SMSClient {
	if baseURL == "" {
		baseURL = DefaultBaseURL
	}
	return &httpClient{
		baseURL: strings.TrimRight(baseURL, "/"),
		httpClient: &http.Client{
			Timeout: DefaultTimeout,
		},
	}
}

// BulkSendPayload represents request body for POST /send/bulk
type BulkSendPayload struct {
	LineNumber   any      `json:"lineNumber"`
	MessageText  string   `json:"messageText"`
	Mobiles      []string `json:"mobiles"`
	SendDateTime *int64   `json:"sendDateTime"`
}

// LikeToLikePayload represents request body for POST /send/likeToLike
type LikeToLikePayload struct {
	LineNumber   any      `json:"lineNumber"`
	MessageTexts []string `json:"messageTexts"`
	Mobiles      []string `json:"mobiles"`
	SendDateTime *int64   `json:"sendDateTime"`
}

// BulkSendResult wraps the successful result of bulk send.
type BulkSendResult struct {
	PackID     string   `json:"packId"`
	MessageIDs []int64  `json:"messageIds"`
	Cost       float64  `json:"cost"`
}

// LikeToLikeResult wraps the successful result of like-to-like send.
type LikeToLikeResult struct {
	PackID     string   `json:"packId"`
	MessageIDs []int64  `json:"messageIds"`
	Cost       float64  `json:"cost"`
}

// VerifyParam represents a single template parameter for POST /send/verify.
type VerifyParam struct {
	Name  string `json:"name"`
	Value string `json:"value"`
}

// VerifySendPayload represents request body for POST /send/verify.
type VerifySendPayload struct {
	Mobile     string        `json:"mobile"`
	TemplateID int           `json:"templateId"`
	Parameters []VerifyParam `json:"parameters"`
}

// VerifySendResult wraps the successful result of POST /send/verify.
type VerifySendResult struct {
	MessageID int64   `json:"messageId"`
	Cost      float64 `json:"cost"`
}

// SMSIrTemplateParam represents a dynamic parameter in an sms.ir template.
type SMSIrTemplateParam struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

// SMSIrTemplate represents a template returned by GET /templates or GET /templates/{id}.
type SMSIrTemplate struct {
	ID           int                  `json:"id"`
	Title        string               `json:"title"`
	Text         string               `json:"text"`
	TemplateText string               `json:"templateText"`
	Status       int                  `json:"status"`
	Parameters   []SMSIrTemplateParam `json:"parameters"`
}

// SMSProviderError represents a structured error from sms.ir API.
type SMSProviderError struct {
	HTTPStatus int
	StatusCode int
	Message    string
}

func (e *SMSProviderError) Error() string {
	return e.Message
}

func (e *SMSProviderError) IsRateLimit() bool {
	return e.HTTPStatus == http.StatusTooManyRequests || e.StatusCode == 20
}

func (e *SMSProviderError) IsAccountFailure() bool {
	if e.HTTPStatus == http.StatusUnauthorized || e.HTTPStatus == http.StatusForbidden {
		return true
	}
	switch e.StatusCode {
	case 10, 11, 12, 13, 14, 15, 102:
		return true
	default:
		return false
	}
}

// MessageReportItem represents status item returned by /send/pack/{packId} or /send/{messageId}.
type MessageReportItem struct {
	MessageID        int64    `json:"messageId"`
	Mobile           string   `json:"mobile"`
	MessageText      string   `json:"messageText"`
	LineNumber       any      `json:"lineNumber"`
	SendDateTime     *int64   `json:"sendDateTime"`
	Cost             float64  `json:"cost"`
	DeliveryState    int      `json:"deliveryState"`
	DeliveryDateTime *int64   `json:"deliveryDateTime"`
}

type apiResponseEnvelope struct {
	Status  int             `json:"status"`
	Message string          `json:"message"`
	Data    json.RawMessage `json:"data"`
}

type sendResponseData struct {
	PackID     any              `json:"packId"`
	MessageIDs []int64          `json:"messageIds"`
	Cost       float64          `json:"cost"`
}

// MapSMSError translates SMS.ir status code / message into Persian user-facing error.
func MapSMSError(statusCode int, msg string) string {
	switch statusCode {
	case 10:
		return "کلید API سامانه پیامک نامعتبر است"
	case 11:
		return "کلید API سامانه پیامک غیرفعال است"
	case 12:
		return "کلید API سامانه پیامک منقضی شده است"
	case 13:
		return "آی‌پی سرور در لیست مجاز سامانه پیامک ثبت نشده است"
	case 14:
		return "حساب کاربری سامانه پیامک مسدود یا غیرفعال است"
	case 15:
		return "سرویس ارسال پیامک غیرفعال است"
	case 20:
		return "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید"
	case 101:
		return "شماره خط نامعتبر است"
	case 102:
		return "اعتبار پنل پیامک کافی نیست"
	case 103:
		return "متن پیامک خالی است"
	case 104:
		return "شماره موبایل نامعتبر است"
	case 105:
		return "تعداد شماره‌های موبایل در یک بسته بیش از ۱۰۰ عدد است"
	case 106:
		return "تعداد متن‌ها بیش از ۱۰۰ عدد است"
	case 107:
		return "لیست شماره‌های موبایل خالی است"
	case 108:
		return "لیست متن‌های پیامک خالی است"
	case 109:
		return "زمان ارسال نامعتبر است (حداقل یک ساعت و حداکثر ۳۶۵ روز در آینده)"
	case 110:
		return "تعداد شماره‌ها و متن‌های پیامک برابر نیست"
	case 113:
		return "قالب پیامک در سامانه پیامک یافت نشد"
	case 114:
		return "مقدار یکی از پارامترهای قالب بیش از ۲۵ کاراکتر است"
	case 115:
		return "شماره در لیست سیاه سامانه قرار دارد"
	case 116:
		return "یکی از پارامترهای اجباری قالب ارسال نشده است"
	case 124:
		return "در حال حاضر فقط امکان ارسال قالب‌های کد تایید (OTP) از طریق وب‌سرویس وجود دارد"
	default:
		if strings.TrimSpace(msg) != "" {
			return fmt.Sprintf("خطای سامانه پیامک (کد %d): %s", statusCode, msg)
		}
		return fmt.Sprintf("خطای سامانه پیامک با کد %d", statusCode)
	}
}

func (c *httpClient) doRequest(ctx context.Context, apiKey, method, path string, payload any) ([]byte, int, error) {
	if strings.TrimSpace(apiKey) == "" {
		return nil, 0, fmt.Errorf("کلید API سامانه پیامک تنظیم نشده است")
	}

	var reader io.Reader
	if payload != nil {
		b, err := json.Marshal(payload)
		if err != nil {
			return nil, 0, fmt.Errorf("خطا در ساخت ساختار داده: %w", err)
		}
		reader = bytes.NewReader(b)
	}

	url := c.baseURL + path
	req, err := http.NewRequestWithContext(ctx, method, url, reader)
	if err != nil {
		return nil, 0, fmt.Errorf("خطا در ایجاد درخواست: %w", err)
	}

	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")
	req.Header.Set("X-API-KEY", strings.TrimSpace(apiKey))

	resp, err := c.httpClient.Do(req)
	if err != nil {
		if ctx.Err() != nil {
			return nil, 0, fmt.Errorf("پایان زمان انتظار در برقراری ارتباط با سامانه پیامک")
		}
		return nil, 0, fmt.Errorf("خطا در ارتباط شبکه با سامانه پیامک: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 10<<20)) // 10MB limit
	if err != nil {
		return nil, resp.StatusCode, fmt.Errorf("خطا در خواندن پاسخ سامانه: %w", err)
	}

	switch resp.StatusCode {
	case http.StatusUnauthorized, http.StatusForbidden:
		return body, resp.StatusCode, &SMSProviderError{
			HTTPStatus: resp.StatusCode,
			StatusCode: 10,
			Message:    fmt.Sprintf("کلید API سامانه پیامک نامعتبر یا غیرمجاز است (HTTP %d)", resp.StatusCode),
		}
	case http.StatusTooManyRequests:
		return body, resp.StatusCode, &SMSProviderError{
			HTTPStatus: resp.StatusCode,
			StatusCode: 20,
			Message:    "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید (HTTP 429)",
		}
	case http.StatusInternalServerError, http.StatusBadGateway, http.StatusServiceUnavailable:
		return body, resp.StatusCode, fmt.Errorf("سامانه پیامک موقتاً با اختلال روبرو است (HTTP %d)", resp.StatusCode)
	}

	return body, resp.StatusCode, nil
}

func (c *httpClient) SendBulk(ctx context.Context, apiKey string, req BulkSendPayload) (*BulkSendResult, error) {
	raw, _, err := c.doRequest(ctx, apiKey, http.MethodPost, "/send/bulk", req)
	if err != nil {
		return nil, err
	}

	var env apiResponseEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return nil, fmt.Errorf("خطا در پردازش پاسخ پیامک: %w", err)
	}

	if env.Status != 1 {
		return nil, errors.New(MapSMSError(env.Status, env.Message))
	}

	var data sendResponseData
	if len(env.Data) > 0 {
		_ = json.Unmarshal(env.Data, &data)
	}

	packIDStr := fmt.Sprintf("%v", data.PackID)
	if packIDStr == "<nil>" {
		packIDStr = ""
	}

	return &BulkSendResult{
		PackID:     packIDStr,
		MessageIDs: data.MessageIDs,
		Cost:       data.Cost,
	}, nil
}

func (c *httpClient) SendLikeToLike(ctx context.Context, apiKey string, req LikeToLikePayload) (*LikeToLikeResult, error) {
	raw, httpStatus, err := c.doRequest(ctx, apiKey, http.MethodPost, "/send/likeToLike", req)
	if err != nil {
		return nil, err
	}

	var env apiResponseEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return nil, fmt.Errorf("خطا در پردازش پاسخ پیامک: %w", err)
	}

	if env.Status != 1 {
		return nil, &SMSProviderError{
			HTTPStatus: httpStatus,
			StatusCode: env.Status,
			Message:    MapSMSError(env.Status, env.Message),
		}
	}

	var data sendResponseData
	if len(env.Data) > 0 {
		_ = json.Unmarshal(env.Data, &data)
	}

	packIDStr := fmt.Sprintf("%v", data.PackID)
	if packIDStr == "<nil>" {
		packIDStr = ""
	}

	return &LikeToLikeResult{
		PackID:     packIDStr,
		MessageIDs: data.MessageIDs,
		Cost:       data.Cost,
	}, nil
}

func (c *httpClient) GetCredit(ctx context.Context, apiKey string) (float64, error) {
	raw, _, err := c.doRequest(ctx, apiKey, http.MethodGet, "/credit", nil)
	if err != nil {
		return 0, err
	}

	var env apiResponseEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return 0, fmt.Errorf("خطا در پردازش اعتبار پیامک: %w", err)
	}

	if env.Status != 1 {
		return 0, errors.New(MapSMSError(env.Status, env.Message))
	}

	var credit float64
	if err := json.Unmarshal(env.Data, &credit); err != nil {
		// Might be a string or number in JSON
		var strCredit string
		if sErr := json.Unmarshal(env.Data, &strCredit); sErr == nil {
			if parsed, pErr := strconv.ParseFloat(strCredit, 64); pErr == nil {
				return parsed, nil
			}
		}
		return 0, fmt.Errorf("قالب داده اعتبار نامعتبر است")
	}

	return credit, nil
}

func (c *httpClient) GetLines(ctx context.Context, apiKey string) ([]string, error) {
	raw, _, err := c.doRequest(ctx, apiKey, http.MethodGet, "/line", nil)
	if err != nil {
		return nil, err
	}

	var env apiResponseEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return nil, fmt.Errorf("خطا در پردازش لیست خطوط: %w", err)
	}

	if env.Status != 1 {
		return nil, errors.New(MapSMSError(env.Status, env.Message))
	}

	// Try slice of numbers/strings or slice of objects
	var strLines []string
	if err := json.Unmarshal(env.Data, &strLines); err == nil {
		return strLines, nil
	}

	var intLines []int64
	if err := json.Unmarshal(env.Data, &intLines); err == nil {
		out := make([]string, len(intLines))
		for i, v := range intLines {
			out[i] = strconv.FormatInt(v, 10)
		}
		return out, nil
	}

	type lineObj struct {
		LineNumber any `json:"lineNumber"`
	}
	var objLines []lineObj
	if err := json.Unmarshal(env.Data, &objLines); err == nil {
		out := make([]string, 0, len(objLines))
		for _, o := range objLines {
			if o.LineNumber != nil {
				out = append(out, fmt.Sprintf("%v", o.LineNumber))
			}
		}
		return out, nil
	}

	return []string{}, nil
}

func (c *httpClient) GetMessageReport(ctx context.Context, apiKey string, messageID int64) (*MessageReportItem, error) {
	raw, _, err := c.doRequest(ctx, apiKey, http.MethodGet, fmt.Sprintf("/send/%d", messageID), nil)
	if err != nil {
		return nil, err
	}

	var env apiResponseEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return nil, fmt.Errorf("خطا در پردازش گزارش پیامک: %w", err)
	}

	if env.Status != 1 {
		return nil, errors.New(MapSMSError(env.Status, env.Message))
	}

	var item MessageReportItem
	if err := json.Unmarshal(env.Data, &item); err != nil {
		return nil, fmt.Errorf("خطا در پردازش جزئیات گزارش پیامک: %w", err)
	}

	return &item, nil
}

func (c *httpClient) GetPackReport(ctx context.Context, apiKey string, packID string) ([]MessageReportItem, error) {
	raw, _, err := c.doRequest(ctx, apiKey, http.MethodGet, fmt.Sprintf("/send/pack/%s", packID), nil)
	if err != nil {
		return nil, err
	}

	var env apiResponseEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return nil, fmt.Errorf("خطا در پردازش گزارش بسته پیامک: %w", err)
	}

	if env.Status != 1 {
		return nil, errors.New(MapSMSError(env.Status, env.Message))
	}

	var items []MessageReportItem
	if err := json.Unmarshal(env.Data, &items); err != nil {
		return nil, fmt.Errorf("خطا در پردازش موارد گزارش بسته: %w", err)
	}

	return items, nil
}

func (c *httpClient) CancelScheduledPack(ctx context.Context, apiKey string, packID string) error {
	raw, _, err := c.doRequest(ctx, apiKey, http.MethodDelete, fmt.Sprintf("/send/scheduled/%s", packID), nil)
	if err != nil {
		return err
	}

	var env apiResponseEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return fmt.Errorf("خطا در پردازش لغو ارسال زمان‌بندی‌شده: %w", err)
	}

	if env.Status != 1 {
		return errors.New(MapSMSError(env.Status, env.Message))
	}

	return nil
}

func (c *httpClient) SendVerify(ctx context.Context, apiKey string, req VerifySendPayload) (*VerifySendResult, error) {
	raw, httpStatus, err := c.doRequest(ctx, apiKey, http.MethodPost, "/send/verify", req)
	if err != nil {
		return nil, err
	}

	var env apiResponseEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return nil, fmt.Errorf("خطا در پردازش پاسخ ارسال پیامک: %w", err)
	}

	if env.Status != 1 {
		return nil, &SMSProviderError{
			HTTPStatus: httpStatus,
			StatusCode: env.Status,
			Message:    MapSMSError(env.Status, env.Message),
		}
	}

	var data VerifySendResult
	if len(env.Data) > 0 {
		_ = json.Unmarshal(env.Data, &data)
	}
	return &data, nil
}

func (c *httpClient) GetTemplates(ctx context.Context, apiKey string, pageNumber, pageSize, status int) ([]SMSIrTemplate, error) {
	if pageNumber < 1 {
		pageNumber = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 100
	}
	path := fmt.Sprintf("/templates?pageNumber=%d&pageSize=%d&status=%d", pageNumber, pageSize, status)
	raw, httpStatus, err := c.doRequest(ctx, apiKey, http.MethodGet, path, nil)
	if err != nil {
		return nil, err
	}

	var env apiResponseEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return nil, fmt.Errorf("خطا در پردازش لیست قالب‌های sms.ir: %w", err)
	}

	if env.Status != 1 {
		return nil, &SMSProviderError{
			HTTPStatus: httpStatus,
			StatusCode: env.Status,
			Message:    MapSMSError(env.Status, env.Message),
		}
	}

	if len(env.Data) == 0 || string(bytes.TrimSpace(env.Data)) == "null" {
		return []SMSIrTemplate{}, nil
	}

	var list []SMSIrTemplate
	if err := json.Unmarshal(env.Data, &list); err == nil {
		for i := range list {
			if list[i].Text == "" && list[i].TemplateText != "" {
				list[i].Text = list[i].TemplateText
			}
		}
		return list, nil
	}

	var wrapped struct {
		Items     []SMSIrTemplate `json:"items"`
		Templates []SMSIrTemplate `json:"templates"`
	}
	if err := json.Unmarshal(env.Data, &wrapped); err == nil {
		if wrapped.Items != nil {
			for i := range wrapped.Items {
				if wrapped.Items[i].Text == "" && wrapped.Items[i].TemplateText != "" {
					wrapped.Items[i].Text = wrapped.Items[i].TemplateText
				}
			}
			return wrapped.Items, nil
		}
		if wrapped.Templates != nil {
			for i := range wrapped.Templates {
				if wrapped.Templates[i].Text == "" && wrapped.Templates[i].TemplateText != "" {
					wrapped.Templates[i].Text = wrapped.Templates[i].TemplateText
				}
			}
			return wrapped.Templates, nil
		}
	}

	return []SMSIrTemplate{}, nil
}

func (c *httpClient) GetTemplateByID(ctx context.Context, apiKey string, templateID int) (*SMSIrTemplate, error) {
	path := fmt.Sprintf("/templates/%d", templateID)
	raw, httpStatus, err := c.doRequest(ctx, apiKey, http.MethodGet, path, nil)
	if err != nil {
		return nil, err
	}

	var env apiResponseEnvelope
	if err := json.Unmarshal(raw, &env); err != nil {
		return nil, fmt.Errorf("خطا در پردازش جزئیات قالب sms.ir: %w", err)
	}

	if env.Status != 1 {
		return nil, &SMSProviderError{
			HTTPStatus: httpStatus,
			StatusCode: env.Status,
			Message:    MapSMSError(env.Status, env.Message),
		}
	}

	var tpl SMSIrTemplate
	if err := json.Unmarshal(env.Data, &tpl); err != nil {
		return nil, fmt.Errorf("خطا در خواندن اطلاعات قالب sms.ir: %w", err)
	}
	if tpl.Text == "" && tpl.TemplateText != "" {
		tpl.Text = tpl.TemplateText
	}
	return &tpl, nil
}
