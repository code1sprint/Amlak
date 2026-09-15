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
			Name:          name,
			Email:         email,
			PasswordHash:  hash,
			PasswordPlain: DemoPassword,
			Phone:         phone,
			Role:          role,
			Avatar:        avatar,
			Department:    dept,
			IsActive:      true,
			CreatedAt:     created,
			UpdatedAt:     now,
		}
	}
	return []*user.User{
		mk("فرشاد مکمل", "farshad.mokamel@paliz.ir", "09121110001", user.RoleSuperAdmin, "", "مدیریت", time.Date(2025, 1, 5, 8, 0, 0, 0, time.UTC)),
		mk("حبیب نوری", "habib.nouri@paliz.ir", "09121110002", user.RoleManager, "/images/Users/01-حبیب نوری.jpeg", "مدیریت", time.Date(2025, 1, 12, 8, 0, 0, 0, time.UTC)),
		mk("آراز قلی‌وند", "araz.gholivand@paliz.ir", "09121110003", user.RoleConsultant, "/images/Users/02-آراز قلی وند.jpeg", "فروش", time.Date(2025, 2, 1, 8, 0, 0, 0, time.UTC)),
		mk("افشین نخجری", "afshin.nakhjari@paliz.ir", "09121110004", user.RoleConsultant, "/images/Users/03-افشین نخجری.jpeg", "فروش", time.Date(2025, 2, 15, 8, 0, 0, 0, time.UTC)),
		mk("آیناز غیائی مقدم", "ainaz.ghiaei@paliz.ir", "09121110005", user.RoleConsultant, "/images/Users/04-آیناز غیائی مقدم.jpeg", "فروش", time.Date(2025, 3, 1, 8, 0, 0, 0, time.UTC)),
		mk("رضا عبداللهی", "reza.abdollahi@paliz.ir", "09121110006", user.RoleConsultant, "/images/Users/05-رضا عبداللهی.jpeg", "فروش", time.Date(2025, 3, 20, 8, 0, 0, 0, time.UTC)),
		mk("محمد مکمل", "mohammad.mokamel@paliz.ir", "09121110007", user.RoleConsultant, "/images/Users/06-محمد مکمل.jpeg", "فروش", time.Date(2025, 4, 1, 8, 0, 0, 0, time.UTC)),
		mk("نازنین پرنیان", "nazanin.parnian@paliz.ir", "09121110008", user.RoleConsultant, "/images/Users/07-نازنین پرنیان.jpeg", "فروش", time.Date(2025, 4, 10, 8, 0, 0, 0, time.UTC)),
		mk("مهران عابد", "mehran.abed@paliz.ir", "09121110009", user.RoleConsultant, "/images/Users/08-مهران عابد.jpeg", "فروش", time.Date(2025, 4, 20, 8, 0, 0, 0, time.UTC)),
		mk("مهیار قلی‌وند", "mahyar.gholivand@paliz.ir", "09121110010", user.RoleConsultant, "/images/Users/09-مهیار قلی وند.jpeg", "فروش", time.Date(2025, 5, 1, 8, 0, 0, 0, time.UTC)),
		mk("دستیار", "assistant@paliz.ir", "09121110011", user.RoleAssistant, "", "پشتیبانی", time.Date(2025, 5, 10, 8, 0, 0, 0, time.UTC)),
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
		{user.RoleSuperAdmin, permission.ModuleReports, []string{permission.ActionView, permission.ActionExport, permission.ActionDownload, permission.ActionPrint}},
		{user.RoleSuperAdmin, permission.ModuleUsers, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionDelete, permission.ActionExport}},
		{user.RoleSuperAdmin, permission.ModuleSettings, []string{permission.ActionView, permission.ActionUpdate}},

		{user.RoleManager, permission.ModuleCustomers, all},
		{user.RoleManager, permission.ModuleProperties, all},
		{user.RoleManager, permission.ModuleActivities, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionDelete, permission.ActionExport}},
		{user.RoleManager, permission.ModuleLeads, all},
		{user.RoleManager, permission.ModuleDeals, all},
		{user.RoleManager, permission.ModuleReports, []string{permission.ActionView, permission.ActionExport, permission.ActionDownload, permission.ActionPrint}},
		{user.RoleManager, permission.ModuleUsers, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleManager, permission.ModuleSettings, []string{permission.ActionView, permission.ActionUpdate}},

		{user.RoleConsultant, permission.ModuleCustomers, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionExport, permission.ActionCopy, permission.ActionPrint}},
		{user.RoleConsultant, permission.ModuleProperties, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionCopy, permission.ActionPrint}},
		{user.RoleConsultant, permission.ModuleActivities, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionExport}},
		{user.RoleConsultant, permission.ModuleLeads, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionExport, permission.ActionCopy, permission.ActionPrint}},
		{user.RoleConsultant, permission.ModuleDeals, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate, permission.ActionExport, permission.ActionCopy, permission.ActionPrint}},
		{user.RoleConsultant, permission.ModuleReports, []string{permission.ActionView, permission.ActionDownload}},
		{user.RoleConsultant, permission.ModuleUsers, []string{permission.ActionView}},
		{user.RoleConsultant, permission.ModuleSettings, []string{}},

		{user.RoleAssistant, permission.ModuleCustomers, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleProperties, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleActivities, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleLeads, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
		{user.RoleAssistant, permission.ModuleDeals, []string{permission.ActionView, permission.ActionCreate, permission.ActionUpdate}},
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
	if _, err := users.BackfillRevealablePasswords(ctx, DemoPassword); err != nil {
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
	return nil
}
