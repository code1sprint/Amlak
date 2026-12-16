package notification

import (
	"fmt"
	"strconv"
	"strings"
	"time"
)

func tehranDate(t time.Time) string {
	loc, err := time.LoadLocation(DefaultTimezone)
	if err != nil {
		loc = time.FixedZone("IRST", 3*3600+30*60)
	}
	return t.In(loc).Format("2006-01-02")
}

func LeadAssigned(actorID, leadID, assigneeID string) Event {
	return Event{
		Type:        TypeLeadAssigned,
		Priority:    PriorityHigh,
		Title:       "سرنخ جدید به شما ارجاع شد",
		Body:        "یک سرنخ به شما اختصاص داده شد.",
		EntityType:  EntityLead,
		EntityID:    leadID,
		Href:        "/leads",
		DedupeKey:   "lead:" + leadID + ":assigned",
		ActorUserID: actorID,
		Recipients:  []string{assigneeID},
	}
}

func DealAssigned(actorID, dealID, primaryID string) Event {
	return Event{
		Type:        TypeDealAssigned,
		Priority:    PriorityHigh,
		Title:       "معامله به شما ارجاع شد",
		Body:        "یک معامله به‌عنوان کارشناس اصلی به شما اختصاص داده شد.",
		EntityType:  EntityDeal,
		EntityID:    dealID,
		Href:        "/deals/" + dealID,
		DedupeKey:   "deal:" + dealID + ":assigned",
		ActorUserID: actorID,
		Recipients:  []string{primaryID},
	}
}

func DealCollaboratorAdded(actorID, dealID, collaboratorID string) Event {
	return Event{
		Type:        TypeDealCollaboratorAdded,
		Priority:    PriorityNormal,
		Title:       "شما به معامله اضافه شدید",
		Body:        "به‌عنوان همکار به یک معامله اضافه شدید.",
		EntityType:  EntityDeal,
		EntityID:    dealID,
		Href:        "/deals/" + dealID,
		DedupeKey:   "deal:" + dealID + ":collab:" + collaboratorID,
		ActorUserID: actorID,
		Recipients:  []string{collaboratorID},
	}
}

func ActivityAssigned(actorID, activityID, consultantID, title string) Event {
	body := "یک فعالیت به شما ارجاع شد."
	if strings.TrimSpace(title) != "" {
		body = "فعالیت «" + strings.TrimSpace(title) + "» به شما ارجاع شد."
	}
	return Event{
		Type:        TypeActivityAssigned,
		Priority:    PriorityNormal,
		Title:       "فعالیت جدید به شما ارجاع شد",
		Body:        body,
		EntityType:  EntityActivity,
		EntityID:    activityID,
		Href:        "/follow-ups",
		DedupeKey:   "activity:" + activityID + ":assigned",
		ActorUserID: actorID,
		Recipients:  []string{consultantID},
	}
}

func ActivityCoWork(actorID, activityID, partnerConsultantID, customerName, title string) Event {
	customerDesc := "یکی از مشتریان شما"
	if strings.TrimSpace(customerName) != "" {
		customerDesc = "مشتری شما («" + strings.TrimSpace(customerName) + "»)"
	}
	body := "فعالیتی برای " + customerDesc + " ثبت شد."
	if strings.TrimSpace(title) != "" {
		body = "فعالیت «" + strings.TrimSpace(title) + "» برای " + customerDesc + " ثبت شد."
	}
	return Event{
		Type:        TypeActivityCoWork,
		Priority:    PriorityNormal,
		Title:       "هماهنگی فعالیت برای مشتری شما",
		Body:        body,
		EntityType:  EntityActivity,
		EntityID:    activityID,
		Href:        "/follow-ups",
		DedupeKey:   "activity:" + activityID + ":cowork:" + partnerConsultantID,
		ActorUserID: actorID,
		Recipients:  []string{partnerConsultantID},
	}
}

