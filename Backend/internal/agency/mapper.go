package agency

import "time"

func ToResponse(a *Agency) *AgencyResponse {
	if a == nil {
		return nil
	}
	return &AgencyResponse{
		ID:              a.ID,
		Name:            a.Name,
		ShortName:       a.ShortName,
		EnglishName:     a.EnglishName,
		Suffix:          a.Suffix,
		Tagline:         a.Tagline,
		LogoLightURL:    a.LogoLightURL,
		LogoDarkURL:     a.LogoDarkURL,
		FaviconURL:      a.FaviconURL,
		FaviconAppleURL: a.FaviconAppleURL,
		PrimaryColor:    a.PrimaryColor,
		Phone:           a.Phone,
		Mobile:          a.Mobile,
		WhatsApp:        a.WhatsApp,
		Email:           a.Email,
		SupportEmail:    a.SupportEmail,
		Address:         a.Address,
		Website:         a.Website,
		Instagram:       a.Instagram,
		Telegram:        a.Telegram,
		LinkedIn:        a.LinkedIn,
		WelcomeMessage:  a.WelcomeMessage,
		CreatedAt:       a.CreatedAt.UTC().Format(time.RFC3339),
		UpdatedAt:       a.UpdatedAt.UTC().Format(time.RFC3339),
	}
}
