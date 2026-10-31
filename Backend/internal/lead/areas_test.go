package lead

import (
	"reflect"
	"testing"
)

func TestNormalizePreferredAreas(t *testing.T) {
	tests := []struct {
		name     string
		input    []string
		expected []string
	}{
		{
			name:     "empty input",
			input:    nil,
			expected: []string{},
		},
		{
			name:     "already clean",
			input:    []string{"شهرک آزادی", "حافظ"},
			expected: []string{"شهرک آزادی", "حافظ"},
		},
		{
			name:     "persian comma and slash delimiters",
			input:    []string{"حافظ،رضوان،شهرک آزادی", "نادری/عطایی/رضوان"},
			expected: []string{"حافظ", "رضوان", "شهرک آزادی", "نادری", "عطایی"},
		},
		{
			name:     "hyphens and dashes with trailing delimiters",
			input:    []string{"قدس ،خیابان معلم،", "کارشناسان ساحلی -آتا ماشین -استانداری"},
			expected: []string{"قدس", "خیابان معلم", "کارشناسان ساحلی", "آتا ماشین", "استانداری"},
		},
		{
			name:     "deduplication case-insensitive and empty tokens",
			input:    []string{"حافظ / ", "، حافظ،", " رضوان "},
			expected: []string{"حافظ", "رضوان"},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := NormalizePreferredAreas(tt.input)
			if !reflect.DeepEqual(got, tt.expected) {
				t.Errorf("NormalizePreferredAreas(%v) = %v, want %v", tt.input, got, tt.expected)
			}
		})
	}
}
