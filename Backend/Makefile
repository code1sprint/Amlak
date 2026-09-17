APP_NAME := amlak-api
MODULE   := github.com/soheil/amlak/backend
GO       ?= go
DOCKER   ?= docker compose
# Infra only (mongo + redis + minio). Full stack: `make docker-stack` from Backend
# or `docker compose up --build` from repo root.
STACK    ?= docker compose -f ../docker-compose.yml

.PHONY: help run build tidy test lint docker-up docker-down docker-build docker-stack docker-stack-down clean

help:
	@echo "Available targets:"
	@echo "  run               - Run API server locally"
	@echo "  build             - Build API binary"
	@echo "  tidy              - Tidy go modules"
	@echo "  test              - Run tests"
	@echo "  docker-up         - Start mongo + redis + minio (local API development)"
	@echo "  docker-down       - Stop mongo + redis + minio"
	@echo "  docker-build      - Build API image (infra compose context)"
	@echo "  docker-stack      - Start full stack from repo root compose"
	@echo "  docker-stack-down - Stop full stack"
	@echo "  clean             - Remove build artifacts"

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
	$(STACK) build api

docker-stack:
	$(STACK) up --build -d

docker-stack-down:
	$(STACK) down

clean:
	rm -rf bin/
