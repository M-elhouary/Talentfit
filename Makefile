PROJECT_NAME = talentfit_prod
COMPOSE = docker compose -p $(PROJECT_NAME) -f compose.prod.yaml \
	-f infrastructure/monitoring/compose.monitoring.yml \
	-f infrastructure/elk-stack/compose.elk.yml

.PHONY: up elk-up net-create down ps logs clean re net v

up: net-create
	$(COMPOSE) up --build --wait

net-create:
	docker network inspect talentfit-prometheus-net >/dev/null 2>&1 || docker network create talentfit-prometheus-net
	docker network inspect talentfit-app-net >/dev/null 2>&1 || docker network create talentfit-app-net
	docker network inspect talentfit-shared-net >/dev/null 2>&1 || docker network create talentfit-shared-net

elk-up: net-create
	$(COMPOSE) up --wait --wait-timeout 180 elasticsearch
	$(COMPOSE) run --rm --no-deps elasticsearch-setup
	$(COMPOSE) up --wait --wait-timeout 120 kibana logstash
	$(COMPOSE) run --rm --no-deps kibana-setup

down:
	$(COMPOSE) down

ps:
	$(COMPOSE) ps

logs:
	$(COMPOSE) logs -f

clean:
	$(COMPOSE) down --volumes --remove-orphans --rmi all

re: clean
	$(MAKE) up

net:
	docker network ls --filter label=com.docker.compose.project=$(PROJECT_NAME)

v:
	docker volume ls --filter label=com.docker.compose.project=$(PROJECT_NAME)
