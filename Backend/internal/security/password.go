package security

import (
	"fmt"
	"unicode"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

// CheckPassword checks password against the org policy. Messages are Persian for admin UI.
// Letters must be ASCII English (a–z / A–Z); when PasswordRequireLetter is on,
// both an uppercase and a lowercase English letter are required.
func CheckPassword(p *Policy, password string) error {
	if p == nil {
		p = DefaultPolicy()
	}
	minLen := p.PasswordMinLength
	if minLen < 6 {
		minLen = 6
	}
	if len(password) < minLen {
		return errormap.New(400, fmt.Sprintf("رمز عبور باید حداقل %d نویسه باشد", minLen), errormap.ErrValidation)
	}

	var hasUpper, hasLower, hasNumber, hasSpecial bool
	for _, r := range password {
		switch {
		case r >= 'a' && r <= 'z':
			hasLower = true
		case r >= 'A' && r <= 'Z':
			hasUpper = true
		case unicode.IsLetter(r):
			return errormap.New(400, "رمز عبور فقط می‌تواند شامل حروف انگلیسی باشد", errormap.ErrValidation)
		case unicode.IsDigit(r):
			hasNumber = true
		case unicode.IsPunct(r) || unicode.IsSymbol(r):
			hasSpecial = true
		}
	}

	if p.PasswordRequireLetter && (!hasLower || !hasUpper) {
		return errormap.New(400, "رمز عبور باید حداقل یک حرف بزرگ و یک حرف کوچک انگلیسی داشته باشد", errormap.ErrValidation)
	}
	if p.PasswordRequireNumber && !hasNumber {
		return errormap.New(400, "رمز عبور باید حداقل یک عدد داشته باشد", errormap.ErrValidation)
	}
	if p.PasswordRequireSpecial && !hasSpecial {
		return errormap.New(400, "رمز عبور باید حداقل یک نویسهٔ ویژه داشته باشد", errormap.ErrValidation)
	}
	return nil
}
