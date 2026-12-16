package bootstrap

import (
	"context"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/internal/activity"
	"github.com/soheil/amlak/backend/internal/activitylog"
	"github.com/soheil/amlak/backend/internal/agency"
	"github.com/soheil/amlak/backend/internal/aiusage"
	"github.com/soheil/amlak/backend/internal/assistant"
	"github.com/soheil/amlak/backend/internal/auth"
	"github.com/soheil/amlak/backend/internal/chat"
	"github.com/soheil/amlak/backend/internal/customer"
	"github.com/soheil/amlak/backend/internal/deal"
	"github.com/soheil/amlak/backend/internal/indexnow"
	"github.com/soheil/amlak/backend/internal/kpi"
	"github.com/soheil/amlak/backend/internal/landing"
	"github.com/soheil/amlak/backend/internal/lead"
	"github.com/soheil/amlak/backend/internal/license"
	"github.com/soheil/amlak/backend/internal/livelocation"
	"github.com/soheil/amlak/backend/internal/location"
	"github.com/soheil/amlak/backend/internal/marketing"
	"github.com/soheil/amlak/backend/internal/match"
	"github.com/soheil/amlak/backend/internal/neighborhood"
	"github.com/soheil/amlak/backend/internal/notification"
	"github.com/soheil/amlak/backend/internal/permission"
	"github.com/soheil/amlak/backend/internal/property"
	"github.com/soheil/amlak/backend/internal/security"
	"github.com/soheil/amlak/backend/internal/seed"
	"github.com/soheil/amlak/backend/internal/sms"
	"github.com/soheil/amlak/backend/internal/trash"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/config"
	"github.com/soheil/amlak/backend/pkg/database"
	"github.com/soheil/amlak/backend/pkg/jwt"
	"github.com/soheil/amlak/backend/pkg/logger"
	"github.com/soheil/amlak/backend/pkg/storage"
	"github.com/soheil/amlak/backend/pkg/validator"
	"go.uber.org/zap"
)

type App struct {
	Config *config.Config
	Log    *zap.Logger
	Echo   *echo.Echo
	Mongo  *database.Mongo
	Redis  *database.Redis
	JWT    *jwt.Manager
	Store  storage.Store

	AuthHandler         *auth.Handler
	AuthService         auth.Service
	UserHandler         *user.Handler
	CustomerHandler     *customer.Handler
	LeadHandler         *lead.Handler
	MatchHandler        *match.Handler
	ActivityHandler     *activity.Handler
	ActivityService     activity.Service
	DealHandler         *deal.Handler
	DealService         deal.Service
	PropertyHandler     *property.Handler
	LocationHandler     *location.Handler
	NeighborhoodHandler *neighborhood.Handler
	NeighborhoodService neighborhood.Service
	PermissionHandler   *permission.Handler
	PermissionService   permission.Service
	AgencyHandler       *agency.Handler
	AgencyService       agency.Service
	LandingHandler      *landing.Handler
	LandingService      landing.Service
	SecurityHandler     *security.Handler
	SecurityService     security.Service
	TrashHandler        *trash.Handler
	TrashService        trash.Service
	SMSHandler          *sms.Handler
	SMSService          sms.Service
	KPIHandler          *kpi.Handler
	KPIService          kpi.Service
	NotificationHandler *notification.Handler
	NotificationService notification.Service
	AssistantHandler    *assistant.Handler
	ActivityLogHandler  *activitylog.Handler
	ActivityLogService  activitylog.Service
	AIUsageHandler      *aiusage.Handler
	AIUsageService      aiusage.Service
	LiveLocationHandler *livelocation.Handler
	LiveLocationService livelocation.Service
	ChatHandler         *chat.Handler
	ChatService         chat.Service
	ChatHub             *chat.Hub
	MarketingHandler    *marketing.Handler
	MarketingService    marketing.Service
	LicenseHandler      *license.Handler
	LicenseService      license.Service

	purgeCancel               context.CancelFunc
	smsWorkerCancel           context.CancelFunc
	marketingSchedulerCancel  context.CancelFunc
	notifyCueCancel           context.CancelFunc
	notifySLACancel           context.CancelFunc
	notifyDigestCancel        context.CancelFunc
	notifyKPIBriefCancel      context.CancelFunc
	liveLocationCleanupCancel context.CancelFunc
	licenseCancel             context.CancelFunc

	kpiBriefPoll time.Duration
}

