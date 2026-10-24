# Local HTTPS / TLS Setup — Technical Report

**Project:** ft_transcendence — Interview Preparation & Company Labs Platform
**Area:** Infrastructure — Nginx, Docker Compose, TLS bootstrap
**Status:** Implemented and verified locally
**Date:** 2026-10-24

This report documents the local HTTPS setup for the containerised stack: how the
self-signed certificate is generated, how Nginx serves HTTP and HTTPS, which defects were
found during review, what was changed, and how the result was verified.

---

## 1. Summary

The stack previously had a partially wired TLS setup. The Nginx image installed OpenSSL and
copied a certificate-generation script, Compose mounted a certificate volume, and Nginx
referenced certificate files — but the build, the port mappings, and the script itself were
broken, so HTTPS could never start on a fresh checkout.

After the fixes below:

- `docker compose up -d --build` starts the full stack.
- `https://localhost:8443` serves the frontend over TLS.
- `http://localhost:8080/*` redirects to HTTPS with `308`.
- `GET /health/live` returns `200 ok` over plain HTTP for container healthchecks.
- Certificates are generated once and reused across restarts via a named volume.

---

## 2. Architecture

```text
Browser
  │
  ├── http://localhost:8080 ──► nginx :80
  │                               ├── /health/live ──► 200 "ok"   (no redirect)
  │                               └── everything else ─► 308 https://localhost:8443
  │
  └── https://localhost:8443 ─► nginx :443 (TLS 1.2/1.3)
                                    ├── /            ──► React build (/usr/share/nginx/html)
                                    ├── /assets/*    ──► static files or 404
                                    └── /api/*       ──► backend:3000
```

Certificate lifecycle:

```text
nginx_certs volume (empty on first boot)
        │
        ▼
/docker-entrypoint.d/generate-local-certs.sh   (runs on container start)
        │  generates localhost.crt + localhost.key
        ▼
nginx reads /etc/nginx/certs/localhost.{crt,key}
        │
        ▼
subsequent restarts: files exist ──► skip generation
```

---

## 3. Components and files

| File | Responsibility |
|---|---|
| `compose.yaml` | Publishes `8080:80` and `8443:443`, mounts the `nginx_certs` volume, defines the frontend healthcheck |
| `infra/docker/frontend/dockerfile` | Builds the frontend, installs OpenSSL, copies the cert script into `/docker-entrypoint.d/`, exposes 80/443 |
| `infra/scripts/generate-local-certs.sh` | Generates the self-signed certificate (idempotent, configurable `CERT_DIR`) |
| `infra/nginx/nginx.conf` | HTTP→HTTPS redirect, TLS server block, static serving, API reverse proxy, health endpoint |
| `.github/workflows/ci.yml` | Container/API checks executed over HTTPS |
| `.gitignore`, `.dockerignore` | Keep generated certificates and private keys out of Git and the build context |

### Certificate script behaviour

- Output directory: `CERT_DIR` (default `/etc/nginx/certs`).
- Files: `localhost.crt`, `localhost.key`, mode `600` (generated under `umask 077`).
- Subject: `CN=localhost`.
- SAN: `DNS:localhost, IP:127.0.0.1`.
- Key: RSA 2048, valid 365 days.
- If both files already exist, the script exits without overwriting them.

---

## 4. Defects found during review

| # | Severity | Location | Problem | Effect |
|---|---|---|---|---|
| 1 | Critical | `infra/docker/frontend/dockerfile` | `COPY` source pointed to a non-existent path | Image build failed |
| 2 | Critical | `compose.yaml` | `nginx_certs` volume referenced but not declared | `docker compose config` failed |
| 3 | Critical | `compose.yaml` | Host ports mapped to container 8080/8443 instead of 80/443; `HTTP_PORT` reused for both mappings | Connection refused; host-port collision when the variable was set |
| 4 | Critical | `generate-local-certs.sh` | `openss` typo | `command not found` (exit 127) |
| 5 | High | `generate-local-certs.sh` | Key named `localhots.key` | Nginx could not find `localhost.key` |
| 6 | High | `generate-local-certs.sh` | `[ -s "$KEY_FILE"]` missing space | Existence guard always false |
| 7 | High | `generate-local-certs.sh` | `rsa:2024` | Invalid key size |
| 8 | High | `infra/nginx/nginx.conf` | `/health/live` removed; proxy headers removed | CI liveness checks failed; backend lost client IP/proto |
| 9 | High | `.gitignore`, `.dockerignore` | Generated private key not ignored | Risk of committing/deploying secrets |
| 10 | Medium | `compose.yaml` | No frontend healthcheck | A failed TLS bootstrap would go unnoticed |
| 11 | Medium | `ci.yml` | Checks assumed plain HTTP on `:8080` | CI would fail once the redirect was enabled |

---

## 5. Changes applied

### `compose.yaml`

```yaml
ports:
  - "127.0.0.1:${HTTP_PORT:-8080}:80"
  - "127.0.0.1:${HTTPS_PORT:-8443}:443"
```

- Correct container ports.
- Separate `HTTP_PORT` / `HTTPS_PORT` variables.
- Added a frontend healthcheck using `wget -qO- http://127.0.0.1/health/live`.

### `infra/scripts/generate-local-certs.sh`

Rewritten to fix all script defects and to allow running outside the container:

```sh
CERT_DIR="${CERT_DIR:-/etc/nginx/certs}"
...
openssl req -x509 -nodes -days 365 \
	-newkey rsa:2048 \
	-keyout "$KEY_FILE" \
	-out "$CERT_FILE" \
	-subj "/CN=localhost" \
	-addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
```

