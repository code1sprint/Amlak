package permission

import "time"

const (
	ModuleCustomers   = "CUSTOMERS"
	ModuleProperties  = "PROPERTIES"
	ModuleActivities  = "ACTIVITIES"
	ModuleLeads       = "LEADS"
	ModuleDeals       = "DEALS"
	ModuleReports     = "REPORTS"
	ModuleUsers       = "USERS"
	ModuleSettings    = "SETTINGS"
	ModuleChat        = "CHAT"
	ModuleMarketing   = "MARKETING"

	ActionView     = "VIEW"
	ActionCreate   = "CREATE"
	ActionUpdate   = "UPDATE"
	ActionDelete   = "DELETE"
	ActionExport   = "EXPORT"
	ActionDownload = "DOWNLOAD"
	ActionPrint    = "PRINT"
	ActionReassign = "REASSIGN"
	// ActionViewOrg grants agency-wide (org-scope) KPI/reports for non-manager roles.
	ActionViewOrg = "VIEW_ORG"
)

var AllModules = []string{
	ModuleCustomers,
	ModuleProperties,
	ModuleActivities,
	ModuleLeads,
	ModuleDeals,
	ModuleReports,
	ModuleUsers,
	ModuleSettings,
	ModuleChat,
	ModuleMarketing,
}

var AllActions = []string{
	ActionView,
	ActionCreate,
	ActionUpdate,
	ActionDelete,
	ActionExport,
	ActionDownload,
	ActionPrint,
	ActionReassign,
	ActionViewOrg,
}

type Permission struct {
	ID        string
	Role      string
	Module    string
	Actions   []string
	UpdatedAt time.Time
	UpdatedBy string
}

func IsValidModule(m string) bool {
	for _, x := range AllModules {
		if x == m {
			return true
		}
	}
	return false
}

func IsValidAction(a string) bool {
	for _, x := range AllActions {
		if x == a {
			return true
		}
	}
	return false
}

func CloneActions(in []string) []string {
	if in == nil {
		return []string{}
	}
	out := make([]string, len(in))
	copy(out, in)
	return out
}
