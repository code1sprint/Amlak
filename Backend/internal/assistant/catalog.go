package assistant

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/activity"
	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/internal/deal"
	"github.com/soheil/amlak/backend/internal/kpi"
	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/property"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/bizhours"
	"github.com/soheil/amlak/backend/pkg/jalali"
)

// Catalog runs read-only CRM queries under the caller's JWT context (RBAC/ownership).
type Catalog interface {
	SearchLeads(ctx context.Context, q SearchLeadsArgs) toolResult
	GetLead(ctx context.Context, id string) toolResult
	SearchProperties(ctx context.Context, q SearchPropertiesArgs) toolResult
	GetProperty(ctx context.Context, id string) toolResult
	SearchDeals(ctx context.Context, q SearchDealsArgs) toolResult
	GetDeal(ctx context.Context, id string) toolResult
	SearchActivities(ctx context.Context, q SearchActivitiesArgs) toolResult
	SearchCustomers(ctx context.Context, q SearchCustomersArgs) toolResult
	GetCustomer(ctx context.Context, id string) toolResult
	GetStaffPerformance(ctx context.Context, q StaffPerformanceArgs) toolResult
	SearchStaff(ctx context.Context, q SearchStaffArgs) toolResult
}

type SearchLeadsArgs struct {
	Search string
	Stage  string
	Intent string
	Limit  int
}

type SearchPropertiesArgs struct {
	Search       string
	District     string
	City         string
	DealType     string
	PropertyType string
	Status       string
	Rooms        *int
	RoomsMin     bool
	MinArea      *float64
	MaxArea      *float64
	MinPrice     *float64
	MaxPrice     *float64
	MinMortgage  *float64
	MaxMortgage  *float64
	MinRent      *float64
	MaxRent      *float64
	Parking      *bool
	Elevator     *bool
	Limit        int
}

type SearchDealsArgs struct {
	Search string
	Status string
	Type   string
	Limit  int
}

type SearchActivitiesArgs struct {
	Search string
	Status string
	Type   string
	Limit  int
}

type SearchCustomersArgs struct {
	Search string
	Limit  int
}

type StaffPerformanceArgs struct {
	Preset         string // current_month | last_7_days | last_30_days | last_90_days
	From           string
	To             string
	ConsultantID   string
	ConsultantName string // resolve via active staff when ID omitted
}

type SearchStaffArgs struct {
	Search string
	Limit  int
}

type CRMCatalog struct {
	Leads      lead.Service
	Properties property.Service
	Deals      deal.Service
	Activities activity.Service
	Customers  customer.Service
	KPI        kpi.Service
	Users      user.Service
}

func (c *CRMCatalog) SearchLeads(ctx context.Context, q SearchLeadsArgs) toolResult {
	limit := clampLimit(q.Limit)
	res, err := c.Leads.List(ctx, lead.ListLeadsQuery{
		Page: 1, Limit: limit, Search: q.Search, Stage: q.Stage, Intent: q.Intent,
	})
	if err != nil {
		return errResult(err)
	}
	rows := make([]map[string]any, 0, len(res.Data))
	cites := make([]Citation, 0, len(res.Data))
	for _, item := range res.Data {
		if item == nil {
			continue
		}
		rows = append(rows, map[string]any{
			"id": item.ID, "stage": item.Stage, "intent": item.Intent,
			"preferredAreas": item.PreferredAreas, "budgetMax": item.BudgetMax,
			"assignedConsultantId": item.AssignedConsultantID,
		})
		cites = append(cites, Citation{
			EntityType: "lead", EntityID: item.ID,
			Label: leadLabel(item), Href: "/leads/" + item.ID,
		})
	}
	return toolResult{Content: mustJSON(map[string]any{"total": res.Pagination.Total, "items": rows}), Citations: cites}
}

func (c *CRMCatalog) GetLead(ctx context.Context, id string) toolResult {
	id = strings.TrimSpace(id)
	if id == "" {
		return toolResult{Content: `{"error":"id required"}`}
	}
	item, err := c.Leads.GetByID(ctx, id)
	if err != nil {
		return errResult(err)
	}
	cite := Citation{EntityType: "lead", EntityID: item.ID, Label: leadLabel(item), Href: "/leads/" + item.ID}
	return toolResult{Content: mustJSON(item), Citations: []Citation{cite}}
}

