package customer

import (
	"context"
	"errors"
	"testing"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type memCustomerRepo struct {
	Repository
	c       *Customer
	updates int
}

func (r *memCustomerRepo) FindByID(_ context.Context, id string) (*Customer, error) {
	if r.c == nil || r.c.ID != id {
		return nil, errormap.ErrNotFound
	}
	cp := *r.c
	return &cp, nil
}

func (r *memCustomerRepo) Update(_ context.Context, c *Customer) error {
	r.updates++
	cp := *c
	r.c = &cp
	return nil
}

func TestClaimAssignedConsultant_SetsAssigneeAndUnlocksContact(t *testing.T) {
	const stored = "09121112233"
	repo := &memCustomerRepo{c: &Customer{
		ID:                   "cust-1",
		Name:                 "Ali",
		Mobile:               stored,
		AssignedConsultantID: "consultant-x",
		Roles:                []string{RoleBuyer},
	}}
	svc := &service{repo: repo}
	ctx := requestctx.WithUserRole(requestctx.WithUserID(context.Background(), "consultant-y"), user.RoleConsultant)

	if err := svc.ClaimAssignedConsultant(ctx, "cust-1", "consultant-y"); err != nil {
		t.Fatal(err)
	}
	if repo.updates != 1 {
		t.Fatalf("updates=%d", repo.updates)
	}
	if repo.c.AssignedConsultantID != "consultant-y" {
		t.Fatalf("assignee=%q", repo.c.AssignedConsultantID)
	}
	if repo.c.Mobile != stored {
		t.Fatalf("mobile changed: %q", repo.c.Mobile)
	}
	if !CanViewOwnerContact("consultant-y", user.RoleConsultant, repo.c.AssignedConsultantID, nil) {
		t.Fatal("Y should see contact after claim")
	}
}

func TestClaimAssignedConsultant_EmptyUserDoesNotChangeAssignee(t *testing.T) {
	repo := &memCustomerRepo{c: &Customer{
		ID:                   "cust-1",
		Mobile:               "09121112233",
		AssignedConsultantID: "consultant-x",
	}}
	svc := &service{repo: repo}
	err := svc.ClaimAssignedConsultant(context.Background(), "cust-1", "  ")
	if err == nil {
		t.Fatal("expected error")
	}
	if repo.updates != 0 || repo.c.AssignedConsultantID != "consultant-x" {
		t.Fatalf("assignee changed: %+v updates=%d", repo.c, repo.updates)
	}
}

func TestUpdate_ConsultantCannotStealRestrictedCustomer(t *testing.T) {
	repo := &memCustomerRepo{c: &Customer{
		ID:                   "cust-1",
		Name:                 "Ali",
		Mobile:               "09121112233",
		AssignedConsultantID: "consultant-x",
		Roles:                []string{RoleBuyer},
	}}
	svc := &service{repo: repo}
	ctx := requestctx.WithUserRole(requestctx.WithUserID(context.Background(), "consultant-y"), user.RoleConsultant)
	next := "consultant-y"
	_, err := svc.Update(ctx, "cust-1", UpdateCustomerRequest{AssignedConsultantID: &next})
	var app *errormap.AppError
	if !errors.As(err, &app) || app.Code != 403 {
		t.Fatalf("got %v", err)
	}
	if repo.updates != 0 || repo.c.AssignedConsultantID != "consultant-x" {
		t.Fatalf("assignee changed via Update: %+v", repo.c)
	}
	if !CanViewOwnerContact("consultant-x", user.RoleConsultant, repo.c.AssignedConsultantID, nil) {
		t.Fatal("original assignee should still see contact")
	}
	if CanViewOwnerContact("consultant-y", user.RoleConsultant, repo.c.AssignedConsultantID, nil) {
		t.Fatal("Y must not see contact without a proof claim")
	}
}
