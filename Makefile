# files path
COMPOSE_FILE_DEV   = compose.dev.yaml
COMPOSE_FILE_PROD  = compose.prod.yaml
MON_COMPOSE        = infrastructure/monitoring/compose.monitoring.yml
ELK_COMPOSE        = infrastructure/elk-stack/compose.elk.yml
ENV_FILE           = .env
backend_env_file  = apps/backend/.env
frontend_env_file = apps/frontend/.env
ai_env_file       = apps/ai-service/.env


# short cmd
DC                     = docker compose --project-directory $(CURDIR)
DN                     = docker network
DV                     = docker volume
PROJECT_NAME_DEV       = talentfit_dev
PROJECT_NAME_PROD      = talentfit_prod
PROMETHEUS_NET         = docker network inspect talentfit-prometheus-net >/dev/null 2>&1 || docker network create talentfit-prometheus-net
SHARED_NET             = docker network inspect talentfit-shared-net >/dev/null 2>&1 || docker network create talentfit-shared-net
APP_NET                = docker network inspect talentfit-app-net >/dev/null 2>&1 || docker network create talentfit-app-net
.DEFAULT_GOAL          := help

# all files together = one compose project
DEV_COMPOSE_FILES  = -f $(COMPOSE_FILE_DEV) -f $(MON_COMPOSE) -f $(ELK_COMPOSE)
PROD_COMPOSE_FILES = -f $(COMPOSE_FILE_PROD) -f $(MON_COMPOSE) -f $(ELK_COMPOSE)

DEV_COMPOSE   = $(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) $(DEV_COMPOSE_FILES)
DEV_APP       = $(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) -f $(COMPOSE_FILE_DEV)
DEV_MON       = $(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) -f $(MON_COMPOSE)
DEV_ELK       = $(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) -f $(ELK_COMPOSE)

PROD_COMPOSE  = NGINX_HOST=frontend $(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) $(PROD_COMPOSE_FILES)
PROD_APP      = $(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) -f $(COMPOSE_FILE_PROD)
PROD_MON      = NGINX_HOST=frontend $(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) -f $(MON_COMPOSE)
PROD_ELK      = $(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) -f $(ELK_COMPOSE)


# ============================== HELP ==============================
help: ## Show this help message
	@echo ""
	@echo "╔══════════════════════════════════════════════════════════════════╗"
	@echo "║              Talentfit Docker Management                         ║"
	@echo "╠══════════════════════════════════════════════════════════════════╣"
	@echo "║                                                                  ║"
	@echo "║  DEVELOPMENT - FULL STACK                                        ║"
	@echo "║  ─────────────────────────────────────────────────────────────  ║"
	@echo "║  make dev-up          Start app + monitoring + ELK               ║"
	@echo "║  make dev-down        Stop app + monitoring + ELK                ║"
	@echo "║  make dev-clean       Stop + remove all volumes/images/orphans   ║"
	@echo "║  make dev-re          Full rebuild (clean → up)                  ║"
	@echo "║  make dev-logs        Follow logs from all dev services          ║"
	@echo "║  make dev-ps          Show status of all dev services            ║"
	@echo "║  make dev-net         List dev networks                          ║"
	@echo "║  make dev-v           List dev volumes                           ║"
	@echo "║                                                                  ║"
	@echo "║  DEVELOPMENT - PER LAYER                                         ║"
	@echo "║  ─────────────────────────────────────────────────────────────  ║"
	@echo "║  make dev-app-up/down/logs/ps     App only                       ║"
	@echo "║  make dev-mon-up/down/logs/ps     Monitoring only                ║"
	@echo "║  make dev-elk-up/down/logs/ps     ELK only                       ║"
	@echo "║                                                                  ║"
	@echo "║  PRODUCTION - FULL STACK                                         ║"
	@echo "║  ─────────────────────────────────────────────────────────────  ║"
	@echo "║  make prod-up         Start app + monitoring + ELK               ║"
	@echo "║  make prod-down       Stop app + monitoring + ELK                ║"
	@echo "║  make prod-clean      Stop + remove all volumes/images/orphans   ║"
	@echo "║  make prod-re         Full rebuild (clean → up)                  ║"
	@echo "║  make prod-logs       Follow logs from all prod services         ║"
	@echo "║  make prod-ps         Show status of all prod services           ║"
	@echo "║  make prod-net        List prod networks                         ║"
	@echo "║  make prod-v          List prod volumes                          ║"
	@echo "║                                                                  ║"
	@echo "║  PRODUCTION - PER LAYER                                          ║"
	@echo "║  ─────────────────────────────────────────────────────────────  ║"
	@echo "║  make prod-app-up/down/logs/ps    App only                       ║"
	@echo "║  make prod-mon-up/down/logs/ps    Monitoring only                ║"
	@echo "║  make prod-elk-up/down/logs/ps    ELK only                       ║"
	@echo "║                                                                  ║"
	@echo "║  NOTES                                                           ║"
	@echo "║  ─────────────────────────────────────────────────────────────  ║"
	@echo "║  • dev-up / prod-up start all three compose layers               ║"
	@echo "║  • per-layer targets start only one layer                        ║"
	@echo "║  • dev-clean / prod-clean also remove ELK data volumes           ║"
	@echo "║  • .env file is required in project root                         ║"
	@echo "║                                                                  ║"
	@echo "╚══════════════════════════════════════════════════════════════════╝"
	@echo ""


