package property

import "testing"

func TestOrderedPropertyImagesPutsCoverFirst(t *testing.T) {
	images := []string{"/uploads/properties/a/a.webp", "/uploads/properties/a/b.webp", "/uploads/properties/a/c.webp"}
	got := orderedPropertyImages(images, 2)
	if len(got) != 3 || got[0] != images[2] || got[1] != images[0] || got[2] != images[1] {
		t.Fatalf("cover-first order: %#v", got)
	}
}

func TestOwnPropertyImagesDropsForeignPaths(t *testing.T) {
	images := []string{
		"/uploads/properties/mine/1.webp",
		"/uploads/properties/other/2.webp",
		"/uploads/users/mine/avatar.webp",
	}
	got := ownPropertyImages("/uploads", "mine", images)
	if len(got) != 1 || got[0] != images[0] {
		t.Fatalf("got %#v", got)
	}
}

func TestZipImageNameAndFilename(t *testing.T) {
	if got := zipImageName(0, "/uploads/properties/a/cover.webp?v=1"); got != "01-cover.webp" {
		t.Fatalf("zip name: %q", got)
	}
	if got := zipDownloadFilename("P-0001"); got != "P-0001-images.zip" {
		t.Fatalf("download name: %q", got)
	}
	if got := zipDownloadFilename("../x"); got != "x-images.zip" {
		t.Fatalf("sanitized name: %q", got)
	}
}

func TestNormalizeIDs(t *testing.T) {
	got := normalizeIDs([]string{" a1 ", "a1", "../x", "b2", ""}, 1)
	if len(got) != 1 || got[0] != "a1" {
		t.Fatalf("got %#v", got)
	}
}

func TestUniqueZipFolder(t *testing.T) {
	used := map[string]struct{}{}
	if got := uniqueZipFolder("P-0001", "id1", used); got != "P-0001" {
		t.Fatalf("first folder: %q", got)
	}
	if got := uniqueZipFolder("P-0001", "id2", used); got != "P-0001-2" {
		t.Fatalf("collision: %q", got)
	}
}
