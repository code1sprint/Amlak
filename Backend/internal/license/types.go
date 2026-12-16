package license

// Canonical feature flag keys defined by KaraPardaz Control Plane (amlak-crm.ts).
const (
	FeatureTrash                = "trash"
	FeatureDivarScraper         = "divar_scraper"
	FeatureSmartMatching        = "smart_matching"
	FeatureLeadFollowup         = "lead_followup"
	FeatureDealsCommission      = "deals_commission"
	FeatureContracts            = "contracts"
	FeatureActivityLog          = "activity_log"
	FeatureLiveLocation         = "live_location"
	FeatureVIPFiles             = "vip_files"
	FeatureSMSAutomation        = "sms_automation"
	FeatureSMSMarketingBasic    = "sms_marketing_basic"
	FeaturePushNotifications    = "push_notifications"
	FeatureDivarPublish         = "divar_publish"
	FeatureAIChatbot            = "ai_chatbot"
	FeatureSMSMarketingAdvanced = "sms_marketing_advanced"
	FeatureLandingSite          = "landing_site"
	FeatureTVDisplay            = "tv_display"
)

var AllFeatureFlags = []string{
	FeatureTrash,
	FeatureDivarScraper,
	FeatureSmartMatching,
	FeatureLeadFollowup,
	FeatureDealsCommission,
	FeatureContracts,
	FeatureActivityLog,
	FeatureLiveLocation,
	FeatureVIPFiles,
	FeatureSMSAutomation,
	FeatureSMSMarketingBasic,
	FeaturePushNotifications,
	FeatureDivarPublish,
	FeatureAIChatbot,
	FeatureSMSMarketingAdvanced,
	FeatureLandingSite,
	FeatureTVDisplay,
}

const (
	StatusTrialing  = "trialing"
	StatusActive    = "active"
	StatusPastDue   = "past_due"
	StatusReadOnly  = "read_only"
	StatusCanceled  = "canceled"
	StatusSuspended = "suspended"
)

const (
	PlanCore         = "core"
	PlanProfessional = "professional"
	PlanEnterprise   = "enterprise"
)

const (
	LimitMaxUsers        = "maxUsers"
	LimitSMSSegments     = "smsSegments"
	LimitChatbotMessages = "chatbotMessages"
	LimitDivarRegions    = "divarRegions"
)

// Claims represents the verified Ed25519 JWT payload issued by KaraPardaz.
type Claims struct {
	Issuer           string           `json:"iss"`
	Audience         string           `json:"aud"`
	Subject          string           `json:"sub"`
	TenantID         string           `json:"tid"`
	InstanceID       string           `json:"iid"`
	Plan             string           `json:"plan"`
	Features         []string         `json:"features"`
	Limits           map[string]int64 `json:"limits"`
	CreditsRemaining map[string]int64 `json:"creditsRemaining,omitempty"`
	Status           string           `json:"status"`
	PeriodStart      int64            `json:"period_start"`
	PeriodEnd        int64            `json:"period_end"`
	GraceEnd         *int64           `json:"grace_end,omitempty"`
	IssuedAt         int64            `json:"issued_at"`
	ExpiresAt        int64            `json:"exp"`
}

func (c *Claims) HasFeature(flag string) bool {
	if c == nil {
		return false
	}
	for _, f := range c.Features {
		if f == flag {
			return true
		}
	}
	return false
}
