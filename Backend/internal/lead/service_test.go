package lead

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type memLeads struct {
	created []*Lead
	byID    *Lead
}

func (m *memLeads) EnsureIndexes(context.Context) error { return nil }

func (m *memLeads) Create(_ context.Context, l *Lead) error {
	cp := *l
	if cp.ID == "" {
		cp.ID = "lead-1"
		l.ID = cp.ID
	}
	m.created = append(m.created, &cp)
	return nil
}

func (m *memLeads) FindByID(context.Context, string) (*Lead, error) {
	if m.byID == nil {
		return nil, errormap.ErrNotFound
	}
	cp := *m.byID
	return &cp, nil
}

func (m *memLeads) Update(context.Context, *Lead) error { return nil }

func (m *memLeads) List(context.Context, ListLeadsQuery) ([]*Lead, int64, error) {
	return nil, 0, nil
}

func (m *memLeads) SetFirstEffectiveContactIfEmpty(context.Context, string, time.Time) error {
	return nil
}

func (m *memLeads) SetFirstVisitIfEmpty(context.Context, string, time.Time) error {
	return nil
}

func (m *memLeads) SetConvertedDealIfEmpty(context.Context, string, string) error {
	return nil
}

func (m *memLeads) ListNewWithoutFirstContact(context.Context, int) ([]*Lead, error) {
	return nil, nil
}

func (m *memLeads) CountLostBetween(context.Context, time.Time, time.Time) (int64, error) {
	return 0, nil
}

type stubCustomers struct {
	resp       *customer.CustomerResponse
	mobile     string
	assignee   string
	claimCalls int
	claimUser  string
}

func (s *stubCustomers) GetByID(context.Context, string) (*customer.CustomerResponse, error) {
	cp := *s.resp
	return &cp, nil
}

func (s *stubCustomers) GetOwnerContact(context.Context, string) (string, string, string, error) {
	return s.resp.Name, s.mobile, s.assignee, nil
}

func (s *stubCustomers) ClaimAssignedConsultant(_ context.Context, _ string, userID string) error {
	s.claimCalls++
	s.claimUser = userID
	s.assignee = userID
	if s.resp != nil {
		s.resp.AssignedConsultantID = userID
	}
	return nil
}

type permStub struct{ reassign bool }

func (p permStub) HasPermission(context.Context, string, string, string) (bool, error) {
	return p.reassign, nil
}

func userCtx(userID, role string) context.Context {
	return requestctx.WithUserRole(requestctx.WithUserID(context.Background(), userID), role)
}

func assertNoMobileLeak(t *testing.T, err error, stored string) {
	t.Helper()
	if err == nil {
		t.Fatal("expected error")
	}
	var app *errormap.AppError
	if !errors.As(err, &app) || app.Code != 400 {
		t.Fatalf("want 400 AppError, got %v", err)
	}
	if strings.Contains(app.Message, stored) || strings.Contains(err.Error(), stored) {
		t.Fatalf("error leaked stored mobile: message=%q err=%q", app.Message, err.Error())
	}
}

func restrictedCustomer() *stubCustomers {
	return &stubCustomers{
		resp: &customer.CustomerResponse{
			ID:                   "cust-1",
			Name:                 "Ali",
			AssignedConsultantID: "consultant-x",
			ContactRestricted:    true,
		},
		mobile:   "09121112233",
		assignee: "consultant-x",
	}
}

func TestCreate_RestrictedEmptyMobile(t *testing.T) {
	repo := &memLeads{}
	customers := restrictedCustomer()
	svc := &service{repo: repo, customers: customers}
	_, err := svc.Create(userCtx("consultant-y", user.RoleConsultant), CreateLeadRequest{
		CustomerID: "cust-1",
		Intent:     IntentBuy,
	})
	assertNoMobileLeak(t, err, customers.mobile)
	var app *errormap.AppError
	if !errors.As(err, &app) || app.Message != "ownerMobile is required" {
		t.Fatalf("message=%v", err)
	}
	if len(repo.created) != 0 || customers.claimCalls != 0 || customers.assignee != "consultant-x" {
		t.Fatalf("lead=%d claims=%d assignee=%q", len(repo.created), customers.claimCalls, customers.assignee)
	}
}

