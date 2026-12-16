package license

import "unicode/utf8"

// CountSMSSegments calculates the number of SMS billing segments for a message.
// Persian / Unicode messages use 70 chars for 1 segment and 67 chars per segment for multi-part.
// Pure ASCII messages use 160 chars for 1 segment and 153 chars per segment for multi-part.
func CountSMSSegments(text string) int {
	if text == "" {
		return 0
	}
	runeCount := utf8.RuneCountInString(text)
	if runeCount == 0 {
		return 0
	}
	isUnicode := false
	for _, r := range text {
		if r > 0x7F {
			isUnicode = true
			break
		}
	}
	if isUnicode {
		if runeCount <= 70 {
			return 1
		}
		return (runeCount + 66) / 67
	}
	if runeCount <= 160 {
		return 1
	}
	return (runeCount + 152) / 153
}