func (c *CRMCatalog) SearchProperties(ctx context.Context, q SearchPropertiesArgs) toolResult {
	limit := clampLimit(q.Limit)
	res, err := c.Properties.List(ctx, property.ListPropertiesQuery{
		Page:         1,
		Limit:        limit,
		Search:       q.Search,
		District:     q.District,
		City:         q.City,
		DealType:     normalizeDealType(q.DealType),
		PropertyType: normalizePropertyType(q.PropertyType),
		Status:       q.Status,
		Rooms:        q.Rooms,
		RoomsMin:     q.RoomsMin,
		MinArea:      q.MinArea,
		MaxArea:      q.MaxArea,
		MinPrice:     q.MinPrice,
		MaxPrice:     q.MaxPrice,
		MinMortgage:  q.MinMortgage,
		MaxMortgage:  q.MaxMortgage,
		MinRent:      q.MinRent,
		MaxRent:      q.MaxRent,
		Parking:      q.Parking,
		Elevator:     q.Elevator,
	})
	if err != nil {
		return errResult(err)
	}
	rows := make([]map[string]any, 0, len(res.Data))
	cites := make([]Citation, 0, len(res.Data))
	for _, item := range res.Data {
		if item == nil {
			continue
		}
		rows = append(rows, map[string]any{
			"id":           item.ID,
			"code":         item.Code,
			"title":        item.Title,
			"district":     item.District,
			"city":         item.City,
			"dealType":     item.DealType,
			"propertyType": item.PropertyType,
			"status":       item.Status,
			"price":        item.Price,
			"mortgage":     item.Mortgage,
			"rent":         item.Rent,
			"area":         item.Area,
			"rooms":        item.Rooms,
			"floor":        item.Floor,
			"parking":      item.Parking,
			"elevator":     item.Elevator,
		})
		cites = append(cites, Citation{
			EntityType: "property",
			EntityID:   item.ID,
			Label:      propertyLabel(item),
			Href:       "/properties/" + item.ID,
		})
	}
	return toolResult{Content: mustJSON(map[string]any{"total": res.Pagination.Total, "items": rows}), Citations: cites}
}

func (c *CRMCatalog) GetProperty(ctx context.Context, id string) toolResult {
	id = strings.TrimSpace(id)
	if id == "" {
		return toolResult{Content: `{"error":"id required"}`}
	}
	item, err := c.Properties.GetByID(ctx, id)
	if err != nil {
		return errResult(err)
	}
	cite := Citation{EntityType: "property", EntityID: item.ID, Label: propertyLabel(item), Href: "/properties/" + item.ID}
	// Slim private notes for LLM — keep public fields.
	slim := map[string]any{
		"id": item.ID, "code": item.Code, "title": item.Title, "district": item.District,
		"city": item.City, "dealType": item.DealType, "status": item.Status,
		"price": item.Price, "mortgage": item.Mortgage, "rent": item.Rent,
		"area": item.Area, "rooms": item.Rooms, "propertyType": item.PropertyType,
		"publicNotes": item.PublicNotes,
	}
	return toolResult{Content: mustJSON(slim), Citations: []Citation{cite}}
}

func (c *CRMCatalog) SearchDeals(ctx context.Context, q SearchDealsArgs) toolResult {
	limit := clampLimit(q.Limit)
	res, err := c.Deals.List(ctx, deal.ListDealsQuery{
		Page: 1, Limit: limit, Search: q.Search, Status: q.Status, Type: q.Type,
	})
	if err != nil {
		return errResult(err)
	}
	rows := make([]map[string]any, 0, len(res.Data))
	cites := make([]Citation, 0, len(res.Data))
	for _, item := range res.Data {
		if item == nil {
			continue
		}
		rows = append(rows, map[string]any{
			"id": item.ID, "code": item.Code, "title": item.Title,
			"type": item.Type, "status": item.Status,
			"propertyId": item.PropertyID, "primaryConsultantId": item.PrimaryConsultantID,
		})
		label := item.Title
		if strings.TrimSpace(item.Code) != "" {
			label = item.Code + " — " + item.Title
		}
		cites = append(cites, Citation{
			EntityType: "deal", EntityID: item.ID,
			Label: label, Href: "/deals/" + item.ID,
		})
	}
	return toolResult{Content: mustJSON(map[string]any{"total": res.Pagination.Total, "items": rows}), Citations: cites}
}

