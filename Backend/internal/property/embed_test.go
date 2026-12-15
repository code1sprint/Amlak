package property

import "testing"

func TestBuildEmbedText_IncludesPublicNotPrivate(t *testing.T) {
	p := &Property{
		Title:        "آپارتمان تست",
		District:     "ونک",
		City:         "تهران",
		PropertyType: TypeApartment,
		Area:         100,
		Rooms:        2,
		PublicNotes:  "نورگیر نزدیک مترو",
		PrivateNotes: "SECRET_OWNER_NOTE",
		OwnerMobile:  "09120000000",
	}
	text := BuildEmbedText(p)
	if text == "" {
		t.Fatal("empty embed text")
	}
	for _, forbidden := range []string{"SECRET_OWNER_NOTE", "09120000000"} {
		if containsASCII(text, forbidden) {
			t.Fatalf("embed text leaked %q: %s", forbidden, text)
		}
	}
	for _, want := range []string{"ونک", "نورگیر", "APARTMENT", "100"} {
		if !containsASCII(text, want) {
			t.Fatalf("missing %q in %s", want, text)
		}
	}
}

func TestBuildEmbedText_IncludesUsageSections(t *testing.T) {
	p := &Property{
		Title:        "ساختمان یکجا",
		District:     "ولیعصر",
		City:         "تهران",
		PropertyType: TypeWholeBuilding,
		Area:         445,
		UsageSections: []UsageSection{
			{Name: "طبقه اول", Usage: UsageCommercial, Area: 120},
			{Name: "بهارخواب", Usage: UsageResidential, Area: 0},
		},
	}
	text := BuildEmbedText(p)
	for _, want := range []string{"طبقه اول", "COMMERCIAL", "120 متر", "بهارخواب", "RESIDENTIAL"} {
		if !containsASCII(text, want) {
			t.Fatalf("missing %q in %s", want, text)
		}
	}
	if containsASCII(text, "بهارخواب RESIDENTIAL 0 متر") {
		t.Fatalf("zero section area should be omitted: %s", text)
	}
}

func TestBuildEmbedText_IndustrialFields(t *testing.T) {
	p := &Property{
		Title:                   "سوله صنعتی",
		District:                "شهرک صنعتی",
		City:                    "اردبیل",
		PropertyType:            TypeIndustrial,
		IndustrialStructureType: IndustrialStructureShed,
		Area:                    600,
		CeilingHeight:           8.5,
		HasThreePhasePower:      true,
		PowerAmperage:           100,
	}
	text := BuildEmbedText(p)
	for _, want := range []string{"INDUSTRIAL", "SHED", "8.5", "برق سه‌فاز", "100 آمپر"} {
		if !containsASCII(text, want) {
			t.Fatalf("missing %q in %s", want, text)
		}
	}
}

func containsASCII(s, sub string) bool {
	return len(sub) == 0 || (len(s) >= len(sub) && indexOf(s, sub) >= 0)
}

func indexOf(s, sub string) int {
	for i := 0; i+len(sub) <= len(s); i++ {
		if s[i:i+len(sub)] == sub {
			return i
		}
	}
	return -1
}
