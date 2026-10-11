package assistant

import (
	"context"
	"fmt"
	"strings"

	"github.com/soheil/amlak/backend/internal/activity"
	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/internal/deal"
	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/property"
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
}

type SearchLeadsArgs struct {
	Search string
	Stage  string
	Intent string
	Limit  int
}

type SearchPropertiesArgs struct {
	Search   string
	District string
	City     string
	DealType string
	Status   string
	MinPrice *float64
	MaxPrice *float64
	Limit    int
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

type CRMCatalog struct {
	Leads      lead.Service
	Properties property.Service
	Deals      deal.Service
	Activities activity.Service
	Customers  customer.Service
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
		Page: 1, Limit: limit, Search: q.Search, District: q.District, City: q.City,
		DealType: q.DealType, Status: q.Status, MinPrice: q.MinPrice, MaxPrice: q.MaxPrice,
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
			"district": item.District, "city": item.City, "dealType": item.DealType,
			"status": item.Status, "price": item.Price, "area": item.Area, "rooms": item.Rooms,
		})
		cites = append(cites, Citation{
			EntityType: "property", EntityID: item.ID,
			Label: propertyLabel(item), Href: "/properties/" + item.ID,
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