func (c *CRMCatalog) GetDeal(ctx context.Context, id string) toolResult {
	id = strings.TrimSpace(id)
	if id == "" {
		return toolResult{Content: `{"error":"id required"}`}
	}
	item, err := c.Deals.GetByID(ctx, id)
	if err != nil {
		return errResult(err)
	}
	cite := Citation{EntityType: "deal", EntityID: item.ID, Label: dealLabel(item), Href: "/deals/" + item.ID}
	slim := map[string]any{
		"id": item.ID, "code": item.Code, "title": item.Title,
		"type": item.Type, "status": item.Status,
		"propertyId": item.PropertyID, "leadId": item.LeadID,
		"primaryConsultantId": item.PrimaryConsultantID,
		"notes":               item.Notes,
	}
	return toolResult{Content: mustJSON(slim), Citations: []Citation{cite}}
}

func (c *CRMCatalog) SearchActivities(ctx context.Context, q SearchActivitiesArgs) toolResult {
	limit := clampLimit(q.Limit)
	res, err := c.Activities.List(ctx, activity.ListActivitiesQuery{
		Page: 1, Limit: limit, Search: q.Search, Status: q.Status, Type: q.Type,
	})
	if err != nil {
		return errResult(err)
	}
	rows := make([]map[string]any, 0, len(res.Data))
	cites := make([]Citation, 0, len(res.Data))
	for _, item := range res.Data {
		if item == nil {
			continue
		}
		rows = append(rows, map[string]any{
			"id": item.ID, "type": item.Type, "title": item.Title,
			"status": item.Status, "consultantId": item.ConsultantID,
			"leadId": item.LeadID, "dealId": item.DealID, "scheduledAt": item.ScheduledAt,
		})
		cites = append(cites, Citation{
			EntityType: "activity", EntityID: item.ID,
			Label: activityLabel(item), Href: "/follow-ups",
		})
	}
	return toolResult{Content: mustJSON(map[string]any{"total": res.Pagination.Total, "items": rows}), Citations: cites}
}

func (c *CRMCatalog) SearchCustomers(ctx context.Context, q SearchCustomersArgs) toolResult {
	limit := clampLimit(q.Limit)
	res, err := c.Customers.List(ctx, customer.ListCustomersQuery{
		Page: 1, Limit: limit, Search: q.Search,
	})
	if err != nil {
		return errResult(err)
	}
	rows := make([]map[string]any, 0, len(res.Data))
	cites := make([]Citation, 0, len(res.Data))
	for _, item := range res.Data {
		if item == nil {
			continue
		}
		rows = append(rows, map[string]any{
			"id": item.ID, "name": item.Name, "roles": item.Roles,
			"assignedConsultantId": item.AssignedConsultantID,
			"contactRestricted":    item.ContactRestricted,
		})
		cites = append(cites, Citation{
			EntityType: "customer", EntityID: item.ID,
			Label: item.Name, Href: "/customers/" + item.ID,
		})
	}
	return toolResult{Content: mustJSON(map[string]any{"total": res.Pagination.Total, "items": rows}), Citations: cites}
}

func (c *CRMCatalog) GetCustomer(ctx context.Context, id string) toolResult {
	id = strings.TrimSpace(id)
	if id == "" {
		return toolResult{Content: `{"error":"id required"}`}
	}
	item, err := c.Customers.GetByID(ctx, id)
	if err != nil {
		return errResult(err)
	}
	cite := Citation{EntityType: "customer", EntityID: item.ID, Label: item.Name, Href: "/customers/" + item.ID}
	slim := map[string]any{
		"id": item.ID, "name": item.Name, "roles": item.Roles,
		"assignedConsultantId": item.AssignedConsultantID,
		"contactRestricted":    item.ContactRestricted,
		"notes":                item.Notes, "tags": item.Tags,
	}
	if !item.ContactRestricted {
		slim["mobile"] = item.Mobile
	}
	return toolResult{Content: mustJSON(slim), Citations: []Citation{cite}}
}