func TestCreate_RestrictedWrongMobile(t *testing.T) {
	repo := &memLeads{}
	customers := restrictedCustomer()
	svc := &service{repo: repo, customers: customers}
	_, err := svc.Create(userCtx("consultant-y", user.RoleConsultant), CreateLeadRequest{
		CustomerID:  "cust-1",
		Intent:      IntentBuy,
		OwnerMobile: "09120000000",
	})
	assertNoMobileLeak(t, err, customers.mobile)
	var app *errormap.AppError
	if !errors.As(err, &app) || app.Message != "owner mobile does not match" {
		t.Fatalf("message=%v", err)
	}
	if len(repo.created) != 0 || customers.claimCalls != 0 || customers.assignee != "consultant-x" {
		t.Fatalf("lead=%d claims=%d assignee=%q", len(repo.created), customers.claimCalls, customers.assignee)
	}
}

func TestCreate_RestrictedMatchingMobileClaimsActor(t *testing.T) {
	repo := &memLeads{}
	customers := restrictedCustomer()
	svc := &service{repo: repo, customers: customers}
	res, err := svc.Create(userCtx("consultant-y", user.RoleConsultant), CreateLeadRequest{
		CustomerID:  "cust-1",
		Intent:      IntentBuy,
		OwnerMobile: "+98 912 111 2233",
	})
	if err != nil {
		t.Fatal(err)
	}
	if res == nil || res.CustomerID != "cust-1" || res.AssignedConsultantID != "consultant-y" {
		t.Fatalf("lead=%+v", res)
	}
	if len(repo.created) != 1 {
		t.Fatalf("created=%d", len(repo.created))
	}
	if customers.claimCalls != 1 || customers.claimUser != "consultant-y" || customers.assignee != "consultant-y" {
		t.Fatalf("claim user=%q assignee=%q calls=%d", customers.claimUser, customers.assignee, customers.claimCalls)
	}
	if !customer.CanViewOwnerContact("consultant-y", user.RoleConsultant, customers.assignee, nil) {
		t.Fatal("Y should see contact after claim")
	}
}

func TestCreate_RestrictedClaimUsesActorNotLeadAssignee(t *testing.T) {
	repo := &memLeads{}
	customers := restrictedCustomer()
	svc := &service{repo: repo, customers: customers, perms: permStub{reassign: true}}
	res, err := svc.Create(userCtx("consultant-y", user.RoleConsultant), CreateLeadRequest{
		CustomerID:           "cust-1",
		Intent:               IntentBuy,
		AssignedConsultantID: "consultant-z",
		OwnerMobile:          "09121112233",
	})
	if err != nil {
		t.Fatal(err)
	}
	if res.AssignedConsultantID != "consultant-z" {
		t.Fatalf("lead assignee=%q", res.AssignedConsultantID)
	}
	if customers.claimUser != "consultant-y" || customers.assignee != "consultant-y" {
		t.Fatalf("claimed %q want actor consultant-y", customers.claimUser)
	}
	if !customer.CanViewOwnerContact("consultant-y", user.RoleConsultant, customers.assignee, nil) {
		t.Fatal("actor should see contact after claim")
	}
}