func ActivityOverdueDigest(userID string, count int, now time.Time) Event {
	if count < 1 {
		count = 1
	}
	body := fmt.Sprintf("%s پیگیری سررسید گذشته دارید.", persianCount(count))
	return Event{
		Type:       TypeActivityOverdue,
		Priority:   PriorityHigh,
		Title:      "پیگیری‌های سررسید گذشته",
		Body:       body,
		EntityType: EntityActivity,
		Href:       "/follow-ups",
		DedupeKey:  "digest:overdue:" + userID + ":" + tehranDate(now),
		Recipients: []string{userID},
		Meta:       map[string]any{"count": count, "date": tehranDate(now)},
	}
}

func ActivitySoon(activityID, consultantID, title string) Event {
	body := "یک قرار تا یک ساعت دیگر دارید."
	if strings.TrimSpace(title) != "" {
		body = "«" + strings.TrimSpace(title) + "» تا یک ساعت دیگر."
	}
	return Event{
		Type:       TypeActivitySoon,
		Priority:   PriorityHigh,
		Title:      "قرار نزدیک",
		Body:       body,
		EntityType: EntityActivity,
		EntityID:   activityID,
		Href:       "/follow-ups",
		DedupeKey:  "activity:" + activityID + ":soon",
		Recipients: []string{consultantID},
	}
}

func LeadSLAWarning(leadID, assigneeID string) Event {
	return Event{
		Type:       TypeLeadSLAWarning,
		Priority:   PriorityHigh,
		Title:      "مهلت پاسخ اول رو به پایان است",
		Body:       "سرنخ جدید هنوز تماس مؤثر ندارد و به سقف ۲ ساعت کاری نزدیک شده است.",
		EntityType: EntityLead,
		EntityID:   leadID,
		Href:       "/leads",
		DedupeKey:  "lead:" + leadID + ":sla_warning",
		Recipients: []string{assigneeID},
	}
}

func LeadSLABreachDigest(managerID string, count int, now time.Time) Event {
	return Event{
		Type:       TypeLeadSLABreach,
		Priority:   PriorityHigh,
		Title:      "نقض SLA پاسخ اول",
		Body:       fmt.Sprintf("%s سرنخ جدید بدون تماس مؤثر از سقف ۲ ساعت کاری گذشته‌اند.", persianCount(count)),
		EntityType: EntityLead,
		Href:       "/leads",
		DedupeKey:  "digest:sla_breach:" + managerID + ":" + tehranDate(now),
		Recipients: []string{managerID},
		Meta:       map[string]any{"count": count, "date": tehranDate(now)},
	}
}

func LeadLost(actorID, leadID, assigneeID string) Event {
	return Event{
		Type:        TypeLeadLost,
		Priority:    PriorityHigh,
		Title:       "سرنخ از دست رفت",
		Body:        "یک سرنخ به وضعیت ازدست‌رفته تغییر کرد.",
		EntityType:  EntityLead,
		EntityID:    leadID,
		Href:        "/leads",
		DedupeKey:   "lead:" + leadID + ":lost",
		ActorUserID: actorID,
		Recipients:  []string{assigneeID},
	}
}

func DealLost(actorID, dealID string, recipients []string) Event {
	return Event{
		Type:        TypeDealLost,
		Priority:    PriorityHigh,
		Title:       "معامله با نتیجه ازدست‌رفته لغو شد",
		Body:        "معامله لغو شد و سرنخ مرتبط از دست رفت.",
		EntityType:  EntityDeal,
		EntityID:    dealID,
		Href:        "/deals/" + dealID,
		DedupeKey:   "deal:" + dealID + ":lost",
		ActorUserID: actorID,
		Recipients:  recipients,
	}
}

