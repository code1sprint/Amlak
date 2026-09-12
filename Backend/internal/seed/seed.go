package seed

import (
	"context"
	"time"

	"github.com/soheil/amlak/backend/internal/permission"
	"github.com/soheil/amlak/backend/internal/user"
)

const DemoPassword = "123456"

func DefaultUsers() ([]*user.User, error) {
	hash, err := user.HashPassword(DemoPassword)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	mk := func(name, email, phone, role, avatar, dept string, created time.Time) *user.User {
		return &user.User{
			Name:         name,
			Email:        email,
			PasswordHash: hash,
			Phone:        phone,
			Role:         role,
			Avatar:       avatar,
			Department:   dept,
			IsActive:     true,
			CreatedAt:    created,
			UpdatedAt:    now,
		}
	}
	return []*user.User{
		mk("سهراب کیانی", "sohrab.kiani@paliz.ir", "09121110001", user.RoleSuperAdmin, "https://i.pravatar.cc/150?img=12", "مدیریت", time.Date(2025, 1, 5, 8, 0, 0, 0, time.UTC)),
		mk("نگار محمدی", "negar.mohammadi@paliz.ir", "09121110002", user.RoleManager, "https://i.pravatar.cc/150?img=5", "فروش", time.Date(2025, 1, 12, 8, 0, 0, 0, time.UTC)),
		mk("آرش رضایی", "arash.rezaei@paliz.ir", "09121110003", user.RoleConsultant, "https://i.pravatar.cc/150?img=15", "فروش - شمال", time.Date(2025, 2, 1, 8, 0, 0, 0, time.UTC)),
		mk("مهسا کریمی", "mahsa.karimi@paliz.ir", "09121110004", user.RoleConsultant, "https://i.pravatar.cc/150?img=9", "اجاره", time.Date(2025, 2, 15, 8, 0, 0, 0, time.UTC)),
		mk("بهراد طاهری", "bahrad.taheri@paliz.ir", "09121110005", user.RoleConsultant, "https://i.pravatar.cc/150?img=33", "فروش - غرب", time.Date(2025, 3, 1, 8, 0, 0, 0, time.UTC)),
		mk("سمانه احمدی", "samanah.ahmadi@paliz.ir", "09121110006", user.RoleConsultant, "https://i.pravatar.cc/150?img=20", "سرمایه‌گذاری", time.Date(2025, 3, 20, 8, 0, 0, 0, time.UTC)),
		mk("رضا مرادی", "reza.moradi@paliz.ir", "09121110007", user.RoleAssistant, "https://i.pravatar.cc/150?img=51", "پشتیبانی", time.Date(2025, 4, 10, 8, 0, 0, 0, time.UTC)),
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
		{user.RoleSuperAdmin, permission.ModuleReports, []string{permission.ActionView, permission.ActionExport, permission.ActionDownload, permission.ActionPrint}},
		{user.RoleSuperAdmin, permission.ModuleUsers, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionDelete, permission.ActionExport}},
		{user.RoleSuperAdmin, permission.ModuleSettings, []string{permission.ActionView, permission.ActionUpdate}},

		{user.RoleManager, permission.ModuleCustomers, all},
		{user.RoleManager, permission.ModuleProperties, all},
		{user.RoleManager, permission.ModuleActivities, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionDelete, permission.ActionExport}},
		{user.RoleManager, permission.ModuleLeads, all},
		{user.RoleManager, permission.ModuleReports, []string{permission.ActionView, permission.ActionExport, permission.ActionDownload, permission.ActionPrint}},
		{user.RoleManager, permission.ModuleUsers, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleManager, permission.ModuleSettings, []string{permission.ActionView, permission.ActionUpdate}},

		{user.RoleConsultant, permission.ModuleCustomers, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionExport, permission.ActionCopy, permission.ActionPrint}},
		{user.RoleConsultant, permission.ModuleProperties, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionCopy, permission.ActionPrint}},
		{user.RoleConsultant, permission.ModuleActivities, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionExport}},
		{user.RoleConsultant, permission.ModuleLeads, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionExport, permission.ActionCopy, permission.ActionPrint}},
		{user.RoleConsultant, permission.ModuleReports, []string{permission.ActionView, permission.ActionDownload}},
		{user.RoleConsultant, permission.ModuleUsers, []string{permission.ActionView}},
		{user.RoleConsultant, permission.ModuleSettings, []string{}},

		{user.RoleAssistant, permission.ModuleCustomers, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleProperties, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleActivities, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleLeads, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleReports, []string{permission.ActionView}},
		{user.RoleAssistant, permission.ModuleUsers, []string{permission.ActionView}},
		{user.RoleAssistant, permission.ModuleSettings, []string{}},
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
	return perms.SeedIfEmpty(ctx, DefaultPermissions())
}
