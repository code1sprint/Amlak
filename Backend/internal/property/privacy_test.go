package property

import "testing"

func TestCanFullManageProperty(t *testing.T) {
	const consultantID = "c-1"

	tests := []struct {
		name     string
		viewerID string
		role     string
		want     bool
	}{
		{name: "super admin", viewerID: "other", role: "SUPER_ADMIN", want: true},
		{name: "manager", viewerID: "other", role: "MANAGER", want: true},
		{name: "assigned consultant", viewerID: consultantID, role: "CONSULTANT", want: true},
		{name: "other consultant", viewerID: "c-2", role: "CONSULTANT", want: false},
		{name: "assistant", viewerID: "a-1", role: "ASSISTANT", want: false},
		{name: "empty viewer", viewerID: "", role: "CONSULTANT", want: false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := CanFullManageProperty(tt.viewerID, tt.role, consultantID)
			if got != tt.want {
				t.Fatalf("CanFullManageProperty(%q,%q,%q)=%v want %v", tt.viewerID, tt.role, consultantID, got, tt.want)
			}
		})
	}
}

func TestCanManageProperty_AgencyTeam(t *testing.T) {
	agency := PropertyAccess{
		ConsultantID:   "c-1",
		FileOwnership:  FileOwnershipAgency,
		IsConfidential: false,
		FollowerIDs:    []string{"c-1", "c-2"},
	}

	if !CanManageProperty("c-2", "CONSULTANT", agency) {
		t.Fatal("agency team member should manage")
	}
	if CanManageProperty("c-3", "CONSULTANT", agency) {
		t.Fatal("non-team consultant should not manage agency file")
	}
	if !CanManageProperty("c-1", "CONSULTANT", agency) {
		t.Fatal("primary consultant should manage")
	}
	if !CanManageProperty("mgr", "MANAGER", agency) {
		t.Fatal("manager should manage")
	}
}

func TestCanManageProperty_PersonalAndConfidential(t *testing.T) {
	personal := PropertyAccess{
		ConsultantID:  "c-1",
		FileOwnership: FileOwnershipConsultant,
		FollowerIDs:   []string{"c-2"},
	}
	if CanManageProperty("c-2", "CONSULTANT", personal) {
		t.Fatal("team list must not grant manage on personal files")
	}
	if !CanManageProperty("c-1", "CONSULTANT", personal) {
		t.Fatal("assigned consultant should manage personal file")
	}

	conf := PropertyAccess{
		ConsultantID:   "c-1",
		FileOwnership:  FileOwnershipConsultant,
		IsConfidential: true,
		FollowerIDs:    []string{"c-2"},
	}
	if CanManageProperty("c-2", "CONSULTANT", conf) {
		t.Fatal("followers must not manage confidential files")
	}
	if !CanManageProperty("mgr", "MANAGER", conf) {
		t.Fatal("manager should manage confidential")
	}
}

func TestCanViewProperty_Confidential(t *testing.T) {
	conf := PropertyAccess{
		ConsultantID:   "c-1",
		IsConfidential: true,
	}
	if CanViewProperty("c-2", "CONSULTANT", conf) {
		t.Fatal("other consultant must not view confidential")
	}
	if !CanViewProperty("c-1", "CONSULTANT", conf) {
		t.Fatal("assigned consultant should view")
	}
	if !CanViewProperty("mgr", "MANAGER", conf) {
		t.Fatal("manager should view")
	}

	open := PropertyAccess{ConsultantID: "c-1", IsConfidential: false}
	if !CanViewProperty("anyone", "CONSULTANT", open) {
		t.Fatal("non-confidential should be visible")
	}
}

