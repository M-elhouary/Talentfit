# files path
COMPOSE_FILE_DEV   = compose.dev.yaml
MON_COMPOSE        = infrastructure/monitoring/compose.monitoring.yml
ENV_FILE           = .env
COMPOSE_FILE_PROD   = compose.prod.yaml


# short cmd
PROJECT_NAME_PROD      = talentfit_prod
DC                     = docker compose
PROJECT_NAME_DEV       = talentfit_dev
.DEFAULT_GOAL          := help
DN  			       = docker network
DV  			       = docker volume


# ============================== HELP ==============================
help: ## Show this help message
	@echo ""
	@echo "╔══════════════════════════════════════════════════════════════════╗"
	@echo "║              Talentfit Docker Management                         ║"
	@echo "╠══════════════════════════════════════════════════════════════    ╣"
	@echo "║                                                                  ║"
	@echo "║  DEVELOPMENT ENVIRONMENT                                         ║"
	@echo "║  ─────────────────────────────────────────────────────────       ║"
	@echo "║  make dev-up        Start dev + monitoring containers            ║"
	@echo "║  make dev-down      Stop dev + monitoring containers             ║"
	@echo "║  make dev-clean     Stop + remove volumes/images/orphans         ║"
	@echo "║  make dev-re        Full rebuild (down → clean → up)             ║"
	@echo "║  make dev-logs      Follow logs from all dev services            ║"
	@echo "║  make dev-ps        Show status of running dev services          ║"
	@echo "║  make dev-net       List dev & monitoring networks               ║"
	@echo "║  make dev-v         List dev & monitoring volumes                ║"
	@echo "║                                                                  ║"
	@echo "║  PRODUCTION ENVIRONMENT                                          ║"
	@echo "║  ─────────────────────────────────────────────────────────       ║"
	@echo "║  make prod-up       Start production + monitoring                ║"
	@echo "║  make prod-down     Stop production + monitoring                 ║"
	@echo "║  make prod-clean    Stop + remove volumes/images/orphans         ║"
	@echo "║  make prod-re       Full rebuild (down → clean → up)             ║"
	@echo "║  make prod-logs     Follow logs from all prod services           ║"
	@echo "║  make prod-ps       Show status of running prod services         ║"
	@echo "║  make prod-net      List prod & monitoring networks              ║"
	@echo "║  make prod-v        List prod & monitoring volumes               ║"
	@echo "║                                                                  ║"
	@echo "║  USAGE                                                           ║"
	@echo "║  ─────────────────────────────────────────────────────────       ║"
	@echo "║  make help              Show this help message                   ║"
	@echo "║  make <target>          Run any of the above targets             ║"
	@echo "║                                                                  ║"
	@echo "║  NOTES                                                           ║"
	@echo "║  ─────────────────────────────────────────────────────────       ║"
	@echo "║  • Dev uses: compose.dev.yaml                                    ║"
	@echo "║  • Prod uses: compose.prod.yaml                                       ║"
	@echo "║  • Both share: infrastructure/monitoring/compose.monitoring.yml  ║"
	@echo "║  • .env file required in project root                            ║"
	@echo "║                                                                  ║"
	@echo "╚══════════════════════════════════════════════════════════════════╝"
	@echo ""

# ------------------------------  development part  ------------------------

.PHONY: help dev-up dev-down dev-clean  dev-re dev-logs dev-ps dev-net dev-v

dev-up:
	@echo "══════════════════════════════════════════ "
	@echo "development && monitoring environment is starting..."
	@echo "══════════════════════════════════════════ "
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) -f $(COMPOSE_FILE_DEV) up --build -d --wait
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) -f $(MON_COMPOSE) up --wait -d

dev-down:
	@echo "═════════════════════════════════════════════ "
	@echo "development && monitoring environment is stopping..."
	@echo "═════════════════════════════════════════════ "
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) -f $(COMPOSE_FILE_DEV) down
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) -f $(MON_COMPOSE) down

dev-ps: 
	@echo "═════════════════════════════════════════════ "
	@echo "development  && monitoring conainers status"
	@echo "═════════════════════════════════════════════ "
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) -f $(COMPOSE_FILE_DEV) ps
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) -f $(MON_COMPOSE) ps

dev-logs:
	@echo "═════════════════════════════════════════════ "
	@echo "development  && monitoring logs "
	@echo "═════════════════════════════════════════════ "
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) -f $(MON_COMPOSE) -f $(COMPOSE_FILE_DEV) logs -f


dev-clean:
	@echo "═════════════════════════════════════════════ "
	@echo "development && monitoring environment is cleaning..."
	@echo "═════════════════════════════════════════════ "
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) -f $(COMPOSE_FILE_DEV) down -v  --remove-orphans --rmi  all 
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_DEV) -f $(MON_COMPOSE) down -v  --remove-orphans --rmi  all

dev-net:
	@echo "═════════════════════════════════════════════ "
	@echo " development && monitoring network list "
	@echo "═════════════════════════════════════════════ "
	@$(DN) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_DEV)

dev-v:
	@echo "═════════════════════════════════════════════ "
	@echo " development && monitoring volumes list "
	@echo "═════════════════════════════════════════════ "
	@$(DV)  ls --filter label=com.docker.compose.project=$(PROJECT_NAME_DEV)

dev-re: dev-down dev-clean dev-up

#------------------------------  production part  ------------------------

.PHONY: prod-up prod-down prod-clean  prod-re prod-logs prod-ps prod-net prod-v help


prod-up:
	@echo "═════════════════════════════════════════════ "
	@echo "production  && monitoring environment is starting..."
	@echo "═════════════════════════════════════════════ "
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) -f $(COMPOSE_FILE_PROD) up --build -d --wait
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) -f $(MON_COMPOSE) up --wait -d

prod-down:
	@echo "═════════════════════════════════════════════ "
	@echo "production  && monitoring environment is stopping..."		
	@echo "═════════════════════════════════════════════ "
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) -f $(COMPOSE_FILE_PROD) down
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) -f $(MON_COMPOSE) down	

prod-ps:
	
	@echo "═════════════════════════════════════════════ "	
	@echo "production  && monitoring environment is running..."
	@echo "═════════════════════════════════════════════ "
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) -f $(COMPOSE_FILE_PROD) ps
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) -f $(MON_COMPOSE) ps	

prod-logs:
	@echo "═════════════════════════════════════════════ "	
	@echo "production environment  and monitoring logs..."
	@echo "═════════════════════════════════════════════ "	
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) -f $(MON_COMPOSE) -f $(COMPOSE_FILE_PROD) logs -f

prod-clean:
	@echo "═══════════════════════════════════════════════════"	
	@echo "production  && monitoring environment is cleaning..."
	@echo "═══════════════════════════════════════════════════ "
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) -f $(COMPOSE_FILE_PROD) down -v --remove-orphans --rmi all
	@$(DC) --env-file $(ENV_FILE) -p $(PROJECT_NAME_PROD) -f $(MON_COMPOSE) down -v --remove-orphans	--rmi all


prod-net:
	@echo "═══════════════════════════════════════════════════"	
	@echo " production && monitoring network list "
	@echo "═══════════════════════════════════════════════════"	
	@$(DN) ls --filter label=com.docker.compose.project=$(PROJECT_NAME_PROD)
prod-v:
	@echo "════════════════════════════════════════════════════"
	@echo " production && monitoring volumes list "
	@echo "══════════════════════════════════════════════════════"
	@$(DV)  ls --filter label=com.docker.compose.project=$(PROJECT_NAME_PROD)

prod-re: prod-down prod-clean prod-up
