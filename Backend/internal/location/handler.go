package location

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/errormap"
)

//go:embed iran_cities.json
var iranCitiesJSON []byte

type ProvinceCities map[string][]string

type Handler struct {
	data         ProvinceCities
	geocodeCache sync.Map // key -> [lng, lat]
	httpClient   *http.Client
}

func NewHandler() (*Handler, error) {
	var data ProvinceCities
	if err := json.Unmarshal(iranCitiesJSON, &data); err != nil {
		return nil, err
	}
	return &Handler{
		data: data,
		httpClient: &http.Client{
			Timeout: 8 * time.Second,
		},
	}, nil
}

type provinceItem struct {
	Name      string `json:"name"`
	CityCount int    `json:"cityCount"`
}

func (h *Handler) ListProvinces(c echo.Context) error {
	names := make([]string, 0, len(h.data))
	for name := range h.data {
		names = append(names, name)
	}
	sort.Strings(names)
	out := make([]provinceItem, 0, len(names))
	for _, name := range names {
		out = append(out, provinceItem{Name: name, CityCount: len(h.data[name])})
	}
	return c.JSON(http.StatusOK, map[string]any{"data": out})
}

func (h *Handler) ListCities(c echo.Context) error {
	province := strings.TrimSpace(c.Param("province"))
	if province == "" {
		province = strings.TrimSpace(c.QueryParam("province"))
	}
	if province == "" {
		return errormap.Map(errormap.New(400, "province is required", errormap.ErrValidation))
	}
	cities, ok := h.data[province]
	if !ok {
		// case-insensitive / whitespace-tolerant lookup
		for name, list := range h.data {
			if strings.EqualFold(strings.TrimSpace(name), province) {
				cities = list
				ok = true
				break
			}
		}
	}
	if !ok {
		return errormap.Map(errormap.ErrNotFound)
	}
	out := append([]string(nil), cities...)
	sort.Strings(out)
	return c.JSON(http.StatusOK, map[string]any{
		"province": province,
		"data":     out,
	})
}

func (h *Handler) All(c echo.Context) error {
	return c.JSON(http.StatusOK, map[string]any{"data": h.data})
}

type geocodeResponse struct {
	Lng float64 `json:"lng"`
	Lat float64 `json:"lat"`
}

// Geocode resolves approximate city center coordinates (lng/lat) using
// OpenStreetMap Nominatim. Results are cached in-process.
func (h *Handler) Geocode(c echo.Context) error {
	city := strings.TrimSpace(c.QueryParam("city"))
	province := strings.TrimSpace(c.QueryParam("province"))
	if city == "" {
		return errormap.Map(errormap.New(400, "city is required", errormap.ErrValidation))
	}

	cacheKey := strings.ToLower(city) + "|" + strings.ToLower(province)
	if cached, ok := h.geocodeCache.Load(cacheKey); ok {
		coords := cached.([2]float64)
		return c.JSON(http.StatusOK, geocodeResponse{Lng: coords[0], Lat: coords[1]})
	}

	queryParts := []string{city}
	if province != "" {
		queryParts = append(queryParts, province)
	}
	queryParts = append(queryParts, "ایران")
	q := strings.Join(queryParts, ", ")

	endpoint := "https://nominatim.openstreetmap.org/search?" + url.Values{
		"format":          {"json"},
		"limit":           {"1"},
		"countrycodes":    {"ir"},
		"addressdetails":  {"0"},
		"accept-language": {"fa"},
		"q":               {q},
	}.Encode()

	req, err := http.NewRequestWithContext(c.Request().Context(), http.MethodGet, endpoint, nil)
	if err != nil {
		return errormap.Map(errormap.ErrInternal)
	}
	req.Header.Set("User-Agent", "AmlakCRM/1.0 (property-location-picker)")
	req.Header.Set("Accept", "application/json")

	res, err := h.httpClient.Do(req)
	if err != nil {
		return errormap.Map(errormap.New(502, "geocoding service unavailable", errormap.ErrInternal))
	}
	defer res.Body.Close()

	body, err := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	if err != nil {
		return errormap.Map(errormap.ErrInternal)
	}
	if res.StatusCode >= 400 {
		return errormap.Map(errormap.New(502, fmt.Sprintf("geocoding failed (%d)", res.StatusCode), errormap.ErrInternal))
	}

	var results []struct {
		Lat string `json:"lat"`
		Lon string `json:"lon"`
	}
	if err := json.Unmarshal(body, &results); err != nil {
		return errormap.Map(errormap.ErrInternal)
	}
	if len(results) == 0 {
		return errormap.Map(errormap.ErrNotFound)
	}

	lat, err1 := strconv.ParseFloat(results[0].Lat, 64)
	lng, err2 := strconv.ParseFloat(results[0].Lon, 64)
	if err1 != nil || err2 != nil {
		return errormap.Map(errormap.ErrInternal)
	}

	h.geocodeCache.Store(cacheKey, [2]float64{lng, lat})
	return c.JSON(http.StatusOK, geocodeResponse{Lng: lng, Lat: lat})
}
