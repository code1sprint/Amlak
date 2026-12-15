package property

import (
	"bytes"
	"context"
	"encoding/csv"
	"strconv"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/pkg/requestctx"
)

const ExportMaxRows = 2000

var utf8BOM = []byte{0xEF, 0xBB, 0xBF}

var exportDealLabels = map[string]string{
	DealSale:          "فروش",
	DealPreSale:       "پیش‌فروش",
	DealRent:          "رهن و اجاره",
	DealParticipation: "مشارکت",
}

var exportTypeLabels = map[string]string{
	TypeApartment:             "آپارتمان",
	TypeHouse:                 "ویلایی",
	TypeVilla:                 "ویلایی",
	TypeOffice:                "اداری",
	TypeShop:                  "مغازه",
	TypeLand:                  "زمین",
	TypeOldBuilding:           "کلنگی",
	TypeCommercialResidential: "تجاری مسکونی",
	TypeWholeBuilding:         "یکجا",
	TypeIndustrial:            "صنعتی",
}

var exportStatusLabels = map[string]string{
	StatusAvailable: "فعال",
	StatusReserved:  "رزرو شده",
	StatusSold:      "فروخته شده",
	StatusRented:    "اجاره داده شده",
	StatusArchived:  "آرشیو",
	StatusDraft:     "پیش‌نویس",
}

func applyExportConsultantScope(q ListPropertiesQuery, viewerID, viewerRole string) ListPropertiesQuery {
	if !IsManagerRole(viewerRole) {
		q.ConsultantID = strings.TrimSpace(viewerID)
	}
	return q
}

func (s *service) ExportCSV(ctx context.Context, q ListPropertiesQuery, includeOwnerPhone bool) ([]byte, error) {
	if err := validateListFilters(q); err != nil {
		return nil, err
	}
	q.ViewerID = requestctx.UserID(ctx)
	q.ViewerRole = requestctx.UserRole(ctx)
	q = applyExportConsultantScope(q, q.ViewerID, q.ViewerRole)
	if len(q.IDs) > 0 {
		q.IDs = normalizeIDs(q.IDs, ExportMaxRows)
		if len(q.IDs) == 0 {
			return writePropertiesCSV(nil, includeOwnerPhone)
		}
	}
	q.Page = 1
	q.Limit = ExportMaxRows
	q.MaxLimit = ExportMaxRows

	items, _, err := s.repo.List(ctx, q)
	if err != nil {
		return nil, err
	}
	data := ToResponseList(items)
	ApplyOwnerPhonePrivacyListFromCtx(ctx, data)
	for _, item := range data {
		stripOwnershipAuditUnlessSuperAdmin(ctx, item)
		if !includeOwnerPhone {
			item.OwnerMobile = ""
		}
	}
	return writePropertiesCSV(data, includeOwnerPhone)
}

func writePropertiesCSV(items []*PropertyResponse, includeOwnerPhone bool) ([]byte, error) {
	var buf bytes.Buffer
	if _, err := buf.Write(utf8BOM); err != nil {
		return nil, err
	}
	w := csv.NewWriter(&buf)

	header := []string{
		"کد",
		"عنوان",
		"نوع معامله",
		"نوع ملک",
		"وضعیت",
		"استان",
		"شهر",
		"محله",
		"متراژ",
		"خواب",
		"طبقه",
		"قیمت",
		"رهن",
		"اجاره",
		"امکانات",
		"تاریخ ثبت",
	}
	if includeOwnerPhone {
		header = append(header, "موبایل مالک")
	}
	if err := w.Write(header); err != nil {
		return nil, err
	}

	for _, item := range items {
		if item == nil {
			continue
		}
		row := []string{
			item.Code,
			item.Title,
			labelOr(exportDealLabels, item.DealType),
			labelOr(exportTypeLabels, item.PropertyType),
			labelOr(exportStatusLabels, item.Status),
			item.Province,
			item.City,
			item.District,
			formatExportNumber(item.Area),
			strconv.Itoa(item.Rooms),
			strconv.Itoa(item.Floor),
			formatExportNumber(item.Price),
			formatExportNumber(item.Mortgage),
			formatExportNumber(item.Rent),
			exportAmenities(item),
			formatExportDate(item.CreatedAt),
		}
		if includeOwnerPhone {
			row = append(row, item.OwnerMobile)
		}
		if err := w.Write(row); err != nil {
			return nil, err
		}
	}
	w.Flush()
	if err := w.Error(); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func labelOr(labels map[string]string, key string) string {
	if v, ok := labels[key]; ok {
		return v
	}
	return key
}

func formatExportNumber(v float64) string {
	if v == 0 {
		return ""
	}
	return strconv.FormatFloat(v, 'f', -1, 64)
}

func formatExportDate(raw string) string {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return ""
	}
	if t, err := time.Parse(time.RFC3339, raw); err == nil {
		return t.UTC().Format("2006-01-02")
	}
	if t, err := time.Parse(time.RFC3339Nano, raw); err == nil {
		return t.UTC().Format("2006-01-02")
	}
	if len(raw) >= 10 {
		return raw[:10]
	}
	return raw
}

func exportAmenities(p *PropertyResponse) string {
	parts := make([]string, 0, 3+len(p.Amenities))
	if p.Parking {
		parts = append(parts, "پارکینگ")
	}
	if p.Elevator {
		parts = append(parts, "آسانسور")
	}
	if p.Warehouse {
		parts = append(parts, "انباری")
	}
	for _, item := range p.Amenities {
		item = strings.TrimSpace(item)
		if item == "" {
			continue
		}
		parts = append(parts, item)
	}
	return strings.Join(parts, "، ")
}
