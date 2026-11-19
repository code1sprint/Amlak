package seed

import (
	"context"
	"time"

	"github.com/soheil/amlak/backend/internal/permission"
	"github.com/soheil/amlak/backend/internal/user"
)

const DemoPassword = "123456"

// Bootstrap super-admin identity used when no SUPER_ADMIN exists (all environments).
const (
	BootstrapSuperAdminName  = "سوپرادمین"
	BootstrapSuperAdminEmail = "superadmin@amlak.ir"
)

func DefaultUsers() ([]*user.User, error) {
	hash, err := user.HashPassword(DemoPassword)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	return []*user.User{
		{
			Name:          "فرشاد مکمل",
			Email:         "farshad.mokamel@paliz.ir",
			PasswordHash:  hash,
			Phone:         "09121110001",
			Role:          user.RoleSuperAdmin,
			Department:    "مدیریت",
			IsActive:      true,
			ShowOnWebsite: false,
			Languages:     []string{},
			CreatedAt:     time.Date(2025, 1, 5, 8, 0, 0, 0, time.UTC),
			UpdatedAt:     now,
		},
	}, nil
}

func DefaultPermissions() []*permission.Permission {
	type grant struct {
		role    string
		module  string
		actions []string
	}
	all := permission.AllActions
	grants := []grant{
		{user.RoleSuperAdmin, permission.ModuleCustomers, all},
		{user.RoleSuperAdmin, permission.ModuleProperties, all},
		{user.RoleSuperAdmin, permission.ModuleActivities, all},
		{user.RoleSuperAdmin, permission.ModuleLeads, all},
		{user.RoleSuperAdmin, permission.ModuleDeals, all},
		{user.RoleSuperAdmin, permission.ModuleReports, []string{permission.ActionView, permission.ActionExport, permission.ActionDownload, permission.ActionPrint, permission.ActionViewOrg}},
		{user.RoleSuperAdmin, permission.ModuleUsers, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionDelete, permission.ActionExport}},
		{user.RoleSuperAdmin, permission.ModuleSettings, []string{permission.ActionView, permission.ActionUpdate}},
		{user.RoleSuperAdmin, permission.ModuleChat, all},
		{user.RoleSuperAdmin, permission.ModuleMarketing, all},

		{user.RoleManager, permission.ModuleCustomers, all},
		{user.RoleManager, permission.ModuleProperties, all},
		{user.RoleManager, permission.ModuleActivities, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionDelete, permission.ActionExport}},
		{user.RoleManager, permission.ModuleLeads, all},
		{user.RoleManager, permission.ModuleDeals, all},
		{user.RoleManager, permission.ModuleReports, []string{permission.ActionView, permission.ActionExport, permission.ActionDownload, permission.ActionPrint, permission.ActionViewOrg}},
		{user.RoleManager, permission.ModuleUsers, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleManager, permission.ModuleSettings, []string{permission.ActionView, permission.ActionUpdate}},
		{user.RoleManager, permission.ModuleChat, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionDelete, permission.ActionDownload}},
		{user.RoleManager, permission.ModuleMarketing, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionDelete, permission.ActionExport}},

		{user.RoleConsultant, permission.ModuleCustomers, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionExport, permission.ActionPrint}},
		{user.RoleConsultant, permission.ModuleProperties, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionExport, permission.ActionDownload, permission.ActionPrint}},
		{user.RoleConsultant, permission.ModuleActivities, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionExport}},
		{user.RoleConsultant, permission.ModuleLeads, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionExport, permission.ActionPrint}},
		{user.RoleConsultant, permission.ModuleDeals, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionExport, permission.ActionPrint}},
		{user.RoleConsultant, permission.ModuleReports, []string{permission.ActionView, permission.ActionDownload}},
		{user.RoleConsultant, permission.ModuleUsers, []string{permission.ActionView}},
		{user.RoleConsultant, permission.ModuleSettings, []string{}},
		{user.RoleConsultant, permission.ModuleChat, []string{permission.ActionView, permission.ActionCreate, permission.ActionDownload}},
		{user.RoleConsultant, permission.ModuleMarketing, []string{permission.ActionView, permission.ActionCreate, permission.ActionExport}},

		{user.RoleAssistant, permission.ModuleCustomers, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleProperties, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleActivities, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleLeads, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleDeals, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleReports, []string{permission.ActionView}},
		{user.RoleAssistant, permission.ModuleUsers, []string{permission.ActionView}},
		{user.RoleAssistant, permission.ModuleSettings, []string{}},
		{user.RoleAssistant, permission.ModuleChat, []string{permission.ActionView, permission.ActionCreate}},
		{user.RoleAssistant, permission.ModuleMarketing, []string{permission.ActionView}},
	}

	out := make([]*permission.Permission, 0, len(grants))
	for _, g := range grants {
		out = append(out, &permission.Permission{
			Role:    g.role,
			Module:  g.module,
			Actions: append([]string(nil), g.actions...),
		})
	}
	return out
}

func Run(ctx context.Context, users user.Service, perms permission.Service) error {
	seedUsers, err := DefaultUsers()
	if err != nil {
		return err
	}
	if err := users.SeedIfEmpty(ctx, seedUsers); err != nil {
		return err
	}
	if _, err := users.ScrubPasswordPlain(ctx); err != nil {
		return err
	}
	if err := perms.SeedIfEmpty(ctx, DefaultPermissions()); err != nil {
		return err
	}
	// Upsert newly introduced modules (e.g. DEALS) without overwriting existing grants.
	if err := perms.EnsureMissing(ctx, DefaultPermissions()); err != nil {
		return err
	}
	// Additive backfill for newly introduced actions on manager roles.
	for _, role := range []string{user.RoleSuperAdmin, user.RoleManager} {
		for _, mod := range []string{permission.ModuleLeads, permission.ModuleDeals} {
			if err := perms.EnsureActions(ctx, role, mod, permission.ActionReassign); err != nil {
				return err
			}
		}
	}
	for _, action := range []string{
		permission.ActionExport,
		permission.ActionDownload,
		permission.ActionPrint,
	} {
		if err := perms.EnsureActions(ctx, user.RoleConsultant, permission.ModuleProperties, action); err != nil {
			return err
		}
	}
	// Dashboard KPI (/reports/kpi) needs REPORTS:view. SUPER_ADMIN bypasses checks;
	// ensure other roles keep the seed default so the dashboard is not 403.
	for _, role := range []string{user.RoleManager, user.RoleConsultant, user.RoleAssistant} {
		if err := perms.EnsureActions(ctx, role, permission.ModuleReports, permission.ActionView); err != nil {
			return err
		}
	}
	// REPORTS:VIEW_ORG — agency-wide KPI for managers (role already sees org; keep matrix in sync).
	// Not granted to CONSULTANT/ASSISTANT by default; toggle in permissions UI when needed.
	for _, role := range []string{user.RoleSuperAdmin, user.RoleManager} {
		if err := perms.EnsureActions(ctx, role, permission.ModuleReports, permission.ActionViewOrg); err != nil {
			return err
		}
	}
	return nil
}
