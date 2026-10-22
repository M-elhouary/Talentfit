# Docker scaffold — status & what to replace

> Ready-to-send team message. Verified on `compose.yaml` (prod) and `compose.dev.yaml` (dev).

---

## ✅ Current status

Both Docker stacks now **build, start, and pass all healthchecks** with placeholder code:

| Stack | Command | Verified |
|---|---|---|
| Prod | `docker compose -f compose.yaml up --build -d` | 4/4 containers `healthy`, `http://127.0.0.1:8080/` → **200**, `http://127.0.0.1:8080/api/health` → **200** |
| Dev | `docker compose -f compose.dev.yaml up --build -d` | 5/5 containers `healthy`, `http://127.0.0.1:8081/` → **200**, `http://127.0.0.1:8081/api/health` → **200**, Vite HMR proxy + bind mounts working |

DB init also verified: the `transcendence_api` role is created and can log in with `APP_DB_PASSWORD`.

### What changed to make it work

- Removed a dead `COPY apps/workspace-service/package.json` line from all 4 Dockerfiles (that app never existed in the repo; builds failed with `"/apps/workspace-service/package.json": not found`).
- Added **scaffold source code** (see below) so the pipeline can be tested before the real app exists.

---

## ⚠️ This is FAKE code — each owner must replace their part

Every scaffold file starts with a `SCAFFOLD / TEST ONLY` header. Do **not** build features on top of them without replacing/renaming them.

| File / folder | What it is now | Who must change it |
|---|---|---|
| `apps/backend/src/server.ts` | Placeholder Express server; only `GET /api/health` and `GET /api/scaffold/ping` | **Backend team** — replace with real app (routes, auth, DB access). Keep `/api/health` returning **200**, the healthchecks depend on it. |
| `apps/backend/prisma/schema.prisma` | Placeholder `ScaffoldUser` model only | **Backend / DB team** — write the real schema and create a migration (`npx prisma migrate dev --name <name>`). Note: containers do **not** run migrations at startup yet. |
| `apps/frontend/index.html` | Placeholder Vite entry HTML | **Frontend team** — keep it as the Vite entry, or restructure with the agreed framework setup. |
| `apps/frontend/src/main.tsx`, `apps/frontend/src/App.tsx` | Placeholder page; calls `/api/health` to prove the proxy works | **Frontend team** — delete/replace with the real app shell, routing, pages. |
| `infra/postgress/init/01-create-api-user.sh` | Creates the restricted app DB role from `.env` (`APP_DB_USER` / `APP_DB_PASSWORD`) | **DB / infra owners** — keep working if you change DB users. Only runs on a **fresh** volume. |
| `apps/workspace-service/` | Empty, untracked folder (no `package.json`); still referenced in `package-lock.json` | **Workspace-service owner** — either scaffold the real service (add `package.json`, re-add its Dockerfile `COPY` line, refresh `npm install --package-lock-only`) or delete the folder + stale lock entry. |
| `apps/ai-service/` | Untracked Python service, not part of the compose files | **AI team** — decide if/when it joins the compose stack. |

---

## 🧱 Rules to keep the Docker setup green

1. **Keep `GET /api/health` → 200** in the backend. Both compose files wait on it.
2. **Ports are fixed**: backend `3000`, Vite `5173`, nginx `80` inside containers. Prod is published on `8080`, dev on `8081` (`127.0.0.1` only). Change the compose files if you need different host ports, not the Dockerfiles.
3. **Never commit `.env`** (it's dockerignored/gitignored). Update `.env.example` for new variables.
4. **New npm dependency?** Add it to the right `apps/*/package.json` and commit the updated `package-lock.json`. Dockerfiles run `npm ci`, not `npm install`.
5. **New workspace/app?** If the app needs to run in a container, create its `package.json` **first**, then add a `COPY .../package.json` line to the relevant Dockerfile and refresh the lockfile. Missing `COPY` paths break the build.
6. **New files the app needs at build time** (prisma migrations, static assets outside `src/`) must be `COPY`'d in the Dockerfiles — the build context only gets what is explicitly copied.
7. **Prod and dev share the same Compose project name**, so they share named volumes and container names (`data_base`, `redis`, `backend`/`backend_dev`, ...). Run one stack at a time: `docker compose -f <file> down` before switching.
8. **Postgres init script runs only on a virgin volume.** If you change it and need it applied locally: `docker compose down -v` (⚠️ deletes local data).

## ▶️ How to run

```bash
# Prod
docker compose -f compose.yaml up --build -d
docker compose -f compose.yaml ps
curl -fsS http://127.0.0.1:8080/api/health

# Dev (hot reload, ports 8081 / 5432 / 6379)
docker compose -f compose.dev.yaml up --build -d
docker compose -f compose.dev.yaml ps
curl -fsS http://127.0.0.1:8081/api/health

# Stop
docker compose -f compose.yaml down
docker compose -f compose.dev.yaml down
```

## 📌 Known TODOs (not blocking)

- No `prisma migrate deploy` on container start — DB tables are not created automatically yet.
- Prod `db` service is missing the `${VAR:?}` required-variable guards that dev has.
- Stale `apps/workspace-service` entry in `package-lock.json`.
- `apps/ai-service` is not wired into any compose file.