func NewApp(ctx context.Context) (*App, error) {
	cfg, err := config.Load(".env")
	if err != nil {
		return nil, fmt.Errorf("load config: %w", err)
	}

	log, err := logger.New(cfg.Log)
	if err != nil {
		return nil, fmt.Errorf("init logger: %w", err)
	}

	mongoDB, err := database.NewMongo(ctx, cfg.Mongo)
	if err != nil {
		log.Warn("mongo unavailable — continuing with stubs", zap.Error(err))
		mongoDB = nil
	}

	redisDB, err := database.NewRedis(ctx, cfg.Redis)
	if err != nil {
		log.Warn("redis unavailable — continuing with stubs", zap.Error(err))
		redisDB = nil
	}

	jwtManager := jwt.NewManager(cfg.JWT)

	fileStore, err := storage.New(cfg.Upload)
	if err != nil {
		return nil, fmt.Errorf("init upload storage: %w", err)
	}

	userRepo := user.NewRepository(mongoDB)
	userService := user.NewService(userRepo, fileStore)
	userHandler := user.NewHandler(userService)

	customerRepo := customer.NewRepository(mongoDB)
	customerService := customer.NewService(customerRepo)
	customerHandler := customer.NewHandler(customerService)

	permRepo := permission.NewRepository(mongoDB)
	permService := permission.NewService(permRepo)
	permHandler := permission.NewHandler(permService)

	leadRepo := lead.NewRepository(mongoDB)
	leadService := lead.NewService(leadRepo, customerService, permService)
	leadHandler := lead.NewHandler(leadService)

	activityRepo := activity.NewRepository(mongoDB)

	propertyRepo := property.NewRepository(mongoDB)
	propertyService := property.NewService(propertyRepo, customerService, fileStore)
	customerService.SetOwnerLookup(propertyService)
	propertyHandler := property.NewHandler(propertyService)

	matchService := match.NewService(leadRepo, propertyRepo, permService)
	var aiClient *match.Client
	if aiURL := strings.TrimSpace(cfg.AI.ServiceURL); aiURL != "" {
		aiTimeout := cfg.AI.MatchAITimeout
		if cfg.AI.KPIBriefTimeout > aiTimeout {
			aiTimeout = cfg.AI.KPIBriefTimeout
		}
		aiClient = match.NewHTTPAIClient(match.AIConfig{
			BaseURL: aiURL,
			Enabled: cfg.AI.MatchAIEnabled,
			Timeout: aiTimeout,
		})
		match.ConfigureAI(matchService, aiClient, cfg.AI.MatchAIEnabled)
		propertyService.SetEmbedder(aiClient)
	}
	matchHandler := match.NewHandler(matchService)

	dealRepo := deal.NewRepository(mongoDB)
	dealService := deal.NewService(dealRepo, customerService, propertyService, leadService, fileStore, permService)
	dealHandler := deal.NewHandler(dealService)

	activityService := activity.NewService(activityRepo, leadService, dealService)
	activityService.SetCustomerLookup(customerService)
	activityService.SetMatchLookup(matchService)
	activityService.SetPropertyLookup(propertyService)
	var activityAIClient *activity.HTTPAIClient
	if aiURL := strings.TrimSpace(cfg.AI.ServiceURL); aiURL != "" {
		activityAIClient = activity.NewHTTPAIClient(aiURL, 5*time.Second)
		activityService.SetAIClient(activityAIClient)
	}
	activityHandler := activity.NewHandler(activityService)

	kpiRepo := kpi.NewRepository(mongoDB)
	kpiService := kpi.NewService(kpiRepo, permService)
	kpiHandler := kpi.NewHandler(kpiService)

	activityLogRepo := activitylog.NewRepository(mongoDB)
	activityLogService := activitylog.NewService(activityLogRepo, activityActorAdapter{users: userService}, log)
	activityLogHandler := activitylog.NewHandler(activityLogService)

	propertyService.SetUserLookup(userService)
	dealService.SetUserLookup(userService)
	customerService.SetUserLookup(userService)

	trashService := trash.NewService(propertyService, dealService, customerService, userService, fileStore)
	trashHandler := trash.NewHandler(trashService)

	smsRepo := sms.NewRepository(mongoDB)
	smsClient := sms.NewClient(sms.ProviderConfig{
		BaseURL: cfg.SMS.BaseURL,
	})
	smsService := sms.NewService(smsRepo, smsClient, cfg.SMS.APIKey, cfg.SMS.BaseURL, cfg.SMS.TemplateID, cfg.SMS.StaffTemplateID, cfg.SMS.AllowedIP, cfg.SMS.Enabled, userService)
	smsService.SetCustomerLookup(customerService)
	smsService.SetActivityLookup(smsActivityAdapter{repo: activityRepo})
	smsHandler := sms.NewHandler(smsService)

	notifyRepo := notification.NewRepository(mongoDB)
	notifyService := notification.NewService(notifyRepo, log)
	notifyService.SetVAPID(cfg.VAPID.PublicKey, cfg.VAPID.PrivateKey, cfg.VAPID.Subject)
	notifyService.SetActivityCues(activityCueAdapter{svc: activityService})
	notifyService.SetLeadSLA(leadSLAAdapter{svc: leadService})
	notifyService.SetManagers(managerAdapter{svc: userService})
	notifyService.SetDigestSource(digestAdapter{
		leads: leadService,
		deals: dealService,
		sms:   smsService,
	})
	if cfg.AI.KPIBriefEnabled {
		notifyService.SetKPIBriefSource(kpiBriefAdapter{svc: kpiService})
		notifyService.SetKPIBriefSchedule(cfg.AI.KPIBriefAfterHour, cfg.AI.KPIBriefAfterMinute)
		if aiClient != nil {
			notifyService.SetKPIBriefAI(aiClient)
		}
	}
	notifyService.SetStaff(staffAdapter{svc: userService})
	notifyHandler := notification.NewHandler(notifyService)
	leadService.SetNotifier(notifyService)
	dealService.SetNotifier(notifyService)
	activityService.SetNotifier(notifyService)
	smsService.SetNotifier(notifyService)

	var assistantHandler *assistant.Handler
	var assistantService assistant.Service
	var asstAI *assistant.HTTPClient
	if cfg.AI.AssistantEnabled && strings.TrimSpace(cfg.AI.ServiceURL) != "" && mongoDB != nil {
		asstTimeout := cfg.AI.AssistantTimeout
		if asstTimeout <= 0 {
			asstTimeout = assistant.DefaultAITimeout
		}
		asstAI = assistant.NewHTTPAIClient(cfg.AI.ServiceURL, asstTimeout)
		asstRepo := assistant.NewRepository(mongoDB)
		asstCatalog := &assistant.CRMCatalog{
			Leads:      leadService,
			Properties: propertyService,
			Deals:      dealService,
			Activities: activityService,
			Customers:  customerService,
			KPI:        kpiService,
			Users:      userService,
		}
		assistantService = assistant.NewService(asstRepo, asstAI, asstCatalog)
		assistantHandler = assistant.NewHandler(assistantService)
	}

	locationHandler, err := location.NewHandler()
	if err != nil {
		return nil, fmt.Errorf("init location data: %w", err)
	}

	neighborhoodRepo := neighborhood.NewRepository(mongoDB)
	neighborhoodService := neighborhood.NewService(neighborhoodRepo)
	if err := neighborhoodService.EnsureIndexes(ctx); err != nil {
		log.Warn("neighborhood index init failed", zap.Error(err))
	}
	neighborhoodHandler := neighborhood.NewHandler(neighborhoodService)

	liveLocRepo := livelocation.NewRepository(mongoDB)
	liveLocPresence := livelocation.NewPresenceStore(redisDB)
	liveLocService := livelocation.NewService(liveLocRepo, liveLocPresence, userService, livelocation.ConfigSnapshot{
		UpdateIntervalSec:  cfg.Location.UpdateIntervalSec,
		StaleAfter:         cfg.Location.StaleAfter,
		OfflineAfter:       cfg.Location.OfflineAfter,
		RedisTTL:           cfg.Location.RedisTTL,
		SampleMinInterval:  cfg.Location.SampleMinInterval,
		SampleMinDistanceM: cfg.Location.SampleMinDistanceM,
		RetentionMonths:    cfg.Location.RetentionMonths,
		HistoryMaxPoints:   cfg.Location.HistoryMaxPoints,
		WSPath:             "/api/v1/live-location/ws",
	})
	liveLocHandler := livelocation.NewHandler(liveLocService)

	chatRepo := chat.NewRepository(mongoDB)
	chatHub := chat.NewHub(redisDB, log)
	go chatHub.Run()
	chatService := chat.NewService(chatRepo, userService, notifyService, chatHub, log)
	chatHandler := chat.NewHandler(chatService, userService, chatHub, fileStore, log)

	agencyRepo := agency.NewRepository(mongoDB)
	agencyService := agency.NewService(agencyRepo, fileStore)
	agencyHandler := agency.NewHandler(agencyService)
	activityService.SetAgencyLookup(agencyService)
	activityService.SetUserLookup(userService)

	landingRepo := landing.NewRepository(mongoDB)
	landingService := landing.NewService(landingRepo, fileStore, propertyRepo, userRepo)
	landingHandler := landing.NewHandler(landingService)
	propertyService.SetLandingSynchronizer(landingService)
	landingService.SetPublicSiteOrigin(cfg.IndexNow.Origin)
	if cfg.IndexNow.Key != "" {
		landingService.SetSearchNotifier(&indexnow.Client{
			Key:    cfg.IndexNow.Key,
			Origin: cfg.IndexNow.Origin,
			Log:    log,
		})
		log.Info("indexnow enabled",
			zap.String("origin", cfg.IndexNow.Origin),
			zap.String("keyLocation", strings.TrimRight(cfg.IndexNow.Origin, "/")+"/"+cfg.IndexNow.Key+".txt"),
		)
	}

	securityRepo := security.NewRepository(mongoDB)
	securityService := security.NewService(securityRepo, cfg.JWT.AccessTTL, cfg.JWT.RefreshTTL)
	securityHandler := security.NewHandler(securityService)
	userService.SetPolicy(securityService)

	authRepo := auth.NewRepository(mongoDB)
	authService := auth.NewService(userService, authRepo, jwtManager, securityService, security.NewLogNotifier(log))
	authHandler := auth.NewHandler(authService, auth.CookieSettings{
		// Default Secure=true; set COOKIE_SECURE=false only for plain-HTTP local API.
		Secure: !strings.EqualFold(os.Getenv("COOKIE_SECURE"), "false"),
		MaxAge: cfg.JWT.RefreshTTL,
		Path:   "/api/v1/auth",
	})

	customerService.SetActivityRecorder(activityLogService)
	leadService.SetActivityRecorder(activityLogService)
	dealService.SetActivityRecorder(activityLogService)
	propertyService.SetActivityRecorder(activityLogService)
	activityService.SetActivityRecorder(activityLogService)
	agencyService.SetActivityRecorder(activityLogService)
	landingService.SetActivityRecorder(activityLogService)
	securityService.SetActivityRecorder(activityLogService)
	smsService.SetActivityRecorder(activityLogService)
	authService.SetActivityRecorder(activityLogService)

	var aiUsageClient *aiusage.Client
	if aiURL := strings.TrimSpace(cfg.AI.ServiceURL); aiURL != "" {
		aiUsageClient = aiusage.NewClient(aiURL, 20*time.Second)
	}
	var aiSettingsRepo aiusage.SettingsRepository
	if mongoDB != nil {
		aiSettingsRepo = aiusage.NewMongoSettingsRepository(mongoDB.Database)
	}
	aiUsageService := aiusage.NewServiceWithSettings(aiUsageClient, aiSettingsRepo, cfg.AI.AvalaiAPIKey)
	if aiUsageClient != nil {
		aiUsageClient.SetAPIKeyResolver(aiUsageService.ResolveAPIKey)
	}
	if aiClient != nil {
		aiClient.SetAPIKeyResolver(aiUsageService.ResolveAPIKey)
	}
	if activityAIClient != nil {
		activityAIClient.SetAPIKeyResolver(aiUsageService.ResolveAPIKey)
	}
	if asstAI != nil {
		asstAI.SetAPIKeyResolver(aiUsageService.ResolveAPIKey)
	}
	aiUsageHandler := aiusage.NewHandler(aiUsageService)

	marketingRepo := marketing.NewRepository(mongoDB)
	marketingClient := marketing.NewSMSClient(cfg.Marketing.BaseURL)
	marketingService := marketing.NewService(marketingRepo, marketingClient, cfg.Marketing, userService)
	if smsRepo != nil {
		marketingService.SetGlobalSMSProvider(func(ctx context.Context) (string, string, error) {
			st, err := smsRepo.GetSettings(ctx)
			if err != nil || st == nil {
				return "", "", err
			}
			var line string
			if st.LineNumber > 0 {
				line = strconv.FormatInt(st.LineNumber, 10)
			}
			return st.APIKey, line, nil
		})
	}
	marketingService.SetExcludedTemplateIDsProvider(func(ctx context.Context) ([]int, error) {
		var tplID, staffID int
		if smsRepo != nil {
			if st, err := smsRepo.GetSettings(ctx); err == nil && st != nil {
				tplID = st.TemplateID
				staffID = st.StaffTemplateID
			}
		}
		if tplID <= 0 {
			tplID = cfg.SMS.TemplateID
		}
		if tplID <= 0 {
			tplID = sms.DefaultTemplateID
		}
		if staffID <= 0 {
			staffID = cfg.SMS.StaffTemplateID
		}
		if staffID <= 0 {
			staffID = sms.DefaultStaffTemplateID
		}
		ids := make([]int, 0, 2)
		if tplID > 0 {
			ids = append(ids, tplID)
		}
		if staffID > 0 {
			ids = append(ids, staffID)
		}
		return ids, nil
	})
	marketingHandler := marketing.NewHandler(marketingService)

	if mongoDB != nil {
		if err := userService.EnsureIndexes(ctx); err != nil {
			log.Warn("user indexes", zap.Error(err))
		}
		if err := customerService.EnsureIndexes(ctx); err != nil {
			log.Warn("customer indexes", zap.Error(err))
		}
		if err := leadService.EnsureIndexes(ctx); err != nil {
			log.Warn("lead indexes", zap.Error(err))
		}
		if err := activityService.EnsureIndexes(ctx); err != nil {
			log.Warn("activity indexes", zap.Error(err))
		}
		if err := propertyService.EnsureIndexes(ctx); err != nil {
			log.Warn("property indexes", zap.Error(err))
		}
		if err := dealService.EnsureIndexes(ctx); err != nil {
			log.Warn("deal indexes", zap.Error(err))
		}
		if err := kpiService.EnsureIndexes(ctx); err != nil {
			log.Warn("kpi indexes", zap.Error(err))
		}
		if err := kpiService.Backfill(ctx); err != nil {
			log.Warn("kpi backfill", zap.Error(err))
		}
		if err := permService.EnsureIndexes(ctx); err != nil {
			log.Warn("permission indexes", zap.Error(err))
		}
		if err := agencyService.EnsureIndexes(ctx); err != nil {
			log.Warn("agency indexes", zap.Error(err))
		}
		if err := landingService.EnsureIndexes(ctx); err != nil {
			log.Warn("landing indexes", zap.Error(err))
		}
		if err := securityService.EnsureIndexes(ctx); err != nil {
			log.Warn("security policy indexes", zap.Error(err))
		}
		if err := smsService.EnsureIndexes(ctx); err != nil {
			log.Warn("sms indexes", zap.Error(err))
		}
		if err := notifyService.EnsureIndexes(ctx); err != nil {
			log.Warn("notification indexes", zap.Error(err))
		}
		if assistantService != nil {
			if err := assistantService.EnsureIndexes(ctx); err != nil {
				log.Warn("assistant indexes", zap.Error(err))
			}
		}
		if err := activityLogService.EnsureIndexes(ctx); err != nil {
			log.Warn("activity log indexes", zap.Error(err))
		}
		if err := liveLocService.EnsureIndexes(ctx); err != nil {
			log.Warn("live-location indexes", zap.Error(err))
		}
		if err := chatService.EnsureIndexes(ctx); err != nil {
			log.Warn("chat indexes", zap.Error(err))
		}
		if err := authRepo.EnsureIndexes(ctx); err != nil {
			log.Warn("session indexes", zap.Error(err))
		}
		if err := agencyService.EnsureDefault(ctx); err != nil {
			log.Warn("agency default seed", zap.Error(err))
		}
		if err := landingService.EnsureDefault(ctx); err != nil {
			log.Warn("landing default seed", zap.Error(err))
		}
		if err := securityService.EnsureDefault(ctx); err != nil {
			log.Warn("security policy default seed", zap.Error(err))
		}
		if err := smsService.EnsureDefault(ctx); err != nil {
			log.Warn("sms settings default seed", zap.Error(err))
		}
		if err := marketingService.EnsureIndexes(ctx); err != nil {
			log.Warn("marketing indexes", zap.Error(err))
		}
		if err := marketingService.SeedDefaultTemplates(ctx); err != nil {
			log.Warn("marketing default templates seed", zap.Error(err))
		}
		// Always backfill any newly introduced permission modules (e.g. MARKETING)
		if err := permService.EnsureMissing(ctx, seed.DefaultPermissions()); err != nil {
			log.Warn("ensure missing permissions", zap.Error(err))
		}
		created, err := userService.EnsureSuperAdminIfMissing(
			ctx,
			seed.BootstrapSuperAdminName,
			seed.BootstrapSuperAdminEmail,
			cfg.Bootstrap.SuperAdminPassword,
		)
		if err != nil {
			if strings.TrimSpace(cfg.Bootstrap.SuperAdminPassword) == "" {
				log.Info("no SUPER_ADMIN found; set BOOTSTRAP_SUPERADMIN_PASSWORD to auto-create سوپرادمین")
			} else {
				log.Warn("bootstrap super admin", zap.Error(err))
			}
		} else if created {
			log.Info("bootstrap super admin created", zap.String("email", seed.BootstrapSuperAdminEmail))
		}
		if cfg.App.Env == "development" {
			if err := seed.Run(ctx, userService, permService); err != nil {
				log.Warn("seed failed", zap.Error(err))
			} else {
				log.Info("development seed ensured")
			}
		}
	}

	e := echo.New()
	e.HideBanner = true
	e.HidePort = true
	e.Validator = validator.New()

	var licenseRepo license.Repository
	if mongoDB != nil {
		licenseRepo = license.NewMongoRepository(mongoDB.Database)
	} else {
		licenseRepo = license.NewMemoryRepository()
	}
	var licenseClient license.ControlClient
	if cfg.License.IsConfigured() {
		licenseClient = license.NewControlClient(cfg.License.ControlPlaneURL, cfg.License.InstanceID, cfg.License.InstanceKey)
	}
	licenseService := license.NewService(cfg.License, licenseRepo, licenseClient, log)
	if mongoDB != nil {
		licenseService.SetStatsProvider(license.NewMongoStatsProvider(mongoDB.Database))
	}
	if notifyService != nil {
		licenseService.SetNotifier(notifyService)
	}
	licenseService.SetCustomSMSChecker(func(c context.Context) bool {
		return smsService.HasCustomPanelKey(c) || marketingService.HasCustomPanelKey(c)
	})
	_ = licenseService.LoadCached(ctx)
	licenseHandler := license.NewHandler(licenseService)

	userService.SetCapacityChecker(licenseService.CheckUserCapacity)
	dealService.SetContractFeatureChecker(func() bool {
		return licenseService.HasFeature(license.FeatureContracts)
	})
	propertyService.SetVIPFeatureChecker(func() bool {
		return licenseService.HasFeature(license.FeatureVIPFiles)
	})
	smsService.SetQuotaConsumer(licenseService.ConsumeSMSQuota)
	marketingService.SetLicenseHooks(licenseService.ConsumeSMSQuota, func() bool {
		return licenseService.HasFeature(license.FeatureSMSMarketingAdvanced)
	})
	if assistantService != nil {
		assistantService.SetQuotaConsumer(licenseService.ConsumeChatbotQuota)
	}

	app := &App{
		Config:              cfg,
		Log:                 log,
		Echo:                e,
		Mongo:               mongoDB,
		Redis:               redisDB,
		JWT:                 jwtManager,
		Store:               fileStore,
		AuthHandler:         authHandler,
		AuthService:         authService,
		UserHandler:         userHandler,
		CustomerHandler:     customerHandler,
		LeadHandler:         leadHandler,
		MatchHandler:        matchHandler,
		ActivityHandler:     activityHandler,
		ActivityService:     activityService,
		DealHandler:         dealHandler,
		DealService:         dealService,
		PropertyHandler:     propertyHandler,
		LocationHandler:     locationHandler,
		NeighborhoodHandler: neighborhoodHandler,
		NeighborhoodService: neighborhoodService,
		PermissionHandler:   permHandler,
		PermissionService:   permService,
		AgencyHandler:       agencyHandler,
		AgencyService:       agencyService,
		LandingHandler:      landingHandler,
		LandingService:      landingService,
		SecurityHandler:     securityHandler,
		SecurityService:     securityService,
		TrashHandler:        trashHandler,
		TrashService:        trashService,
		SMSHandler:          smsHandler,
		SMSService:          smsService,
		KPIHandler:          kpiHandler,
		KPIService:          kpiService,
		NotificationHandler: notifyHandler,
		NotificationService: notifyService,
		AssistantHandler:    assistantHandler,
		ActivityLogHandler:  activityLogHandler,
		ActivityLogService:  activityLogService,
		AIUsageHandler:      aiUsageHandler,
		AIUsageService:      aiUsageService,
		LiveLocationHandler: liveLocHandler,
		LiveLocationService: liveLocService,
		ChatHandler:         chatHandler,
		ChatService:         chatService,
		ChatHub:             chatHub,
		MarketingHandler:    marketingHandler,
		MarketingService:    marketingService,
		LicenseHandler:      licenseHandler,
		LicenseService:      licenseService,
		kpiBriefPoll:        cfg.AI.KPIBriefPoll,
	}

	app.registerMiddleware()
	app.registerRoutes()
	app.startTrashPurgeJob()
	app.startSMSReminderWorker()
	app.startMarketingScheduler()
	app.startNotificationWorkers()
	app.startLiveLocationCleanupJob()
	if app.LicenseService != nil {
		app.licenseCancel = app.LicenseService.StartWorkers(context.Background())
	}

	return app, nil
}

