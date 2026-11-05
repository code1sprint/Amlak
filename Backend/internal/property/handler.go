package property

import (
	"io"
	"net/http"
	"strconv"
	"strings"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/imageproc"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

type Handler struct {
	service Service
}

func NewHandler(service Service) *Handler {
	return &Handler{service: service}
}

func (h *Handler) Create(c echo.Context) error {
	var req CreatePropertyRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	if strings.TrimSpace(req.ConsultantID) == "" {
		req.ConsultantID = requestctx.UserID(c.Request().Context())
	}
	res, err := h.service.Create(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusCreated, res)
}

func (h *Handler) List(c echo.Context) error {
	res, err := h.service.List(c.Request().Context(), parseListQuery(c))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) BackfillEmbeddings(c echo.Context) error {
	var req BackfillEmbeddingsRequest
	_ = c.Bind(&req)
	res, err := h.service.BackfillEmbeddings(c.Request().Context(), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Export(c echo.Context) error {
	includePhone := parseOptionalBool(c.QueryParam("includeOwnerPhone"))
	data, err := h.service.ExportCSV(
		c.Request().Context(),
		parseListQuery(c),
		includePhone != nil && *includePhone,
	)
	if err != nil {
		return errormap.Map(err)
	}
	c.Response().Header().Set("Content-Disposition", `attachment; filename="amlak-properties.csv"`)
	return c.Blob(http.StatusOK, "text/csv; charset=utf-8", data)
}

func (h *Handler) DownloadImages(c echo.Context) error {
	data, filename, err := h.service.DownloadImagesZip(c.Request().Context(), c.Param("id"))
	if err != nil {
		return errormap.Map(err)
	}
	return writeZipAttachment(c, data, filename)
}

func (h *Handler) DownloadImagesBulk(c echo.Context) error {
	data, filename, err := h.service.DownloadImagesZipMany(c.Request().Context(), parseCSV(c.QueryParam("ids")))
	if err != nil {
		return errormap.Map(err)
	}
	return writeZipAttachment(c, data, filename)
}

func writeZipAttachment(c echo.Context, data []byte, filename string) error {
	if filename == "" {
		filename = "property-images.zip"
	}
	c.Response().Header().Set("Content-Disposition", `attachment; filename="`+filename+`"`)
	return c.Blob(http.StatusOK, "application/zip", data)
}

func (h *Handler) GetByID(c echo.Context) error {
	ctx := requestctx.WithActivityRead(c.Request().Context())
	res, err := h.service.GetByID(ctx, c.Param("id"))
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) CheckCode(c echo.Context) error {
	res, err := h.service.CheckCode(
		c.Request().Context(),
		c.QueryParam("code"),
		c.QueryParam("excludeId"),
	)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Update(c echo.Context) error {
	var req UpdatePropertyRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	if err := c.Validate(&req); err != nil {
		return err
	}
	res, err := h.service.Update(c.Request().Context(), c.Param("id"), req)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

type TogglePublishToSiteRequest struct {
	PublishToSite bool `json:"publishToSite"`
}

func (h *Handler) TogglePublishToSite(c echo.Context) error {
	var req TogglePublishToSiteRequest
	if err := c.Bind(&req); err != nil {
		return errormap.Map(errormap.ErrBadRequest)
	}
	res, err := h.service.TogglePublishToSite(c.Request().Context(), c.Param("id"), req.PublishToSite)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusOK, res)
}

func (h *Handler) Delete(c echo.Context) error {
	if err := h.service.Delete(c.Request().Context(), c.Param("id")); err != nil {
		return errormap.Map(err)
	}
	return c.NoContent(http.StatusNoContent)
}

func (h *Handler) UploadImages(c echo.Context) error {
	form, err := c.MultipartForm()
	if err != nil {
		return errormap.Map(errormap.New(400, "multipart form required", errormap.ErrValidation))
	}

	propertyID := strings.TrimSpace(c.FormValue("propertyId"))
	if propertyID == "" {
		propertyID = strings.TrimSpace(c.QueryParam("propertyId"))
	}

	headers := form.File["images"]
	if len(headers) == 0 {
		// single-file alias
		headers = form.File["image"]
	}
	if len(headers) == 0 {
		return errormap.Map(errormap.New(400, "image file is required (multipart field: images)", errormap.ErrValidation))
	}
	if len(headers) > imageproc.MaxFilesPerRequest {
		return errormap.Map(errormap.New(400, imageproc.CodeTooManyImages+": maximum "+strconv.Itoa(imageproc.MaxFilesPerRequest)+" images per request", errormap.ErrValidation))
	}

	files := make([]UploadedFile, 0, len(headers))
	closers := make([]io.Closer, 0, len(headers))
	defer func() {
		for _, cl := range closers {
			_ = cl.Close()
		}
	}()

	for _, fh := range headers {
		src, err := fh.Open()
		if err != nil {
			return errormap.Map(err)
		}
		closers = append(closers, src)
		files = append(files, UploadedFile{ContentType: fh.Header.Get("Content-Type"), Reader: src})
	}

	res, err := h.service.UploadImages(c.Request().Context(), propertyID, files)
	if err != nil {
		return errormap.Map(err)
	}
	return c.JSON(http.StatusCreated, res)
}

func parseListQuery(c echo.Context) ListPropertiesQuery {
	rooms, roomsMin := parseRoomsFilter(c.QueryParam("rooms"))
	return ListPropertiesQuery{
		Page:            parseIntDefault(c.QueryParam("page"), 1),
		Limit:           parseIntDefault(c.QueryParam("limit"), 10),
		Search:          strings.TrimSpace(c.QueryParam("search")),
		SortBy:          strings.TrimSpace(c.QueryParam("sortBy")),
		SortOrder:       strings.TrimSpace(c.QueryParam("sortOrder")),
		Status:          strings.TrimSpace(c.QueryParam("status")),
		DealType:        strings.TrimSpace(c.QueryParam("dealType")),
		PropertyType:    strings.TrimSpace(c.QueryParam("propertyType")),
		UsageType:       strings.TrimSpace(c.QueryParam("usageType")),
		UsageTypes:      parseCSV(c.QueryParam("usageTypes")),
		SectionUsage:    strings.TrimSpace(c.QueryParam("sectionUsage")),
		OwnerCustomerID: strings.TrimSpace(firstNonEmpty(c.QueryParam("ownerCustomerId"), c.QueryParam("ownerId"))),
		ConsultantID:    strings.TrimSpace(c.QueryParam("consultantId")),
		City:            strings.TrimSpace(c.QueryParam("city")),
		Province:        strings.TrimSpace(c.QueryParam("province")),
		District:        strings.TrimSpace(c.QueryParam("district")),
		Code:            strings.TrimSpace(c.QueryParam("code")),
		MinPrice:        parseOptionalFloat(c.QueryParam("minPrice")),
		MaxPrice:        parseOptionalFloat(c.QueryParam("maxPrice")),
		MinMortgage:     parseOptionalFloat(c.QueryParam("minMortgage")),
		MaxMortgage:     parseOptionalFloat(c.QueryParam("maxMortgage")),
		MinRent:         parseOptionalFloat(c.QueryParam("minRent")),
		MaxRent:         parseOptionalFloat(c.QueryParam("maxRent")),
		MinArea:         parseOptionalFloat(c.QueryParam("minArea")),
		MaxArea:         parseOptionalFloat(c.QueryParam("maxArea")),
		Rooms:           rooms,
		RoomsMin:        roomsMin,
		Parking:         parseOptionalBool(c.QueryParam("parking")),
		Elevator:        parseOptionalBool(c.QueryParam("elevator")),
		Warehouse:       parseOptionalBool(c.QueryParam("warehouse")),
		IDs:             parseCSV(c.QueryParam("ids")),
	}
}

func parseIntDefault(raw string, fallback int) int {
	if raw == "" {
		return fallback
	}
	v, err := strconv.Atoi(raw)
	if err != nil {
		return fallback
	}
	return v
}

func parseOptionalFloat(raw string) *float64 {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil
	}
	v, err := strconv.ParseFloat(raw, 64)
	if err != nil {
		return nil
	}
	return &v
}

func parseOptionalBool(raw string) *bool {
	raw = strings.TrimSpace(strings.ToLower(raw))
	if raw == "" {
		return nil
	}
	switch raw {
	case "1", "true", "yes":
		t := true
		return &t
	case "0", "false", "no":
		f := false
		return &f
	default:
		return nil
	}
}

// parseRoomsFilter: "4" (or "4+") means rooms >= 4; other positive ints are exact.
func parseRoomsFilter(raw string) (*int, bool) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil, false
	}
	minMode := strings.HasSuffix(raw, "+")
	raw = strings.TrimSuffix(raw, "+")
	v, err := strconv.Atoi(raw)
	if err != nil || v < 0 {
		return nil, false
	}
	if v >= 4 {
		minMode = true
	}
	return &v, minMode
}

func parseCSV(raw string) []string {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil
	}
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	seen := make(map[string]struct{}, len(parts))
	for _, part := range parts {
		part = strings.TrimSpace(part)
		if part == "" {
			continue
		}
		if _, ok := seen[part]; ok {
			continue
		}
		seen[part] = struct{}{}
		out = append(out, part)
	}
	return out
}

func firstNonEmpty(values ...string) string {
	for _, v := range values {
		if strings.TrimSpace(v) != "" {
			return v
		}
	}
	return ""
}
