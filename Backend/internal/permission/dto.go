package permission

type TogglePermissionRequest struct {
	Role    string `json:"role" validate:"required,oneof=SUPER_ADMIN MANAGER CONSULTANT ASSISTANT"`
	Module  string `json:"module" validate:"required,oneof=CUSTOMERS PROPERTIES ACTIVITIES LEADS DEALS REPORTS USERS SETTINGS CHAT"`
	Action  string `json:"action" validate:"required,oneof=VIEW CREATE UPDATE DELETE EXPORT DOWNLOAD PRINT REASSIGN VIEW_ORG"`
	Enabled bool   `json:"enabled"`
}

type PermissionResponse struct {
	ID      string   `json:"id"`
	Role    string   `json:"role"`
	Module  string   `json:"module"`
	Actions []string `json:"actions"`
}