### `infra/nginx/nginx.conf`

- Port 80: `308` redirect to `https://localhost:8443`, except `GET /health/live` → `200 ok`.
- Port 443: TLS 1.2/1.3 with the mounted certificate.
- Restored `/api` and `/api/` reverse proxy with `Host`, `X-Real-IP`,
  `X-Forwarded-For`, and `X-Forwarded-Proto` headers.
- Restored `server_tokens off`, `/assets/` 404 behaviour, `/index.html` no-cache,
  and the React history fallback.
- Added `/health/live` on the HTTPS server as well.

### `infra/docker/frontend/dockerfile`

- `EXPOSE 80 443`.
- Cert script copied to `/docker-entrypoint.d/generate-local-certs.sh` and made executable.

### `.github/workflows/ci.yml`

- Frontend/API checks now target `https://localhost:8443` with `--insecure` (self-signed cert).
- In-container frontend check uses `wget https://127.0.0.1/`.
- Health/readiness checks unchanged in intent, now over HTTPS.

### `.gitignore` / `.dockerignore`

```gitignore
/infra/nginx/certs/*.crt
/infra/nginx/certs/*.key
```

---

## 6. Verification results

| Check | Command | Result |
|---|---|---|
| Shell syntax | `sh -n infra/scripts/generate-local-certs.sh` | Pass |
| Fresh generation | `CERT_DIR=/tmp/... sh infra/scripts/generate-local-certs.sh` | Pass — RSA 2048, SAN correct, mode 600 |
| Idempotency | run script twice | Pass — “already exist”, no overwrite |
| Nginx config | `nginx -t` in `nginx:stable-alpine` | Pass |
| Image build | `docker build -f infra/docker/frontend/dockerfile .` | Pass |
| Compose validity | `docker compose config` | Pass |
| Port overrides | `HTTP_PORT=9090 HTTPS_PORT=9443 docker compose config` | Pass — independent ports |
| HTTP root | `curl http://localhost:8080/` | `308 → https://localhost:8443/` |
| HTTP health | `curl http://localhost:8080/health/live` | `200 ok` |
| HTTPS root | `curl -k https://localhost:8443/` | Serves app (`<div id="root">`) |
| HTTPS health | `curl -k https://localhost:8443/health/live` | `200 ok` |
| Compose healthcheck | `wget -qO- http://127.0.0.1/health/live` | Exit 0 |
| Restart reuse | restart container | Pass — certificate reused |

---

## 7. How to run

```sh
# from the repository root
docker compose up -d --build

# open
https://localhost:8443
```

Optional overrides:

```sh
HTTP_PORT=9090 HTTPS_PORT=9443 docker compose up -d --build
```

Because the certificate is self-signed, the browser will show a warning the first time.
The certificate includes `DNS:localhost` and `IP:127.0.0.1`, so both
`https://localhost:8443` and `https://127.0.0.1:8443` match.

Reset the certificate (forces regeneration on next start):

```sh
docker compose down
docker volume rm talentfit_nginx_certs
docker compose up -d
```

---

## 8. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `nginx: [emerg] cannot load certificate` | Volume contains no certs and the entrypoint script failed | Check `docker compose logs frontend` for the generation step; recreate the volume |
| `port is already allocated` | Another process/container uses 8080 or 8443 | Set `HTTP_PORT` / `HTTPS_PORT` |
| Browser warning | Self-signed certificate | Expected; accept for local development |
| `502` on `/api/...` | Backend unhealthy or not running | `docker compose ps`, `docker compose logs backend` |
| Healthcheck failing | Nginx not serving `/health/live` | `docker compose exec frontend wget -qO- http://127.0.0.1/health/live` |

---

## 9. Security notes

- The private key is generated at runtime and stored in the `nginx_certs` Docker volume,
  never in the image or repository.
- `infra/nginx/certs/*.crt` and `*.key` are ignored by Git and Docker.
- Files are created with `umask 077` (owner-only).
- TLS 1.2 and 1.3 only.
- `server_tokens off` hides the Nginx version.
- HTTP is only used for the liveness endpoint and for the redirect; application traffic
  is served over HTTPS. Ports are bound to `127.0.0.1`, not exposed externally.

---

## 10. CI changes

CI now exercises the real HTTPS entry point:

```text
https://localhost:8443/            → frontend HTML
https://localhost:8443/api/health  → backend JSON
https://localhost:8443/api/health/live/
https://localhost:8443/api/health/ready/
```

`--insecure` is used because the certificate is self-signed and intended for local use only.

---

## 11. Known limitations / follow-ups

1. **Production configuration.** `infra/nginx/nginx.conf` is now the *local HTTPS* config.
   The former `talentfit.tech` / Cloudflare configuration (forwarded-proto handling,
   `server_name talentfit.tech`) is not restored. A separate `nginx.prod.conf` is
   recommended so local and production deployments do not overwrite each other.
2. **Development Compose.** `compose.dev.yaml` remains HTTP-only on `:8081` using
   `nginx.dev.conf`. If HTTPS is wanted in development, it needs the same volume,
   script, and port mappings.
3. **Certificate rotation.** Certificates are valid for 365 days and only regenerated when
   the volume is removed. Rotation is manual.
4. **Trusted local CA.** Browsers will warn until the certificate is trusted or replaced by
   one signed by a locally trusted CA (e.g. `mkcert`).
