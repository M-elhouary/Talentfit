---
title: Kubernetes Fundamentals
topic: kubernetes
---

# Kubernetes Fundamentals — A Complete Guide

> **Author's note:** This document is a self-contained reference on Kubernetes for DevOps engineers, platform engineers, and developers. It covers architecture, objects, networking, storage, scheduling, security, configuration, Deployments, Services, Ingress, Helm basics, debugging, and production operations. It assumes familiarity with containers/Docker but no prior Kubernetes knowledge. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Kubernetes](#1-introduction-to-kubernetes)
2. [Kubernetes Architecture](#2-kubernetes-architecture)
3. [Kubernetes Objects and the API](#3-kubernetes-objects-and-the-api)
4. [Pods: The Atomic Unit](#4-pods-the-atomic-unit)
5. [Deployments and ReplicaSets](#5-deployments-and-replicasets)
6. [Services and Networking](#6-services-and-networking)
7. [Ingress](#7-ingress)
8. [Configuration: ConfigMaps and Secrets](#8-configuration-configmaps-and-secrets)
9. [Storage: Volumes and PersistentVolumes](#9-storage-volumes-and-persistentvolumes)
10. [Namespaces and ResourceQuotas](#10-namespaces-and-resourcequotas)
11. [Scheduling: Taints, Tolerations, and Affinity](#11-scheduling-taints-tolerations-and-affinity)
12. [Security: RBAC, Pod Security, and Network Policies](#12-security-rbac-pod-security-and-network-policies)
13. [Jobs and CronJobs](#13-jobs-and-cronjobs)
14. [Helm: Package Management for Kubernetes](#14-helm-package-management-for-kubernetes)
15. [kubectl and Cluster Interaction](#15-kubectl-and-cluster-interaction)
16. [Debugging Kubernetes](#16-debugging-kubernetes)
17. [Production Operations and Best Practices](#17-production-operations-and-best-practices)
18. [Practical Examples](#18-practical-examples)
19. [Questions & Answers](#19-questions--answers)
20. [Glossary](#20-glossary)
21. [Further Reading](#21-further-reading)

---

## 1. Introduction to Kubernetes

**Kubernetes** (abbreviated K8s) is an open-source platform for automating deployment, scaling, and management of containerized applications. Originally developed by Google, it is now hosted by the Cloud Native Computing Foundation (CNCF).

### What Kubernetes does

- **Scheduling:** decides which node runs each container.
- **Scaling:** runs multiple replicas and adjusts count based on load.
- **Self-healing:** restarts failed containers, replaces dead nodes, reschedules pods.
- **Rollouts/rollouts:** updates applications with zero downtime and rolls back on failure.
- **Service discovery and load balancing:** exposes pods via stable network identities.
- **Storage orchestration:** mounts persistent storage automatically.
- **Secret and configuration management:** injects config and secrets without rebuilding images.

### Why not just Docker?

Docker runs containers on a single host. Kubernetes orchestrates containers across a **cluster** of many nodes, handling scheduling, networking, scaling, and failure recovery automatically.

```
Laptop with Docker:                 Kubernetes cluster:
┌─────────────┐                     ┌─────────────────────────────────┐
│ docker run  │──> one container    │  Control plane                  │
│             │   on one host       │  ┌──────────┐  ┌──────────┐   │
└─────────────┘                     │  │ API srv  │  │ Scheduler│   │
                                    │  └──────────┘  └──────────┘   │
                                    │  ┌──────────┐  ┌──────────┐   │
                                    │  │ etcd     │  │ Ctrl mgr│   │
                                    │  └──────────┘  └──────────┘   │
                                    └──────────┬───────────────────┘
                                               │
                                    ┌──────────┴──────────┐
                                    │    Worker nodes     │
                                    │  ┌────────┐ ┌────┐ │
                                    │  │ kubelet│ │k-pro││
                                    │  └────────┘ └────┘ │
                                    │  ┌────────┐ ┌────┐ │
                                    │  │   Pod  │ │ Pod│ │
                                    │  └────────┘ └────┘ │
                                    └─────────────────────┘
```

---

## 2. Kubernetes Architecture

### Control plane components

| Component | Responsibility |
|-----------|----------------|
| **kube-apiserver** | Frontend for the Kubernetes API. All clients and components talk to it. It validates and configures data for API objects (pods, services, etc.). |
| **etcd** | Consistent, highly-available key-value store backing all cluster state. The source of truth. |
| **kube-scheduler** | Watches for unscheduled pods and assigns them to nodes based on resources, constraints, and policies. |
| **kube-controller-manager** | Runs controllers (replication, endpoints, service accounts, tokens) that reconcile observed state with desired state. |
| **cloud-controller-manager** | (Optional) Interacts with cloud providers for nodes, load balancers, and routes. |

### Node components

| Component | Responsibility |
|-----------|----------------|
| **kubelet** | Agent on each node. Ensures pods described in PodSpecs are running and healthy. |
| **kube-proxy** | Network proxy on each node. Implements Services via iptables/IPVS and handles node-level networking. |
| **Container runtime** | Runs containers (containerd, CRI-O, Docker via dockershim deprecated/removed). |
| **kube-proxy** | Maintains network rules and performs connection forwarding. |

### The control loop (reconciliation)

Kubernetes is declarative. You declare the **desired state** in an object (e.g., "run 3 replicas of this image"). Controllers continuously compare **observed state** to **desired state** and act to converge them.

```
Desired state (YAML)  ──>  API server  ──>  etcd (stored)
                                               ▲
                                               │
Observed state (nodes/pods) ───────────────────┘
        (kubelet reports node status)
Controllers watch etcd + node status and take action
```

### etcd importance

etcd holds every cluster object. Losing etcd means losing the cluster. Back up etcd regularly (etcdctl snapshot) and restrict access to it.

```bash
# etcd backup example
ETCDCTL_API=3 etcdctl snapshot save snapshot.db
ETCDCTL_API=3 etcdctl snapshot restore snapshot.db
```

---

## 3. Kubernetes Objects and the API

Every Kubernetes object has:
- `apiVersion` — API group and version (e.g., `apps/v1`, `v1`)
- `kind` — type of object (e.g., `Pod`, `Deployment`, `Service`)
- `metadata` — name, namespace, labels, annotations
- `spec` — desired state (you define this)
- `status` — actual state (Kubernetes fills this in)

### Object lifecycle

```
Apply/create object ──> API server validates ──> stored in etcd
                                   │
                                   ▼
                          Controller sees new object
                                   │
                                   ▼
                          Converges observed → desired state
                                   │
                                   ▼
                          status updated in object
```

### Labels and selectors

Labels are key-value pairs attached to objects. Selectors let other objects target groups of objects by label.

```yaml
labels:
  app: web
  tier: frontend
  environment: production
```

```yaml
# Selector example: select all pods with app=web
selector:
  matchLabels:
    app: web
```

### Annotations

Annotations attach non-identifying metadata (e.g., build timestamps, prometheus scrape configs). Unlike labels, they are not used for selection.

```yaml
annotations:
  prometheus.io/scrape: "true"
  prometheus.io/port: "8080"
  kubernetes.io/description: "Frontend web service"
```

### Imperative vs. declarative

| Approach | Example | Best for |
|----------|---------|----------|
| **Declarative** (`kubectl apply -f file.yaml`) | Define desired state in YAML; Kubernetes converges | Production, GitOps, version-controlled |
| **Imperative** (`kubectl run nginx --image=nginx`) | Direct command to create an object | Quick testing, debugging, one-off tasks |

> **Recommendation:** Use declarative `kubectl apply` for anything you want to reproduce or version. Imperative commands are convenient but not reproducible.

---

## 4. Pods: The Atomic Unit

A **Pod** is the smallest deployable unit in Kubernetes. It represents one or more containers that share:
- Network namespace (same IP, localhost communication)
- Storage volumes
- IP address and port space

### Pod specification example

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: web-app
  labels:
    app: web
spec:
  containers:
    - name: nginx
      image: nginx:1.25
      ports:
        - containerPort: 80
      resources:
        requests:
          memory: "128Mi"
          cpu: "100m"
        limits:
          memory: "256Mi"
          cpu: "500m"
      livenessProbe:
        httpGet:
          path: /healthz
          port: 80
        initialDelaySeconds: 10
        periodSeconds: 10
      readinessProbe:
        httpGet:
          path: /ready
          port: 80
        initialDelaySeconds: 5
        periodSeconds: 5
```

### Key pod concepts

- **Ephemeral:** pods are mortal. They are created, scheduled, run, and eventually destroyed. Their IP can change. Do not rely on pod IPs directly — use Services.
- **Sidecar containers:** auxiliary containers in the same pod (e.g., log forwarder, service mesh proxy) sharing the pod's network and storage.
- **Init containers:** run before app containers complete, used for setup tasks (migrations, config download). Each init container must complete successfully before the next starts.

### Lifecycle hooks

```yaml
lifecycle:
  postStart:
    exec:
      command: ["/bin/sh", "-c", "echo Hello from postStart > /usr/share/message"]
  preStop:
    exec:
      command: ["/bin/sh", "-c", "nginx -s quit; while kill -0 $(cat /nginx.pid); do sleep 1; done"]
```

- `postStart`: runs after container starts.
- `preStop`: runs before container is terminated (graceful shutdown).

### Probes

| Probe | Purpose | Failure consequence |
|-------|---------|---------------------|
| `livenessProbe` | Is the container alive? | Container is restarted |
| `readinessProbe` | Is the container ready to serve? | Removed from Service endpoints |
| `startupProbe` | Is the application still starting? | Delays liveness/readiness checks |

> **Best practice:** Always define liveness and readiness probes. Without them, Kubernetes cannot know if your app is healthy, and it will route traffic to failing instances.

---

## 5. Deployments and ReplicaSets

A **Deployment** manages ReplicaSets, which manage Pods. Deployments provide declarative updates to pods and ReplicaSets.

### Deployment example

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-deployment
  labels:
    app: web
spec:
  replicas: 3
  selector:
    matchLabels:
      app: web
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: myapp:1.4.2
          ports:
            - containerPort: 8080
```

### Deployment commands

```bash
kubectl apply -f deployment.yaml          # create or update
kubectl get deployments                   # list deployments
kubectl rollout status deployment/web-deployment   # watch rollout
kubectl rollout history deployment/web-deployment  # list revisions
kubectl rollout undo deployment/web-deployment     # roll back to previous
kubectl rollout undo deployment/web-deployment --to-revision=2
kubectl set image deployment/web-deployment web=myapp:1.4.3  # imperatively update image
kubectl scale deployment/web-deployment --replicas=5         # scale
```

### Rolling update strategy

```
maxSurge: 1          (extra pods above desired during update)
maxUnavailable: 0    (pods that can be unavailable during update)
```

With 3 replicas:
1. Start 1 new pod (4 total), wait for ready.
2. Terminate 1 old pod (3 total), wait for ready.
3. Repeat until all 3 are new version.

### ReplicaSet

A ReplicaSet ensures a stable set of replica pods. Usually managed by a Deployment; rarely created directly.

---

## 6. Services and Networking

Pods are ephemeral and get new IPs when recreated. A **Service** provides a stable IP and DNS name for a set of pods.

### Service types

| Type | Description | Accessible from |
|------|-------------|-----------------|
| `ClusterIP` | Internal cluster IP (default) | Inside cluster only |
| `NodePort` | Exposes on each node's IP at a static port | Outside cluster via `<NodeIP>:<NodePort>` |
| `LoadBalancer` | Provisions cloud load balancer | Outside cluster via cloud LB DNS/IP |
| `ExternalName` | Maps to a DNS name (CNAME) | Inside cluster, points externally |

### Service example (ClusterIP)

```yaml
apiVersion: v1
kind: Service
metadata:
  name: web-service
spec:
  selector:
    app: web
  ports:
    - protocol: TCP
      port: 80            # service port
      targetPort: 8080    # container port
  type: ClusterIP
```

```bash
kubectl get svc web-service
# NAME          TYPE        CLUSTER-IP   EXTERNAL-IP   PORT(S)   AGE
# web-service   ClusterIP   10.96.1.42   <none>        80/TCP    1m
```

### DNS within cluster

A service is reachable by DNS: `<service-name>.<namespace>.svc.cluster.local`.

```bash
# From inside a pod in the same namespace:
curl http://web-service:80
# From another namespace:
curl http://web-service.default.svc.cluster.local:80
```

### Headless Services

Set `clusterIP: None` to get DNS that returns individual pod IPs (for stateful applications that need direct pod addressing).

```yaml
spec:
  clusterIP: None
  selector:
    app: web
```

---

## 7. Ingress

An **Ingress** exposes HTTP(S) routes from outside the cluster to services inside. It requires an **Ingress Controller** (e.g., NGINX, Traefik, cloud provider LB).

### Ingress example

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web-ingress
  annotations:
    kubernetes.io/ingress.class: nginx
    cert-manager.io/cluster-issuer: letsencrypt-prod
spec:
  tls:
    - hosts:
        - app.example.com
      secretName: app-tls
  rules:
    - host: app.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: web-service
                port:
                  number: 80
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: api-service
                port:
                  number: 8080
```

### Ingress vs. Service vs. LoadBalancer

| Mechanism | Scope | Use case |
|-----------|-------|----------|
| Service (ClusterIP) | Internal | Pod-to-pod communication inside cluster |
| Service (NodePort/LB) | Edge | Simple external exposure |
| Ingress | L7 HTTP(S) edge | Multiple services, host/path routing, TLS termination |

---

## 8. Configuration: ConfigMaps and Secrets

### ConfigMaps

ConfigMaps store non-sensitive configuration data as key-value pairs, injected into pods as environment variables or volume files.

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: app-config
data:
  DATABASE_URL: "postgres://db:5432/app"
  LOG_LEVEL: "info"
  FEATURE_FLAGS: "new-ui:true,dark-mode:false"
```

Inject as env vars:
```yaml
env:
  - name: DATABASE_URL
    valueFrom:
      configMapKeyRef:
        name: app-config
        key: DATABASE_URL
```

Inject as volume (files):
```yaml
volumes:
  - name: config-volume
    configMap:
      name: app-config
```

### Secrets

Secrets store sensitive data (passwords, tokens, keys). Base64-encoded (not encrypted) by default; encryption at rest must be enabled separately (KMS, etc.).

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: db-secret
type: Opaque
data:
  # echo -n "supersecret" | base64
  password: c3VwZXJzZWNyZXQ=
  # echo -n "appuser" | base64
  username: YXBwdXNlcg==
```

```bash
# Create from literal
kubectl create secret generic db-secret --from-literal=password=supersecret --from-literal=username=appuser

# Create from file
kubectl create secret generic tls-cert --from-file=tls.crt --from-file=tls.key

# View (decoded)
kubectl get secret db-secret -o jsonpath='{.data.password}' | base64 --decode
```

> **Security:** Kubernetes Secrets are base64-encoded, not encrypted. Enable encryption at rest (KMS provider), restrict access via RBAC, and consider external secret managers (HashiCorp Vault, AWS Secrets Manager, Sealed Secrets, External Secrets Operator).

---

## 9. Storage: Volumes and PersistentVolumes

Container filesystems are ephemeral. When a pod dies, its writable layer is lost. Use volumes for persistent data.

### Volume types

| Type | Use case |
|------|----------|
| `emptyDir` | Temporary scratch space (lives as long as pod on node) |
| `hostPath` | Host file/directory (dev only, not portable) |
| `configMap` / `secret` | Inject config/secrets as files |
| `persistentVolumeClaim` | Claim a PersistentVolume (database storage) |

### emptyDir example

```yaml
volumes:
  - name: cache
    emptyDir: {}
```

### PersistentVolumeClaim (PVC)

A PVC requests storage from a PersistentVolume (PV). It decouples pod from storage backend.

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: db-storage
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
  storageClassName: standard
```

Mount in pod:
```yaml
volumes:
  - name: db-storage
    persistentVolumeClaim:
      claimName: db-storage
```

### StorageClass

Defines classes of storage (SSD, HDD, cloud-specific) and enables dynamic provisioning.

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: fast-ssd
provisioner: kubernetes.io/aws-ebs
parameters:
  type: gp3
  fsType: ext4
reclaimPolicy: Delete
volumeBindingMode: WaitForFirstConsumer
```

---

## 10. Namespaces and ResourceQuotas

Namespaces partition a single cluster into virtual clusters. Use them for environments (dev, staging, prod) or teams.

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: production
```

```bash
kubectl get pods -n production
kubectl config set-context --current --namespace=production
```

### ResourceQuota

Limits aggregate resource consumption per namespace.

```yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: compute-quota
  namespace: production
spec:
  hard:
    requests.cpu: "4"
    requests.memory: 8Gi
    limits.cpu: "8"
    limits.memory: 16Gi
    pods: "20"
    services: "5"
```

### LimitRange

Sets default/min/max resource requests and limits per container in a namespace.

```yaml
apiVersion: v1
kind: LimitRange
metadata:
  name: mem-limits
  namespace: production
spec:
  limits:
    - type: Container
      default:
        memory: "256Mi"
        cpu: "250m"
      defaultRequest:
        memory: "128Mi"
        cpu: "100m"
```

---

## 11. Scheduling: Taints, Tolerations, and Affinity

### Taints and tolerations

Taints repel pods from nodes unless the pod tolerates the taint.

```bash
kubectl taint nodes node1 dedicated=gpu:NoSchedule
```

```yaml
# Pod toleration
tolerations:
  - key: dedicated
    operator: Exists
    effect: NoSchedule
```

| Effect | Meaning |
|--------|---------|
| `NoSchedule` | Pods without matching toleration are not scheduled |
| `PreferNoSchedule` | Scheduler tries to avoid but may schedule |
| `NoExecute` | Pods without toleration are evicted if already running |

### Node affinity

Attracts pods to nodes based on labels (soft or hard requirements).

```yaml
affinity:
  nodeAffinity:
    requiredDuringSchedulingIgnoredDuringExecution:  # hard requirement
      nodeSelectorTerms:
        - matchExpressions:
            - key: disktype
              operator: In
              values:
                - ssd
    preferredDuringSchedulingIgnoredDuringExecution:  # soft preference
      - weight: 1
        preference:
          matchExpressions:
            - key: zone
              operator: In
              values:
                - us-east-1a
```

### Pod affinity/anti-affinity

Co-locate or separate pods relative to other pods.

```yaml
podAntiAffinity:
  requiredDuringSchedulingIgnoredDuringExecution:
    - labelSelector:
        matchExpressions:
          - key: app
            operator: In
            values:
              - web
      topologyKey: kubernetes.io/hostname
```

> This ensures no two `web` pods run on the same node (high availability).

---

## 12. Security: RBAC, Pod Security, and Network Policies

### RBAC (Role-Based Access Control)

Controls who can do what in the cluster.

| Object | Scope | Purpose |
|--------|-------|---------|
| `Role` | Namespace | Grant permissions within a namespace |
| `ClusterRole` | Cluster-wide | Grant permissions cluster-wide |
| `RoleBinding` | Namespace | Bind a Role to a user/group/service account |
| `ClusterRoleBinding` | Cluster-wide | Bind a ClusterRole to a user/group/service account |
| `ServiceAccount` | Namespace | Identity for pods |

### RBAC example

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  namespace: default
  name: pod-reader
rules:
  - apiGroups: [""]
    resources: ["pods"]
    verbs: ["get", "watch", "list"]

---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: read-pods
  namespace: default
subjects:
  - kind: User
    name: jane
    apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: Role
  name: pod-reader
  apiGroup: rbac.authorization.k8s.io
```

### Pod Security Standards

Kubernetes offers three built-in pod security profiles (enforced via namespace labels):

| Profile | Description |
|---------|-------------|
| `privileged` | Unrestricted (legacy behavior) |
| `baseline` | Minimally restrictive, prevents known privilege escalations |
| `restricted` | Heavily restricted, follows pod security best practices |

```bash
kubectl label namespace production pod-security.kubernetes.io/enforce=restricted
kubectl label namespace production pod-security.kubernetes.io/enforce-version=latest
```

### NetworkPolicy

Controls pod-to-pod traffic (default: allow all). Acts like a distributed firewall.

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: web-ingress
  namespace: default
spec:
  podSelector:
    matchLabels:
      app: web
  policyTypes:
    - Ingress
  ingress:
    - from:
        - podSelector:
            matchLabels:
              app: api
      ports:
        - protocol: TCP
          port: 8080
```

> **Default deny:** Start with an empty NetworkPolicy that selects all pods and allows nothing, then explicitly allow required traffic.

### SecurityContext

Sets user, group, and capabilities at pod or container level.

```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 1000
  fsGroup: 2000
  seccompProfile:
    type: RuntimeDefault
  capabilities:
    drop:
      - ALL
```

> **Best practice:** Run containers as non-root. Drop all Linux capabilities and add only what is needed.

---

## 13. Jobs and CronJobs

### Job

A Job creates one or more pods and ensures a specified number complete successfully. Used for batch processing, migrations, backups.

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: db-migration
spec:
  template:
    spec:
      containers:
        - name: migration
          image: myapp:1.4.2
          command: ["/bin/sh", "-c", "python manage.py migrate"]
      restartPolicy: OnFailure
  backoffLimit: 3
```

### CronJob

A Job on a schedule (cron format).

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: daily-backup
spec:
  schedule: "0 2 * * *"  # every day at 02:00
  jobTemplate:
    spec:
      template:
        spec:
          containers:
            - name: backup
              image: myapp:1.4.2
              command: ["/bin/sh", "-c", "pg_dump db > /backup/$(date +%s).sql"]
          restartPolicy: OnFailure
```

---

## 14. Helm: Package Management for Kubernetes

**Helm** is the package manager for Kubernetes. It packages Kubernetes manifests into **charts** for reusable, versioned, parameterized deployments.

### Helm chart structure

```
mychart/
  Chart.yaml            # chart metadata (name, version, description)
  values.yaml           # default configuration values
  values.schema.json    # (optional) validation schema
  charts/               # subcharts (dependencies)
  templates/            # Go-template manifest files
    deployment.yaml
    service.yaml
    ingress.yaml
    _helpers.tpl        # reusable templates
  README.md
```

### Common Helm commands

```bash
helm repo add bitnami https://charts.bitnami.com/helm
helm repo update

helm search repo bitnami/nginx

helm install my-release bitnami/nginx \
  --set replicaCount=3 \
  --set image.tag=1.25 \
  -f custom-values.yaml

helm upgrade my-release bitnami/nginx --set replicaCount=5
helm rollback my-release 1
helm uninstall my-release

helm lint ./mychart
helm template ./mychart  # render manifests without installing
helm package ./mychart   # create chart archive
```

### Values override

```yaml
# custom-values.yaml
replicaCount: 3
image:
  repository: myapp
  tag: 1.4.2
service:
  type: LoadBalancer
  port: 80
```

Helm uses Go templates (`{{ .Values.replicaCount }}`) to render manifests from `values.yaml`.

> **Best practice:** Pin chart versions in production (`--version 1.5.2`) and store values files in Git (GitOps).

---

## 15. kubectl and Cluster Interaction

### Essential kubectl commands

```bash
# Cluster info
kubectl cluster-info
kubectl version --short
kubectl get nodes
kubectl describe node <node-name>

# Resources
kubectl get pods,deployments,services --all-namespaces
kubectl get pod <pod-name> -o wide
kubectl describe pod <pod-name>
kubectl logs <pod-name> [-c <container>] [-f]
kubectl exec -it <pod-name> -- sh
kubectl exec <pod-name> -- /bin/sh

# Apply / delete
kubectl apply -f manifest.yaml
kubectl delete -f manifest.yaml
kubectl delete pod <pod-name> --force --grace-period=0

# Debug
kubectl top pods
kubectl top nodes
kubectl api-resources
kubectl api-versions
kubectl explain pod.spec.containers
```

### Useful flags

| Flag | Meaning |
|------|---------|
| `-n <namespace>` | Operate in a namespace |
| `-A` / `--all-namespaces` | All namespaces |
| `-o wide` | Extra info (IP, node) |
| `-o yaml` / `-o json` | Full object output |
| `--dry-run=client -o yaml` | Preview without creating |
| `-l <label>=<value>` | Filter by label |
| `-w` / `--watch` | Watch for changes |
| `--grace-period=0 --force` | Force delete immediately |

### Context management

```bash
kubectl config get-contexts
kubectl config use-context prod-cluster
kubectl config current-context
```

---

## 16. Debugging Kubernetes

### Debugging toolkit

```bash
kubectl get pods                       # see pod states
kubectl describe pod <pod>             # events, conditions, reason
kubectl logs <pod>                     # container stdout/stderr
kubectl logs <pod> --previous          # logs from crashed container
kubectl logs <pod> -c <container>      # specific container
kubectl exec -it <pod> -- sh           # shell into container
kubectl exec <pod> -- cat /path/to/file
kubectl top pod <pod>                  # CPU/memory usage
kubectl get events --sort-by=.lastTimestamp
kubectl describe node <node>           # node conditions, capacity
```

### Common pod states

| State | Meaning | Typical fix |
|-------|---------|-------------|
| `CrashLoopBackOff` | Container keeps crashing | Check logs; fix app/config |
| `ImagePullBackOff` | Cannot pull image | Check image name/tag, registry credentials (`imagePullSecrets`) |
| `ErrImagePull` | Image pull error | Same as above |
| `Pending` | Not yet scheduled | Check events for scheduler reason (resources, taints, affinity) |
| `ContainerCreating` | Being created | Usually transient; check events if stuck |
| `Evicted` | Node pressure (disk/memory) | Free node resources, adjust requests/limits |
| `OOMKilled` | Exceeded memory limit | Increase memory limit or fix leak |
| `Terminating` | Stuck in termination | Finalizer blocking; check pods with finalizers |

### Debug ephemeral container

For debugging a running pod without modifying its spec:

```bash
kubectl debug <pod> -it --image=busybox --target=<container-name>
```

### Inspect events

```bash
kubectl get events --all-namespaces --sort-by=.lastTimestamp
kubectl get events -n <namespace> --field-selector involvedObject.name=<pod-name>
```

---

## 17. Production Operations and Best Practices

### Resource requests and limits

Always set requests and limits so the scheduler can place pods and the node can enforce limits.

```yaml
resources:
  requests:
    memory: "256Mi"
    cpu: "250m"
  limits:
    memory: "512Mi"
    cpu: "500m"
```

- **Requests:** what the scheduler guarantees; used for bin-packing.
- **Limits:** hard ceiling; container is throttled (CPU) or killed (memory OOM) if exceeded.
- Avoid setting limits without requests; Kubernetes may default requests to limits.

### Pod disruption budgets (PDB)

Ensure minimum availability during voluntary disruptions (node drains, deployments).

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: web-pdb
spec:
  minAvailable: 2
  selector:
    matchLabels:
      app: web
```

### Liveness vs readiness vs startup

- **Startup probe:** delays other probes while app boots (slow-starting apps).
- **Readiness probe:** gates traffic from Services.
- **Liveness probe:** triggers restarts on deadlock/deadlock.

### Graceful shutdown

Handle `SIGTERM` in your app. Kubernetes sends `SIGTERM` on termination, waits `terminationGracePeriodSeconds` (default 30s), then `SIGKILL`.

### Multi-architecture

Build images for `linux/amd64` and `linux/arm64`. Use a manifest list (multi-arch image) so nodes of different architectures pull the right variant.

### Cluster sizing

- Run at least 3 control plane nodes for HA.
- Keep control plane separate from workloads (taint control plane nodes).
- Over-provision nodes slightly to absorb rolling-update surge (`maxSurge`).

### Observability

- **Metrics:** kube-state-metrics, node-exporter, Prometheus.
- **Logging:** Fluentbit/Fluentd → Loki/ELK.
- **Tracing:** OpenTelemetry, Jaeger, Tempo.
- **Events:** monitor Kubernetes events for crashes, evictions, scheduling failures.

---

## 18. Practical Examples

### 18.1 Complete Deployment + Service + HPA

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  labels:
    app: api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
        - name: api
          image: myorg/api:1.4.2@sha256:abc123...
          ports:
            - containerPort: 8080
          env:
            - name: DATABASE_URL
              valueFrom:
                secretKeyRef:
                  name: db-secret
                  key: url
          resources:
            requests:
              memory: "256Mi"
              cpu: "250m"
            limits:
              memory: "512Mi"
              cpu: "500m"
          livenessProbe:
            httpGet:
              path: /healthz
              port: 8080
          readinessProbe:
            httpGet:
              path: /ready
              port: 8080
---
apiVersion: v1
kind: Service
metadata:
  name: api
spec:
  selector:
    app: api
  ports:
    - port: 80
      targetPort: 8080
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
```

Apply:
```bash
kubectl apply -f api-stack.yaml
kubectl rollout status deployment/api
kubectl get hpa api-hpa
```

### 18.2 ConfigMap and Secret injection

```bash
# Create configmap
kubectl create configmap app-config \
  --from-literal=LOG_LEVEL=debug \
  --from-literal=FEATURE_NEW_UI=true

# Create secret
kubectl create secret generic api-secret \
  --from-literal=API_KEY=sk-live-xxxxx

# Verify
kubectl get configmap app-config -o yaml
kubectl get secret api-secret -o yaml
```

### 18.3 Namespace and resource quota

```bash
kubectl create namespace staging
kubectl config set-context --current --namespace=staging
kubectl apply -f quota.yaml
kubectl get resourcequota -n staging
```

### 18.4 Debugging a CrashLoopBackOff pod

```bash
kubectl get pods                          # find failing pod
kubectl logs <pod>                        # latest container logs
kubectl logs <pod> --previous             # previous (crashed) container logs
kubectl describe pod <pod>                # events and state
kubectl exec -it <pod> -- sh              # shell in (if running)
kubectl top pod <pod>                     # check memory/CPU
kubectl get events --sort-by=.lastTimestamp
```

---

## 19. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is Kubernetes?**
**A:** Kubernetes (K8s) is an open-source platform for automating deployment, scaling, and management of containerized applications across a cluster of machines.

---

**Q2. What is the difference between Docker and Kubernetes?**
**A:** Docker builds and runs containers on a single host. Kubernetes orchestrates containers across many nodes in a cluster, handling scheduling, networking, scaling, and failure recovery.

---

**Q3. What is a Pod?**
**A:** A Pod is the smallest deployable unit in Kubernetes. It wraps one or more containers that share network, storage, and lifecycle.

---

**Q4. What is a Node?**
**A:** A Node is a worker machine in a Kubernetes cluster (VM or bare metal) that runs pods. It runs kubelet, kube-proxy, and a container runtime.

---

**Q5. What is the control plane?**
**A:** The control plane manages the cluster. It includes the API server, scheduler, controller manager, and etcd, and makes global decisions about scheduling and state.

---

**Q6. What is etcd?**
**A:** etcd is a distributed key-value store that holds all cluster state. It is the source of truth for Kubernetes and must be backed up regularly.

---

**Q7. What is a Deployment?**
**A:** A Deployment manages ReplicaSets and Pods, providing declarative updates, rolling updates, and rollbacks for stateless applications.

---

**Q8. What is a Service?**
**A:** A Service provides a stable IP and DNS name for a set of pods, enabling reliable communication despite pod churn.

---

**Q9. What is kubectl?**
**A:** kubectl is the command-line tool for interacting with Kubernetes clusters. It sends API requests to the kube-apiserver.

---

**Q10. What is a Namespace?**
**A:** A Namespace partitions a cluster into virtual clusters, used to separate environments (dev/staging/prod) or teams.

---

**Q11. What is a ConfigMap?**
**A:** A ConfigMap stores non-sensitive configuration data (key-value pairs) that can be injected into pods as environment variables or files.

---

**Q12. What is a Secret?**
**A:** A Secret stores sensitive data (passwords, tokens, keys). It is base64-encoded by default and injected into pods like ConfigMaps.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between a Pod and a Deployment?**
**A:** A Pod is a single running instance (one or more containers). A Deployment is a controller that manages multiple replicas of a Pod and handles updates/rollbacks.

---

**Q14. How does a Rolling Update work in a Deployment?**
**A:** Kubernetes creates new pods and terminates old ones gradually, controlled by `maxSurge` (extra pods allowed) and `maxUnavailable` (pods allowed down), ensuring zero-downtime updates.

---

**Q15. What is a Service `ClusterIP`?**
**A:** ClusterIP is the default Service type, exposing a stable internal IP only reachable from inside the cluster.

---

**Q16. How do pods find each other?**
**A:** Via Kubernetes DNS. A service `web` in namespace `default` is reachable as `web.default.svc.cluster.local` from any pod in the cluster.

---

**Q17. What is a Headless Service?**
**A:** A Service with `clusterIP: None` that returns individual pod IPs via DNS, used when clients need direct pod addressing (e.g., statefulsets).

---

**Q18. What is an Ingress?**
**A:** An Ingress is an API object that manages external HTTP(S) access to services, typically providing load balancing, SSL termination, and name-/path-based virtual hosting.

---

**Q19. What is an Ingress Controller?**
**A:** An Ingress Controller (e.g., NGINX, Traefik) is a pod that watches Ingress objects and configures a load balancer/proxy to route traffic accordingly. Ingress resources alone do nothing without a controller.

---

**Q20. What is a PersistentVolumeClaim (PVC)?**
**A:** A PVC is a user's request for storage. It binds to a PersistentVolume (PV) and is mounted into pods so data survives pod restarts.

---

**Q21. What is a StorageClass?**
**A:** A StorageClass defines a class of storage (e.g., SSD, cloud EBS) and enables dynamic provisioning of PVs when a PVC is created.

---

**Q22. What is a Liveness Probe?**
**A:** A liveness probe checks whether a container is alive. If it fails repeatedly, Kubernetes restarts the container.

---

**Q23. What is a Readiness Probe?**
**A:** A readiness probe checks whether a container is ready to serve traffic. If it fails, the pod is removed from Service endpoints.

---

**Q24. What is RBAC?**
**A:** RBAC (Role-Based Access Control) regulates who can perform actions on Kubernetes resources using Roles, ClusterRoles, RoleBindings, and ClusterRoleBindings.

---

**Q25. What is a ServiceAccount?**
**A:** A ServiceAccount provides an identity for pods to authenticate to the Kubernetes API, used for in-cluster access.

---

**Q26. What are Taints and Tolerations?**
**A:** Taints repel pods from nodes unless the pod has a matching toleration. They are used to dedicate nodes (e.g., GPU nodes) to specific workloads.

---

**Q27. What is Node Affinity?**
**A:** Node Affinity attracts pods to nodes based on node labels, with hard requirements (`requiredDuringScheduling`) or soft preferences (`preferredDuringScheduling`).

---

**Q28. What is Pod Anti-Affinity?**
**A:** Pod AntiAffinity prevents pods from being co-located on the same node (topologyKey), used for high availability.

---

**Q29. What is a NetworkPolicy?**
**A:** A NetworkPolicy controls traffic between pods (ingress/egress), acting as a namespace-scoped distributed firewall.

---

**Q30. What is Helm?**
**A:** Helm is the package manager for Kubernetes, packaging manifests into versioned, parameterized charts for reproducible application deployment.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How does the Kubernetes scheduler decide where to place a pod?**
**A:** The scheduler filters nodes that meet resource requests and constraints (taints, affinity), then scores remaining nodes based on priorities (resource balance, inter-pod affinity, topology spread), and binds the pod to the highest-scoring node.

---

**Q32. What is the reconciliation loop?**
**A:** Controllers watch the API server, compare observed state to desired state (from etcd), and take actions (create/update/delete resources) to converge the cluster toward the desired state.

---

**Q33. What is etcd compaction and defragmentation?**
**A:** Compaction removes old key revisions from etcd history to control database size. Defragmentation reclaims disk space after compaction. Without them, etcd can run out of space and fail.

---

**Q34. What is a PodDisruptionBudget (PDB)?**
**A:** A PDB guarantees a minimum number (or percentage) of available pods during voluntary disruptions like node drains or deployments, preventing accidental downtime.

---

**Q35. How do you run containers as non-root in Kubernetes?**
**A:** Set `securityContext.runAsNonRoot: true` and `runAsUser: <UID>`, and drop Linux capabilities (`capabilities.drop: [ALL]`). Use `PodSecurity` restricted profile via namespace labels.

---

**Q36. What is `terminationGracePeriodSeconds`?**
**A:** The time Kubernetes waits after sending `SIGTERM` before force-killing (`SIGKILL`) a container during pod termination. Default is 30 seconds. Increase for apps needing graceful shutdown.

---

**Q37. How does a HorizontalPodAutoscaler (HPA) work?**
**A:** An HPA scales Deployment/StatefulSet replicas based on metrics (CPU/memory utilization or custom metrics). It checks metrics every 30 seconds (default) and adjusts replica count between `minReplicas` and `maxReplicas`.

---

**Q38. What is the difference between `requests` and `limits` for resources?**
**A:** `requests` are what the scheduler guarantees and uses for bin-packing. `limits` are hard ceilings; CPU beyond limits is throttled, memory beyond limits causes OOM kill.

---

**Q39. What is a multi-arch container image?**
**A:** A single image tag that references architecture-specific variants (e.g., `amd64`, `arm64`) via a manifest list, allowing Kubernetes nodes of different architectures to run the same image reference.

---

**Q40. How do you secure etcd?**
**A:** Run etcd on dedicated nodes, enable mutual TLS (mTLS), restrict network access, back up regularly with snapshots, and enable encryption at rest via a KMS provider.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A pod is stuck in `CrashLoopBackOff`. How do you investigate and fix it?**
**A:**
1. `kubectl get pods` — confirm pod name and restart count.
2. `kubectl logs <pod>` — view the latest container logs to see the crash reason.
3. `kubectl logs <pod> --previous` — view logs from the previously crashed container (often more useful).
4. `kubectl describe pod <pod>` — check events, exit codes, OOMKilled, probe failures.
5. `kubectl exec -it <pod> -- sh` — if the container runs long enough, shell in and inspect files/env.
6. `kubectl top pod <pod>` — check for memory/CPU pressure.
7. Fix: correct config, image tag, resource limits, or code bug; redeploy and confirm the pod reaches `Running`.

---

**Q42. A new Deployment rollout is failing and you need to roll back quickly. How do you do it?**
**A:**
1. `kubectl rollout history deployment/<name>` — list revisions.
2. `kubectl rollout undo deployment/<name>` — roll back to previous revision.
3. `kubectl rollout undo deployment/<name> --to-revision=3` — roll back to a specific revision.
4. `kubectl rollout status deployment/<name>` — confirm the rollback completed.
5. Investigate the failed revision (bad image tag, config error), fix, and re-deploy.

---

**Q43. You need to drain a node for maintenance without disrupting applications. How do you do it safely?**
**A:**
1. Ensure PodDisruptionBudgets allow the disruption (check `minAvailable`).
2. `kubectl drain <node> --ignore-daemonsets --delete-emptydir-data` — cordon the node (no new pods) and evict all pods respecting PDBs.
3. Wait for evictions to complete; pods reschedule on other nodes.
4. Perform maintenance, then `kubectl uncordon <node>` to allow scheduling again.
5. Monitor deployments during the drain to confirm availability is maintained.

---

**Q44. Your cluster is running out of IP addresses for pods. What do you do?**
**A:**
1. Check the CNI plugin and pod CIDR size (e.g., `/24` = 254 IPs may be too small).
2. Expand the cluster CIDR if your CNI supports it (often requires recreating nodes/cluster).
3. Reduce pod density by increasing nodes or using larger VMs.
4. Audit for leaked pods or unused namespaces consuming IPs.
5. Consider IPv6 or dual-stack if supported.

---

**Q45. A developer wants to run a database as a Deployment. What do you advise and why?**
**A:**
1. Advise against it: Deployments are for stateless apps. Pod IPs change, and local storage is ephemeral — data is lost on pod restart.
2. Recommend a StatefulSet (stable network IDs, stable storage, ordered deployment/scaling) or a managed database service (RDS, Cloud SQL) outside the cluster.
3. If running in-cluster, pair StatefulSet with PersistentVolumeClaims and a Headless Service for direct pod addressing.
4. Add backups, PDBs, and anti-affinity for HA.

---

**Q46. How do you deploy the same application to dev, staging, and production with different configs?**
**A:**
1. Use one Deployment manifest per environment or a Helm chart.
2. Store environment-specific values in separate `values.yaml` files (Helm) or Kustomize overlays.
3. Inject config via ConfigMaps and secrets per namespace (dev, staging, prod).
4. Use image tags/digests per environment (e.g., `:dev`, `:staging`, `:1.4.2`).
5. Apply via CI/CD or GitOps (Argo CD/Flux) per environment.

---

## 20. Glossary

| Term | Meaning |
|------|---------|
| **Control Plane** | The set of components managing cluster state (API server, scheduler, controllers, etcd). |
| **etcd** | Distributed key-value store backing all Kubernetes state. |
| **kubelet** | Node agent ensuring pods run as specified. |
| **kube-proxy** | Network proxy implementing Services on each node. |
| **Pod** | Smallest deployable unit; one or more containers sharing network/storage. |
| **Deployment** | Controller managing replicated pods with declarative updates. |
| **ReplicaSet** | Ensures a specified number of pod replicas run. |
| **Service** | Stable network endpoint for a set of pods. |
| **Ingress** | L7 HTTP(S) routing to services from outside the cluster. |
| **ConfigMap** | Non-sensitive configuration injected into pods. |
| **Secret** | Sensitive data injected into pods (base64-encoded). |
| **PVC** | PersistentVolumeClaim — request for durable storage. |
| **PV** | PersistentVolume — cluster storage resource. |
| **Namespace** | Virtual cluster partitioning. |
| **RBAC** | Role-Based Access Control for cluster permissions. |
| **NetworkPolicy** | Pod-to-pod traffic rules (distributed firewall). |
| **HPA** | HorizontalPodAutoscaler — scales replicas by metric. |
| **PDB** | PodDisruptionBudget — minimum availability during disruptions. |
| **Helm** | Kubernetes package manager using charts. |
| **Node Affinity** | Rule attracting pods to specific nodes. |
| **Taint** | Node mark repelling pods without matching tolerations. |

---

## 21. Further Reading

- *Kubernetes Up & Running* — Kelsey Hightower, Brendan Burns, Joe Beda
- *The Kubernetes Bible* — Ian Porter & John Arundel
- [Kubernetes Documentation](https://kubernetes.io/docs/home/)
- [Kubernetes Concepts](https://kubernetes.io/docs/concepts/)
- [kubectl Reference](https://kubernetes.io/docs/reference/kubectl/)
- [Helm Documentation](https://helm.sh/docs/)
- [CNCF Cloud Native Landscape](https://landscape.cncf.io/)
- [Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/)
- [Network Policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/)

---

### ✅ Summary

> **Kubernetes** orchestrates containers across a cluster via a declarative control plane (API server + etcd) and node agents (kubelet, kube-proxy). The atomic unit is the **Pod**, managed by **Deployments** for stateless apps and exposed via **Services** and **Ingress**. Configuration and secrets use **ConfigMaps**/**Secrets**, durable storage uses **PVCs**, and access is governed by **RBAC** and **NetworkPolicies**. Production readiness requires probes, resource requests/limits, PDBs, multi-arch images, etcd backups, and observability. **Helm** charts package applications for reproducible, versioned deployment.

*End of document.*
