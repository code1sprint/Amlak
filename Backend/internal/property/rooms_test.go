package property

import "testing"

func TestValidateMasterRooms(t *testing.T) {
	if err := validateMasterRooms(3, 2); err != nil {
		t.Fatalf("valid mix: %v", err)
	}
	if err := validateMasterRooms(3, 0); err != nil {
		t.Fatalf("all regular: %v", err)
	}
	if err := validateMasterRooms(3, 3); err != nil {
		t.Fatalf("all master: %v", err)
	}
	if err := validateMasterRooms(0, 0); err != nil {
		t.Fatalf("no rooms: %v", err)
	}
	if err := validateMasterRooms(2, 3); err == nil {
		t.Fatal("expected error when master exceeds rooms")
	}
	if err := validateMasterRooms(0, 1); err == nil {
		t.Fatal("expected error when master is set without rooms")
	}
	if err := validateMasterRooms(2, -1); err == nil {
		t.Fatal("expected error for negative master")
	}
}

func TestNormalizeMasterRooms(t *testing.T) {
	if got := normalizeMasterRooms(0, 2); got != 0 {
		t.Fatalf("got %d", got)
	}
	if got := normalizeMasterRooms(3, 5); got != 3 {
		t.Fatalf("got %d", got)
	}
	if got := normalizeMasterRooms(4, 2); got != 2 {
		t.Fatalf("got %d", got)
	}
}