func (a *App) startSMSReminderWorker() {
	if a.SMSService == nil {
		return
	}
	a.smsWorkerCancel = sms.StartReminderWorker(context.Background(), a.SMSService, a.Log, 30*time.Second)
}

func (a *App) startMarketingScheduler() {
	if a.MarketingService == nil {
		return
	}
	ctx, cancel := context.WithCancel(context.Background())
	a.marketingSchedulerCancel = cancel
	go a.MarketingService.StartScheduler(ctx)
}

func (a *App) startNotificationWorkers() {
	if a.NotificationService == nil {
		return
	}
	a.notifyCueCancel = notification.StartCueWorker(context.Background(), a.NotificationService, a.Log, 30*time.Second)
	a.notifySLACancel = notification.StartSLAWorker(context.Background(), a.NotificationService, a.Log, 60*time.Second)
	a.notifyDigestCancel = notification.StartMorningDigestWorker(context.Background(), a.NotificationService, a.Log, 5*time.Minute)
	kpiBriefPoll := a.kpiBriefPoll
	if kpiBriefPoll <= 0 {
		kpiBriefPoll = 5 * time.Minute
	}
	a.notifyKPIBriefCancel = notification.StartKPIBriefWorker(context.Background(), a.NotificationService, a.Log, kpiBriefPoll)
}

