package property

import "testing"

func TestFormatAndParseCode(t *testing.T) {
	if got := FormatCode(1); got != "P-0001" {
		t.Fatalf("FormatCode(1)=%q", got)
	}
	if got := FormatCode(12); got != "P-0012" {
		t.Fatalf("FormatCode(12)=%q", got)
	}
	n, ok := ParseCodeNumber("P-0001")
	if !ok || n != 1 {
		t.Fatalf("ParseCodeNumber(P-0001)=%d,%v", n, ok)
	}
	n, ok = ParseCodeNumber("P-12")
	if !ok || n != 12 {
		t.Fatalf("ParseCodeNumber(P-12)=%d,%v", n, ok)
	}
	if _, ok := ParseCodeNumber("ABC"); ok {
		t.Fatal("expected non-code to fail parse")
	}
	if NextCode(0) != "P-0001" {
		t.Fatalf("NextCode(0)=%q", NextCode(0))
	}
}
