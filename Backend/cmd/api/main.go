package main

import (
	"context"
	"log"
	"time"

	"github.com/soheil/amlak/backend/cmd/api/bootstrap"
)

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	app, err := bootstrap.NewApp(ctx)
	if err != nil {
		log.Fatalf("failed to bootstrap app: %v", err)
	}

	if err := app.Run(); err != nil {
		log.Fatalf("server stopped with error: %v", err)
	}
}