func DealMilestone(actorID, dealID, status string, recipients []string) Event {
	title, body := dealMilestoneCopy(status)
	return Event{
		Type:        TypeDealMilestone,
		Priority:    PriorityHigh,
		Title:       title,
		Body:        body,
		EntityType:  EntityDeal,
		EntityID:    dealID,
		Href:        "/deals/" + dealID,
		DedupeKey:   "deal:" + dealID + ":status:" + status,
		ActorUserID: actorID,
		Recipients:  recipients,
		Meta:        map[string]any{"status": status},
	}
}

func PropertyStatusChanged(actorID, propertyID, status string, recipients []string) Event {
	title, body := propertyStatusCopy(status)
	return Event{
		Type:        TypePropertyStatus,
		Priority:    PriorityHigh,
		Title:       title,
		Body:        body,
		EntityType:  EntityProperty,
		EntityID:    propertyID,
		Href:        "/properties/" + propertyID,
		DedupeKey:   "property:" + propertyID + ":status:" + status,
		ActorUserID: actorID,
		Recipients:  recipients,
		Meta:        map[string]any{"status": status},
	}
}

func SMSFailed(senderID, logID string) Event {
	return Event{
		Type:       TypeSMSFailed,
		Priority:   PriorityHigh,
		Title:      "ارسال پیامک ناموفق بود",
		Body:       "ارسال پیامک قرار ملاقات انجام نشد. می‌توانید از گزارش پیامک دوباره تلاش کنید.",
		EntityType: EntitySMS,
		EntityID:   logID,
		Href:       "/follow-ups",
		DedupeKey:  "sms:" + logID + ":failed",
		Recipients: []string{senderID},
	}
}

func ManagerManual(actorID, sendID, recipientID, title, body, href, entityType, entityID string, now time.Time) Event {
	if strings.TrimSpace(href) == "" {
		href = ManualDefaultHref
	}
	return Event{
		Type:        TypeManagerManual,
		Priority:    PriorityNormal,
		Title:       title,
		Body:        body,
		EntityType:  entityType,
		EntityID:    entityID,
		Href:        href,
		DedupeKey:   "manual:" + actorID + ":" + tehranDate(now) + ":" + sendID + ":" + recipientID,
		ActorUserID: actorID,
		Recipients:  []string{recipientID},
	}
}

func ManagerMorningDigest(managerID string, c DigestCounts, now time.Time) Event {
	parts := make([]string, 0, 4)
	if c.SLABreaches > 0 {
		parts = append(parts, fmt.Sprintf("%s نقض SLA", persianCount(c.SLABreaches)))
	}
	if c.LostLeads > 0 {
		parts = append(parts, fmt.Sprintf("%s سرنخ ازدست‌رفته", persianCount(c.LostLeads)))
	}
	if c.LostDeals > 0 {
		parts = append(parts, fmt.Sprintf("%s معامله لغو‌شده", persianCount(c.LostDeals)))
	}
	if c.SMSFailures > 0 {
		parts = append(parts, fmt.Sprintf("%s پیامک ناموفق", persianCount(c.SMSFailures)))
	}
	body := "جمع‌بندی استثناهای کاری امروز."
	if len(parts) > 0 {
		body = strings.Join(parts, "، ") + "."
	}
	return Event{
		Type:       TypeManagerDigest,
		Priority:   PriorityNormal,
		Title:      "خلاصه صبحگاهی استثناها",
		Body:       body,
		Href:       "/dashboard",
		DedupeKey:  "digest:manager:" + managerID + ":" + tehranDate(now),
		Recipients: []string{managerID},
		Meta: map[string]any{
			"slaBreaches": c.SLABreaches,
			"lostLeads":   c.LostLeads,
			"lostDeals":   c.LostDeals,
			"smsFailures": c.SMSFailures,
			"date":        tehranDate(now),
		},
	}
}

const (
	KPIBriefTitleMax = 80
	KPIBriefBodyMax  = 280
	KPIBriefHref     = "/reports"
)