func TestCreate_VisibleContactDoesNotClaim(t *testing.T) {
	t.Run("assignee without mobile", func(t *testing.T) {
		repo := &memLeads{}
		customers := &stubCustomers{
			resp: &customer.CustomerResponse{
				ID:                   "cust-1",
				Name:                 "Ali",
				Mobile:               "09121112233",
				AssignedConsultantID: "consultant-y",
			},
			mobile:   "09121112233",
			assignee: "consultant-y",
		}
		svc := &service{repo: repo, customers: customers}
		res, err := svc.Create(userCtx("consultant-y", user.RoleConsultant), CreateLeadRequest{
			CustomerID: "cust-1",
			Intent:     IntentBuy,
		})
		if err != nil {
			t.Fatal(err)
		}
		if res.AssignedConsultantID != "consultant-y" || len(repo.created) != 1 {
			t.Fatalf("lead=%+v created=%d", res, len(repo.created))
		}
		if customers.claimCalls != 0 || customers.assignee != "consultant-y" {
			t.Fatalf("assignee changed: calls=%d assignee=%q", customers.claimCalls, customers.assignee)
		}
	})

	t.Run("manager without mobile leaves assignee", func(t *testing.T) {
		repo := &memLeads{}
		customers := &stubCustomers{
			resp: &customer.CustomerResponse{
				ID:                   "cust-1",
				Name:                 "Ali",
				Mobile:               "09121112233",
				AssignedConsultantID: "consultant-x",
			},
			mobile:   "09121112233",
			assignee: "consultant-x",
		}
		svc := &service{repo: repo, customers: customers}
		res, err := svc.Create(userCtx("manager-1", user.RoleManager), CreateLeadRequest{
			CustomerID: "cust-1",
			Intent:     IntentRent,
		})
		if err != nil {
			t.Fatal(err)
		}
		if res.AssignedConsultantID != "manager-1" {
			t.Fatalf("lead assignee=%q", res.AssignedConsultantID)
		}
		if customers.claimCalls != 0 || customers.assignee != "consultant-x" {
			t.Fatalf("customer assignee changed: calls=%d assignee=%q", customers.claimCalls, customers.assignee)
		}
	})

	t.Run("manager with mobile still does not claim", func(t *testing.T) {
		repo := &memLeads{}
		customers := &stubCustomers{
			resp: &customer.CustomerResponse{
				ID:                   "cust-1",
				Name:                 "Ali",
				Mobile:               "09121112233",
				AssignedConsultantID: "consultant-x",
			},
			mobile:   "09121112233",
			assignee: "consultant-x",
		}
		svc := &service{repo: repo, customers: customers}
		_, err := svc.Create(userCtx("manager-1", user.RoleManager), CreateLeadRequest{
			CustomerID:  "cust-1",
			Intent:      IntentBuy,
			OwnerMobile: "09121112233",
		})
		if err != nil {
			t.Fatal(err)
		}
		if customers.claimCalls != 0 || customers.assignee != "consultant-x" {
			t.Fatalf("manager claim: calls=%d assignee=%q", customers.claimCalls, customers.assignee)
		}
	})

	t.Run("listing consultant without mobile leaves assignee", func(t *testing.T) {
		repo := &memLeads{}
		customers := &stubCustomers{
			resp: &customer.CustomerResponse{
				ID:                   "cust-1",
				Name:                 "Ali",
				Mobile:               "09121112233",
				AssignedConsultantID: "consultant-x",
				ContactRestricted:    false,
			},
			mobile:   "09121112233",
			assignee: "consultant-x",
		}
		svc := &service{repo: repo, customers: customers}
		_, err := svc.Create(userCtx("consultant-y", user.RoleConsultant), CreateLeadRequest{
			CustomerID: "cust-1",
			Intent:     IntentBuy,
		})
		if err != nil {
			t.Fatal(err)
		}
		if customers.claimCalls != 0 || customers.assignee != "consultant-x" {
			t.Fatalf("listing consultant claimed: calls=%d assignee=%q", customers.claimCalls, customers.assignee)
		}
	})
}

func TestGetAndUpdate_ContactRestrictedStillForbidden(t *testing.T) {
	repo := &memLeads{byID: &Lead{
		ID:                   "lead-1",
		CustomerID:           "cust-1",
		AssignedConsultantID: "consultant-y",
		Intent:               IntentBuy,
		Stage:                StageNew,
	}}
	customers := restrictedCustomer()
	svc := &service{repo: repo, customers: customers}
	ctx := userCtx("consultant-y", user.RoleConsultant)

	_, err := svc.GetByID(ctx, "lead-1")
	var app *errormap.AppError
	if !errors.As(err, &app) || app.Code != 403 || app.Message != "owner contact is restricted" {
		t.Fatalf("get: %v", err)
	}
	if strings.Contains(app.Message, customers.mobile) {
		t.Fatal("get leaked mobile")
	}

	_, err = svc.Update(ctx, "lead-1", UpdateLeadRequest{})
	app = nil
	if !errors.As(err, &app) || app.Code != 403 || app.Message != "owner contact is restricted" {
		t.Fatalf("update: %v", err)
	}
	if customers.claimCalls != 0 {
		t.Fatal("read path must not claim")
	}
}
