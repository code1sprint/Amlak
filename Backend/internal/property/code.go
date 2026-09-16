package property

import (
	"fmt"
	"regexp"
	"strconv"
	"strings"
)

var codeNumberRe = regexp.MustCompile(`(?i)^P-0*(\d+)$`)

// FormatCode builds a sequential property code: P-0001, P-0002, …
func FormatCode(n int64) string {
	if n < 1 {
		n = 1
	}
	return fmt.Sprintf("P-%04d", n)
}

// ParseCodeNumber extracts the numeric sequence from codes like P-0001 / P-12.
func ParseCodeNumber(code string) (int64, bool) {
	code = strings.TrimSpace(code)
	m := codeNumberRe.FindStringSubmatch(code)
	if m == nil {
		return 0, false
	}
	n, err := strconv.ParseInt(m[1], 10, 64)
	if err != nil || n < 1 {
		return 0, false
	}
	return n, true
}

// NextCode keeps the previous Count-based helper: NextCode(count) → P-(count+1).
func NextCode(n int64) string {
	return FormatCode(n + 1)
}
