package assistant

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
)

// ToolDefinition is OpenAI-compatible tool schema sent to the AI sidecar.
type ToolDefinition struct {
	Type     string          `json:"type"`
	Function ToolFunctionDef `json:"function"`
}

type ToolFunctionDef struct {
	Name        string         `json:"name"`
	Description string         `json:"description"`
	Parameters  map[string]any `json:"parameters"`
}

func toolSchemas() []ToolDefinition {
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
	readTools := []ToolDefinition{
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "search_leads",
				Description: "جستجوی لید/سرنخ قابل مشاهده برای کاربر جاری (مرحله، intent، متن).",
				Parameters: obj(map[string]any{
					"search": str,
					"stage":  map[string]any{"type": "string", "description": "NEW|CONTACTED|INTERESTED|NEGOTIATION|CLOSED|LOST"},
					"intent": map[string]any{"type": "string", "description": "BUY|RENT"},
				}),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "get_lead",
				Description: "جزئیات یک لید با شناسه.",
				Parameters:  obj(map[string]any{"id": str}, "id"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "search_properties",
				Description: "جستجوی فایل/ملک (محله، شهر، نوع معامله، نوع ملک، خواب، متراژ، قیمت، رهن و اجاره، امکانات).",
				Parameters: obj(map[string]any{
					"search":       str,
					"district":     map[string]any{"type": "string", "description": "نام محله یا شهرک (مانند کارشناسان، عالی‌قاپو، شهرک آزادی، الهیه)"},
					"city":         str,
					"dealType":     map[string]any{"type": "string", "description": "SALE|RENT|PRE_SALE|PARTICIPATION"},
					"propertyType": map[string]any{"type": "string", "description": "APARTMENT|VILLA|HOUSE|LAND|OFFICE|SHOP|OLD_BUILDING|INDUSTRIAL"},
					"status":       str,
					"rooms":        map[string]any{"type": "integer", "description": "تعداد اتاق خواب (مثلاً 2)"},
					"roomsMin":     map[string]any{"type": "boolean", "description": "اگر true باشد تعداد خواب را حداقل می‌گیرد (>= rooms)"},
					"minArea":      map[string]any{"type": "number", "description": "حداقل متراژ به متر مربع"},
					"maxArea":      map[string]any{"type": "number", "description": "حداکثر متراژ به متر مربع"},
					"minPrice":     num,
					"maxPrice":     num,
					"minMortgage":  map[string]any{"type": "number", "description": "حداقل رهن/ودیعه"},
					"maxMortgage":  map[string]any{"type": "number", "description": "حداکثر رهن/ودیعه"},
					"minRent":      map[string]any{"type": "number", "description": "حداقل اجاره ماهانه"},
					"maxRent":      map[string]any{"type": "number", "description": "حداکثر اجاره ماهانه"},
					"parking":      map[string]any{"type": "boolean", "description": "فیلتر پارکینگ"},
					"elevator":     map[string]any{"type": "boolean", "description": "فیلتر آسانسور"},
				}),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "get_property",
				Description: "جزئیات یک ملک با شناسه.",
				Parameters:  obj(map[string]any{"id": str}, "id"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "search_deals",
				Description: "جستجوی معاملات قابل مشاهده.",
				Parameters: obj(map[string]any{
					"search": str,
					"status": str,
					"type":   str,
				}),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "get_deal",
				Description: "جزئیات یک معامله با شناسه.",
				Parameters:  obj(map[string]any{"id": str}, "id"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "search_activities",
				Description: "جستجوی پیگیری‌ها/فعالیت‌ها (وضعیت، نوع).",
				Parameters: obj(map[string]any{
					"search": str,
					"status": str,
					"type":   str,
				}),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "search_customers",
				Description: "جستجوی مشتریان قابل مشاهده.",
				Parameters: obj(map[string]any{
					"search": str,
				}),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "get_customer",
				Description: "جزئیات یک مشتری با شناسه.",
				Parameters:  obj(map[string]any{"id": str}, "id"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name: "get_staff_performance",
				Description: "گزارش عملکرد مشاوران/کاربران از KPI سرور: فعالیت، فایل ثبت‌شده، معاملات بسته‌شده، نرخ پاسخ، تبدیل، پیگیری به‌موقع. " +
					"برای یک نفر با نام فارسی consultantName بده (مثلاً «سهیل فیضی») یا consultantId. " +
					"مدیر بدون فیلتر نفر کل سازمان + تفکیک را می‌بیند. مشاور فقط عملکرد خودش را می‌بیند.",
				Parameters: obj(map[string]any{
					"preset": map[string]any{
						"type":        "string",
						"description": "current_month|last_7_days|last_30_days|last_90_days — پیش‌فرض current_month اگر from/to نباشد",
					},
					"from":           map[string]any{"type": "string", "description": "شروع بازه YYYY-MM-DD یا RFC3339"},
					"to":             map[string]any{"type": "string", "description": "پایان بازه YYYY-MM-DD یا RFC3339"},
					"consultantId":   map[string]any{"type": "string", "description": "شناسه مشاور"},
					"consultantName": map[string]any{"type": "string", "description": "نام فارسی مشاور؛ اگر id نباشد با همین resolve می‌شود"},
				}),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name:        "search_staff",
				Description: "جستجوی کاربران فعال آژانس (مشاور/مدیر) با نام برای پیدا کردن consultantId.",
				Parameters: obj(map[string]any{
					"search": str,
				}),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name: "get_crm_summary",
				Description: "آمار و جمع‌بندی کلی CRM شامل تعداد لیدها به تفکیک مرحله، تعداد املاک به تفکیک نوع معامله، آمار معاملات باز/بسته/لغوشده و حجم ریالی، تعداد پیگیری‌های در انتظار و تعداد مشتریان (با رعایت سطح دسترسی کاربر).",
				Parameters:  obj(map[string]any{}),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name: "list_overdue_followups",
				Description: "فهرست پیگیری‌های عقب‌افتاده (گذشته از زمان برنامه‌ریزی)، پیگیری‌های ۲۴ ساعت آینده و لیدهای جدید بدون تماس اولیه.",
				Parameters: obj(map[string]any{
					"limit": map[string]any{"type": "integer", "description": "حداکثر تعداد ردیف در هر بخش (پیش‌فرض ۱۰)"},
				}),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name: "match_lead_properties",
				Description: "پیدا کردن بهترین فایل‌های ملک متناسب با یک لید مشخص با استفاده از موتور تطبیق هوشمند (امتیاز + دلایل تطبیق).",
				Parameters:  obj(map[string]any{"leadId": map[string]any{"type": "string", "description": "شناسه لید"}}, "leadId"),
			},
		},
		{
			Type: "function",
			Function: ToolFunctionDef{
				Name: "semantic_search_properties",
				Description: "جستجوی معنایی/توصیفی املاک با متن طبیعی (مثلاً «آپارتمان دلباز و نورگیر مناسب زوج جوان» یا «سوله صنعتی با برق سه‌فاز»)، همراه با فیلترهای اختیاری.",
				Parameters: obj(map[string]any{
					"query":        map[string]any{"type": "string", "description": "توضیح یا نیاز متقاضی به زبان طبیعی"},
					"district":     str,
					"city":         str,
					"dealType":     map[string]any{"type": "string", "description": "SALE|RENT|PRE_SALE|PARTICIPATION"},
					"propertyType": map[string]any{"type": "string", "description": "APARTMENT|VILLA|HOUSE|LAND|OFFICE|SHOP|OLD_BUILDING|INDUSTRIAL"},
					"maxPrice":     num,
					"maxMortgage":  num,
					"maxRent":      num,
				}, "query"),
			},
		},
	}
	return append(readTools, proposeToolSchemas()...)
}

type toolResult struct {
	Content   string
	Citations []Citation
}

func (s *service) runTool(ctx context.Context, name, arguments string) toolResult {
	name = strings.TrimSpace(name)
	args := map[string]any{}
	if strings.TrimSpace(arguments) != "" {
		if err := json.Unmarshal([]byte(arguments), &args); err != nil {
			return toolResult{Content: fmt.Sprintf(`{"error":"invalid arguments JSON: %s"}`, err.Error())}
		}
	}
	switch name {
	case "search_leads":
		return s.catalog.SearchLeads(ctx, SearchLeadsArgs{
			Search: strArg(args, "search"),
			Stage:  strArg(args, "stage"),
			Intent: strArg(args, "intent"),
			Limit:  MaxToolResultRows,
		})
	case "get_lead":
		return s.catalog.GetLead(ctx, strArg(args, "id"))
	case "search_properties":
		return s.catalog.SearchProperties(ctx, SearchPropertiesArgs{
			Search:       strArg(args, "search"),
			District:     strArg(args, "district"),
			City:         strArg(args, "city"),
			DealType:     strArg(args, "dealType"),
			PropertyType: strArg(args, "propertyType"),
			Status:       strArg(args, "status"),
			Rooms:        intPtrArg(args, "rooms"),
			RoomsMin:     boolArg(args, "roomsMin"),
			MinArea:      floatPtrArg(args, "minArea"),
			MaxArea:      floatPtrArg(args, "maxArea"),
			MinPrice:     floatPtrArg(args, "minPrice"),
			MaxPrice:     floatPtrArg(args, "maxPrice"),
			MinMortgage:  floatPtrArg(args, "minMortgage"),
			MaxMortgage:  floatPtrArg(args, "maxMortgage"),
			MinRent:      floatPtrArg(args, "minRent"),
			MaxRent:      floatPtrArg(args, "maxRent"),
			Parking:      boolPtrArg(args, "parking"),
			Elevator:     boolPtrArg(args, "elevator"),
			Limit:        MaxToolResultRows,
		})
	case "get_property":
		return s.catalog.GetProperty(ctx, strArg(args, "id"))
	case "search_deals":
		return s.catalog.SearchDeals(ctx, SearchDealsArgs{
			Search: strArg(args, "search"),
			Status: strArg(args, "status"),
			Type:   strArg(args, "type"),
			Limit:  MaxToolResultRows,
		})
	case "get_deal":
		return s.catalog.GetDeal(ctx, strArg(args, "id"))
	case "search_activities":
		return s.catalog.SearchActivities(ctx, SearchActivitiesArgs{
			Search: strArg(args, "search"),
			Status: strArg(args, "status"),
			Type:   strArg(args, "type"),
			Limit:  MaxToolResultRows,
		})
	case "search_customers":
		return s.catalog.SearchCustomers(ctx, SearchCustomersArgs{
			Search: strArg(args, "search"),
			Limit:  MaxToolResultRows,
		})
	case "get_customer":
		return s.catalog.GetCustomer(ctx, strArg(args, "id"))
	case "get_staff_performance":
		return s.catalog.GetStaffPerformance(ctx, StaffPerformanceArgs{
			Preset:         strArg(args, "preset"),
			From:           strArg(args, "from"),
			To:             strArg(args, "to"),
			ConsultantID:   strArg(args, "consultantId"),
			ConsultantName: strArg(args, "consultantName"),
		})
	case "search_staff":
		return s.catalog.SearchStaff(ctx, SearchStaffArgs{
			Search: strArg(args, "search"),
			Limit:  MaxToolResultRows,
		})
	case "get_crm_summary":
		return s.catalog.GetCRMSummary(ctx)
	case "list_overdue_followups":
		lim := MaxToolResultRows
		if p := intPtrArg(args, "limit"); p != nil && *p > 0 {
			lim = *p
		}
		return s.catalog.ListOverdueFollowups(ctx, lim)
	case "match_lead_properties":
		return s.catalog.MatchLeadProperties(ctx, strArg(args, "leadId"))
	case "semantic_search_properties":
		return s.catalog.SemanticSearchProperties(ctx, SemanticSearchPropertiesArgs{
			Query:        strArg(args, "query"),
			District:     strArg(args, "district"),
			City:         strArg(args, "city"),
			DealType:     strArg(args, "dealType"),
			PropertyType: strArg(args, "propertyType"),
			MaxPrice:     floatPtrArg(args, "maxPrice"),
			MaxMortgage:  floatPtrArg(args, "maxMortgage"),
			MaxRent:      floatPtrArg(args, "maxRent"),
			Limit:        MaxToolResultRows,
		})
	default:
		return toolResult{Content: mustJSON(map[string]any{"error": fmt.Sprintf("unknown tool %s", name)})}
	}
}

func strArg(args map[string]any, key string) string {
	v, ok := args[key]
	if !ok || v == nil {
		return ""
	}
	switch t := v.(type) {
	case string:
		return strings.TrimSpace(t)
	default:
		return strings.TrimSpace(fmt.Sprint(t))
	}
}

func floatPtrArg(args map[string]any, key string) *float64 {
	v, ok := args[key]
	if !ok || v == nil {
		return nil
	}
	switch t := v.(type) {
	case float64:
		return &t
	case json.Number:
		f, err := t.Float64()
		if err != nil {
			return nil
		}
		return &f
	case int:
		f := float64(t)
		return &f
	case string:
		var f float64
		if err := json.Unmarshal([]byte(t), &f); err != nil {
			return nil
		}
		return &f
	default:
		return nil
	}
}

func intPtrArg(args map[string]any, key string) *int {
	v, ok := args[key]
	if !ok || v == nil {
		return nil
	}
	switch t := v.(type) {
	case int:
		return &t
	case int64:
		i := int(t)
		return &i
	case float64:
		i := int(t)
		return &i
	case json.Number:
		i64, err := t.Int64()
		if err != nil {
			return nil
		}
		i := int(i64)
		return &i
	case string:
		var i int
		if err := json.Unmarshal([]byte(strings.TrimSpace(t)), &i); err != nil {
			return nil
		}
		return &i
	default:
		return nil
	}
}

func boolPtrArg(args map[string]any, key string) *bool {
	v, ok := args[key]
	if !ok || v == nil {
		return nil
	}
	switch t := v.(type) {
	case bool:
		return &t
	case string:
		lower := strings.ToLower(strings.TrimSpace(t))
		if lower == "true" || lower == "1" {
			b := true
			return &b
		}
		if lower == "false" || lower == "0" {
			b := false
			return &b
		}
		return nil
	default:
		return nil
	}
}

func boolArg(args map[string]any, key string) bool {
	p := boolPtrArg(args, key)
	return p != nil && *p
}

func mustJSON(v any) string {
	b, err := json.Marshal(v)
	if err != nil {
		return `{"error":"encode failed"}`
	}
	return string(b)
}