# ------------------------------ development part ------------------------

.PHONY: help \
	dev-up dev-down dev-clean dev-re dev-logs dev-ps dev-net dev-v \
	dev-app-up dev-app-down dev-app-logs dev-app-ps \
	dev-mon-up dev-mon-down dev-mon-logs dev-mon-ps \
	dev-elk-up dev-elk-down dev-elk-logs dev-elk-ps

dev-up:
	@echo "+++++++++++++++++++ create shared network ++++++++++++++++++++"
	$(PROMETHEUS_NET)
	$(APP_NET)
	$(SHARED_NET)
	@echo "============================================================="
	@echo "══════════════════════════════════════════ "
	@echo "development + monitoring + elk is starting..."
	@echo "══════════════════════════════════════════ "
	@$(DEV_COMPOSE) up -d elasticsearch
	@$(DEV_COMPOSE) --profile init up --force-recreate --no-deps setup
	@$(DEV_COMPOSE) up --build -d --wait

dev-down:
	@echo "═════════════════════════════════════════════ "
	@echo "development + monitoring + elk is stopping..."
	@echo "═════════════════════════════════════════════ "
	@$(DEV_COMPOSE) down

dev-ps:
	@echo "═════════════════════════════════════════════ "
	@echo "development + monitoring + elk container status"
	@echo "═════════════════════════════════════════════ "
	@$(DEV_COMPOSE) ps

dev-logs:
	@echo "═════════════════════════════════════════════ "
	@echo "development + monitoring + elk logs"
	@echo "═════════════════════════════════════════════ "
	@$(DEV_COMPOSE) logs -f

dev-clean:
	@echo "═════════════════════════════════════════════ "
	@echo "WARNING: removing all dev + monitoring + elk volumes..."
	@echo "═════════════════════════════════════════════ "
	@$(DEV_COMPOSE) down -v --remove-orphans --rmi all

dev-net:
	@echo "═════════════════════════════════════════════ "
	@echo "development + monitoring + elk network list"
	@echo "═════════════════════════════════════════════ "
	@$(DN) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_DEV)

dev-v:
	@echo "═════════════════════════════════════════════ "
	@echo "development + monitoring + elk volume list"
	@echo "═════════════════════════════════════════════ "
	@$(DV) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_DEV)

dev-re: dev-clean dev-up

# app only
dev-app-up:
	@echo "+++++++++++++++++++ create shared network ++++++++++++++++++++"
	$(PROMETHEUS_NET)
	$(APP_NET)
	$(SHARED_NET)
	@echo "============================================================="
	@$(DEV_APP) up --build -d --wait

dev-app-down:
	@$(DEV_APP) down

dev-app-logs:
	@$(DEV_APP) logs -f

dev-app-ps:
	@$(DEV_APP) ps

	
dev-app-clean:
	@echo "═════════════════════════════════════════════ "
	@$(DEV_APP) down -v --remove-orphans --rmi all

dev-app-re: dev-app-clean dev-app-up

dev-app-net:
	@$(DN) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_DEV) --filter label=com.docker.compose.service=backend

dev-app-v:
	@$(DV) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_DEV) --filter label=com.docker.compose.service=backend


# monitoring only
dev-mon-up:
	@$(DEV_MON) up -d --wait

dev-mon-down:
	@$(DEV_MON) down

dev-mon-logs:
	@$(DEV_MON) logs -f

dev-mon-ps:
	@$(DEV_MON) ps

dev-mon-net:
	@$(DN) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_DEV) --filter label=com.docker.compose.service=monitoring

dev-mon-v:
	@$(DV) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_DEV) --filter label=com.docker.compose.service=monitoring


dev-mon-clean:
	@$(DEV_MON) down -v --remove-orphans --rmi all

# elk only
dev-elk-up:
	@$(DEV_ELK) up -d elasticsearch
	@$(DEV_ELK) --profile init up --force-recreate --no-deps setup
	@$(DEV_ELK) up -d --wait