func (c *CRMCatalog) GetStaffPerformance(ctx context.Context, q StaffPerformanceArgs) toolResult {
	if c.KPI == nil {
		return toolResult{Content: `{"error":"kpi service not configured"}`}
	}
	consultantID := strings.TrimSpace(q.ConsultantID)
	if consultantID == "" && strings.TrimSpace(q.ConsultantName) != "" {
		resolved, candidates, err := c.resolveStaffByName(ctx, q.ConsultantName)
		if err != nil {
			return errResult(err)
		}
		if len(candidates) > 1 {
			return toolResult{Content: mustJSON(map[string]any{
				"error":      "چند کاربر با این نام پیدا شد؛ یکی را با consultantId انتخاب کنید",
				"candidates": candidates,
			})}
		}
		if resolved == "" {
			return toolResult{Content: mustJSON(map[string]any{
				"error": "کاربری با این نام پیدا نشد",
				"query": strings.TrimSpace(q.ConsultantName),
			})}
		}
		consultantID = resolved
	}
	from, to, err := resolvePerformanceRange(q.Preset, q.From, q.To)
	if err != nil {
		return errResult(err)
	}
	res, err := c.KPI.Get(ctx, kpi.Query{
		From:         from,
		To:           to,
		ConsultantID: consultantID,
	})
	if err != nil {
		return errResult(err)
	}
	names := c.staffNameMap(ctx)
	payload := slimPerformanceForAssistant(res, names)
	cite := Citation{
		EntityType: "report",
		EntityID:   "kpi",
		Label:      "گزارش عملکرد",
		Href:       "/reports",
	}
	return toolResult{Content: mustJSON(payload), Citations: []Citation{cite}}
}

func (c *CRMCatalog) SearchStaff(ctx context.Context, q SearchStaffArgs) toolResult {
	if c.Users == nil {
		return toolResult{Content: `{"error":"user service not configured"}`}
	}
	users, err := c.Users.ListActive(ctx)
	if err != nil {
		return errResult(err)
	}
	query := normalizePersonName(q.Search)
	limit := clampLimit(q.Limit)
	items := make([]map[string]any, 0, limit)
	cites := make([]Citation, 0, limit)
	for _, u := range users {
		if u == nil {
			continue
		}
		if query != "" && !staffNameMatches(u.Name, query) {
			continue
		}
		items = append(items, map[string]any{
			"id": u.ID, "name": u.Name, "role": u.Role, "department": u.Department,
		})
		cites = append(cites, Citation{
			EntityType: "user", EntityID: u.ID, Label: u.Name, Href: "/users/" + u.ID,
		})
		if len(items) >= limit {
			break
		}
	}
	return toolResult{
		Content:   mustJSON(map[string]any{"total": len(items), "items": items}),
		Citations: cites,
	}
}

func (c *CRMCatalog) resolveStaffByName(ctx context.Context, name string) (id string, candidates []map[string]any, err error) {
	if c.Users == nil {
		return "", nil, fmt.Errorf("user service not configured")
	}
	users, err := c.Users.ListActive(ctx)
	if err != nil {
		return "", nil, err
	}
	query := normalizePersonName(name)
	if query == "" {
		return "", nil, nil
	}
	var exact []map[string]any
	var partial []map[string]any
	for _, u := range users {
		if u == nil {
			continue
		}
		norm := normalizePersonName(u.Name)
		row := map[string]any{"id": u.ID, "name": u.Name, "role": u.Role}
		if norm == query {
			exact = append(exact, row)
			continue
		}
		if staffNameMatches(u.Name, query) {
			partial = append(partial, row)
		}
	}
	matches := exact
	if len(matches) == 0 {
		matches = partial
	}
	if len(matches) == 1 {
		id, _ = matches[0]["id"].(string)
		return id, matches, nil
	}
	return "", matches, nil
}

