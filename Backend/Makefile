APP_NAME := amlak-api
MODULE   := github.com/soheil/amlak/backend
GO       ?= go
DOCKER   ?= docker compose

.PHONY: help run build tidy test lint docker-up docker-down docker-build clean

help:
	@echo "Available targets:"
	@echo "  run          - Run API server locally"
	@echo "  build        - Build API binary"
	@echo "  tidy         - Tidy go modules"
	@echo "  test         - Run tests"
	@echo "  docker-up    - Start docker compose services"
	@echo "  docker-down  - Stop docker compose services"
	@echo "  docker-build - Build docker images"
	@echo "  clean        - Remove build artifacts"

run:
	$(GO) run ./cmd/api

build:
	$(GO) build -o bin/$(APP_NAME) ./cmd/api

tidy:
	$(GO) mod tidy

test:
	$(GO) test ./...

docker-up:
	$(DOCKER) up -d

docker-down:
	$(DOCKER) down

docker-build:
	$(DOCKER) build

clean:
	rm -rf bin/