func (a *App) startLiveLocationCleanupJob() {
	if a.LiveLocationService == nil {
		return
	}
	a.liveLocationCleanupCancel = livelocation.StartCleanupJob(context.Background(), a.LiveLocationService, a.Log)
}

func (a *App) startTrashPurgeJob() {
	if a.TrashService == nil {
		return
	}
	ctx, cancel := context.WithCancel(context.Background())
	a.purgeCancel = cancel
	go func() {
		// Run once shortly after boot, then daily.
		timer := time.NewTimer(2 * time.Minute)
		defer timer.Stop()
		ticker := time.NewTicker(24 * time.Hour)
		defer ticker.Stop()
		run := func() {
			if err := a.TrashService.RunAutoPurge(context.Background()); err != nil && a.Log != nil {
				a.Log.Warn("trash auto-purge failed", zap.Error(err))
			}
		}
		select {
		case <-ctx.Done():
			return
		case <-timer.C:
			run()
		}
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				run()
			}
		}
	}()
}

func (a *App) Close(ctx context.Context) error {
	if a.purgeCancel != nil {
		a.purgeCancel()
	}
	if a.smsWorkerCancel != nil {
		a.smsWorkerCancel()
	}
	if a.marketingSchedulerCancel != nil {
		a.marketingSchedulerCancel()
	}
	if a.notifyCueCancel != nil {
		a.notifyCueCancel()
	}
	if a.notifySLACancel != nil {
		a.notifySLACancel()
	}
	if a.notifyDigestCancel != nil {
		a.notifyDigestCancel()
	}
	if a.notifyKPIBriefCancel != nil {
		a.notifyKPIBriefCancel()
	}
	if a.liveLocationCleanupCancel != nil {
		a.liveLocationCleanupCancel()
	}
	if a.licenseCancel != nil {
		a.licenseCancel()
	}

	var firstErr error

	if a.Redis != nil {
		if err := a.Redis.Close(); err != nil && firstErr == nil {
			firstErr = err
		}
	}

	if a.Mongo != nil {
		if err := a.Mongo.Close(ctx); err != nil && firstErr == nil {
			firstErr = err
		}
	}

	if a.Log != nil {
		_ = a.Log.Sync()
	}

	return firstErr
}

type activityActorAdapter struct {
	users user.Service
}

func (a activityActorAdapter) FindActivityActor(ctx context.Context, id string) (*activitylog.UserInfo, error) {
	u, err := a.users.FindEntityByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if u == nil {
		return nil, nil
	}
	return &activitylog.UserInfo{Name: u.Name, Role: u.Role, Avatar: u.Avatar}, nil
}

type smsActivityAdapter struct {
	repo activity.Repository
}

func (a smsActivityAdapter) GetActivityType(ctx context.Context, id string) (string, error) {
	act, err := a.repo.FindByID(ctx, id)
	if err != nil {
		return "", err
	}
	if act == nil {
		return "", nil
	}
	return act.Type, nil
}
