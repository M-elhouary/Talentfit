---
title: Docker & Containerization
topic: docker
---

# Docker & Containerization — A Complete Guide

> **Author's note:** This document is a self-contained reference on Docker and containerization for DevOps engineers, developers, and operators. It covers container concepts, Docker architecture, images and layers, Dockerfiles, multi-stage builds, container lifecycle management, networking, storage, Docker Compose, registries, image security, CI/CD integration, production operations, and troubleshooting. It assumes no prior container knowledge but goes deep enough to be useful in real production environments. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Containerization](#1-introduction-to-containerization)
2. [What Is Docker?](#2-what-is-docker)
3. [Containers vs. Virtual Machines](#3-containers-vs-virtual-machines)
4. [Docker Architecture](#4-docker-architecture)
5. [Docker Images and the Layered Filesystem](#5-docker-images-and-the-layered-filesystem)
6. [Writing Effective Dockerfiles](#6-writing-effective-dockerfiles)
7. [Multi-Stage Builds](#7-multi-stage-builds)
8. [Running and Managing Containers](#8-running-and-managing-containers)
9. [Container Networking](#9-container-networking)
10. [Volumes, Bind Mounts, and tmpfs](#10-volumes-bind-mounts-and-tmpfs)
11. [Docker Compose](#11-docker-compose)
12. [Container Registries](#12-container-registries)
13. [Image Security and Vulnerability Scanning](#13-image-security-and-vulnerability-scanning)
14. [Docker and CI/CD](#14-docker-and-cicd)
15. [Running Containers in Production](#15-running-containers-in-production)
16. [Troubleshooting Docker](#16-troubleshooting-docker)
17. [Docker Best Practices Checklist](#17-docker-best-practices-checklist)
18. [Practical Examples](#18-practical-examples)
19. [Questions & Answers](#19-questions-answers)
20. [Glossary](#20-glossary)
21. [Further Reading](#21-further-reading)

---

## 1. Introduction to Containerization

**Containerization** is a method of packaging an application together with everything it needs to run — code, runtime, libraries, environment variables, and config files — into a single, isolated unit called a **container**. Containers share the host operating system's kernel but run in isolated user-space instances.

### Why containers matter

Before containers, deploying an application meant installing the right runtime, language version, and system dependencies directly on a host machine. This caused the classic **"it works on my machine"** problem: a developer's laptop, a test server, and production often had subtle differences that broke deploys.

Containers solve this by making the environment part of the artifact. If it builds in a container, it runs the same way everywhere.

### A brief history

| Era | Technology | Significance |
|-----|-----------|--------------|
| 1979 | `chroot` | Isolated filesystem view for a process |
| 2000s | Linux `cgroups`, `namespaces` | Kernel primitives for resource and process isolation |
| 2008 | LXC (Linux Containers) | First practical system/OS containers on Linux |
| 2013 | Docker | Made containers usable for developers; popularized images and registries |
| 2015 | OCI (Open Container Initiative) | Standardized image format (`image-spec`) and runtime (`runtime-spec`) |

### How isolation works (Linux primitives)

Containers on Linux are not a single kernel feature; they are a composition of several:

- **Namespaces** — isolate what a process can see (PID, network, mount, UTS/hostname, IPC, user). A container process sees its own PID tree, network stack, and mount tree.
- **cgroups** (control groups) — limit and account for CPU, memory, I/O, and pids used by a group of processes.
- **Capabilities** — split root privileges into discrete bits so a container can run with only the capabilities it needs.
- **Seccomp / AppArmor / SELinux** — restrict system calls and enforce mandatory access control.

```
Host kernel (shared by all containers)
├── Container A  (PID ns, net ns, mnt ns, cgroup A)
│   ├── app process (PID 1 inside container)
│   └── libs, runtime
├── Container B  (PID ns, net ns, mnt ns, cgroup B)
│   ├── app process (PID 1 inside container)
│   └── libs, runtime
└── Container C  (PID ns, net ns, mnt ns, cgroup C)
```

### Key properties

- **Isolation:** processes, filesystem, and network are separated from other containers.
- **Portability:** the image runs on any host with a compatible container runtime.
- **Immutability:** you do not change a running container; you replace it with a new image.
- **Lightweight:** no guest OS, fast startup (seconds), high density on a host.

> **Caveat:** Containers are isolation boundaries, not strong security boundaries by default. Because containers share the host kernel, a kernel vulnerability can affect all containers on a host. Use rootless mode, seccomp profiles, and non-root users to reduce risk.

---

## 2. What Is Docker?

**Docker** is a platform for building, shipping, and running containerized applications. "Docker" refers to both the open-source project (Docker Engine, Moby) and the company (Docker Inc.).

### Core components

| Component | Role |
|-----------|------|
| **Docker Engine** (`dockerd` + CLI) | The daemon that builds images and runs containers; the CLI (`docker`) talks to it over a REST API. |
| **Docker Image** | A read-only template with instructions for creating a container. |
| **Docker Container** | A runnable instance of an image. |
| **Dockerfile** | A text file with instructions to build an image. |
| **Docker Hub / Registry** | A service to store and distribute images. |
| **Docker Compose** | Tool to define and run multi-container applications with a YAML file. |
| **Docker Desktop** | Docker Engine + UI for macOS and Windows (runs a Linux VM under the hood). |
| **Docker Swarm** | Native clustering/orchestration (largely superseded by Kubernetes). |

### The Docker workflow

```
Write Dockerfile  →  docker build  →  Image  →  docker push  →  Registry
                                                    ↓
                                              docker pull  →  docker run  →  Container
```

### Client–server model

The `docker` CLI is a client. It does not run containers itself; it sends API requests to the Docker daemon (`dockerd`), which does the actual work. This means you can run the CLI on your laptop while the daemon runs on a remote host (via `DOCKER_HOST`), though in practice they usually run together.

```bash
# Client talks to daemon through a Unix socket by default
docker ps                 # list running containers
docker run nginx:1.25     # pull image if missing, then start a container
```

---

## 3. Containers vs. Virtual Machines

Containers and virtual machines (VMs) both isolate workloads, but they do it at different layers of the stack.

### Architecture comparison

```
Virtual Machines:                         Containers:
┌─────────────┐                           ┌─────────────┐
│   App A     │                           │   App A     │
├─────────────┤                           ├─────────────┤
│ Guest OS A  │                           │  App B      │
├─────────────┤                           ├─────────────┤
│    Libs     │         Docker Engine     │  App C      │
├─────────────┤                           ├─────────────┤
│  Hypervisor │  ┌─────────────────────┐  │  libs/bin   │
├─────────────┤  │      Host OS        │  ├─────────────┤
│   Host OS   │  │  (shared kernel)    │  │ Container   │
├─────────────┤  │                     │  │ engine      │
│  Hardware   │  └─────────────────────┘  ├─────────────┤
└─────────────┘                           │   Host OS   │
                                          │             │
                                          └─────────────┘
                                              Hardware
```

### Comparison table

| Aspect | Virtual Machine | Container |
|--------|----------------|-----------|
| Isolation level | Full hardware virtualization | OS-level (kernel namespaces/cgroups) |
| Guest OS | Yes, one per VM | No; shares host kernel |
| Startup time | Minutes (boot OS) | Seconds |
| Disk footprint | GBs (whole OS image) | MBs (app + deps) |
| Memory overhead | High (per-VM OS) | Low |
| Density per host | Low | High |
| Security boundary | Strong (hardware-enforced) | Weaker (shared kernel) |
| Portability | Heavyweight image | Lightweight, layer-cached image |
| Typical use | Monolithic legacy apps, mixed OSes | Microservices, cloud-native apps, CI |

### When to use which

- **Use VMs** when you need to run a different OS kernel (e.g., Windows on a Linux host), strong isolation for untrusted workloads, or legacy apps that need a full OS.
- **Use containers** for microservices, CI/CD pipelines, stateless web apps, and any workload where density, speed, and portability matter.

Many production environments run containers **inside** VMs: the VM provides hardware isolation and the container provides application packaging and density.

---

## 4. Docker Architecture

Docker follows a client–server architecture. The CLI client talks to the daemon, which manages images, containers, networks, and volumes.

### Components

```
┌──────────────┐        REST API        ┌──────────────────┐
│  docker CLI  │ ◄─────────────────────►│  dockerd (daemon)│
│   (client)   │        over socket     │                  │
└──────────────┘                        │ ┌────────────┐   │
                                        │ │ Image    │   │
                                        │ │ Builder  │   │
                                        │ └────────────┘   │
                                        │ ┌────────────┐   │
  ┌──────────┐  ┌──────────┐           │ │ Container  │   │
  │  Registry│  │  Local   │           │ │ Runtime    │   │
  │ (Hub,    │  │  Image   │◄─────────►│ │ (containerd│   │
  │  ECR,    │  │  Store   │  images   │ │  + runc)   │   │
  │  Harbor) │  │  (cache) │           │ └────────────┘   │
  └──────────┘  └──────────┘           │ ┌────────────┐   │
      ▲images                       │ │ Network    │   │
      │                             │ │ Driver     │   │
      │images/layers               │ └────────────┘   │
      └─────────────────────────────┴──────────────────┘
```

### How a `docker run` works

1. The CLI sends `POST /containers/create` to the daemon.
2. The daemon checks if the image exists locally; if not, it pulls layers from the registry.
3. The daemon creates a container filesystem (image layers + a thin writable top layer).
4. It sets up namespaces and cgroups for the container process.
5. It starts the process (the container's `ENTRYPOINT`/`CMD`).
6. The container runs until the process exits, unless restarted by policy.

### Rootless mode

By default, `dockerd` runs as root, which means the Docker daemon and containers run with root privileges on the host. **Rootless Docker** runs the daemon and containers as an unprivileged user using user namespaces and `rootlesskit`, reducing the impact of a container escape. Enable it with the Docker installation instructions or `dockerd-rootless.sh`.

```bash
# Check if rootless
docker info --format '{{.SecurityOptions}}' | grep rootless
```

> **Note:** Rootless mode has some limitations (e.g., port binding below 1024 requires extra setup, some storage drivers behave differently). Test before using in production.

---

## 5. Docker Images and the Layered Filesystem

A Docker image is not a single monolithic file. It is a **stack of read-only layers**, plus metadata (config, environment, entrypoint, labels).

### Layers

Every instruction in a Dockerfile that creates a filesystem change (`FROM`, `RUN`, `COPY`, `ADD`) produces a new layer. Layers are identified by a content hash (digest) and are **content-addressable**: identical layers are stored once and shared across images.

```
Final container filesystem
┌───────────────────────┐  ← thin writable layer (container layer)
│  container writes     │      (lost when container is removed)
├───────────────────────┤
│  Image layer N (RUN)  │  ← read-only
├───────────────────────┤
│  Image layer N-1      │  ← read-only
├───────────────────────┤
│     ...               │
├───────────────────────┤
│  Image layer 1 (RUN)  │  ← read-only
├───────────────────────┤
│  Base image (FROM)    │  ← read-only
└───────────────────────┘
```

### Image inspection commands

```bash
docker images                         # list local images
docker image inspect ubuntu:22.04     # low-level metadata (JSON)
docker history nginx:1.25             # show how each layer was created
docker image ls --digests             # show content digests
docker image prune                    # remove dangling (untagged) images
docker system prune -a                # remove unused images, networks, build cache
```

### Important image concepts

- **Dangling images:** images with no tag (`<none>:<none>`). They are usually leftover intermediate layers from rebuilds. Safe to prune.
- **Image digest:** a `sha256:...` identifier that uniquely identifies a specific image version. Use digests in production to guarantee immutability (`nginx@sha256:abc123...`).
- **Multi-architecture images:** a single image tag can point to different images for `linux/amd64`, `linux/arm64`, etc. Docker Desktop and most registries handle this transparently via a manifest list.

### Layer ordering matters

Docker caches layers. If a layer changes, all subsequent layers are rebuilt. Order Dockerfile instructions so that **things that change rarely come first** (base image, dependency installation) and **things that change often come last** (copying application source).

---

## 6. Writing Effective Dockerfiles

A Dockerfile is a text file with instructions that Docker executes to build an image. Each instruction creates a layer.

### Common instructions

| Instruction | Purpose | Example |
|-------------|---------|---------|
| `FROM` | Base image (required, first) | `FROM node:20-alpine` |
| `RUN` | Execute a command during build | `RUN npm ci` |
| `COPY` | Copy files from build context | `COPY package.json ./` |
| `ADD` | Like COPY, but can extract tar and fetch URLs | Prefer `COPY` |
| `CMD` | Default command to run (can be overridden) | `CMD ["node", "index.js"]` |
| `ENTRYPOINT` | Executable for the container (not easily overridden) | `ENTRYPOINT ["npm", "start"]` |
| `ENV` | Set environment variables | `ENV NODE_ENV=production` |
| `ARG` | Build-time variable | `ARG VERSION=1.0` |
| `WORKDIR` | Set working directory | `WORKDIR /app` |
| `EXPOSE` | Document port (documentation only) | `EXPOSE 3000` |
| `USER` | Switch to non-root user | `USER node` |
| `HEALTHCHECK` | Define a health check | `HEALTHCHECK CMD curl -f http://localhost:3000/health` |
| `LABEL` | Metadata labels | `LABEL maintainer="team@example.com"` |

### Example: Node.js Dockerfile

```dockerfile
# syntax=docker/dockerfile:1
FROM node:20-alpine AS base

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

# Install production dependencies only
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy application source
COPY . .

# Run as non-root user
USER node

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3000/health || exit 1

CMD ["node", "dist/main.js"]
```

### Dockerfile best practices

- **Use a `.dockerignore`** to exclude `node_modules`, `.git`, logs, and build output so they are not sent to the daemon or copied into the image.
- **Pin base image versions:** `FROM node:20.11.1-alpine`, not `node:latest`.
- **Combine related `RUN` commands** into one to reduce layer count, but split when it improves cache reuse.
- **Install dependencies before copying source** so dependency layers are cached when only source changes.
- **Run as a non-root user** (`USER node` or create a dedicated user). Avoid running containers as root.
- **Do not store secrets** in `ENV` or `ARG` values; they are baked into the image and visible via `docker inspect` / image history.
- **Use `HEALTHCHECK`** so orchestrators can detect unhealthy containers.
- **Prefer `COPY` over `ADD`** unless you need tar extraction or remote URL fetching.
- **Minimize image size** with small base images (alpine, distroless) and multi-stage builds.

---

## 7. Multi-Stage Builds

A multi-stage build uses multiple `FROM` statements in one Dockerfile. Each stage starts from a base image, and you copy only the artifacts you need from earlier stages into later ones. This produces small final images without build tools, compilers, or dependency caches.

### Why multi-stage builds matter

Without multi-stage builds, your production image contains the compiler, build cache, and dev dependencies — increasing size and attack surface. With multi-stage builds, the final image contains only the compiled binary and runtime dependencies.

### Example: Go application

```dockerfile
# syntax=docker/dockerfile:1
# Stage 1: build
FROM golang:1.22-alpine AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/app ./cmd/app

# Stage 2: run (distroless is minimal and secure)
FROM gcr.io/distroless/static-debian12:nonroot
WORKDIR /
COPY --from=builder /bin/app /bin/app
USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/bin/app"]
```

### Example: Node.js with build output

```dockerfile
# syntax=docker/dockerfile:1
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./
RUN npm ci --omit=dev
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
```

### Key rules

- Name stages with `AS <name>` and reference them in `COPY --from=<name>`.
- You can `COPY --from` from any previous stage, including images outside the current build (`COPY --from=nginx:1.25 /etc/nginx/nginx.conf /tmp/`).
- Build args are per-stage; redeclare `ARG` in each stage that needs it.
- Final image size is determined by the **last stage**, so make it as small as possible.

---

## 8. Running and Managing Containers

### `docker run` — create and start

```bash
# Foreground (attached); stops when you Ctrl+C
docker run nginx:1.25

# Detached (background)
docker run -d --name web -p 8080:80 nginx:1.25

# Remove automatically when it stops
docker run --rm -it ubuntu:22.04 bash

# Set environment variables and a mount
docker run -d --name db -e POSTGRES_PASSWORD=secret -v pgdata:/var/lib/postgresql postgres:15

# Limit resources
docker run -d --name worker --memory=512m --cpus=1.0 --pids-limit=50 myapp:1.0

# Restart policy
docker run -d --name web --restart=unless-stopped myapp:1.0
```

Common `docker run` flags:

| Flag | Meaning |
|------|---------|
| `-d` | Detached mode (run in background) |
| `--name` | Assign a name to the container |
| `-p HOST:CONTAINER` | Publish a container port to the host |
| `-P` | Publish all exposed ports to random host ports |
| `-e KEY=VAL` | Set an environment variable |
| `-v VOLUME:PATH` | Mount a volume or bind mount |
| `--rm` | Remove container on exit |
| `-it` | Interactive + TTY (for shells) |
| `--network` | Connect to a network |
| `--restart` | Restart policy (`no`, `on-failure`, `always`, `unless-stopped`) |
| `--memory`, `--cpus` | Resource limits |

### Container lifecycle commands

```bash
docker ps                     # running containers
docker ps -a                  # all containers (including stopped)
docker start <container>      # start a stopped container
docker stop <container>       # graceful stop (SIGTERM, then SIGKILL after grace)
docker kill <container>       # immediate SIGKILL
docker restart <container>    # stop then start
docker rm <container>         # remove a stopped container
docker rm -f <container>      # force remove a running container
docker exec -it <container> sh   # run a command in a running container
docker logs <container>       # show container logs
docker inspect <container>    # low-level container metadata (JSON)
docker stats                  # live resource usage (CPU, memory, network, block I/O)
docker events                 # real-time daemon events
```

### Executing commands in a running container

```bash
docker exec -d web mkdir /tmp/test          # detached command
docker exec -it web sh                      # interactive shell
docker exec web ps aux                      # list processes
docker exec -u root web apt-get update      # run as a different user
```

> **Prefer `docker exec` over `docker attach`.** `attach` connects to the container's main process stdin/stdout; detaching can accidentally stop the container. `exec` starts a separate process and is safe.

---

## 9. Container Networking

By default, Docker creates a **bridge network** on the host. Containers on the same user-defined bridge can resolve each other by container name via Docker's embedded DNS server.

### Network drivers

| Driver | Use case |
|--------|----------|
| `bridge` | Default. Containers on the same host communicate via internal bridge. |
| `host` | Container shares the host's network stack (no isolation). |
| `none` | No network interface; fully isolated. |
| `overlay` | Multi-host networking (Swarm); containers on different hosts communicate. |
| `macvlan` | Container gets its own MAC address and appears as a physical device on the network. |

### Port publishing

Containers are isolated from the host network. To reach a container from outside, publish a port:

```bash
# Publish container port 80 to host port 8080
docker run -d -p 8080:80 nginx:1.25

# Publish all EXPOSEd ports to random high ports
docker run -d -P nginx:1.25
```

### User-defined bridge network (recommended)

```bash
docker network create --driver bridge app-net

docker run -d --name db --network app-net postgres:15
docker run -d --name web --network app-net -p 8080:80 myapp:1.0

# Containers on app-net can reach each other by name:
docker exec web ping db
docker exec web curl http://db:5432
```

```
User-defined bridge network (app-net)
┌─────────────┐        ┌─────────────┐
│   web       │────────│     db      │
│ (myapp:1.0) │  DNS:  │ (postgres:15)│
│ port 8080   │────────│ port 5432   │
└──────┬──────┘        └──────┬──────┘
       │                      │
       └──── bridge (app-net) ┘
             DNS: web → IP, db → IP
```

### Network inspection

```bash
docker network ls
docker network inspect app-net
docker network connect app-net <container>
docker network disconnect app-net <container>
docker network rm app-net
```

### DNS and service discovery

Docker's embedded DNS (at `127.0.0.11` inside containers) resolves container names on user-defined networks. On the default `bridge` network, containers can only reach each other by IP unless you use legacy `--link` (deprecated). Always use user-defined networks for multi-container apps.

---

## 10. Volumes, Bind Mounts, and tmpfs

Containers are ephemeral: any data written to the container's writable layer is lost when the container is removed. To persist or share data, use volumes, bind mounts, or tmpfs mounts.

### Mount types

| Type | Storage location | Managed by Docker | Best for |
|------|-----------------|-------------------|----------|
| **Volume** | Docker-managed area on host (`/var/lib/docker/volumes/...`) | Yes | Databases, persistent app state, shared data between containers |
| **Bind mount** | Any host path you specify | No | Development (mount source code), config files |
| **tmpfs mount** | Host memory (RAM) | No | Temporary non-sensitive data (cache, secrets in memory) |
| **named pipe** | Windows only | No | Windows-specific IPC |

### Volume commands

```bash
docker volume create pgdata
docker volume ls
docker volume inspect pgdata
docker volume rm pgdata
docker run -d --name db -v pgdata:/var/lib/postgresql postgres:15
```

### Examples

```bash
# Named volume (persistent, Docker-managed)
docker run -d --name db -v pgdata:/var/lib/postgresql -e POSTGRES_PASSWORD=secret postgres:15

# Bind mount (host path → container path) — great for development
docker run -d --name web -v "$(pwd)/src:/app/src" -p 3000:3000 myapp:dev

# tmpfs mount (in-memory, cleared on stop)
docker run --rm --tmpfs /app/cache:noexec,nosuid,size=100m myapp:1.0

# Read-only bind mount (config)
docker run -d --name web -v "$(pwd)/nginx.conf:/etc/nginx/nginx.conf:ro" nginx:1.25
```

### Volume best practices

- Use **named volumes** for database data and persistent application state.
- Use **bind mounts** in development for hot-reloading source code; avoid them in production (host-path coupling, security).
- Use **tmpfs** for scratch data that should never touch disk.
- Back up volumes with `docker run --rm -v pgdata:/data -v $(pwd):/backup alpine tar czf /backup/pgdata.tar.gz -C /data .`
- Never rely on the container writable layer for persistent data.

---

## 11. Docker Compose

**Docker Compose** is a tool for defining and running multi-container Docker applications. You describe services, networks, and volumes in a `compose.yml` (or legacy `docker-compose.yml`) file, then start the whole stack with one command.

### Compose file example

```yaml
# compose.yml
services:
  web:
    build: .
    ports:
      - "8080:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgres://app:secret@db:5432/app
    depends_on:
      - db
    networks:
      - app-net
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:3000/health"]
      interval: 30s
      timeout: 3s
      retries: 3

  db:
    image: postgres:15-alpine
    environment:
      - POSTGRES_USER=app
      - POSTGRES_PASSWORD=secret
      - POSTGRES_DB=app
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks:
      - app-net
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    networks:
      - app-net
    restart: unless-stopped

networks:
  app-net:
    driver: bridge

volumes:
  pgdata:
```

### Common Compose commands

```bash
docker compose up -d          # build (if needed) and start all services in background
docker compose up --build     # force rebuild images
docker compose ps             # list containers in the project
docker compose logs -f        # follow logs from all services
docker compose logs web       # logs for one service
docker compose exec web sh    # shell into a service container
docker compose stop           # stop services without removing
docker compose down           # stop and remove containers, networks
docker compose down -v        # also remove named volumes
docker compose build          # build service images
docker compose pull           # pull service images
```

### Compose concepts

- **Project name:** derived from the directory containing `compose.yml` (override with `--project-name` or `COMPOSE_PROJECT_NAME`). Container names are prefixed with it.
- **`depends_on`:** controls startup order, but does **not** wait for a service to be "ready." Use healthchecks and application-level retries instead.
- **Profiles:** enable optional services (`docker compose --profile monitor up`).
- **Override files:** `compose.override.yml` is merged automatically; useful for environment-specific tweaks without editing the base file.

> **Caveat:** Compose is excellent for development and single-host production, but it is not a cluster orchestrator. For multi-host, self-healing, rollout orchestration, use Kubernetes or Docker Swarm.

---

## 12. Container Registries

A **container registry** stores and distributes Docker images. You push images to a registry and pull them to run them elsewhere.

### Common registries

| Registry | Type | Notes |
|--------|------|-------|
| Docker Hub | Public SaaS | Default registry; free public repos, paid private repos |
| Amazon ECR | Managed (AWS) | Integrated with IAM; good for AWS workloads |
| Google Artifact Registry / GCR | Managed (GCP) | Supports multiple artifact formats |
| Azure Container Registry | Managed (Azure) | Integrated with Azure AD |
| Harbor | Self-hosted | Open source; vulnerability scanning, replication, RBAC |
| GitLab Container Registry | Integrated | Tied to GitLab projects |
| Red Hat Quay | Self-hosted/SaaS | Enterprise registry with security features |

### Image naming and tags

```
[REGISTRYHOST/][USERNAME/]NAME[:TAG]
```

Examples:
- `nginx:1.25` → Docker Hub `library/nginx`, tag `1.25`
- `myorg/webapp:1.4.2` → Docker Hub user/org `myorg`
- `123456789012.dkr.ecr.us-east-1.amazonaws.com/myapp:abc123` → AWS ECR
- `registry.example.com/myapp@sha256:abcd1234...` → digest reference (immutable)

### Authentication and push/pull

```bash
# Login to a registry
docker login            # Docker Hub (interactive)
docker login registry.example.com   # private registry
docker login -u AWS -p $(aws ecr get-login-password --region us-east-1) \
  123456789012.dkr.ecr.us-east-1.amazonaws.com   # AWS ECR

# Tag an image for a registry
docker build -t myapp:1.0 .
docker tag myapp:1.0 registry.example.com/myapp:1.0

# Push
docker push registry.example.com/myapp:1.0

# Pull and run
docker pull registry.example.com/myapp:1.0
docker run -d -p 8080:80 registry.example.com/myapp:1.0
```

### Tags and immutability

- **Avoid `latest` in production.** `latest` is mutable and ambiguous; a deploy can silently pick up a new image. Pin by version tag or, better, by digest (`myapp@sha256:...`).
- Use **semantic versioning** for release images (`1.4.2`) and **commit SHA** for CI images (`myapp:sha-abc123`).
- Configure registries to make tags immutable where possible, so a published tag cannot be overwritten.

---

## 13. Image Security and Vulnerability Scanning

Image security starts with the image contents and extends to how it is built and run.

### Build a secure image

- Use minimal base images: `distroless`, `alpine`, or `scratch` (for static binaries). Fewer packages = fewer vulnerabilities.
- Run as a non-root user (`USER 1000` or a named user). Many official images provide a non-root user (e.g., `node`, `postgres`).
- Never `apt-get upgrade` blindly in production images without pinning; prefer predictable base images and rebuild regularly.
- Do not bake secrets into the image (`ENV`, `ARG`, `COPY` of `.env`). Use Docker secrets, environment injection at runtime, or a secrets manager.
- Use `.dockerignore` to avoid leaking source files, credentials, or build artifacts.

### BuildKit secrets (recommended for build-time secrets)

```dockerfile
# syntax=docker/dockerfile:1
FROM alpine:3.20
RUN --mount=type=secret,id=mysecret \
    apk add --no-cache curl && \
    curl -H "Authorization: Bearer $(cat /run/secrets/mysecret)" https://internal.example.com/artifact
```

```bash
docker build --secret id=mysecret,local=./secret.txt -t myapp:1.0 .
```

### Scanning tools

| Tool | Type | Notes |
|------|------|-------|
| **Trivy** | Image + FS scanner | Simple, fast, scans OS packages and language deps |
| **Grype** | Image scanner | Anchore project; good CVE matching |
| **Snyk** | Commercial | Broad language + IAC coverage |
| **Clair** | Self-hosted | CoreOS/Red Hat; API-based scanning |
| **Docker Scout** | Docker-native | Integrated into Docker Desktop/Hub |

```bash
# Trivy scan an image
trivy image myapp:1.0

# Grype scan an image
grype myapp:1.0

# Scan a Dockerfile
trivy config Dockerfile
```

### Image signing and supply-chain security

- Sign images with **cosign** (Sigstore) and verify signatures at deployment time.
- Generate an **SBOM** (Software Bill of Materials) for each image (Syft, `docker scout sbom`) to know exactly what is inside.
- Use **policy as code** (OPA/Kyverno) to block unsigned or vulnerable images from running.

### Runtime hardening

- Use **rootless Docker** where possible.
- Apply seccomp, AppArmor, or SELinux profiles to restrict syscalls.
- Drop Linux capabilities: `--cap-drop=ALL --cap-add=NET_BIND_SERVICE`.
- Run with a read-only root filesystem where feasible: `--read-only` + tmpfs for `/tmp`.

```bash
docker run -d --name web \
  --cap-drop=ALL \
  --cap-add=NET_BIND_SERVICE \
  --read-only \
  --tmpfs /tmp:noexec,nosuid,size=100m \
  --user 1000:1000 \
  myapp:1.0
```

---

## 14. Docker and CI/CD

Docker images are the standard artifact in modern CI/CD pipelines: build the image in CI, scan it, push it to a registry, and deploy it across environments.

### Pipeline flow

```
Commit  →  CI builds image  →  Scan (Trivy/Snyk)  →  Push to registry
                                                             ↓
                                                      Deploy dev → staging → prod
                                                      (same immutable image promoted)
```

### Principles

- **Build once, promote many.** Build the image once in CI and push it. Deploy the **same image digest** to dev, staging, and production; only environment configuration changes.
- **Scan before push.** Fail the pipeline if critical vulnerabilities are found.
- **Cache layers.** CI runners should cache `~/` or layer caches (GitHub Actions `actions/setup-node`, Docker `cache-from`/`cache-to`, BuildKit cache) to speed up builds.
- **Use OIDC** for cloud registry authentication instead of long-lived IAM keys.
- **Generate SBOMs** as a pipeline artifact for compliance.

### GitHub Actions example: build, scan, push

```yaml
name: Build and push Docker image

on:
  push:
    branches: [ main ]
  pull_request:

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
      security-events: write

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Log in to registry
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Extract metadata
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ghcr.io/${{ github.repository }}
          tags: |
            type=sha
            type=ref,event=branch
            type=semver,pattern={{version}}

      - name: Build and push
        uses: docker/build-push-action@v6
        with:
          context: .
          push: ${{ github.event_name != 'pull_request' }}
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

      - name: Run Trivy vulnerability scanner
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: ghcr.io/${{ github.repository }}:${{ steps.meta.outputs.version }}
          format: table
          exit-code: '1'
          severity: CRITICAL,HIGH
```

### Docker-in-Docker (DinD)

Running Docker inside a CI container (e.g., GitLab CI `docker:dind` service) lets you build images inside the pipeline. It requires privileged mode and adds complexity/security considerations. Where possible, use **rootless BuildKit** or a dedicated build service (Cloud Build, Kaniko, Buildah) instead of DinD.

---

## 15. Running Containers in Production

### Resource limits

Always set limits so a single container cannot starve the host:

```bash
docker run -d --name web \
  --memory=512m \
  --memory-swap=512m \
  --cpus=1.0 \
  --pids-limit=100 \
  --restart=unless-stopped \
  myapp:1.0
```

- `--memory` / `--memory-swap`: hard memory limit.
- `--cpus`: CPU quota (e.g., `1.0` = one full CPU).
- `--pids-limit`: max processes (protects against fork bombs).
- `--blkio-weight`: block I/O weight (less commonly used).

### Restart policies

| Policy | Behavior |
|--------|----------|
| `no` | Do not restart (default) |
| `on-failure[:N]` | Restart if exit code non-zero, max N attempts |
| `always` | Always restart, including on daemon restart |
| `unless-stopped` | Always restart unless explicitly stopped |

### Health checks

Define a `HEALTHCHECK` in the Dockerfile so orchestrators and load balancers know when a container is ready:

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3000/health || exit 1
```

```bash
docker inspect --format='{{.State.Health.Status}}' web
```

### Logging

Docker captures `stdout`/`stderr` of the container main process. Configure a logging driver:

```bash
docker run -d --name web \
  --log-driver json-file \
  --log-opt max-size=10m \
  --log-opt max-file=3 \
  myapp:1.0
```

In production, forward logs to a central system (ELK, Loki, Datadog, CloudWatch) rather than reading them with `docker logs`.

### Single host vs orchestrator

- **Single host with Compose:** fine for simple, single-server deployments and development.
- **Docker Swarm:** native Docker orchestration; simpler than Kubernetes but less widely adopted.
- **Kubernetes:** the industry standard for container orchestration at scale (self-healing, rollouts, service discovery, auto-scaling). Most production container workloads run on Kubernetes.

### Docker secrets and configs (Swarm mode)

In Swarm, use `docker secret` and `docker config` instead of environment variables for sensitive data:

```bash
echo "supersecret" | docker secret create db_password -
docker service create --name db --secret db_secret postgres:15
```

The secret is mounted as a tmpfs file at `/run/secrets/db_secret` inside the container.

---

## 16. Troubleshooting Docker

### Diagnostic toolkit

```bash
docker ps -a                      # see all containers and their states
docker logs <container>           # stdout/stderr
docker logs --tail 100 -f <container>  # follow recent logs
docker inspect <container>        # full JSON config + state
docker exec -it <container> sh    # shell into running container
docker stats                      # live CPU/memory/IO
docker events                     # daemon event stream
docker system df                  # disk usage of images, containers, volumes, build cache
docker system prune               # clean up unused resources
docker network inspect <net>      # network details
docker volume inspect <vol>       # volume details
```

### Common problems and fixes

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| Container exits immediately | Main process finished (no long-running process) or entrypoint error | Check `docker logs`; ensure `ENTRYPOINT`/`CMD` runs a foreground process |
| `port already allocated` | Host port already in use | Change host port (`-p 8081:80`) or stop the conflicting process |
| `OOMKilled` | Container exceeded memory limit | Raise `--memory` or fix memory leak in app |
| `permission denied` on volume | Host file ownership/permissions mismatch | Run container as matching UID, or adjust host path permissions |
| `image pull failed` | Network, auth, or wrong image name | `docker login`; verify image name/tag/registry |
| DNS resolution failure | Container on default `bridge` network | Use a user-defined network so Docker DNS works |
| Slow build | No layer cache, copying source too early | Reorder Dockerfile; use `.dockerignore`; enable BuildKit cache |
| High disk usage by Docker | Dangling images, old volumes, build cache | `docker system prune -a --volumes` |

### Inspect example

```bash
docker inspect --format='{{.NetworkSettings.IPAddress}}' web
docker inspect --format='{{.HostConfig.Memory}}' web
docker inspect --format='{{json .State}}' web
```

### Reading events

```bash
docker events --filter 'event=die' --filter 'event=start' --since 1h
```

---

## 17. Docker Best Practices Checklist

### Image & build

- [ ] Pin base image versions (digest or exact tag).
- [ ] Use `.dockerignore` to exclude unnecessary files.
- [ ] Order Dockerfile instructions for cache efficiency.
- [ ] Use multi-stage builds to keep final images small.
- [ ] Run as a non-root user (`USER`).
- [ ] Add a `HEALTHCHECK`.
- [ ] Never store secrets in `ENV`, `ARG`, or `COPY`.
- [ ] Scan images with Trivy/Grype/Snyk before publishing.

### Runtime

- [ ] Set memory and CPU limits.
- [ ] Set a restart policy (`unless-stopped` for most services).
- [ ] Use named volumes for persistent data; bind mounts only for dev.
- [ ] Use user-defined bridge networks for multi-container apps.
- [ ] Prefer `docker exec` over `docker attach`.
- [ ] Forward container logs to centralized logging.

### CI/CD & registry

- [ ] Build the image once; promote the same digest across environments.
- [ ] Pin production deployments by digest, not `latest`.
- [ ] Fail the pipeline on critical vulnerabilities.
- [ ] Sign images (cosign/Sigstore) and generate SBOMs.
- [ ] Use OIDC or short-lived tokens for registry authentication.

---

## 18. Practical Examples

### 18.1 Minimal production-ready Node.js app

`Dockerfile`:
```dockerfile
# syntax=docker/dockerfile:1
FROM node:20-alpine AS base
WORKDIR /app
ENV NODE_ENV=production PORT=3000

# Dependencies layer (cached unless package files change)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Application code
COPY . .
RUN npm run build

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q -t 1 --spider http://localhost:3000/health || exit 1
CMD ["node", "dist/main.js"]
```

`.dockerignore`:
```
node_modules
npm-debug.log
.git
.gitignore
Dockerfile
.dockerignore
README.md
coverage
dist
.env
.env.local
```

Build and run:
```bash
docker build -t myapp:1.0.0 .
docker run -d --name myapp -p 8080:3000 --restart=unless-stopped \
  --memory=512m --cpus=0.5 myapp:1.0.0
docker logs myapp
```

### 18.2 Multi-stage Go build

```dockerfile
# syntax=docker/dockerfile:1
FROM golang:1.22-alpine AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/app ./cmd/app

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=builder /bin/app /bin/app
USER nonroot:nonroot
EXPOSE 8080
ENTRYPOINT ["/bin/app"]
```

Build:
```bash
docker build -t myapp:1.0.0 .
```

### 18.3 Docker Compose with web, database, and cache

```yaml
services:
  web:
    build: .
    ports: ["8080:3000"]
    depends_on:
      - db
      - redis
    environment:
      DATABASE_URL: postgres://app:secret@db:5432/app
      REDIS_URL: redis://redis:6379/0
    networks: [app]
    restart: unless-stopped
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: app
    volumes: [pgdata:/var/lib/postgresql/data]
    networks: [app]
    restart: unless-stopped
  redis:
    image: redis:7-alpine
    networks: [app]
    restart: unless-stopped
networks: { app: { driver: bridge } }
volumes: { pgdata: {} }
```

```bash
docker compose up -d
docker compose ps
docker compose logs -f web
docker compose down -v
```

### 18.4 Inspecting a running container

```bash
docker exec -it web sh
# inside the container:
ps aux
cat /etc/os-release
curl -f http://localhost:3000/health
exit
```

---

## 19. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is a container?**
**A:** A container is a standardized unit of software that packages an application together with its dependencies (runtime, libraries, config) so it runs reliably and identically across different computing environments. Containers share the host OS kernel but are isolated from each other using Linux namespaces and cgroups.

---

**Q2. What is Docker?**
**A:** Docker is a platform for building, shipping, and running containerized applications. It consists of Docker Engine (the daemon and CLI), a format for images, a way to run containers, and tools like Docker Compose and registries such as Docker Hub.

---

**Q3. What is the difference between a Docker image and a Docker container?**
**A:** An image is a read-only template used to create containers. A container is a running instance of an image. Think of the image as a class and the container as an object, or the image as a frozen disk and the container as a booted system.

---

**Q4. What is a Dockerfile?**
**A:** A Dockerfile is a text file containing instructions (`FROM`, `RUN`, `COPY`, `CMD`, etc.) that Docker executes to build an image. Each instruction typically creates a new filesystem layer.

---

**Q5. What is a container registry?**
**A:** A registry is a service that stores and distributes Docker images. Examples include Docker Hub, Amazon ECR, Google Artifact Registry, Azure Container Registry, and Harbor. You push images to a registry and pull them to run them on other hosts.

---

**Q6. What does `docker run` do?**
**A:** `docker run` creates and starts a container from an image. If the image is not present locally, Docker pulls it from a registry first. It combines `docker create` and `docker start` in one step.

---

**Q7. What is the difference between a volume and a bind mount?**
**A:** A volume is managed by Docker and stored in a Docker-managed area of the host (best for databases and persistent state). A bind mount maps an arbitrary host path into the container (best for development, e.g., mounting source code), but it couples the container to the host filesystem.

---

**Q8. What is Docker Compose used for?**
**A:** Docker Compose defines and runs multi-container applications using a YAML file (`compose.yml`). With one command (`docker compose up`) you can start all services, networks, and volumes described in the file.

---

**Q9. What does `docker ps` show?**
**A:** `docker ps` lists running containers. With `-a` (`docker ps -a`) it lists all containers, including stopped ones. It shows container ID, image, command, creation time, status, ports, and names.

---

**Q10. What is a tag in Docker?**
**A:** A tag is a label applied to an image to identify a version (e.g., `nginx:1.25`, `myapp:sha-abc123`). Tags are mutable pointers; for immutability use image digests (`sha256:...`) instead.

---

**Q11. Why should you avoid the `latest` tag in production?**
**A:** `latest` is mutable and ambiguous — it can point to different image contents over time, so a redeploy might silently start a new, untested version. Production deployments should pin an exact version tag or an image digest.

---

**Q12. What is a non-root user and why use one in a container?**
**A:** A non-root user is a container process that runs with a UID other than 0. Running as root inside a container increases risk: if an attacker escapes the container, they have root privileges on the host. The `USER` directive in a Dockerfile switches to a non-root user.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. How do containers differ from virtual machines?**
**A:** VMs virtualize hardware and run a full guest OS per VM, which is heavy and slow to start. Containers virtualize the operating system, share the host kernel, and isolate via namespaces/cgroups, making them lightweight, fast to start, and dense. VMs offer stronger isolation (hardware-enforced) and can run different OS kernels; containers are more efficient but share kernel risk.

---

**Q14. What are Docker layers and how does caching work?**
**A:** Each filesystem-changing Dockerfile instruction (`RUN`, `COPY`, `ADD`) creates a read-only layer. Docker caches layers by their content hash. If an instruction and its inputs haven't changed, Docker reuses the cached layer instead of re-executing it. Changing an early instruction invalidates that layer and every layer after it, so order infrequently-changing instructions first.

---

**Q15. How does Docker networking work by default?**
**A:** Docker creates a default bridge network. Containers on user-defined bridge networks can reach each other by container name via Docker's embedded DNS. To reach a container from outside, publish a port (`-p host:container`). On the default legacy bridge network, name-based DNS does not work; use user-defined networks instead.

---

**Q16. How do you persist data in Docker?**
**A:** Use named volumes (Docker-managed, best for databases and persistent state), bind mounts (host path, best for dev), or tmpfs mounts (in-memory, for scratch data). Data written to the container's writable layer is lost when the container is removed.

---

**Q17. What is a multi-stage build and why use it?**
**A:** A multi-stage build uses multiple `FROM` statements in one Dockerfile and copies only needed artifacts from earlier stages into the final stage. It produces small, secure production images without build tools, compilers, or dependency caches.

---

**Q18. How do you limit container resources?**
**A:** Use `docker run` flags: `--memory` and `--memory-swap` for memory, `--cpus` for CPU, and `--pids-limit` for the maximum number of processes. These prevent a single container from starving the host.

---

**Q19. What are Docker restart policies?**
**A:** `no` (default, never restart), `on-failure[:N]` (restart if the process exits non-zero, up to N times), `always` (always restart, including after daemon restart), and `unless-stopped` (always restart unless explicitly stopped).

---

**Q20. How does a Docker health check work?**
**A:** A `HEALTHCHECK` in a Dockerfile defines a command Docker runs periodically inside the container. If the command fails repeatedly, the container is marked unhealthy. Orchestrators and load balancers use this status to route traffic and restart failing containers.

---

**Q21. How do you pass environment variables to a container?**
**A:** Use the `-e KEY=VAL` flag with `docker run`, an `environment:` section in Compose, or an `--env-file`. Variables are available to the container process. Do not use them for secrets; they are visible via `docker inspect`.

---

**Q22. How do you execute a command inside a running container?**
**A:** Use `docker exec <container> <command>`. For an interactive shell, use `docker exec -it <container> sh` or `bash`. `exec` starts a new process and does not risk stopping the container like `docker attach` can.

---

**Q23. What is `.dockerignore` and why use it?**
**A:** `.dockerignore` lists files and directories to exclude from the build context sent to the Docker daemon. It keeps images smaller, prevents leaking secrets or `node_modules` into images, and speeds up builds by reducing context size.

---

**Q24. How do you view container logs?**
**A:** Use `docker logs <container>`. Add `-f` to follow logs in real time and `--tail N` to show the last N lines. Docker captures the container's `stdout` and `stderr`.

---

**Q25. How do you remove unused Docker resources?**
**A:** `docker system prune` removes stopped containers, unused networks, dangling images, and build cache. `docker system prune -a` also removes all unused images. Add `--volumes` to remove anonymous volumes. Use with care: it deletes data not attached to a running container.

---

**Q26. How do you inspect a container's low-level configuration?**
**A:** `docker inspect <container>` returns JSON with the container's config, network settings, mounts, state, and logs path. You can format the output with `--format`, e.g., `docker inspect --format='{{.State.Health.Status}}' <container>`.

---

**Q27. What is an image digest?**
**A:** An image digest is a content-addressable identifier (`sha256:...`) that uniquely and immutably identifies a specific image version. Unlike tags, digests cannot change, so they are the safest way to reference an image in production deployments.

---

**Q28. How do you build an image with BuildKit?**
**A:** BuildKit is the modern Docker image builder (enabled by default in recent Docker). It supports features like build cache export/import, `--secret`, multi-platform builds, and `docker buildx`. Use `docker buildx build` instead of the legacy `docker build` for advanced scenarios.

---

**Q29. How do you share data between two containers?**
**A:** Mount the same named volume into both containers (e.g., `-v shared-data:/data` on each). Both containers can then read/write `/data`. Alternatively, one container can produce output and another consume it via a pipeline over the network, but a shared volume is the simplest filesystem-level approach.

---

**Q30. What is rootless Docker and when should you use it?**
**A:** Rootless Docker runs the daemon and containers as a non-root user using user namespaces, reducing the risk of host compromise if a container escapes. Use it where daemon root access is undesirable. Trade-offs: ports below 1024 need extra setup, some storage drivers behave differently, and it may not support every feature.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do Linux namespaces and cgroups enable containers?**
**A:** Namespaces isolate what a process can see (PID, network, mount, UTS, IPC, user), giving each container its own view of processes, network stack, filesystem, and hostname. Cgroups limit and account for the resources (CPU, memory, I/O, pids) a group of processes can consume. Together they make container isolation and resource control possible.

---

**Q32. How does the Docker client–daemon model work?**
**A:** The `docker` CLI is a client that sends REST API requests to `dockerd` (the daemon), usually over a Unix socket (`/var/run/docker.sock`). The daemon performs the actual work: pulling images, building, creating containers, managing networks and volumes. Because of this split, the CLI and daemon can run on different hosts via `DOCKER_HOST`.

---

**Q33. What is the container writable layer and why is it ephemeral?**
**A:** When a container starts, Docker adds a thin writable layer on top of the read-only image layers. All writes go there (copy-on-write). When the container is deleted, the writable layer is deleted too. That is why container-internal data is ephemeral; use volumes for persistence.

---

**Q34. How does Docker handle image layer caching in CI?**
**A:** Docker reuses layers whose inputs haven't changed. In CI, where each job often starts with a clean workspace, caches are lost unless you explicitly save/restore them. Tools like GitHub Actions cache, BuildKit `cache-from`/`cache-to` (`type=gha`, `type=registry`), or a local registry mirror preserve layers across pipeline runs.

---

**Q35. How do you secure the Docker daemon?**
**A:** Protect the daemon socket (it is root-equivalent access), run rootless where possible, restrict who can access `/var/run/docker.sock`, use TLS for remote daemon connections, authenticate to registries via OIDC/short-lived tokens, and run containers with dropped capabilities, seccomp/AppArmor profiles, and non-root users.

---

**Q36. What is an SBOM and why does it matter for container images?**
**A:** An SBOM (Software Bill of Materials) is a machine-readable inventory of all packages, libraries, and dependencies inside an image (formats: SPDX, CycloneDX). It lets you quickly know whether an image is affected by a newly disclosed vulnerability and supports supply-chain compliance. Generate with Syft, `docker scout sbom`, or Trivy.

---

**Q37. How do you sign and verify container images?**
**A:** Sign images with `cosign` (Sigstore) after building and pushing. At deployment time, verify the signature before running the image. Combine with policy engines (OPA/Kyverno) to admit only signed, scanned images into the cluster. This protects against tampered images in the supply chain.

---

**Q38. How does Docker DNS work on user-defined networks?**
**A:** Docker runs an embedded DNS server at `127.0.0.11` inside each container on a user-defined network. It resolves container names on that network to their container IPs. This enables service discovery without hardcoding IPs. The default `bridge` network does not provide this name resolution (use `--link`, which is deprecated, or switch to user-defined networks).

---

**Q39. How do you troubleshoot an `OOMKilled` container?**
**A:** `OOMKilled` means the container exceeded its memory limit and the kernel killed its process. Check `docker stats` and `docker inspect` for memory usage vs limit. Fix by increasing `--memory`, fixing a memory leak in the application, or reducing the app's memory footprint (e.g., lower JVM heap, fewer concurrent workers).

---

**Q40. How do you decide between `docker run` and Docker Compose for deploying an app?**
**A:** Use `docker run` for a single container or quick tests. Use Docker Compose for multi-container applications (web + db + cache) because it declaratively defines services, networks, volumes, and environment in one file and manages them together. For multi-host orchestration and self-healing, use Kubernetes or Swarm instead.

---

**Q41. What is the difference between `CMD` and `ENTRYPOINT`?**
**A:** `ENTRYPOINT` defines the executable that runs when the container starts and is not easily overridden by `docker run` arguments. `CMD` provides default arguments to the `ENTRYPOINT` (or a default command if there is no `ENTRYPOINT`) and can be overridden by arguments passed to `docker run`. A common pattern is `ENTRYPOINT ["executable"]` with `CMD ["default-arg"]`.

---

**Q42. How do you promote the same image across dev, staging, and production?**
**A:** Build the image once in CI, tag it with an immutable digest or version tag, push to a registry, and deploy that exact image reference to each environment. Only environment-specific configuration (env vars, config maps, secrets) changes between environments. Never rebuild the image per environment.

---

### 🧪 Scenario-Based (≥ 5)

**Q43. Your CI pipeline builds a Docker image every commit, but builds are slow (15+ minutes). How do you speed it up?**
**A:**
1. **Profile the build:** run `docker build` with `DOCKER_BUILDKIT=1` and look at per-stage timing; identify the slowest `RUN`/`COPY` steps.
2. **Reorder the Dockerfile:** put dependency installation (`npm ci`, `go mod download`, `pip install`) before copying application source so dependency layers are cached when only code changes.
3. **Add `.dockerignore`** to exclude `node_modules`, `.git`, build output, and logs from the context.
4. **Enable layer caching:** use BuildKit cache export/import (`cache-from`/`cache-to` to a registry or GitHub Actions cache) so dependencies persist across pipeline runs.
5. **Use multi-stage builds** so the final stage is small and fast to push.
6. **Build only what changed:** in a monorepo, detect affected services and build only those images.
7. **Target < 5 min** for the image build step in PR pipelines; push heavier scans (E2E, full vuln scans) to a nightly or merge queue.

---

**Q44. A container keeps exiting with code 137 right after start. How do you investigate?**
**A:**
1. `docker ps -a` — confirm the container status and exit code (137 = `SIGKILL`, typically OOM).
2. `docker logs <container>` — look for application errors or out-of-memory messages before the kill.
3. `docker inspect --format='{{.HostConfig.Memory}} {{.State.OOMKilled}}' <container>` — confirm a memory limit is set and `OOMKilled` is true.
4. `docker stats` — check memory usage of similar containers.
5. **Fix:** raise `--memory`, remove an overly restrictive limit, or fix a memory leak/unbounded allocation in the app (e.g., set `NODE_OPTIONS=--max-old-space-size`, JVM `-Xmx`, worker limits).
6. Restart the container and verify it stays up; add monitoring/alerting on memory usage.

---

**Q45. You need to deploy the same web application to dev, staging, and production with different database credentials. How do you structure the Docker workflow?**
**A:**
1. Build the app image **once** in CI and push it with an immutable tag/digest (e.g., `registry.example.com/app@sha256:...`).
2. Use **one image reference** across all environments; do not rebuild per environment.
3. Inject environment-specific configuration at runtime, not build time:
   - Dev/staging: `docker run -e DATABASE_URL=...` or a Compose override file.
   - Production: Kubernetes ConfigMaps/Secrets, Docker Swarm secrets/configs, or a secrets manager.
4. Never put credentials in the Dockerfile (`ENV`, `ARG`) or commit them to the repo.
5. Use a health check and restart policy consistently across environments.

---

**Q46. A developer mounted a bind mount from their laptop into a container (`-v /Users/me/code:/app`) and it works locally but fails in CI/production. How do you resolve this?**
**A:**
1. Recognize that bind mounts couple the container to a specific host path and are unsuitable for production.
2. Replace the bind mount with a **named volume** for persistent data, or copy the code into the image via `COPY` in the Dockerfile.
3. For development hot-reloading, keep the bind mount in a Compose override file used only locally (`compose.override.yml`), not in the base `compose.yml`.
4. In CI/production, build the code into the image (`COPY . .`) so the artifact is self-contained and portable.

---

**Q47. You want to run Docker inside a Kubernetes pod to build images as part of a CI job. What are the risks and alternatives?**
**A:**
- **Risks:** Docker-in-Docker (DinD) requires privileged mode, which weakens pod isolation; managing the Docker daemon inside a pod adds complexity; socket mounting (`/var/run/docker.sock`) from the host gives the pod root-equivalent access to the host.
- **Alternatives:** Use **kaniko**, **buildah**, or **Cloud Build** to build images without a daemon; use a dedicated CI build service; or use rootless BuildKit inside an unprivileged container if Docker-in-Docker is absolutely required (with seccomp/AppArmor hardening).

---

**Q48. A newly deployed image contains a critical vulnerability. How do you roll back and prevent recurrence?**
**A:**
1. **Roll back immediately:** redeploy the previous known-good image digest/tag (blue-green flip, canary abort, or `kubectl rollout undo` / Compose `docker compose up` with the old image).
2. Verify traffic is serving the healthy version and monitor error rates.
3. **Investigate:** check which image tag/digest was deployed, when it was pushed, and whether the pipeline's vulnerability scan failed or was bypassed.
4. **Fix:** patch the dependency in the source, rebuild, re-scan, and push a new image.
5. **Prevent recurrence:** enforce a pipeline quality gate that fails on critical/high CVEs before push; require image signing; pin production images by digest; generate and review SBOMs; add the vulnerable package to a deny-list.

---

## 20. Glossary

| Term | Meaning |
|------|---------|
| **Bind mount** | Mounting an arbitrary host path into a container; not Docker-managed. |
| **Bridge network** | Default Docker network driver allowing containers on the same host to communicate. |
| **Container** | A runnable instance of a Docker image; isolated user-space process group. |
| **Container registry** | Service that stores and distributes Docker images (e.g., Docker Hub, ECR). |
| **cgroups** | Linux kernel feature that limits and accounts for resource usage by process groups. |
| **Docker Compose** | Tool to define and run multi-container applications via a YAML file. |
| **Dockerfile** | Text file with instructions to build a Docker image. |
| **Digest** | Immutable, content-addressable identifier of an image (`sha256:...`). |
| **Image** | Read-only template made of layered filesystems plus metadata. |
| **Layer** | A read-only filesystem change produced by a Dockerfile instruction; cached and shared. |
| **Multi-stage build** | Dockerfile with multiple `FROM` stages, copying only needed artifacts to the final stage. |
| **Namespace** | Linux kernel feature isolating what a process sees (PID, network, mount, etc.). |
| **Named volume** | Docker-managed persistent storage for container data. |
| **OCI** | Open Container Initiative; standards for image format and runtime. |
| **Rootless Docker** | Running the Docker daemon and containers as a non-root user. |
| **SBOM** | Software Bill of Materials; inventory of components in an artifact. |
| **tmpfs mount** | In-memory mount; data lives in RAM and is lost on container stop. |
| **Volume** | Persistent storage mechanism for Docker containers, managed by Docker. |

---

## 21. Further Reading

- *The Docker Book* — James Turnbull
- *Docker Deep Dive* — Nigel Poulton
- *Container Security* — Liz Rice
- [Docker Docs — Get started](https://docs.docker.com/get-started/)
- [Dockerfile reference](https://docs.docker.com/reference/dockerfile/)
- [Compose file reference](https://docs.docker.com/compose/compose-file/)
- [Open Container Initiative (OCI)](https://opencontainers.org/)
- [Trivy — vulnerability scanner](https://aquasecurity.github.io/trivy/)
- [Grype — container vulnerability scanner](https://github.com/anchore/grype)
- [cosign — container signing (Sigstore)](https://docs.sigstore.dev/cosign/)
- [Syft — SBOM tool](https://github.com/anchore/syft)

---

### ✅ Summary

> **Containers** package an application with its dependencies so it runs identically anywhere. **Docker** is the platform that builds images from Dockerfiles, runs containers, and distributes images through registries. Containers are lighter and faster than VMs because they share the host kernel, isolated by namespaces and cgroups. Key practices: pin base images and use multi-stage builds for small images, run as non-root, use volumes for persistent data, user-defined networks for service discovery, health checks and restart policies for production, build once and promote the same digest across environments, scan images for vulnerabilities, and sign images for supply-chain security.

*End of document.*
