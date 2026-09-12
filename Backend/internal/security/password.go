package security

import (
	"fmt"
	"unicode"

	"github.com/soheil/amlak/backend/pkg/errormap"
)

// CheckPassword checks password against the org policy. Messages are Persian for admin UI.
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

	var hasLetter, hasNumber, hasSpecial bool
	for _, r := range password {
		switch {
		case unicode.IsLetter(r):
			hasLetter = true
		case unicode.IsDigit(r):
			hasNumber = true
		case unicode.IsPunct(r) || unicode.IsSymbol(r):
			hasSpecial = true
		}
	}

	if p.PasswordRequireLetter && !hasLetter {
		return errormap.New(400, "رمز عبور باید حداقل یک حرف داشته باشد", errormap.ErrValidation)
	}
	if p.PasswordRequireNumber && !hasNumber {
		return errormap.New(400, "رمز عبور باید حداقل یک عدد داشته باشد", errormap.ErrValidation)
	}
	if p.PasswordRequireSpecial && !hasSpecial {
		return errormap.New(400, "رمز عبور باید حداقل یک نویسهٔ ویژه داشته باشد", errormap.ErrValidation)
	}
	return nil
}
