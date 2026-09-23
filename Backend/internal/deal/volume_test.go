package deal

import "testing"

func f64(v float64) *float64 { return &v }
func i(v int) *int           { return &v }

func TestVolumeRial(t *testing.T) {
	t.Run("sale uses agreedPrice", func(t *testing.T) {
		got := VolumeRial(TypeSale, DealFinancials{AgreedPrice: f64(10)})
		if got != 10 {
			t.Fatalf("got %v", got)
		}
	})
	t.Run("nil parts are zero", func(t *testing.T) {
		if got := VolumeRial(TypeRent, DealFinancials{}); got != 0 {
			t.Fatalf("got %v", got)
		}
	})
	t.Run("rent formula", func(t *testing.T) {
		got := VolumeRial(TypeRent, DealFinancials{
			MortgageAmount:     f64(100),
			RentAmount:         f64(10),
			RentDurationMonths: i(12),
		})
		if got != 220 {
			t.Fatalf("got %v, want 220", got)
		}
	})
	t.Run("participation uses agreedPrice", func(t *testing.T) {
		got := VolumeRial(TypeParticipation, DealFinancials{AgreedPrice: f64(5)})
		if got != 5 {
			t.Fatalf("got %v", got)
		}
	})
}