// ManagerKPIBrief is the daily AI/template narrative of org KPIs for one manager.
func ManagerKPIBrief(managerID, title, body, source string, now time.Time) Event {
	title = clampRunes(strings.TrimSpace(title), KPIBriefTitleMax)
	body = clampRunes(strings.TrimSpace(body), KPIBriefBodyMax)
	if title == "" {
		title = "بریف صبح هوش مصنوعی"
	}
	if body == "" {
		body = "خلاصه شاخص‌های ماه جاری آماده است."
	}
	if strings.TrimSpace(source) == "" {
		source = "template"
	}
	day := tehranDate(now)
	return Event{
		Type:       TypeManagerKPIBrief,
		Priority:   PriorityNormal,
		Title:      title,
		Body:       body,
		Href:       KPIBriefHref,
		DedupeKey:  "kpi.brief:" + managerID + ":" + day,
		Recipients: []string{managerID},
		Meta: map[string]any{
			"date":   day,
			"source": source,
		},
	}
}

func clampRunes(s string, max int) string {
	if max <= 0 {
		return s
	}
	r := []rune(s)
	if len(r) <= max {
		return s
	}
	if max == 1 {
		return string(r[:1])
	}
	return string(r[:max-1]) + "…"
}

func dealMilestoneCopy(status string) (string, string) {
	switch status {
	case "AGREED":
		return "معامله به توافق رسید", "وضعیت معامله به توافق‌شده تغییر کرد."
	case "UNDER_CONTRACT":
		return "معامله وارد قرارداد شد", "وضعیت معامله به در حال قرارداد تغییر کرد."
	case "CLOSED":
		return "معامله بسته شد", "معامله با موفقیت بسته شد."
	case "CANCELLED":
		return "معامله لغو شد", "وضعیت معامله به لغو‌شده تغییر کرد."
	default:
		return "به‌روزرسانی معامله", "وضعیت معامله تغییر کرد."
	}
}

func propertyStatusCopy(status string) (string, string) {
	switch status {
	case "RESERVED":
		return "ملک رزرو شد", "وضعیت فایل به رزرو تغییر کرد."
	case "SOLD":
		return "ملک فروخته شد", "وضعیت فایل به فروخته‌شده تغییر کرد."
	case "RENTED":
		return "ملک اجاره رفت", "وضعیت فایل به اجاره‌رفته تغییر کرد."
	default:
		return "تغییر وضعیت ملک", "وضعیت فایل تغییر کرد."
	}
}

func persianCount(n int) string {
	return strconv.Itoa(n)
}

func LicenseQuotaWarning(recipientIDs []string, metricLabel, dedupeKey string, used, total int64) Event {
	return Event{
		Type:       TypeLicenseQuotaWarning,
		Priority:   PriorityHigh,
		Title:      "هشدار مصرف سهمیه " + metricLabel,
		Body:       fmt.Sprintf("مصرف %s به بیش از ۸۰٪ (%d از %d) رسیده است. برای جلوگیری از توقف، بسته شارژ تهیه کنید.", metricLabel, used, total),
		EntityType: EntitySMS,
		EntityID:   dedupeKey,
		Href:       "/settings?tab=subscription",
		DedupeKey:  dedupeKey,
		Recipients: recipientIDs,
	}
}

func LicenseQuotaExceeded(recipientIDs []string, metricLabel, dedupeKey string, used, total int64) Event {
	return Event{
		Type:       TypeLicenseQuotaExceeded,
		Priority:   PriorityHigh,
		Title:      "تکمیل سقف سهمیه " + metricLabel,
		Body:       fmt.Sprintf("سقف سهمیه %s (%d از %d) تکمیل شده و ارسال متوقف گردید. لطفاً بسته شارژ مازاد تهیه کنید.", metricLabel, used, total),
		EntityType: EntitySMS,
		EntityID:   dedupeKey,
		Href:       "/settings?tab=subscription",
		DedupeKey:  dedupeKey,
		Recipients: recipientIDs,
	}
}
