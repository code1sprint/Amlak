package assistant

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/soheil/amlak/backend/internal/activity"
	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/internal/deal"
	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/property"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

func proposeToolSchemas() []ToolDefinition {
	obj := func(props map[string]any, required ...string) map[string]any {
		m := map[string]any{
			"type":       "object",
			"properties": props,
		}
		if len(required) > 0 {
			m["required"] = required
		}
		return m
	}
	str := map[string]any{"type": "string"}
	num := map[string]any{"type": "number"}
	boolType := map[string]any{"type": "boolean"}
	strArr := map[string]any{"type": "array", "items": str}

	return []ToolDefinition{
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "propose_create_customer",
				Description: "پیشنهاد ایجاد مشتری جدید (کارت تایید برای کاربر نمایش داده می‌شود).",
				Parameters: obj(map[string]any{
					"name":   map[string]any{"type": "string", "description": "نام کامل مشتری (حداقل ۲ حرف)"},
					"mobile": map[string]any{"type": "string", "description": "شماره موبایل ۱۱ رقمی (مثلاً 09123456789)"},
					"roles":  map[string]any{"type": "array", "items": str, "description": "حداقل یک نقش از: BUYER|SELLER|TENANT|LANDLORD|INVESTOR|PARTICIPATION_PARTNER"},
					"phone":  str,
					"notes":  str,
				}, "name", "mobile", "roles"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "propose_update_customer",
				Description: "پیشنهاد ویرایش اطلاعات مشتری با شناسه.",
				Parameters: obj(map[string]any{
					"id":       str,
					"name":     str,
					"mobile":   str,
					"phone":    str,
					"notes":    str,
					"isActive": boolType,
				}, "id"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "propose_delete_customer",
				Description: "پیشنهاد حذف نرم (غیرفعال‌سازی) مشتری با شناسه.",
				Parameters:  obj(map[string]any{"id": str}, "id"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "propose_create_lead",
				Description: "پیشنهاد ثبت لید/متقاضی جدید برای یک مشتری.",
				Parameters: obj(map[string]any{
					"customerId":     str,
					"intent":         map[string]any{"type": "string", "description": "BUY|RENT"},
					"stage":          map[string]any{"type": "string", "description": "NEW|CONTACTED|INTERESTED|NEGOTIATION|CLOSED|LOST"},
					"preferredAreas": strArr,
					"budgetMin":      num,
					"budgetMax":      num,
					"mortgageMax":    num,
					"rentMax":        num,
					"roomsMin":       map[string]any{"type": "integer"},
					"notes":          str,
				}, "customerId", "intent"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "propose_update_lead",
				Description: "پیشنهاد ویرایش لید (تغییر مرحله، بودجه، یادداشت، زمان تماس بعدی).",
				Parameters: obj(map[string]any{
					"id":            str,
					"stage":         map[string]any{"type": "string", "description": "NEW|CONTACTED|INTERESTED|NEGOTIATION|CLOSED|LOST"},
					"intent":        map[string]any{"type": "string", "description": "BUY|RENT"},
					"budgetMin":     num,
					"budgetMax":     num,
					"mortgageMax":   num,
					"rentMax":       num,
					"notes":         str,
					"nextContactAt": map[string]any{"type": "string", "description": "تاریخ/ساعت RFC3339"},
				}, "id"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "propose_create_activity",
				Description: "پیشنهاد ثبت پیگیری/تماس/بازدید/یادداشت جدید.",
				Parameters: obj(map[string]any{
					"customerId":  str,
					"type":        map[string]any{"type": "string", "description": "CALL|MEETING|VISIT|REMINDER|NOTE|EMAIL|WHATSAPP"},
					"title":       str,
					"scheduledAt": map[string]any{"type": "string", "description": "زمان برنامه‌ریزی با فرمت RFC3339 (مثلاً 2026-12-17T10:00:00+03:30)"},
					"leadId":      str,
					"propertyId":  str,
					"dealId":      str,
					"description": str,
				}, "customerId", "type", "title", "scheduledAt"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "propose_update_activity",
				Description: "پیشنهاد ویرایش یا تکمیل پیگیری (تغییر وضعیت به COMPLETED/CANCELLED، زمان، نتیجه).",
				Parameters: obj(map[string]any{
					"id":          str,
					"status":      map[string]any{"type": "string", "description": "PENDING|COMPLETED|CANCELLED"},
					"title":       str,
					"scheduledAt": str,
					"outcome":     map[string]any{"type": "string", "description": "CONNECTED|NO_ANSWER|INTERESTED|NOT_INTERESTED|RESCHEDULED|VISIT_DONE|CALLBACK_REQUESTED"},
					"outcomeNote": str,
				}, "id"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "propose_delete_activity",
				Description: "پیشنهاد حذف پیگیری با شناسه.",
				Parameters:  obj(map[string]any{"id": str}, "id"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "propose_create_property",
				Description: "پیشنهاد ثبت فایل ملک جدید.",
				Parameters: obj(map[string]any{
					"title":              str,
					"dealType":           map[string]any{"type": "string", "description": "SALE|RENT|PRE_SALE|PARTICIPATION"},
					"propertyType":       map[string]any{"type": "string", "description": "APARTMENT|VILLA|HOUSE|LAND|OFFICE|SHOP|OLD_BUILDING|INDUSTRIAL"},
					"district":           map[string]any{"type": "string", "description": "نام محله (الزامی)"},
					"city":               map[string]any{"type": "string", "description": "نام شهر (الزامی، مثلاً اردبیل یا تهران)"},
					"area":               map[string]any{"type": "number", "description": "متراژ به متر مربع (الزامی، بزرگ‌تر از صفر)"},
					"rooms":              map[string]any{"type": "integer"},
					"price":              map[string]any{"type": "number", "description": "قیمت کل به تومان (برای فروش الزامی)"},
					"mortgage":           map[string]any{"type": "number", "description": "مبلغ رهن به تومان (برای رهن/اجاره)"},
					"rent":               map[string]any{"type": "number", "description": "مبلغ اجاره ماهانه به تومان (برای اجاره)"},
					"paymentCash":        boolType,
					"paymentInstallment": boolType,
					"paymentBarter":      boolType,
					"parking":            boolType,
					"elevator":           boolType,
					"ownerCustomerId":    map[string]any{"type": "string", "description": "شناسه مشتری مالک (اگر از search_customers پیدا شده باشد، دیگر نیازی به پرسیدن موبایل نیست)"},
					"ownerName":          map[string]any{"type": "string", "description": "نام مالک ملک"},
					"ownerMobile":        map[string]any{"type": "string", "description": "شماره موبایل ۱۱ رقمی مالک (اگر در مشتریان پیدا نشد)"},
					"publicNotes":        str,
				}, "title", "dealType", "propertyType", "city", "district", "area"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "propose_update_property",
				Description: "پیشنهاد ویرایش فایل ملک (قیمت، رهن/اجاره، وضعیت، محله، توضیحات).",
				Parameters: obj(map[string]any{
					"id":          str,
					"title":       str,
					"status":      map[string]any{"type": "string", "description": "AVAILABLE|RESERVED|SOLD|RENTED|ARCHIVED"},
					"district":    str,
					"area":        num,
					"rooms":       map[string]any{"type": "integer"},
					"price":       num,
					"mortgage":    num,
					"rent":        num,
					"publicNotes": str,
				}, "id"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "propose_delete_property",
				Description: "پیشنهاد حذف/انتقال فایل ملک به سطل زباله با شناسه.",
				Parameters:  obj(map[string]any{"id": str}, "id"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "propose_transition_deal",
				Description: "پیشنهاد تغییر وضعیت معامله (OPEN|CLOSED|CANCELLED).",
				Parameters: obj(map[string]any{
					"id":           str,
					"toStatus":     map[string]any{"type": "string", "description": "OPEN|CLOSED|CANCELLED"},
					"cancelReason": str,
					"leadOutcome":  map[string]any{"type": "string", "description": "KEEP|LOST|NEGOTIATION"},
					"note":         str,
				}, "id", "toStatus"),
			},
		},
	}
}

func isProposalTool(name string) bool {
	return strings.HasPrefix(strings.TrimSpace(name), "propose_")
}

func buildActionProposal(userID, threadID, toolName, arguments string) (*ActionProposal, error) {
	args := map[string]any{}
	if strings.TrimSpace(arguments) != "" {
		if err := json.Unmarshal([]byte(arguments), &args); err != nil {
			return nil, fmt.Errorf("invalid arguments JSON: %s", err.Error())
		}
	}

	act := &ActionProposal{
		ThreadID: threadID,
		UserID:   userID,
		ToolName: toolName,
		Payload:  args,
		Status:   ActionStatusPending,
	}

	addField := func(label, val string) {
		val = strings.TrimSpace(val)
		if val != "" {
			act.Fields = append(act.Fields, ActionField{Label: label, Value: val})
		}
	}

	switch toolName {
	case "propose_create_customer":
		name, mobile := strArg(args, "name"), strArg(args, "mobile")
		if name == "" || mobile == "" {
			return nil, fmt.Errorf("name and mobile are required")
		}
		act.Operation, act.EntityType = "create", "customer"
		act.Title = "ایجاد مشتری جدید"
		act.Summary = fmt.Sprintf("مشتری «%s» با شماره %s ثبت شود.", name, mobile)
		addField("نام", name)
		addField("موبایل", mobile)
		if roles := strSliceArg(args, "roles"); len(roles) > 0 {
			faRoles := make([]string, 0, len(roles))
			for _, r := range roles {
				faRoles = append(faRoles, faCustomerRole(r))
			}
			addField("نقش‌ها", strings.Join(faRoles, "، "))
		}
		addField("یادداشت", strArg(args, "notes"))

	case "propose_update_customer":
		id := strArg(args, "id")
		if id == "" {
			return nil, fmt.Errorf("id is required")
		}
		act.Operation, act.EntityType, act.EntityID = "update", "customer", id
		act.Title = "ویرایش اطلاعات مشتری"
		act.Summary = fmt.Sprintf("اطلاعات مشتری %s به‌روزرسانی شود.", id)
		addField("شناسه", id)
		addField("نام", strArg(args, "name"))
		addField("موبایل", strArg(args, "mobile"))
		addField("یادداشت", strArg(args, "notes"))

	case "propose_delete_customer":
		id := strArg(args, "id")
		if id == "" {
			return nil, fmt.Errorf("id is required")
		}
		act.Operation, act.EntityType, act.EntityID = "delete", "customer", id
		act.Title = "حذف مشتری"
		act.Summary = fmt.Sprintf("مشتری %s غیرفعال/حذف شود.", id)
		addField("شناسه مشتری", id)

	case "propose_create_lead":
		cid, intent := strArg(args, "customerId"), strings.ToUpper(strArg(args, "intent"))
		if cid == "" || intent == "" {
			return nil, fmt.Errorf("customerId and intent are required")
		}
		act.Operation, act.EntityType = "create", "lead"
		act.Title = "ثبت لید جدید"
		act.Summary = fmt.Sprintf("لید جدید (%s) برای مشتری %s ثبت شود.", faLeadIntent(intent), cid)
		addField("شناسه مشتری", cid)
		addField("نوع تقاضا", faLeadIntent(intent))
		addField("مرحله", faLeadStage(strArg(args, "stage")))
		if areas := strSliceArg(args, "preferredAreas"); len(areas) > 0 {
			addField("مناطق", strings.Join(areas, "، "))
		}
		addField("یادداشت", strArg(args, "notes"))

	case "propose_update_lead":
		id := strArg(args, "id")
		if id == "" {
			return nil, fmt.Errorf("id is required")
		}
		act.Operation, act.EntityType, act.EntityID = "update", "lead", id
		act.Title = "ویرایش لید"
		act.Summary = fmt.Sprintf("اطلاعات لید %s به‌روزرسانی شود.", id)
		addField("شناسه لید", id)
		addField("مرحله", faLeadStage(strArg(args, "stage")))
		addField("نوع تقاضا", faLeadIntent(strArg(args, "intent")))
		addField("یادداشت", strArg(args, "notes"))
		addField("تماس بعدی", strArg(args, "nextContactAt"))

	case "propose_create_activity":
		cid, typ, title, sched := strArg(args, "customerId"), strings.ToUpper(strArg(args, "type")), strArg(args, "title"), strArg(args, "scheduledAt")
		if cid == "" || typ == "" || title == "" || sched == "" {
			return nil, fmt.Errorf("customerId, type, title and scheduledAt are required")
		}
		act.Operation, act.EntityType = "create", "activity"
		act.Title = "ثبت پیگیری جدید"
		act.Summary = fmt.Sprintf("پیگیری «%s» (%s) در زمان %s ثبت شود.", title, faActivityType(typ), sched)
		addField("عنوان", title)
		addField("نوع", faActivityType(typ))
		addField("زمان", sched)
		addField("شناسه مشتری", cid)

	case "propose_update_activity":
		id := strArg(args, "id")
		if id == "" {
			return nil, fmt.Errorf("id is required")
		}
		act.Operation, act.EntityType, act.EntityID = "update", "activity", id
		act.Title = "ویرایش پیگیری"
		act.Summary = fmt.Sprintf("پیگیری %s به‌روزرسانی شود.", id)
		addField("شناسه پیگیری", id)
		addField("وضعیت", faActivityStatus(strArg(args, "status")))
		addField("نتیجه", faActivityOutcome(strArg(args, "outcome")))
		addField("زمان جدید", strArg(args, "scheduledAt"))

	case "propose_delete_activity":
		id := strArg(args, "id")
		if id == "" {
			return nil, fmt.Errorf("id is required")
		}
		act.Operation, act.EntityType, act.EntityID = "delete", "activity", id
		act.Title = "حذف پیگیری"
		act.Summary = fmt.Sprintf("پیگیری %s حذف شود.", id)
		addField("شناسه پیگیری", id)

	case "propose_create_property":
		title, dt, pt := strArg(args, "title"), normalizeDealType(strArg(args, "dealType")), normalizePropertyType(strArg(args, "propertyType"))
		city, district := strArg(args, "city"), strArg(args, "district")
		areaPtr := floatPtrArg(args, "area")
		pricePtr := floatPtrArg(args, "price")
		mortgagePtr := floatPtrArg(args, "mortgage")
		rentPtr := floatPtrArg(args, "rent")
		ownerName, ownerMobile, ownerCustID := strArg(args, "ownerName"), strArg(args, "ownerMobile"), strArg(args, "ownerCustomerId")

		var missing []string
		if title == "" {
			missing = append(missing, "عنوان ملک")
		}
		if dt == "" {
			missing = append(missing, "نوع معامله")
		}
		if pt == "" {
			missing = append(missing, "نوع ملک")
		}
		if city == "" {
			missing = append(missing, "نام شهر")
		}
		if district == "" {
			missing = append(missing, "نام محله")
		}
		if areaPtr == nil || *areaPtr <= 0 {
			missing = append(missing, "متراژ")
		}
		if dt == property.DealSale && (pricePtr == nil || *pricePtr <= 0) {
			missing = append(missing, "قیمت فروش")
		}
		if dt == property.DealRent && (mortgagePtr == nil || *mortgagePtr <= 0) && (rentPtr == nil || *rentPtr <= 0) {
			missing = append(missing, "مبلغ رهن یا اجاره")
		}
		if ownerCustID == "" && ownerName == "" && ownerMobile == "" {
			missing = append(missing, "نام یا موبایل مالک")
		}
		if len(missing) > 0 {
			return nil, fmt.Errorf("اطلاعات زیر برای ثبت فایل الزامی است و باید از کاربر پرسیده شود: %s", strings.Join(missing, "، "))
		}
		act.Operation, act.EntityType = "create", "property"
		act.Title = "ثبت فایل ملک جدید"
		act.Summary = fmt.Sprintf("فایل «%s» (%s / %s) ثبت شود.", title, faDealType(dt), faPropertyType(pt))
		addField("عنوان", title)
		addField("نوع معامله", faDealType(dt))
		addField("نوع ملک", faPropertyType(pt))
		addField("شهر", city)
		addField("محله", district)
		addField("نام مالک", ownerName)
		addField("موبایل مالک", ownerMobile)
		addField("شناسه مشتری مالک", ownerCustID)
		if p := floatPtrArg(args, "area"); p != nil && *p > 0 {
			addField("متراژ", fmt.Sprintf("%.0f متر", *p))
		}
		if p := intPtrArg(args, "rooms"); p != nil && *p > 0 {
			addField("خواب", fmt.Sprintf("%d خواب", *p))
		}
		if p := floatPtrArg(args, "price"); p != nil && *p > 0 {
			addField("قیمت", fmt.Sprintf("%.0f تومان", *p))
		}
		if p := floatPtrArg(args, "mortgage"); p != nil && *p > 0 {
			addField("رهن", fmt.Sprintf("%.0f تومان", *p))
		}
		if p := floatPtrArg(args, "rent"); p != nil && *p > 0 {
			addField("اجاره", fmt.Sprintf("%.0f تومان", *p))
		}

	case "propose_update_property":
		id := strArg(args, "id")
		if id == "" {
			return nil, fmt.Errorf("id is required")
		}
		act.Operation, act.EntityType, act.EntityID = "update", "property", id
		act.Title = "ویرایش فایل ملک"
		act.Summary = fmt.Sprintf("فایل ملک %s به‌روزرسانی شود.", id)
		addField("شناسه ملک", id)
		addField("عنوان", strArg(args, "title"))
		addField("وضعیت", faPropertyStatus(strArg(args, "status")))
		addField("محله", strArg(args, "district"))

	case "propose_delete_property":
		id := strArg(args, "id")
		if id == "" {
			return nil, fmt.Errorf("id is required")
		}
		act.Operation, act.EntityType, act.EntityID = "delete", "property", id
		act.Title = "حذف فایل ملک"
		act.Summary = fmt.Sprintf("فایل ملک %s به سطل زباله منتقل شود.", id)
		addField("شناسه ملک", id)

	case "propose_transition_deal":
		id, toStatus := strArg(args, "id"), strings.ToUpper(strArg(args, "toStatus"))
		if id == "" || toStatus == "" {
			return nil, fmt.Errorf("id and toStatus are required")
		}
		act.Operation, act.EntityType, act.EntityID = "transition", "deal", id
		act.Title = "تغییر وضعیت معامله"
		act.Summary = fmt.Sprintf("وضعیت معامله %s به «%s» تغییر کند.", id, faDealStatus(toStatus))
		addField("شناسه معامله", id)
		addField("وضعیت جدید", faDealStatus(toStatus))
		addField("یادداشت", strArg(args, "note"))

	default:
		return nil, fmt.Errorf("unknown proposal tool %s", toolName)
	}

	return act, nil
}

func (c *CRMCatalog) ExecuteAction(ctx context.Context, act *ActionProposal) (*Citation, error) {
	if act == nil {
		return nil, fmt.Errorf("nil action")
	}
	args := act.Payload
	if args == nil {
		args = map[string]any{}
	}
	callerID := requestctx.UserID(ctx)

	switch act.ToolName {
	case "propose_create_customer":
		roles := strSliceArg(args, "roles")
		if len(roles) == 0 {
			roles = []string{"BUYER"}
		}
		res, err := c.Customers.Create(ctx, customer.CreateCustomerRequest{
			Name:                 strArg(args, "name"),
			Mobile:               strArg(args, "mobile"),
			Phone:                strArg(args, "phone"),
			Roles:                roles,
			Notes:                strArg(args, "notes"),
			AssignedConsultantID: callerID,
		})
		if err != nil {
			return nil, err
		}
		return &Citation{EntityType: "customer", EntityID: res.ID, Label: res.Name, Href: "/customers/" + res.ID}, nil

	case "propose_update_customer":
		req := customer.UpdateCustomerRequest{
			Name:     strPtrArg(args, "name"),
			Mobile:   strPtrArg(args, "mobile"),
			Phone:    strPtrArg(args, "phone"),
			Notes:    strPtrArg(args, "notes"),
			IsActive: boolPtrArg(args, "isActive"),
		}
		res, err := c.Customers.Update(ctx, strArg(args, "id"), req)
		if err != nil {
			return nil, err
		}
		return &Citation{EntityType: "customer", EntityID: res.ID, Label: res.Name, Href: "/customers/" + res.ID}, nil

	case "propose_delete_customer":
		id := strArg(args, "id")
		if err := c.Customers.SoftDelete(ctx, id); err != nil {
			return nil, err
		}
		return &Citation{EntityType: "customer", EntityID: id, Label: "مشتری حذف‌شده", Href: "/customers"}, nil

	case "propose_create_lead":
		res, err := c.Leads.Create(ctx, lead.CreateLeadRequest{
			CustomerID:     strArg(args, "customerId"),
			Intent:         strings.ToUpper(strArg(args, "intent")),
			Stage:          strings.ToUpper(strArg(args, "stage")),
			PreferredAreas: strSliceArg(args, "preferredAreas"),
			BudgetMin:      floatPtrArg(args, "budgetMin"),
			BudgetMax:      floatPtrArg(args, "budgetMax"),
			MortgageMax:    floatPtrArg(args, "mortgageMax"),
			RentMax:        floatPtrArg(args, "rentMax"),
			RoomsMin:       intPtrArg(args, "roomsMin"),
			Notes:          strArg(args, "notes"),
		})
		if err != nil {
			return nil, err
		}
		return &Citation{EntityType: "lead", EntityID: res.ID, Label: leadLabel(res), Href: "/leads/" + res.ID}, nil

	case "propose_update_lead":
		req := lead.UpdateLeadRequest{
			Stage:         upperStrPtrArg(args, "stage"),
			Intent:        upperStrPtrArg(args, "intent"),
			BudgetMin:     floatPtrArg(args, "budgetMin"),
			BudgetMax:     floatPtrArg(args, "budgetMax"),
			MortgageMax:   floatPtrArg(args, "mortgageMax"),
			RentMax:       floatPtrArg(args, "rentMax"),
			Notes:         strPtrArg(args, "notes"),
			NextContactAt: strPtrArg(args, "nextContactAt"),
		}
		res, err := c.Leads.Update(ctx, strArg(args, "id"), req)
		if err != nil {
			return nil, err
		}
		return &Citation{EntityType: "lead", EntityID: res.ID, Label: leadLabel(res), Href: "/leads/" + res.ID}, nil

	case "propose_create_activity":
		res, err := c.Activities.Create(ctx, activity.CreateActivityRequest{
			CustomerID:  strArg(args, "customerId"),
			Type:        strings.ToUpper(strArg(args, "type")),
			Title:       strArg(args, "title"),
			ScheduledAt: strArg(args, "scheduledAt"),
			LeadID:      strArg(args, "leadId"),
			PropertyID:  strArg(args, "propertyId"),
			DealID:      strArg(args, "dealId"),
			Description: strArg(args, "description"),
		})
		if err != nil {
			return nil, err
		}
		return &Citation{EntityType: "activity", EntityID: res.ID, Label: activityLabel(res), Href: "/follow-ups"}, nil

	case "propose_update_activity":
		req := activity.UpdateActivityRequest{
			Status:      upperStrPtrArg(args, "status"),
			Title:       strPtrArg(args, "title"),
			ScheduledAt: strPtrArg(args, "scheduledAt"),
			Outcome:     upperStrPtrArg(args, "outcome"),
			OutcomeNote: strPtrArg(args, "outcomeNote"),
		}
		res, err := c.Activities.Update(ctx, strArg(args, "id"), req)
		if err != nil {
			return nil, err
		}
		return &Citation{EntityType: "activity", EntityID: res.ID, Label: activityLabel(res), Href: "/follow-ups"}, nil

	case "propose_delete_activity":
		id := strArg(args, "id")
		if err := c.Activities.Delete(ctx, id); err != nil {
			return nil, err
		}
		return &Citation{EntityType: "activity", EntityID: id, Label: "پیگیری حذف‌شده", Href: "/follow-ups"}, nil

	case "propose_create_property":
		dealType := normalizeDealType(strArg(args, "dealType"))
		ownerName := strArg(args, "ownerName")
		ownerMobile := strArg(args, "ownerMobile")
		ownerCustomerID := strArg(args, "ownerCustomerId")
		if ownerCustomerID == "" && c.Customers != nil {
			searchKey := ownerMobile
			if searchKey == "" {
				searchKey = ownerName
			}
			if searchKey != "" {
				if found, err := c.Customers.List(ctx, customer.ListCustomersQuery{Page: 1, Limit: 5, Search: searchKey}); err == nil {
					for _, item := range found.Data {
						if item != nil {
							ownerCustomerID = item.ID
							if ownerName == "" {
								ownerName = item.Name
							}
							break
						}
					}
				}
			}
		}
		if ownerCustomerID != "" && c.Customers != nil && (ownerMobile == "" || ownerName == "") {
			if cName, cMobile, _, err := c.Customers.GetOwnerContact(ctx, ownerCustomerID); err == nil {
				if ownerName == "" {
					ownerName = cName
				}
				if ownerMobile == "" {
					ownerMobile = cMobile
				}
			}
		}
		if ownerCustomerID == "" && c.Customers != nil && ownerMobile != "" && ownerName != "" {
			role := "SELLER"
			if dealType == property.DealRent {
				role = "LANDLORD"
			}
			if createdCust, err := c.Customers.Create(ctx, customer.CreateCustomerRequest{
				Name:                 ownerName,
				Mobile:               ownerMobile,
				Roles:                []string{role},
				AssignedConsultantID: callerID,
			}); err == nil && createdCust != nil {
				ownerCustomerID = createdCust.ID
			}
		}
		req := property.CreatePropertyRequest{
			Title:              strArg(args, "title"),
			DealType:           dealType,
			PropertyType:       normalizePropertyType(strArg(args, "propertyType")),
			District:           strArg(args, "district"),
			City:               strArg(args, "city"),
			OwnerCustomerID:    ownerCustomerID,
			OwnerName:          ownerName,
			OwnerMobile:        ownerMobile,
			ConsultantID:       callerID,
			PublicNotes:        strArg(args, "publicNotes"),
			PaymentCash:        boolArg(args, "paymentCash"),
			PaymentInstallment: boolArg(args, "paymentInstallment"),
			PaymentBarter:      boolArg(args, "paymentBarter"),
			Parking:            boolArg(args, "parking"),
			Elevator:           boolArg(args, "elevator"),
		}
		if p := floatPtrArg(args, "area"); p != nil {
			req.Area = *p
		}
		if p := intPtrArg(args, "rooms"); p != nil {
			req.Rooms = *p
		}
		if p := floatPtrArg(args, "price"); p != nil {
			req.Price = *p
		}
		if p := floatPtrArg(args, "mortgage"); p != nil {
			req.Mortgage = *p
		}
		if p := floatPtrArg(args, "rent"); p != nil {
			req.Rent = *p
		}
		if req.DealType != property.DealRent && req.DealType != property.DealPreSale {
			if !req.PaymentCash && !req.PaymentInstallment && !req.PaymentBarter {
				req.PaymentCash = true
			}
		}
		if req.DealType == property.DealRent {
			switch {
			case req.Mortgage > 0 && req.Rent == 0:
				req.RentContractType = property.RentContractMortgageOnly
			case req.Mortgage == 0 && req.Rent > 0:
				req.RentContractType = property.RentContractRentOnly
			default:
				req.RentContractType = property.RentContractMortgageAndRent
			}
			req.VacancyStatus = property.VacancyVacant
		}
		if req.UsageType == "" {
			switch req.PropertyType {
			case property.TypeOffice, property.TypeShop:
				req.UsageType = "COMMERCIAL"
			case property.TypeIndustrial:
				req.UsageType = "INDUSTRIAL"
			default:
				req.UsageType = "RESIDENTIAL"
			}
		}
		res, err := c.Properties.Create(ctx, req)
		if err != nil {
			return nil, err
		}
		return &Citation{EntityType: "property", EntityID: res.ID, Label: propertyLabel(res), Href: "/properties/" + res.ID}, nil

	case "propose_update_property":
		req := property.UpdatePropertyRequest{
			Title:       strPtrArg(args, "title"),
			Status:      upperStrPtrArg(args, "status"),
			District:    strPtrArg(args, "district"),
			Area:        floatPtrArg(args, "area"),
			Rooms:       intPtrArg(args, "rooms"),
			Price:       floatPtrArg(args, "price"),
			Mortgage:    floatPtrArg(args, "mortgage"),
			Rent:        floatPtrArg(args, "rent"),
			PublicNotes: strPtrArg(args, "publicNotes"),
		}
		res, err := c.Properties.Update(ctx, strArg(args, "id"), req)
		if err != nil {
			return nil, err
		}
		return &Citation{EntityType: "property", EntityID: res.ID, Label: propertyLabel(res), Href: "/properties/" + res.ID}, nil

	case "propose_delete_property":
		id := strArg(args, "id")
		if err := c.Properties.Delete(ctx, id); err != nil {
			return nil, err
		}
		return &Citation{EntityType: "property", EntityID: id, Label: "ملک حذف‌شده", Href: "/properties"}, nil

	case "propose_transition_deal":
		res, err := c.Deals.Transition(ctx, strArg(args, "id"), deal.TransitionDealRequest{
			ToStatus:     strings.ToUpper(strArg(args, "toStatus")),
			CancelReason: strArg(args, "cancelReason"),
			LeadOutcome:  strings.ToUpper(strArg(args, "leadOutcome")),
			Note:         strArg(args, "note"),
		})
		if err != nil {
			return nil, err
		}
		return &Citation{EntityType: "deal", EntityID: res.ID, Label: dealLabel(res), Href: "/deals/" + res.ID}, nil

	default:
		return nil, fmt.Errorf("unknown action tool %s", act.ToolName)
	}
}

func strPtrArg(args map[string]any, key string) *string {
	v, ok := args[key]
	if !ok || v == nil {
		return nil
	}
	s := strings.TrimSpace(fmt.Sprint(v))
	return &s
}

func upperStrPtrArg(args map[string]any, key string) *string {
	p := strPtrArg(args, key)
	if p == nil || *p == "" {
		return nil
	}
	u := strings.ToUpper(*p)
	return &u
}

func strSliceArg(args map[string]any, key string) []string {
	v, ok := args[key]
	if !ok || v == nil {
		return nil
	}
	arr, ok := v.([]any)
	if !ok {
		return nil
	}
	out := make([]string, 0, len(arr))
	for _, item := range arr {
		s := strings.TrimSpace(fmt.Sprint(item))
		if s != "" {
			out = append(out, s)
		}
	}
	return out
}

func faDealType(v string) string {
	switch strings.ToUpper(strings.TrimSpace(v)) {
	case "SALE":
		return "فروش"
	case "RENT":
		return "رهن و اجاره"
	case "PRE_SALE":
		return "پیش‌فروش"
	case "PARTICIPATION":
		return "مشارکت در ساخت"
	default:
		return v
	}
}

func faPropertyType(v string) string {
	switch strings.ToUpper(strings.TrimSpace(v)) {
	case "APARTMENT":
		return "آپارتمان"
	case "VILLA":
		return "ویلا"
	case "HOUSE":
		return "خانه"
	case "LAND":
		return "زمین"
	case "OFFICE":
		return "اداری"
	case "SHOP":
		return "تجاری / مغازه"
	case "OLD_BUILDING":
		return "کلنگی"
	case "INDUSTRIAL":
		return "صنعتی / سوله"
	default:
		return v
	}
}

func faPropertyStatus(v string) string {
	switch strings.ToUpper(strings.TrimSpace(v)) {
	case "AVAILABLE":
		return "موجود"
	case "RESERVED":
		return "رزرو شده"
	case "SOLD":
		return "فروخته شده"
	case "RENTED":
		return "اجاره داده شده"
	case "ARCHIVED":
		return "بایگانی شده"
	default:
		return v
	}
}

func faLeadIntent(v string) string {
	switch strings.ToUpper(strings.TrimSpace(v)) {
	case "BUY":
		return "خرید"
	case "RENT":
		return "رهن و اجاره"
	default:
		return v
	}
}

func faLeadStage(v string) string {
	switch strings.ToUpper(strings.TrimSpace(v)) {
	case "NEW":
		return "جدید"
	case "CONTACTED":
		return "تماس گرفته شده"
	case "INTERESTED":
		return "علاقه‌مند"
	case "NEGOTIATION":
		return "در حال مذاکره"
	case "CLOSED":
		return "بسته‌شده"
	case "LOST":
		return "از دست رفته"
	default:
		return v
	}
}

func faCustomerRole(v string) string {
	switch strings.ToUpper(strings.TrimSpace(v)) {
	case "BUYER":
		return "خریدار"
	case "SELLER":
		return "فروشنده"
	case "TENANT":
		return "مستأجر"
	case "LANDLORD":
		return "موجر"
	case "INVESTOR":
		return "سرمایه‌گذار"
	case "PARTICIPATION_PARTNER":
		return "شریک مشارکت"
	default:
		return v
	}
}

func faActivityType(v string) string {
	switch strings.ToUpper(strings.TrimSpace(v)) {
	case "CALL":
		return "تماس تلفنی"
	case "MEETING":
		return "جلسه حضوری"
	case "VISIT":
		return "بازدید"
	case "REMINDER":
		return "یادآور"
	case "NOTE":
		return "یادداشت"
	case "EMAIL":
		return "ایمیل"
	case "WHATSAPP":
		return "واتساپ"
	default:
		return v
	}
}

func faActivityStatus(v string) string {
	switch strings.ToUpper(strings.TrimSpace(v)) {
	case "PENDING":
		return "در انتظار"
	case "COMPLETED":
		return "انجام شده"
	case "CANCELLED":
		return "لغو شده"
	default:
		return v
	}
}

func faActivityOutcome(v string) string {
	switch strings.ToUpper(strings.TrimSpace(v)) {
	case "CONNECTED":
		return "برقراری تماس"
	case "NO_ANSWER":
		return "بی‌پاسخ"
	case "INTERESTED":
		return "علاقه‌مند"
	case "NOT_INTERESTED":
		return "عدم تمایل"
	case "RESCHEDULED":
		return "تغییر زمان"
	case "VISIT_DONE":
		return "بازدید انجام شد"
	case "CALLBACK_REQUESTED":
		return "درخواست تماس مجدد"
	default:
		return v
	}
}

func faDealStatus(v string) string {
	switch strings.ToUpper(strings.TrimSpace(v)) {
	case "OPEN":
		return "باز"
	case "CLOSED":
		return "بسته‌شده"
	case "CANCELLED":
		return "لغوشده"
	default:
		return v
	}
}
