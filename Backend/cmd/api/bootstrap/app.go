package bootstrap

import (
	"context"
	"fmt"

	"github.com/labstack/echo/v4"
	"github.com/soheil/amlak/backend/internal/auth"
	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/config"
	"github.com/soheil/amlak/backend/pkg/database"
	"github.com/soheil/amlak/backend/pkg/jwt"
	"github.com/soheil/amlak/backend/pkg/logger"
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

	AuthHandler *auth.Handler
	UserHandler *user.Handler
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

	authRepo := auth.NewRepository()
	authService := auth.NewService(authRepo)
	authHandler := auth.NewHandler(authService)

	userRepo := user.NewRepository()
	userService := user.NewService(userRepo)
	userHandler := user.NewHandler(userService)

	e := echo.New()
	e.HideBanner = true
	e.HidePort = true
	e.Validator = validator.New()

	app := &App{
		Config:      cfg,
		Log:         log,
		Echo:        e,
		Mongo:       mongoDB,
		Redis:       redisDB,
		JWT:         jwtManager,
		AuthHandler: authHandler,
		UserHandler: userHandler,
	}

	app.registerMiddleware()
	app.registerRoutes()

	return app, nil
}

func (a *App) Close(ctx context.Context) error {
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
