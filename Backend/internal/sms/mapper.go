package sms

import (
	"fmt"
	"strings"
	"time"
)

// FormatActivityType maps an activity type (CALL, MEETING, VISIT or Persian equivalents)
// to the replacement value for #ACTIVITY_TYPE#. Unknown types return empty string.
func FormatActivityType(raw string) string {
	switch strings.ToUpper(strings.TrimSpace(raw)) {
	case "MEETING", "جلسه":
		return "جلسه"
	case "CALL", "تماس":
		return "تماس"
	case "VISIT", "بازدید":
		return "بازدید"
	default:
		return ""
	}
}

func BuildBodyPreview(name, date, timeStr, sender string, activityType ...string) string {
	if strings.TrimSpace(sender) == "" {
		sender = "املاک پالیز"
	}
	act := "جلسه"
	if len(activityType) > 0 && strings.TrimSpace(activityType[0]) != "" {
		act = strings.TrimSpace(activityType[0])
	}
	return fmt.Sprintf(`جهت تست و فاقد اعتبار میباشد .

%s عزیز،
یادآوری می‌کنیم که %s شما در تاریخ %s ساعت %s برگزار خواهد شد.
حضور شما برای ما ارزشمند است. مشتاق دیداریم!

با تشکر
%s.`, name, act, date, timeStr, sender)
}

// BuildStaffBodyPreview mirrors staff template 233799 (NAME, DATE, TIME, CUSTOMER_NAME, ACTIVITY_TYPE).
func BuildStaffBodyPreview(name, date, timeStr, customerName, sender string, activityType ...string) string {
	if strings.TrimSpace(sender) == "" {
		sender = "املاک پالیز"
	}
	if strings.TrimSpace(customerName) == "" {
		customerName = "مشتری"
	}
	act := "جلسه"
	if len(activityType) > 0 && strings.TrimSpace(activityType[0]) != "" {
		act = strings.TrimSpace(activityType[0])
	}
	return fmt.Sprintf(`جهت تست و فاقد اعتبار می‌باشد.

%s عزیز،
یادآوری می‌کنیم که %s شما در تاریخ %s ساعت %s برگزار خواهد شد.

طرف جلسه: %s

لطفاً در زمان مقرر حضور داشته باشید. هماهنگی و حضور شما برای ما مهم است.

با تشکر
%s`, name, act, date, timeStr, customerName, sender)
}

// ReplaceTemplateVariables replaces template placeholders (#NAME#, #DATE#, #TIME#, #CUSTOMER_NAME#, #ACTIVITY_TYPE#).
func ReplaceTemplateVariables(template string, params map[string]string) string {
	res := template
	for k, v := range params {
		res = strings.ReplaceAll(res, "#"+k+"#", v)
	}
	return res
}

// MaskAPIKey returns a display-safe form (bullet prefix + last 4 chars). Never returns the full key.
func MaskAPIKey(key string) string {
	key = strings.TrimSpace(key)
	if key == "" {
		return ""
	}
	if len(key) <= 4 {
		return "••••"
	}
	return "••••" + key[len(key)-4:]
}

func ToSettingsResponse(s *Settings, effectiveAPIKey, baseURL string) *SettingsResponse {
	if s == nil {
		s = DefaultSettings()
	}
	effective := strings.TrimSpace(effectiveAPIKey)
	configured := effective != ""
	fromPanel := s != nil && strings.TrimSpace(s.APIKey) != ""
	staffTID := s.StaffTemplateID
	if staffTID <= 0 {
		staffTID = DefaultStaffTemplateID
	}
	custTID := s.TemplateID
	if custTID <= 0 {
		custTID = DefaultTemplateID
	}
	return &SettingsResponse{
		ID:                s.ID,
		Enabled:           s.Enabled,
		TemplateID:        custTID,
		StaffTemplateID:   staffTID,
		LineNumber:        s.LineNumber,
		SenderName:        s.SenderName,
		ReminderOffsetMin: s.ReminderOffsetMin,
		AllowedIP:         s.AllowedIP,
		APIKeyConfigured:  configured,
		APIKey:            effective,
		APIKeyMasked:      MaskAPIKey(effective),
		APIKeyFromPanel:   fromPanel,
		BaseURL:           baseURL,
		KeyType:           "عملیاتی / Production",
		CreatedAt:         s.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:         s.UpdatedAt.UTC().Format(time.RFC3339),
	}
}

func ToLogResponse(l *Log) LogResponse {
	params := l.Params
	if params == nil {
		params = map[string]string{}
	}
	res := LogResponse{
		ID:               l.ID,
		Kind:             l.Kind,
		Status:           l.Status,
		Mobile:           l.Mobile,
		RecipientName:    l.RecipientName,
		RecipientType:    l.RecipientType,
		TemplateID:       l.TemplateID,
		Params:           params,
		BodyPreview:      l.BodyPreview,
		MessageID:        l.MessageID,
		Cost:             l.Cost,
		ProviderStatus:   l.ProviderStatus,
		ProviderMsg:      l.ProviderMsg,
		Error:            l.Error,
		SentByUserID:     l.SentByUserID,
		SentByName:       l.SentByName,
		SentByRole:       l.SentByRole,
		CustomerID:       l.CustomerID,
		CustomerName:     l.CustomerName,
		ActivityID:       l.ActivityID,
		ConsultantUserID: l.ConsultantUserID,
		CreatedAt:        l.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:        l.UpdatedAt.UTC().Format(time.RFC3339),
	}
	if !l.AppointmentAt.IsZero() {
		res.AppointmentAt = l.AppointmentAt.UTC().Format(time.RFC3339)
	}
	if l.ScheduledFor != nil {
		s := l.ScheduledFor.UTC().Format(time.RFC3339)
		res.ScheduledFor = &s
	}
	if l.SentAt != nil {
		s := l.SentAt.UTC().Format(time.RFC3339)
		res.SentAt = &s
	}
	return res
}
