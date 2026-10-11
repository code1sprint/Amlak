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
	return []ToolDefinition{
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
				Description: "جستجوی فایل/ملک (محله، شهر، نوع معامله، بازه قیمت).",
				Parameters: obj(map[string]any{
					"search":   str,
					"district": str,
					"city":     str,
					"dealType": map[string]any{"type": "string", "description": "SALE|RENT|PRE_SALE|PARTICIPATION"},
					"status":   str,
					"maxPrice": num,
					"minPrice": num,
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
	}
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
			Search:   strArg(args, "search"),
			District: strArg(args, "district"),
			City:     strArg(args, "city"),
			DealType: strArg(args, "dealType"),
			Status:   strArg(args, "status"),
			MinPrice: floatPtrArg(args, "minPrice"),
			MaxPrice: floatPtrArg(args, "maxPrice"),
			Limit:    MaxToolResultRows,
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

func mustJSON(v any) string {
	b, err := json.Marshal(v)
	if err != nil {
		return `{"error":"encode failed"}`
	}
	return string(b)
}