func TestNormalizeOwnershipRules(t *testing.T) {
	own, conf, followers := NormalizeOwnershipRules(FileOwnershipAgency, true, "c-1", []string{"c-2"})
	if own != FileOwnershipConsultant || !conf || followers != nil {
		t.Fatalf("confidential should force CONSULTANT and clear team: %q %v %v", own, conf, followers)
	}

	own, conf, followers = NormalizeOwnershipRules(FileOwnershipAgency, false, "c-1", []string{"c-2"})
	if own != FileOwnershipAgency || conf {
		t.Fatalf("agency should stay non-confidential: %q %v", own, conf)
	}
	if len(followers) != 2 || followers[0] != "c-2" || followers[1] != "c-1" {
		t.Fatalf("agency must include consultant in team: %v", followers)
	}

	own, conf, followers = NormalizeOwnershipRules(FileOwnershipConsultant, false, "c-1", []string{"c-2"})
	if own != FileOwnershipConsultant || conf || followers != nil {
		t.Fatalf("personal should clear team: %q %v %v", own, conf, followers)
	}
}

func TestApplyOwnerPhonePrivacy_SetsCanManageFlags(t *testing.T) {
	agency := &PropertyResponse{
		ConsultantID:   "c-1",
		FileOwnership:  FileOwnershipAgency,
		FollowerIDs:    []string{"c-1", "c-2"},
		PrivateNotes:   "secret",
		OwnerMobile:    "09120000000",
	}
	ApplyOwnerPhonePrivacy(agency, "c-2", "CONSULTANT")
	if !agency.CanManage {
		t.Fatal("team member should canManage")
	}
	if agency.CanFullManage {
		t.Fatal("team member should not canFullManage")
	}
	if agency.PrivateNotes != "" || agency.OwnerMobile != "" {
		t.Fatal("private fields should be redacted for team member")
	}

	ok := &PropertyResponse{
		ConsultantID:  "c-1",
		FileOwnership: FileOwnershipConsultant,
		PrivateNotes:  "secret",
		OwnerMobile:   "09120000000",
	}
	ApplyOwnerPhonePrivacy(ok, "c-1", "CONSULTANT")
	if !ok.CanManage || !ok.CanFullManage {
		t.Fatal("assigned consultant should full manage")
	}
	if ok.PrivateNotes != "secret" {
		t.Fatal("private notes should remain for owner")
	}

	other := &PropertyResponse{
		ConsultantID:  "c-1",
		FileOwnership: FileOwnershipConsultant,
		PrivateNotes:  "secret",
		OwnerMobile:   "09120000000",
	}
	ApplyOwnerPhonePrivacy(other, "c-2", "CONSULTANT")
	if other.CanManage || other.CanFullManage {
		t.Fatal("other consultant should not manage personal file")
	}
}

func TestLimitedUpdateForbiddenFields(t *testing.T) {
	existing := &Property{
		ConsultantID:   "c-1",
		FileOwnership:  FileOwnershipAgency,
		IsConfidential: false,
		OwnerMobile:    "09120000000",
		PrivateNotes:   "secret",
		FollowerIDs:    []string{"c-1", "c-2"},
	}

	newConsultant := "c-9"
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{ConsultantID: &newConsultant}, existing); err == nil {
		t.Fatal("changing consultantId should be forbidden")
	}
	notes := "x"
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{PrivateNotes: &notes}, existing); err == nil {
		t.Fatal("privateNotes change should be forbidden")
	}
	emptyNotes := ""
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{PrivateNotes: &emptyNotes}, existing); err != nil {
		t.Fatalf("empty redacted privateNotes should be allowed: %v", err)
	}
	mobile := "09121111111"
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{OwnerMobile: &mobile}, existing); err == nil {
		t.Fatal("ownerMobile change should be forbidden")
	}
	emptyMobile := ""
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{OwnerMobile: &emptyMobile}, existing); err != nil {
		t.Fatalf("empty redacted ownerMobile should be allowed: %v", err)
	}
	sameTeam := []string{"c-2", "c-1"}
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{FollowerIDs: sameTeam}, existing); err != nil {
		t.Fatalf("unchanged team list should be allowed: %v", err)
	}
	changedTeam := []string{"c-1", "c-3"}
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{FollowerIDs: changedTeam}, existing); err == nil {
		t.Fatal("changing team list should be forbidden")
	}
	price := 1.0
	if err := LimitedUpdateForbiddenFields(UpdatePropertyRequest{Price: &price}, existing); err != nil {
		t.Fatalf("price update should be allowed: %v", err)
	}
}
