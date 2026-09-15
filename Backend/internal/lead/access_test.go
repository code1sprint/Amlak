package lead

import (
	"testing"
)

func TestIsManagerRole(t *testing.T) {
	if !IsManagerRole("SUPER_ADMIN") || !IsManagerRole("MANAGER") {
		t.Fatal("expected manager roles")
	}
	if IsManagerRole("CONSULTANT") || IsManagerRole("ASSISTANT") {
		t.Fatal("consultant/assistant must not be manager")
	}
}

func TestCanViewLead(t *testing.T) {
	if !CanViewLead("u1", "MANAGER", "u2") {
		t.Fatal("manager should see any lead")
	}
	if !CanViewLead("u1", "CONSULTANT", "u1") {
		t.Fatal("owner should see own lead")
	}
	if CanViewLead("u1", "CONSULTANT", "u2") {
		t.Fatal("consultant must not see others")
	}
	if CanViewLead("u1", "ASSISTANT", "u2") {
		t.Fatal("assistant must not see others")
	}
	if !CanViewLead("u1", "ASSISTANT", "u1") {
		t.Fatal("assistant should see own lead")
	}
}