func (c *CRMCatalog) staffNameMap(ctx context.Context) map[string]string {
	out := map[string]string{}
	if c.Users == nil {
		return out
	}
	users, err := c.Users.ListActive(ctx)
	if err != nil {
		return out
	}
	for _, u := range users {
		if u == nil || strings.TrimSpace(u.ID) == "" {
			continue
		}
		out[u.ID] = u.Name
	}
	return out
}

func normalizePersonName(s string) string {
	s = strings.TrimSpace(s)
	if s == "" {
		return ""
	}
	s = strings.ReplaceAll(s, "\u200c", " ") // ZWNJ
	fields := strings.Fields(s)
	return strings.Join(fields, " ")
}

func staffNameMatches(name, queryNorm string) bool {
	n := normalizePersonName(name)
	if n == "" || queryNorm == "" {
		return false
	}
	if n == queryNorm {
		return true
	}
	return strings.Contains(n, queryNorm) || strings.Contains(queryNorm, n)
}

func resolvePerformanceRange(preset, fromRaw, toRaw string) (from, to string, err error) {
	fromRaw = strings.TrimSpace(fromRaw)
	toRaw = strings.TrimSpace(toRaw)
	if fromRaw != "" || toRaw != "" {
		return fromRaw, toRaw, nil
	}
	loc := bizhours.Location()
	now := time.Now().In(loc)
	preset = strings.ToLower(strings.TrimSpace(preset))
	if preset == "" {
		preset = "current_month"
	}
	var f, t time.Time
	switch preset {
	case "current_month":
		f, t = jalali.CurrentMonth(now, loc)
	case "prev_month", "last_month":
		f, t = jalali.PreviousMonth(now, loc)
	case "all", "all_time":
		return "all", now.UTC().Format(time.RFC3339), nil
	case "last_7_days":
		t = now
		f = now.AddDate(0, 0, -7)
	case "last_30_days":
		t = now
		f = now.AddDate(0, 0, -30)
	case "last_90_days":
		t = now
		f = now.AddDate(0, 0, -90)
	default:
		return "", "", fmt.Errorf("invalid preset %q (use current_month|prev_month|all|last_7_days|last_30_days|last_90_days)", preset)
	}
	return f.UTC().Format(time.RFC3339), t.UTC().Format(time.RFC3339), nil
}

func slimPerformanceForAssistant(res *kpi.Response, names map[string]string) map[string]any {
	if res == nil {
		return map[string]any{"error": "empty kpi"}
	}
	nameOf := func(id string) string {
		if n := names[id]; n != "" {
			return n
		}
		return id
	}

	actsByCons := make([]map[string]any, 0, len(res.ActivitiesByConsultant))
	for _, row := range res.ActivitiesByConsultant {
		actsByCons = append(actsByCons, map[string]any{
			"consultantId":   row.ConsultantID,
			"consultantName": nameOf(row.ConsultantID),
			"type":           row.Type,
			"count":          row.Count,
		})
	}

	propsByCons := make([]map[string]any, 0, len(res.PropertiesRegistered.ByConsultant))
	for _, row := range res.PropertiesRegistered.ByConsultant {
		propsByCons = append(propsByCons, map[string]any{
			"consultantId":   row.ConsultantID,
			"consultantName": nameOf(row.ConsultantID),
			"count":          row.Count,
		})
	}

	dealsByCons := make([]map[string]any, 0, len(res.ClosedDeals.ByConsultant))
	for _, row := range res.ClosedDeals.ByConsultant {
		dealsByCons = append(dealsByCons, map[string]any{
			"consultantId":   row.ConsultantID,
			"consultantName": nameOf(row.ConsultantID),
			"type":           row.Type,
			"count":          row.Count,
			"volumeRial":     row.VolumeRial,
		})
	}

	consultantID := res.ConsultantID
	consultantName := ""
	if consultantID != "" {
		consultantName = nameOf(consultantID)
	}

	return map[string]any{
		"from":                   res.From,
		"to":                     res.To,
		"scope":                  res.Scope,
		"consultantId":           consultantID,
		"consultantName":         consultantName,
		"estimated":              res.Estimated,
		"activitiesByType":       res.ActivitiesByType,
		"activitiesByConsultant": actsByCons,
		"propertiesRegistered": map[string]any{
			"count":        res.PropertiesRegistered.Count,
			"byConsultant": propsByCons,
		},
		"closedDeals": map[string]any{
			"byType":       res.ClosedDeals.ByType,
			"byConsultant": dealsByCons,
		},
		"responseTime": map[string]any{
			"medianMinutes": res.ResponseTime.MedianMinutes,
			"onTimeRate":    res.ResponseTime.OnTimeRate,
			"sampleSize":    res.ResponseTime.SampleSize,
		},
		"conversion": map[string]any{
			"cohortSize":      res.Conversion.CohortSize,
			"visitRate":       res.Conversion.VisitRate,
			"dealRate":        res.Conversion.DealRate,
			"visitToDealRate": res.Conversion.VisitToDealRate,
		},
		"followUpOnTime": map[string]any{
			"onTimeRate": res.FollowUpOnTime.OnTimeRate,
			"sampleSize": res.FollowUpOnTime.SampleSize,
		},
		"funnel": map[string]any{
			"cohortSize":            res.Funnel.CohortSize,
			"closedFromCohort":      res.Funnel.ClosedFromCohort,
			"lostFromCohort":        res.Funnel.LostFromCohort,
			"closedFromNegotiation": res.Funnel.ClosedFromNegotiation,
		},
		"note": "اعداد از GET /reports/kpi؛ تفکیک مشاور فقط در scope=org برای مدیر. واحد حجم معامله ریال است.",
	}
}

