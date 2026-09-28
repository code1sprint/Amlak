package location

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/labstack/echo/v4"
)

func TestClampPlaceSearchLimit(t *testing.T) {
	cases := []struct {
		raw  string
		want int
	}{
		{"", 5},
		{"3", 3},
		{"0", 1},
		{"-2", 1},
		{"10", 10},
		{"99", 10},
		{"abc", 5},
	}
	for _, tc := range cases {
		if got := clampPlaceSearchLimit(tc.raw); got != tc.want {
			t.Fatalf("clampPlaceSearchLimit(%q)=%d want %d", tc.raw, got, tc.want)
		}
	}
}

func TestBuildPlaceSearchQuery(t *testing.T) {
	got := buildPlaceSearchQuery("خیابان امام", "اردبیل", "اردبیل")
	want := "خیابان امام, اردبیل, اردبیل, ایران"
	if got != want {
		t.Fatalf("got %q want %q", got, want)
	}
	got = buildPlaceSearchQuery("کوچه گلستان", "", "")
	want = "کوچه گلستان, ایران"
	if got != want {
		t.Fatalf("got %q want %q", got, want)
	}
}

func TestSearchPlacesRequiresQ(t *testing.T) {
	h, err := NewHandler()
	if err != nil {
		t.Fatalf("NewHandler: %v", err)
	}
	e := echo.New()
	req := httptest.NewRequest(http.MethodGet, "/api/v1/locations/search", nil)
	rec := httptest.NewRecorder()
	c := e.NewContext(req, rec)

	err = h.SearchPlaces(c)
	if err == nil {
		t.Fatal("expected validation error for empty q")
	}
	he, ok := err.(*echo.HTTPError)
	if !ok {
		t.Fatalf("expected *echo.HTTPError, got %T", err)
	}
	if he.Code != http.StatusBadRequest {
		t.Fatalf("status %d want %d", he.Code, http.StatusBadRequest)
	}
}

func TestSearchPlacesCacheHit(t *testing.T) {
	h, err := NewHandler()
	if err != nil {
		t.Fatalf("NewHandler: %v", err)
	}
	cached := []placeResult{
		{DisplayName: "خیابان امام، اردبیل", Lat: 38.25, Lng: 48.29},
	}
	h.geocodeCache.Store("search|خیابان امام|اردبیل|اردبیل|5", cached)

	e := echo.New()
	req := httptest.NewRequest(
		http.MethodGet,
		"/api/v1/locations/search?q=%D8%AE%DB%8C%D8%A7%D8%A8%D8%A7%D9%86+%D8%A7%D9%85%D8%A7%D9%85&city=%D8%A7%D8%B1%D8%AF%D8%A8%DB%8C%D9%84&province=%D8%A7%D8%B1%D8%AF%D8%A8%DB%8C%D9%84",
		nil,
	)
	rec := httptest.NewRecorder()
	c := e.NewContext(req, rec)

	if err := h.SearchPlaces(c); err != nil {
		t.Fatalf("SearchPlaces: %v", err)
	}
	if rec.Code != http.StatusOK {
		t.Fatalf("status %d", rec.Code)
	}
	var body struct {
		Data []placeResult `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("unmarshal: %v", err)
	}
	if len(body.Data) != 1 || body.Data[0].DisplayName != cached[0].DisplayName {
		t.Fatalf("unexpected body: %+v", body.Data)
	}
}
