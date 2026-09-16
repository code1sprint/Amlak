package agency

type UpdateAgencyRequest struct {
	Name           *string `json:"name" validate:"omitempty,min=2"`
	ShortName      *string `json:"shortName" validate:"omitempty,min=1"`
	EnglishName    *string `json:"englishName" validate:"omitempty"`
	Suffix         *string `json:"suffix" validate:"omitempty"`
	Tagline        *string `json:"tagline" validate:"omitempty"`
	LogoLightURL   *string `json:"logoLightUrl" validate:"omitempty"`
	LogoDarkURL    *string `json:"logoDarkUrl" validate:"omitempty"`
	PrimaryColor   *string `json:"primaryColor" validate:"omitempty"`
	Phone          *string `json:"phone" validate:"omitempty"`
	Mobile         *string `json:"mobile" validate:"omitempty"`
	WhatsApp       *string `json:"whatsapp" validate:"omitempty"`
	Email          *string `json:"email" validate:"omitempty,email"`
	SupportEmail   *string `json:"supportEmail" validate:"omitempty,email"`
	Address        *string `json:"address" validate:"omitempty"`
	Website        *string `json:"website" validate:"omitempty"`
	Instagram      *string `json:"instagram" validate:"omitempty"`
	Telegram       *string `json:"telegram" validate:"omitempty"`
	LinkedIn       *string `json:"linkedin" validate:"omitempty"`
	WelcomeMessage *string `json:"welcomeMessage" validate:"omitempty"`
}

type AgencyResponse struct {
	ID              string `json:"id"`
	Name            string `json:"name"`
	ShortName       string `json:"shortName"`
	EnglishName     string `json:"englishName"`
	Suffix          string `json:"suffix"`
	Tagline         string `json:"tagline"`
	LogoLightURL    string `json:"logoLightUrl"`
	LogoDarkURL     string `json:"logoDarkUrl"`
	FaviconURL      string `json:"faviconUrl"`
	FaviconAppleURL string `json:"faviconAppleUrl"`
	PrimaryColor    string `json:"primaryColor"`
	Phone           string `json:"phone"`
	Mobile          string `json:"mobile"`
	WhatsApp        string `json:"whatsapp"`
	Email           string `json:"email"`
	SupportEmail    string `json:"supportEmail"`
	Address         string `json:"address"`
	Website         string `json:"website"`
	Instagram       string `json:"instagram"`
	Telegram        string `json:"telegram"`
	LinkedIn        string `json:"linkedin"`
	WelcomeMessage  string `json:"welcomeMessage"`
	CreatedAt       string `json:"createdAt"`
	UpdatedAt       string `json:"updatedAt"`
}
