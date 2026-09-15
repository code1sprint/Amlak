package deal

import "testing"

func TestCanViewDeal(t *testing.T) {
	if !CanViewDeal("u1", "MANAGER", "u2", nil) {
		t.Fatal("manager should see any deal")
	}
	if !CanViewDeal("u1", "CONSULTANT", "u1", nil) {
		t.Fatal("primary should see deal")
	}
	if !CanViewDeal("u2", "CONSULTANT", "u1", []string{"u2"}) {
		t.Fatal("collaborator should see deal")
	}
	if CanViewDeal("u3", "CONSULTANT", "u1", []string{"u2"}) {
		t.Fatal("outsider must not see deal")
	}
	if CanViewDeal("u3", "ASSISTANT", "u1", nil) {
		t.Fatal("assistant outsider must not see deal")
	}
}

func TestCanEditCollaborators(t *testing.T) {
	if !CanEditCollaborators("u1", "MANAGER", "u2") {
		t.Fatal("manager may edit collaborators")
	}
	if !CanEditCollaborators("u1", "CONSULTANT", "u1") {
		t.Fatal("primary may edit collaborators")
	}
	if CanEditCollaborators("u2", "CONSULTANT", "u1") {
		t.Fatal("collaborator must not edit collaborators list")
	}
}
