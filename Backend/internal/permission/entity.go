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
	ModuleMarketing   = "MARKETING"

	ActionView     = "VIEW"
	ActionCreate   = "CREATE"
	ActionUpdate   = "UPDATE"
	ActionDelete   = "DELETE"
	ActionExport   = "EXPORT"
	ActionDownload = "DOWNLOAD"
	ActionCopy     = "COPY"
	ActionPrint    = "PRINT"
	ActionReassign = "REASSIGN"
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
	ModuleMarketing,
}

var AllActions = []string{
	ActionView,
	ActionCreate,
	ActionUpdate,
	ActionDelete,
	ActionExport,
	ActionDownload,
	ActionCopy,
	ActionPrint,
	ActionReassign,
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