dev-elk-down:
	@$(DEV_ELK) down

dev-elk-logs:
	@$(DEV_ELK) logs -f

dev-elk-ps:
	@$(DEV_ELK) ps

dev-elk-net:
	@$(DN) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_DEV) --filter label=com.docker.compose.service=elk

dev-elk-v:
	@$(DV) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_DEV) --filter label=com.docker.compose.service=elk

dev-elk-clean:
	@echo "═════════════════════════════════════════════ "
	@echo "WARNING: removing all dev elk volumes..."
	@echo "═════════════════════════════════════════════ "
	@$(DEV_ELK) down -v --remove-orphans --rmi all

	

# ------------------------------ production part ------------------------

.PHONY: \
	prod-up prod-down prod-clean prod-re prod-logs prod-ps prod-net prod-v \
	prod-app-up prod-app-down prod-app-logs prod-app-ps \
	prod-mon-up prod-mon-down prod-mon-logs prod-mon-ps \
	prod-elk-up prod-elk-down prod-elk-logs prod-elk-ps

prod-up:
	@echo "+++++++++++++++++++ create shared network ++++++++++++++++++++"
	$(PROMETHEUS_NET)
	$(APP_NET)
	$(SHARED_NET)
	@echo "=============================================================="
	@echo "═════════════════════════════════════════════ "
	@echo "production + monitoring + elk is starting..."
	@echo "═════════════════════════════════════════════ "
	@$(PROD_COMPOSE) up -d elasticsearch
	@$(PROD_COMPOSE) --profile init up --force-recreate --no-deps setup
	@$(PROD_COMPOSE) up --build -d --wait

prod-down:
	@echo "═════════════════════════════════════════════ "
	@echo "production + monitoring + elk is stopping..."
	@echo "═════════════════════════════════════════════ "
	@$(PROD_COMPOSE) down

prod-ps:
	@echo "═════════════════════════════════════════════ "
	@echo "production + monitoring + elk container status"
	@echo "═════════════════════════════════════════════ "
	@$(PROD_COMPOSE) ps

prod-logs:
	@echo "═════════════════════════════════════════════ "
	@echo "production + monitoring + elk logs"
	@echo "═════════════════════════════════════════════ "
	@$(PROD_COMPOSE) logs -f

prod-clean:
	@echo "═══════════════════════════════════════════════════"
	@echo "WARNING: removing all prod + monitoring + elk volumes..."
	@echo "═══════════════════════════════════════════════════ "
	@$(PROD_COMPOSE) down -v --remove-orphans --rmi all

prod-net:
	@echo "═══════════════════════════════════════════════════"	
	@echo "production + monitoring + elk network list"
	@echo "═══════════════════════════════════════════════════"	
	@$(DN) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_PROD)

prod-v:
	@echo "════════════════════════════════════════════════════"
	@echo "production + monitoring + elk volume list"
	@echo "════════════════════════════════════════════════════"
	@$(DV) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_PROD)

prod-re: prod-clean prod-up

# app only
prod-app-up:
	@echo "+++++++++++++++++++ create shared network ++++++++++++++++++++"
	$(PROMETHEUS_NET)
	$(APP_NET)
	$(SHARED_NET)
	@echo "=============================================================="
	@$(PROD_APP) up --build -d --wait

prod-app-down:
	@$(PROD_APP) down

prod-app-logs:
	@$(PROD_APP) logs -f

prod-app-ps:
	@$(PROD_APP) ps

prod-app-clean:
	@echo "═════════════════════════════════════════════ "
	@$(PROD_APP) down -v --remove-orphans --rmi all
	
prod-app-re: prod-app-clean prod-app-up

# monitoring only
prod-mon-up:
	@$(PROD_MON) up -d --wait

prod-mon-down:
	@$(PROD_MON) down

prod-mon-logs:
	@$(PROD_MON) logs -f

prod-mon-ps:
	@$(PROD_MON) ps

prod-mon-clean:
	@$(PROD_MON) down -v --remove-orphans --rmi all

prod-mon-net:
	@$(DN) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_PROD) --filter label=com.docker.compose.service=monitoring
prod-mon-v:
	@$(DV) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_PROD) --filter label=com.docker.compose.service=monitoring

prod-mon-re: prod-mon-clean prod-mon-up

# elk only
prod-elk-up:
	@$(PROD_ELK) up -d elasticsearch
	@$(PROD_ELK) --profile init up --force-recreate --no-deps setup
	@$(PROD_ELK) up -d --wait

prod-elk-down:
	@$(PROD_ELK) down

prod-elk-logs:
	@$(PROD_ELK) logs -f

prod-elk-ps:
	@$(PROD_ELK) ps
