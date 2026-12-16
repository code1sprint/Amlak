package bootstrap

import (
	"net/http"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/internal/chat"
	"github.com/soheil/amlak/backend/internal/deal"
	"github.com/soheil/amlak/backend/internal/license"
	"github.com/soheil/amlak/backend/internal/livelocation"
	"github.com/soheil/amlak/backend/internal/permission"
	"github.com/soheil/amlak/backend/pkg/middleware"
	"github.com/soheil/amlak/backend/pkg/storage"
)

func (a *App) registerMiddleware() {
	// Trust a single reverse-proxy hop (Nginx). Do not trust arbitrary client XFF chains.
	a.Echo.IPExtractor = echo.ExtractIPFromRealIPHeader()

	a.Echo.Use(middleware.RequestID())
	a.Echo.Use(middleware.Recover(a.Log))
	a.Echo.Use(middleware.ZapLogger(a.Log))
	a.Echo.Use(middleware.SecureHeaders())
	a.Echo.Use(middleware.CORS(a.Config.CORS.Origins...))
}

func (a *App) registerRoutes() {
	a.Echo.GET("/health", func(c echo.Context) error {
		status := map[string]any{
			"status": "ok",
		}
		if !a.Config.App.IsProduction() {
			status["service"] = a.Config.App.Name
			status["env"] = a.Config.App.Env
			status["mongo"] = a.Mongo != nil
			status["redis"] = a.Redis != nil
			status["storage"] = a.Config.Upload.Driver
		}
		return c.JSON(http.StatusOK, status)
	})

	// Media routes: public marketing assets; deals require JWT + object ACL.
	jwtUpload := middleware.JWTAuth(a.JWT, a.AuthService, a.AuthService)
	dealFileACL := deal.FileAccessMiddleware(a.DealService, a.Config.Upload.PublicPath)
	storage.RegisterPublicRoutes(a.Echo, a.Store, jwtUpload, dealFileACL)

	api := a.Echo.Group("/api/v1")

	authGroup := api.Group("/auth")
	a.AuthHandler.RegisterRoutes(authGroup)

	// Public agency brand profile (landing / login — safe identity fields).
	api.GET("/agency", a.AgencyHandler.Get)
	// Public landing CMS payload (marketing site content).
	api.GET("/landing", a.LandingHandler.Get)
	// Public team / consultants for the landing agents section (no emails).
	api.GET("/team", a.UserHandler.ListPublicTeam)

	protected := api.Group("")
	protected.Use(middleware.JWTAuth(a.JWT, a.AuthService, a.AuthService))
	if a.LicenseService != nil {
		protected.Use(license.RequireWritableSubscription(a.LicenseService))
	}

	if a.LicenseHandler != nil {
		licGroup := protected.Group("/license")
		licGroup.GET("/status", a.LicenseHandler.GetStatus)
		licGroup.POST("/refresh", a.LicenseHandler.Refresh)
	}

	authProtected := protected.Group("/auth")
	a.AuthHandler.RegisterProtectedRoutes(authProtected)

	users := protected.Group("/users")
	// Self-service profile / avatar (any authenticated user)
	users.GET("/me", a.UserHandler.GetMe)
	users.PUT("/me", a.UserHandler.UpdateMe)
	users.POST("/me/avatar", a.UserHandler.UploadAvatar)
	users.DELETE("/me/avatar", a.UserHandler.DeleteAvatar)

	users.GET("/active", a.UserHandler.ListActive)
	users.GET("", a.UserHandler.List, middleware.RequirePermission(a.PermissionService, permission.ModuleUsers, permission.ActionView))
	users.GET("/:id", a.UserHandler.GetByID, middleware.RequirePermission(a.PermissionService, permission.ModuleUsers, permission.ActionView))
	users.POST("", a.UserHandler.Create, middleware.RequirePermission(a.PermissionService, permission.ModuleUsers, permission.ActionCreate))
	users.PUT("/:id", a.UserHandler.Update, middleware.RequirePermission(a.PermissionService, permission.ModuleUsers, permission.ActionUpdate))
	users.PATCH("/:id/status", a.UserHandler.UpdateStatus, middleware.RequirePermission(a.PermissionService, permission.ModuleUsers, permission.ActionUpdate))
	users.POST("/:id/avatar", a.UserHandler.UploadAvatarByID, middleware.RequirePermission(a.PermissionService, permission.ModuleUsers, permission.ActionUpdate))
	users.DELETE("/:id/avatar", a.UserHandler.DeleteAvatarByID, middleware.RequirePermission(a.PermissionService, permission.ModuleUsers, permission.ActionUpdate))

	customers := protected.Group("/customers")
	customers.GET("", a.CustomerHandler.List, middleware.RequirePermission(a.PermissionService, permission.ModuleCustomers, permission.ActionView))
	customers.GET("/:id", a.CustomerHandler.GetByID, middleware.RequirePermission(a.PermissionService, permission.ModuleCustomers, permission.ActionView))
	customers.POST("", a.CustomerHandler.Create, middleware.RequirePermission(a.PermissionService, permission.ModuleCustomers, permission.ActionCreate))
	customers.PUT("/:id", a.CustomerHandler.Update, middleware.RequirePermission(a.PermissionService, permission.ModuleCustomers, permission.ActionUpdate))
	customers.PATCH("/:id/status", a.CustomerHandler.UpdateStatus, middleware.RequirePermission(a.PermissionService, permission.ModuleCustomers, permission.ActionUpdate))
	customers.DELETE("/:id", a.CustomerHandler.Delete, middleware.RequirePermission(a.PermissionService, permission.ModuleCustomers, permission.ActionUpdate))

	leads := protected.Group("/leads", license.RequireFeature(a.LicenseService, license.FeatureLeadFollowup))
	leads.GET("", a.LeadHandler.List, middleware.RequirePermission(a.PermissionService, permission.ModuleLeads, permission.ActionView))
	leads.POST("/:id/match", a.MatchHandler.Suggest,
		license.RequireFeature(a.LicenseService, license.FeatureSmartMatching),
		middleware.RequirePermission(a.PermissionService, permission.ModuleLeads, permission.ActionView),
		middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionView),
	)
	leads.GET("/:id", a.LeadHandler.GetByID, middleware.RequirePermission(a.PermissionService, permission.ModuleLeads, permission.ActionView))
	leads.POST("", a.LeadHandler.Create, middleware.RequirePermission(a.PermissionService, permission.ModuleLeads, permission.ActionCreate))
	leads.PUT("/:id", a.LeadHandler.Update, middleware.RequirePermission(a.PermissionService, permission.ModuleLeads, permission.ActionUpdate))

	activities := protected.Group("/activities", license.RequireFeature(a.LicenseService, license.FeatureLeadFollowup))
	activities.POST("/ai-analyze", a.ActivityHandler.AnalyzeNote, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionUpdate))
	activities.GET("/ai-prioritize", a.ActivityHandler.PrioritizeWorkbench, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionView))
	activities.GET("/:id/pre-call-briefing", a.ActivityHandler.GetPreCallBriefing, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionView))
	activities.POST("/sa-availability", a.ActivityHandler.CheckSAAvailability, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionCreate))
	activities.GET("", a.ActivityHandler.List, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionView))
	activities.GET("/:id", a.ActivityHandler.GetByID, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionView))
	activities.POST("", a.ActivityHandler.Create, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionCreate))
	activities.PUT("/:id", a.ActivityHandler.Update, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionUpdate))
	activities.DELETE("/:id", a.ActivityHandler.Delete, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionDelete))

	deals := protected.Group("/deals", license.RequireFeature(a.LicenseService, license.FeatureDealsCommission))
	deals.GET("/stats/summary", a.DealHandler.Stats, middleware.RequirePermission(a.PermissionService, permission.ModuleDeals, permission.ActionView))
	deals.GET("", a.DealHandler.List, middleware.RequirePermission(a.PermissionService, permission.ModuleDeals, permission.ActionView))
	deals.POST("", a.DealHandler.Create, middleware.RequirePermission(a.PermissionService, permission.ModuleDeals, permission.ActionCreate))
	deals.GET("/:id", a.DealHandler.GetByID, middleware.RequirePermission(a.PermissionService, permission.ModuleDeals, permission.ActionView))
	deals.PUT("/:id", a.DealHandler.Update, middleware.RequirePermission(a.PermissionService, permission.ModuleDeals, permission.ActionUpdate))
	deals.POST("/:id/transition", a.DealHandler.Transition, middleware.RequirePermission(a.PermissionService, permission.ModuleDeals, permission.ActionUpdate))
	deals.POST("/:id/documents", a.DealHandler.UploadDocument, middleware.RequirePermission(a.PermissionService, permission.ModuleDeals, permission.ActionUpdate))
	deals.DELETE("/:id/documents/:docId", a.DealHandler.DeleteDocument, middleware.RequirePermission(a.PermissionService, permission.ModuleDeals, permission.ActionUpdate))
	deals.DELETE("/:id", a.DealHandler.Delete, middleware.RequirePermission(a.PermissionService, permission.ModuleDeals, permission.ActionDelete))

	reports := protected.Group("/reports")
	reports.GET("/kpi", a.KPIHandler.Get, middleware.RequirePermission(a.PermissionService, permission.ModuleReports, permission.ActionView))
	reports.GET("/activity-logs/meta", a.ActivityLogHandler.Meta, license.RequireFeature(a.LicenseService, license.FeatureActivityLog), middleware.RequirePermission(a.PermissionService, permission.ModuleReports, permission.ActionView))
	reports.GET("/activity-logs/export", a.ActivityLogHandler.Export, license.RequireFeature(a.LicenseService, license.FeatureActivityLog), middleware.RequirePermission(a.PermissionService, permission.ModuleReports, permission.ActionExport))
	reports.GET("/activity-logs", a.ActivityLogHandler.List, license.RequireFeature(a.LicenseService, license.FeatureActivityLog), middleware.RequirePermission(a.PermissionService, permission.ModuleReports, permission.ActionView))
	reports.GET("/activity-logs/:id", a.ActivityLogHandler.GetByID, license.RequireFeature(a.LicenseService, license.FeatureActivityLog), middleware.RequirePermission(a.PermissionService, permission.ModuleReports, permission.ActionView))

	properties := protected.Group("/properties")
	properties.GET("", a.PropertyHandler.List, middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionView))
	properties.GET("/export", a.PropertyHandler.Export, middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionExport))
	properties.GET("/images.zip", a.PropertyHandler.DownloadImagesBulk, middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionDownload))
	properties.POST("/images", a.PropertyHandler.UploadImages, middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionCreate))
	properties.GET("/check-code", a.PropertyHandler.CheckCode, middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionView))
	properties.POST("/embeddings/backfill", a.PropertyHandler.BackfillEmbeddings, middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionUpdate))
	properties.GET("/:id/images.zip", a.PropertyHandler.DownloadImages, middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionDownload))
	properties.GET("/:id", a.PropertyHandler.GetByID, middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionView))
	properties.POST("", a.PropertyHandler.Create, middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionCreate))
	properties.PUT("/:id", a.PropertyHandler.Update, middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionUpdate))
	properties.PATCH("/:id/publish-to-site", a.PropertyHandler.TogglePublishToSite, middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionUpdate))
	properties.DELETE("/:id", a.PropertyHandler.Delete, middleware.RequirePermission(a.PermissionService, permission.ModuleProperties, permission.ActionDelete))

	trashGroup := protected.Group("/trash", license.RequireFeature(a.LicenseService, license.FeatureTrash))
	trashGroup.GET("", a.TrashHandler.ListTrash)
	trashGroup.POST("/:entityType/:id/restore", a.TrashHandler.Restore)
	trashGroup.DELETE("/:entityType/:id", a.TrashHandler.Purge)

	adminDeletion := protected.Group("/admin/deletion-log", license.RequireFeature(a.LicenseService, license.FeatureTrash))
	adminDeletion.GET("", a.TrashHandler.ListDeletionLog)
	adminDeletion.POST("/:entityType/:id/recover", a.TrashHandler.AdminRecover)
	adminDeletion.DELETE("/:entityType/:id", a.TrashHandler.AdminHardDelete)

	if a.AIUsageHandler != nil {
		adminAIUsage := protected.Group("/admin/ai-usage", license.RequireFeature(a.LicenseService, license.FeatureAIChatbot))
		adminAIUsage.GET("/credit", a.AIUsageHandler.GetCredit)
		adminAIUsage.GET("/summary", a.AIUsageHandler.GetSummary)
		adminAIUsage.GET("/transactions", a.AIUsageHandler.GetTransactions)
		adminAIUsage.GET("/settings", a.AIUsageHandler.GetSettings)
		adminAIUsage.PUT("/settings", a.AIUsageHandler.UpdateSettings)
	}

	locations := protected.Group("/locations")
	locations.GET("", a.LocationHandler.All)
	locations.GET("/provinces", a.LocationHandler.ListProvinces)
	locations.GET("/provinces/:province/cities", a.LocationHandler.ListCities)
	locations.GET("/cities", a.LocationHandler.ListCities)
	locations.GET("/geocode", a.LocationHandler.Geocode)
	locations.GET("/search", a.LocationHandler.SearchPlaces)
	locations.GET("/neighborhoods", a.NeighborhoodHandler.List)
	locations.POST("/neighborhoods", a.NeighborhoodHandler.Create)

	// Mutations are SUPER_ADMIN-only inside the permission service.
	perms := protected.Group("/permissions")
	perms.GET("/me", a.PermissionHandler.Me)
	perms.GET("", a.PermissionHandler.List, middleware.RequirePermission(a.PermissionService, permission.ModuleUsers, permission.ActionView))
	perms.GET("/roles/:role", a.PermissionHandler.ListByRole, middleware.RequirePermission(a.PermissionService, permission.ModuleUsers, permission.ActionView))
	perms.PATCH("", a.PermissionHandler.Toggle)
	perms.POST("/roles/:role/reset", a.PermissionHandler.ResetRole)

	agency := protected.Group("/agency")
	agency.PUT("", a.AgencyHandler.Update, middleware.RequirePermission(a.PermissionService, permission.ModuleSettings, permission.ActionUpdate))
	agency.POST("/logo", a.AgencyHandler.UploadLogo, middleware.RequirePermission(a.PermissionService, permission.ModuleSettings, permission.ActionUpdate))
	// Favicon upload is SUPER_ADMIN-only (enforced inside agency service).
	agency.POST("/favicon", a.AgencyHandler.UploadFavicon)

	landingGroup := protected.Group("/landing", license.RequireFeature(a.LicenseService, license.FeatureLandingSite))
	landingGroup.PUT("", a.LandingHandler.Update, middleware.RequirePermission(a.PermissionService, permission.ModuleSettings, permission.ActionUpdate))
	landingGroup.POST("/media", a.LandingHandler.UploadMedia, middleware.RequirePermission(a.PermissionService, permission.ModuleSettings, permission.ActionUpdate))

	// Org security policy: any authenticated user may read (password hints / idle timeout);
	// updates require SETTINGS.UPDATE.
	securityGroup := protected.Group("/security-policy")
	securityGroup.GET("", a.SecurityHandler.Get)
	securityGroup.PUT("", a.SecurityHandler.Update, middleware.RequirePermission(a.PermissionService, permission.ModuleSettings, permission.ActionUpdate))

	// SMS panel (sms.ir): settings/credit are SUPER_ADMIN-only inside the service.
	smsGroup := protected.Group("/sms", license.RequireFeature(a.LicenseService, license.FeatureSMSAutomation))
	smsGroup.GET("/settings", a.SMSHandler.GetSettings)
	smsGroup.PUT("/settings", a.SMSHandler.UpdateSettings)
	smsGroup.GET("/credit", a.SMSHandler.GetCredit)
	smsGroup.GET("/stats", a.SMSHandler.Stats, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionView))
	smsGroup.GET("/logs", a.SMSHandler.ListLogs, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionView))
	smsGroup.POST("/logs/:id/retry", a.SMSHandler.RetryLog, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionCreate))
	smsGroup.POST("/appointments/preview", a.SMSHandler.PreviewAppointment, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionCreate))
	smsGroup.POST("/appointments", a.SMSHandler.ScheduleAppointment, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionCreate))
	smsGroup.POST("/appointments/:activityId/cancel", a.SMSHandler.CancelByActivity, middleware.RequirePermission(a.PermissionService, permission.ModuleActivities, permission.ActionUpdate))

	// Staff inbox — scoped to the authenticated user (no extra permission module).
	if a.NotificationHandler != nil {
		notes := protected.Group("/notifications")
		notes.GET("", a.NotificationHandler.List)
		notes.GET("/unread-count", a.NotificationHandler.UnreadCount)
		notes.GET("/preferences", a.NotificationHandler.GetPreferences)
		notes.PUT("/preferences", a.NotificationHandler.UpdatePreferences)
		notes.GET("/vapid-public-key", a.NotificationHandler.VAPIDPublic)
		notes.POST("/push-subscribe", a.NotificationHandler.SubscribePush, license.RequireFeature(a.LicenseService, license.FeaturePushNotifications))
		notes.DELETE("/push-subscribe", a.NotificationHandler.UnsubscribePush)
		notes.GET("/manual-quota", a.NotificationHandler.ManualQuota)
		notes.POST("/manual", a.NotificationHandler.SendManual)
		notes.POST("/read-all", a.NotificationHandler.MarkAllRead)
		notes.POST("/:id/read", a.NotificationHandler.MarkRead)
	}

	// Staff CRM assistant — JWT scoped; tools enforce ownership via CRM services.
	if a.AssistantHandler != nil {
		asst := protected.Group("/assistant", license.RequireFeature(a.LicenseService, license.FeatureAIChatbot))
		asst.POST("/threads", a.AssistantHandler.CreateThread)
		asst.GET("/threads", a.AssistantHandler.ListThreads)
		asst.GET("/threads/:id/messages", a.AssistantHandler.ListMessages)
		asst.POST("/threads/:id/messages", a.AssistantHandler.SendMessage)
	}

	// Staff live location: self enable/status for all roles; manager dashboard APIs are SUPER_ADMIN-gated in service.
	if a.LiveLocationHandler != nil {
		liveLoc := protected.Group("/live-location", license.RequireFeature(a.LicenseService, license.FeatureLiveLocation))
		a.LiveLocationHandler.RegisterRoutes(liveLoc)

		// WS must not use JWT middleware (browser cannot send Authorization header on upgrade).
		liveLocWS := api.Group("/live-location", license.RequireFeature(a.LicenseService, license.FeatureLiveLocation))
		liveLocWS.Use(livelocation.AttachWSAuth(&livelocation.WSAuth{
			JWT:            a.JWT,
			Sessions:       a.AuthService,
			Principals:     a.AuthService,
			Log:            a.Log,
			AllowedOrigins: a.Config.CORS.Origins,
		}))
		a.LiveLocationHandler.RegisterWS(liveLocWS)
	}

	// Staff internal chat & topic channels
	if a.ChatHandler != nil {
		chatGrp := protected.Group("/chat", middleware.RequirePermission(a.PermissionService, permission.ModuleChat, permission.ActionView))
		a.ChatHandler.RegisterRoutes(chatGrp)

		// WS must not use JWT middleware (browser sends token as query param on upgrade)
		chatWS := api.Group("/chat")
		chatWS.Use(chat.AttachWSAuth(&chat.WSAuth{
			JWT:            a.JWT,
			Sessions:       a.AuthService,
			Principals:     a.AuthService,
			Permissions:    a.PermissionService,
			Log:            a.Log,
			AllowedOrigins: a.Config.CORS.Origins,
		}))
		chatWS.GET("/ws", a.ChatHandler.ServeWS)
	}

	// Marketing module (SMS Campaigns, Templates, Reports)
	marketingGroup := protected.Group("/marketing", license.RequireFeature(a.LicenseService, license.FeatureSMSMarketingBasic))
	marketingGroup.GET("/stats", a.MarketingHandler.GetStats, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionView))
	marketingGroup.GET("/credit", a.MarketingHandler.GetCredit, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionView))
	marketingGroup.GET("/lines", a.MarketingHandler.GetLines, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionView))
	marketingGroup.GET("/settings", a.MarketingHandler.GetSettings)
	marketingGroup.PUT("/settings", a.MarketingHandler.UpdateSettings)

	marketingGroup.GET("/approved-templates", a.MarketingHandler.ListApprovedTemplates, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionView))
	marketingGroup.GET("/templates", a.MarketingHandler.ListTemplates, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionView))
	marketingGroup.POST("/templates", a.MarketingHandler.CreateTemplate, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionCreate))
	marketingGroup.GET("/templates/:id", a.MarketingHandler.GetTemplate, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionView))
	marketingGroup.PUT("/templates/:id", a.MarketingHandler.UpdateTemplate, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionUpdate))
	marketingGroup.DELETE("/templates/:id", a.MarketingHandler.DeleteTemplate, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionDelete))

	marketingGroup.POST("/campaigns/send-bulk", a.MarketingHandler.SendBulk, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionCreate))
	marketingGroup.POST("/campaigns/send-like-to-like", a.MarketingHandler.SendLikeToLike, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionCreate))
	marketingGroup.GET("/campaigns", a.MarketingHandler.ListCampaigns, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionView))
	marketingGroup.GET("/campaigns/:id", a.MarketingHandler.GetCampaign, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionView))
	marketingGroup.GET("/campaigns/:id/recipients", a.MarketingHandler.ListRecipients, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionView))
	marketingGroup.POST("/campaigns/:id/retry", a.MarketingHandler.RetryCampaign, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionUpdate))
	marketingGroup.POST("/campaigns/:id/sync-delivery", a.MarketingHandler.SyncDelivery, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionUpdate))
	marketingGroup.DELETE("/campaigns/:id/cancel-scheduled", a.MarketingHandler.CancelScheduled, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionDelete))
	marketingGroup.GET("/campaigns/:id/export", a.MarketingHandler.ExportRecipients, middleware.RequirePermission(a.PermissionService, permission.ModuleMarketing, permission.ActionExport))
}