func clampLimit(n int) int {
	if n < 1 {
		return MaxToolResultRows
	}
	if n > MaxToolResultRows {
		return MaxToolResultRows
	}
	return n
}

func errResult(err error) toolResult {
	return toolResult{Content: mustJSON(map[string]any{"error": err.Error()})}
}

func leadLabel(l *lead.LeadResponse) string {
	if l == nil {
		return "لید"
	}
	return fmt.Sprintf("لید %s (%s)", l.Stage, l.Intent)
}

func propertyLabel(p *property.PropertyResponse) string {
	if p == nil {
		return "ملک"
	}
	if strings.TrimSpace(p.Code) != "" {
		return p.Code + " — " + p.Title
	}
	return p.Title
}

func dealLabel(d *deal.DealResponse) string {
	if d == nil {
		return "معامله"
	}
	return fmt.Sprintf("معامله %s (%s)", d.Status, d.Type)
}

func activityLabel(a *activity.ActivityResponse) string {
	if a == nil {
		return "پیگیری"
	}
	if strings.TrimSpace(a.Title) != "" {
		return a.Title
	}
	return a.Type
}

func normalizePropertyType(pt string) string {
	pt = strings.TrimSpace(pt)
	if pt == "" {
		return ""
	}
	switch strings.ToUpper(pt) {
	case "APARTMENT", "آپارتمان":
		return property.TypeApartment
	case "VILLA", "ویلا", "ویلایی":
		return property.TypeVilla
	case "HOUSE", "خانه", "خانه کلنگی", "کلنگی":
		return property.TypeHouse
	case "LAND", "زمین":
		return property.TypeLand
	case "OFFICE", "اداری", "دفتر":
		return property.TypeOffice
	case "SHOP", "COMMERCIAL", "تجاری", "مغازه":
		return property.TypeShop
	case "OLD_BUILDING":
		return property.TypeOldBuilding
	case "INDUSTRIAL", "صنعتی", "سوله", "کارگاه", "کارخانه", "انبار":
		return property.TypeIndustrial
	default:
		return pt
	}
}

func normalizeDealType(dt string) string {
	dt = strings.TrimSpace(dt)
	if dt == "" {
		return ""
	}
	switch strings.ToUpper(dt) {
	case "SALE", "BUY", "فروش", "خرید":
		return property.DealSale
	case "RENT", "اجاره", "رهن", "رهن و اجاره":
		return property.DealRent
	case "PRE_SALE", "پیش فروش", "پیش‌فروش":
		return property.DealPreSale
	case "PARTICIPATION", "مشارکت", "مشارکت در ساخت":
		return property.DealParticipation
	default:
		return dt
	}
}

