---
title: Secrets Management & Supply Chain Security
topic: secrets-supply-chain
role: devops
license_note: Original engineering handbook material.
---

# Secrets Management & Supply Chain Security — A Complete Guide

> **Author's note:** This document is a self-contained reference on secrets management and software supply chain security for DevOps engineers, platform engineers, and security engineers. It covers secrets types, secrets managers, secret injection, rotation, least privilege, software supply chain threats, SBOMs, image signing, SBOM attestation, policy as code, dependency scanning, CI/CD pipeline security, and operational best practices. It assumes familiarity with Docker, Kubernetes, CI/CD, and cloud concepts but goes deep enough to be useful for designing, building, and operating secure secrets and supply chain systems in production. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Secrets Management](#1-introduction-to-secrets-management)
2. [Types of Secrets](#2-types-of-secrets)
3. [Where Secrets Leak](#3-where-secrets-leak)
4. [Secrets Managers Overview](#4-secrets-managers-overview)
5. [HashiCorp Vault](#5-hashicorp-vault)
6. [Cloud Native Secrets Managers](#6-cloud-native-secrets-managers)
7. [Kubernetes Secrets](#7-kubernetes-secrets)
8. [Secret Injection Patterns](#8-secret-injection-patterns)
9. [Secret Rotation](#9-secret-rotation)
10. [Least Privilege and Access Control](#10-least-privilege-and-access-control)
11. [Software Supply Chain Overview](#11-software-supply-chain-overview)
12. [Supply Chain Threats](#12-supply-chain-threats)
13. [SBOMs (Software Bill of Materials)](#13-sboms-software-bill-of-materials)
14. [Image Signing and Verification](#14-image-signing-and-verification)
15. [Policy as Code](#15-policy-as-code)
16. [Dependency Scanning](#16-dependency-scanning)
17. [CI/CD Pipeline Security](#17-cicd-pipeline-security)
18. [Provenance and Attestation](#18-provenance-and-attestation)
19. [Zero Trust for Supply Chain](#19-zero-trust-for-supply-chain)
20. [Practical Examples](#20-practical-examples)
21. [Questions & Answers](#21-questions--answers)
22. [Glossary](#22-glossary)
23. [Further Reading](#23-further-reading)

---

## 1. Introduction to Secrets Management

**Secrets management** is the practice of storing, accessing, rotating, and auditing sensitive credentials such as passwords, API keys, database credentials, SSH keys, and certificates used by applications and infrastructure.

### What is a secret?

Any sensitive information that authenticates or authorizes access to a system:
- Database passwords and connection strings
- API keys and OAuth client secrets
- SSH private keys
- TLS/SSL certificates and private keys
- JWT signing keys
- Encryption keys
- Cloud IAM access keys

### Why secrets management matters

| Risk | Impact |
|------|--------|
| Credential theft | Unauthorized access to data, infrastructure, or services |
| Secret in Git history | Permanent exposure even after removal |
| Hardcoded credentials | Impossible to rotate without code change |
| Over-privileged credentials | Larger blast radius if compromised |
| No rotation | Compromised credentials remain valid indefinitely |

> **Rule:** Never commit secrets to version control. Even if deleted in a later commit, they remain in Git history.

---

## 2. Types of Secrets

| Secret type | Example | Typical rotation |
|-------------|---------|------------------|
| Database password | `postgres://app:secret@db:5432/app` | Every 30-90 days |
| API key | `sk_live_550e8400...` | Every 90 days |
| OAuth client secret | `client_secret=abc123` | Every 90-180 days |
| SSH private key | `id_rsa` | Every 90-365 days |
| JWT signing key | `HS256 signing key` | Every 90-180 days |
| TLS certificate | `tls.crt`, `tls.key` | Every 90-365 days |
| Encryption key | `AES-256 key` | Every 90-365 days |
| Cloud access key | `AWS_ACCESS_KEY_ID` | Every 90 days |

### Static vs dynamic secrets

| Type | Description | Example |
|------|-------------|---------|
| **Static secret** | Fixed value stored and retrieved | API key, database password |
| **Dynamic secret** | Generated on-demand, short-lived | Vault database credentials, AWS STS tokens |

### Why dynamic secrets are better

- Short lifespan (minutes to hours) reduces exposure window
- Automatically revoked after use or lease expiry
- No long-lived credentials to steal
- Audit trail shows who requested what and when

---

## 3. Where Secrets Leak

| Location | Example | Prevention |
|----------|---------|------------|
| **Git history** | `api_key=sk-123` in commit | Pre-commit hooks, secret scanning, never commit secrets |
| **Docker image layers** | `ENV SECRET=...` in Dockerfile | Multi-stage builds, build-time secrets, never ENV secrets |
| **Container environment variables** | `docker run -e DB_PASSWORD=...` | Mounted secrets, Kubernetes secrets |
| **CI/CD logs** | `echo $API_KEY` in pipeline | Mask secrets, don't echo variables |
| **Application logs** | Logging exception with credentials | Sanitize logs, never log secrets |
| **Container image registry** | Image with embedded secrets | Scan images, don't bake secrets |
| **Developer laptop** | `~/.aws/credentials` | Short-lived credentials, OIDC |
| **Chat/Slack** | Pasted API key in channel | Secret scanning in chat, education |

---

## 4. Secrets Managers Overview

| Secrets manager | Type | Best for |
|-----------------|------|----------|
| **HashiCorp Vault** | Self-hosted/SaaS | Multi-cloud, dynamic secrets, lease management |
| **AWS Secrets Manager** | Managed (AWS) | AWS workloads, RDS rotation |
| **AWS Parameter Store** | Managed (AWS) | Simple key-value, parameter tiers |
| **GCP Secret Manager** | Managed (GCP) | GCP workloads |
| **Azure Key Vault** | Managed (Azure) | Azure workloads |
| **Doppler** | SaaS | Developer-friendly secrets management |
| **1Password Secrets Automation** | SaaS | Team credentials |
| **GitHub Secrets** | SaaS (GitHub Actions) | CI/CD pipeline secrets |
| **GitLab CI variables** | SaaS (GitLab CI) | GitLab CI/CD secrets |

### Selection criteria

| Factor | Recommendation |
|--------|----------------|
| Multi-cloud | HashiCorp Vault, Doppler |
| AWS-native | AWS Secrets Manager, Parameter Store |
| GCP-native | GCP Secret Manager |
| Azure-native | Azure Key Vault |
| Kubernetes-native | Vault with Kubernetes auth, External Secrets Operator |
| CI/CD only | GitHub Secrets, GitLab CI variables |
| Budget-conscious | Doppler free tier, AWS Parameter Store Standard |

---

## 5. HashiCorp Vault

**Vault** is an open-source secrets management tool that provides secure storage, access control, lease management, and dynamic secrets.

### Vault architecture

```
Client ──► Vault API ──► Vault Server ──► Storage (Consul, RDS, S3, file)
                            │
                            └─► Auth methods (Kubernetes, AWS IAM, GitHub, LDAP, OIDC)
                            └─► Secret engines (KV, database, Kubernetes, SSH, PKI)
```

### Core concepts

| Concept | Description |
|---------|-------------|
| **Secret engine** | Backend that generates or stores secrets (KV, database, SSH, PKI) |
| **Auth method** | Method for authenticating clients (Kubernetes, AWS IAM, GitHub, LDAP, OIDC) |
| **Policy** | Policy that defines what a client can do (path-based ACLs) |
| **Lease** | Time-limited access to a secret (dynamic secrets) |
| **Token** | Authentication token issued to clients |
| **Rekey/unseal** | Process to unseal Vault after restart (shamir secret sharing) |

### KV secrets engine (key-value)

```bash
# Write a secret
vault kv put secret/production/db password=supersecret

# Read a secret
vault kv get secret/production/db

# Delete a secret
vault kv delete secret/production/db

# List secrets
vault kv list secret/production/
```

### Database secrets engine (dynamic secrets)

```bash
# Enable database secrets engine
vault secrets enable database

# Configure database connection
vault write database/config/my-app \
  plugin_name=postgresql-database-plugin \
  connection_url="postgresql://root:root@localhost:5432/mydb?sslmode=disable" \
  allowed_roles="my-app-role"

# Create role
vault write database/roles/my-app-role \
  db_name=my-app \
  creation_statements="CREATE ROLE \"{{name}}\" WITH LOGIN PASSWORD '{{password}}' VALID UNTIL '{{expiration}}'; GRANT SELECT ON ALL TABLES IN SCHEMA public TO \"{{name}}\";" \
  default_ttl="1h" \
  max_ttl="24h"

# Generate dynamic credentials
vault read database/creds/my-app-role
```

### Kubernetes auth method

```bash
# Enable Kubernetes auth
vault auth enable kubernetes

# Configure Kubernetes auth
vault write auth/kubernetes/config \
  kubernetes_host="https://$KUBERNETES_PORT_443_TCP_ADDR:443" \
  kubernetes_ca_cert=@/var/run/secrets/kubernetes.io/serviceaccount/ca.crt \
  token_reviewer_jwt=@/var/run/secrets/kubernetes.io/serviceaccount/token

# Create policy
vault policy write my-app-policy - <<EOF
path "secret/data/my-app/*" {
  capabilities = ["read"]
}
EOF

# Create role
vault write auth/kubernetes/role/my-app \
  bound_service_account_names=my-app \
  bound_service_account_namespaces=default \
  policies=my-app-policy \
  ttl=24h
```

### Vault best practices

- Enable mTLS for client-server communication
- Use separate namespaces for environments (dev, staging, prod)
- Enable audit logging
- Use auto-unseal with cloud KMS (AWS KMS, GCP KMS, Azure Key Vault)
- Rotate root token and unseal keys regularly
- Monitor Vault audit logs

---

## 6. Cloud Native Secrets Managers

### AWS Secrets Manager

```bash
# Create secret
aws secretsmanager create-secret \
  --name prod/db-password \
  --secret-string '{"username":"app","password":"supersecret"}'

# Retrieve secret
aws secretsmanager get-secret-value \
  --secret-id prod/db-password \
  --query SecretString --output text

# Rotate secret (with Lambda rotation function)
aws secretsmanager rotate-secret \
  --secret-id prod/db-password
```

### AWS Parameter Store (SSM)

```bash
# Put parameter
aws ssm put-parameter \
  --name /prod/db/password \
  --value "supersecret" \
  --type SecureString \
  --key-id alias/aws/ssm

# Get parameter
aws ssm get-parameter \
  --name /prod/db/password \
  --with-decryption
```

| Feature | Secrets Manager | Parameter Store |
|---------|-----------------|-----------------|
| Automatic rotation | Yes (built-in) | No (manual) |
| Cross-account sharing | Yes | Yes |
| Cost | Higher | Lower |
| Generator | Built-in password generator | No |

### GCP Secret Manager

```bash
# Create secret
gcloud secrets create db-password \
  --replication-policy="automatic"

# Add secret version
echo -n "supersecret" | gcloud secrets versions add db-password \
  --data-file=-

# Access secret
gcloud secrets versions access latest --secret="db-password"
```

### Azure Key Vault

```bash
# Create key vault
az keyvault create --name my-keyvault --resource-group my-rg --location eastus

# Add secret
az keyvault secret set --vault-name my-keyvault --name db-password --value "supersecret"

# Get secret
az keyvault secret show --vault-name my-keyvault --name db-password --query value
```

---

## 7. Kubernetes Secrets

### Kubernetes Secret types

| Type | Purpose |
|------|---------|
| `Opaque` | Arbitrary user-defined data |
| `kubernetes.io/service-account-token` | Service account token |
| `kubernetes.io/dockercfg` | Docker registry credentials |
| `kubernetes.io/tls` | TLS certificate and key |
| `bootstrap.kubernetes.io/token` | Bootstrap token |

### Creating a Secret

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: db-secret
  namespace: production
type: Opaque
data:
  # Values are base64-encoded
  username: YXBw       # "app"
  password: c3VwZXJzZWNyZXQ=  # "supersecret"
```

```bash
# Create from literal
kubectl create secret generic db-secret \
  --from-literal=username=app \
  --from-literal=password=supersecret

# Create from file
kubectl create secret generic tls-certs \
  --from-file=tls.crt \
  --from-file=tls.key

# Create from env file
kubectl create secret generic app-env \
  --from-env-file=.env
```

### Using Secrets in Pods

#### As environment variables

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: app
spec:
  containers:
    - name: app
      image: myapp:1.0
      env:
        - name: DB_USERNAME
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: username
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: password
```

#### As mounted volume

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: app
spec:
  containers:
    - name: app
      image: myapp:1.0
      volumeMounts:
        - name: secret-volume
          mountPath: /etc/secrets
          readOnly: true
  volumes:
    - name: secret-volume
      secret:
        secretName: db-secret
```

### Kubernetes Secret limitations

| Limitation | Description |
|------------|-------------|
| Base64 encoding, not encryption | Secrets are base64-encoded, not encrypted |
| Stored in etcd | Secrets stored in etcd, accessible to anyone with cluster access |
| No automatic rotation | Secrets must be manually rotated |
| No fine-grained access control | RBAC can restrict access but is coarse |

### Better alternatives for Kubernetes

- **External Secrets Operator**: Syncs secrets from external secret managers (AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault) into Kubernetes Secrets
- **Sealed Secrets**: Encrypts secrets so they can be stored in Git
- **Vault CSI provider**: Mounts Vault secrets directly into pods

---

## 8. Secret Injection Patterns

### Environment variable injection

```yaml
env:
  - name: DATABASE_URL
    valueFrom:
      secretKeyRef:
        name: db-secret
        key: url
```

### Volume mount injection

```yaml
volumeMounts:
  - name: secrets
    mountPath: /etc/secrets
    readOnly: true
volumes:
  - name: secrets
    secret:
      secretName: app-secrets
```

### Kubernetes Secrets CSI driver

```yaml
apiVersion: storage.k8s.io/v1
kind: CSIDriver
metadata:
  name: secrets-store.csi.k8s.io
spec:
  ...
```

```yaml
apiVersion: storage.k8s.io/v1
kind: CSIDriver
metadata:
  name: secrets-store.csi.k8s.io
---
apiVersion: storage.k8s.io/v1
kind: CSIDriver
metadata:
  name: secrets-store.csi.k8s.io
spec:
  ...
```

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: app
spec:
  containers:
    - name: app
      image: myapp:1.0
      volumeMounts:
        - name: secrets-store-inline
          mountPath: /mnt/secrets-store
          readOnly: true
  volumes:
    - name: secrets-store-inline
      csi:
        driver: secrets-store.csi.k8s.io
        readOnly: true
        volumeAttributes:
          secretClass: vault-secret-class
```

### External Secrets Operator (ESO)

```yaml
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: db-secret
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: vault-secret-store
    kind: ClusterSecretStore
  target:
    name: db-secret-k8s
    creationPolicy: Owner
  data:
    - secretKey: username
      remoteRef:
        key: secret/production/db
        property: username
    - secretKey: password
      remoteRef:
        key: secret/production/db
        property: password
```

---

## 9. Secret Rotation

### Rotation strategies

| Strategy | Description | Best for |
|----------|-------------|----------|
| **Manual rotation** | Manual update of secret | Low-frequency changes |
| **Automated rotation** | Secret manager rotates automatically | Database passwords, cloud access keys |
| **Dynamic secrets** | Short-lived credentials generated on-demand | Database access, SSH access |
| **Blue/green rotation** | Deploy new secret alongside old, then switch | Application credentials |

### Database password rotation example (AWS Secrets Manager)

```bash
# Enable rotation
aws secretsmanager rotate-secret \
  --secret-id prod/db-password \
  --rotation-lambda-arn arn:aws:lambda:us-east-1:123456789012:function:my-rotation-lambda \
  --rotation-rules AutomaticallyAfterDays=30
```

### Application secret rotation patterns

| Pattern | Description |
|---------|-------------|
| **Dual read** | Application reads old and new secret during transition |
| **Secret versioning** | Keep multiple versions, applications can use specific version |
| **Blue/green secrets** | Deploy new secret, update applications, then revoke old |

### Rotation challenges

| Challenge | Solution |
|-----------|----------|
| Application caches secret | Implement secret caching with TTL, or use sidecar that watches for changes |
| Multiple applications share secret | Coordinate rotation, use dynamic secrets |
| Downtime during rotation | Use blue/green secret rotation, dual read |
| Legacy applications | Use sidecar that injects secrets as files or env vars |

---

## 10. Least Privilege and Access Control

### Least privilege principles

| Principle | Description |
|-----------|-------------|
| **Minimum access** | Grant only the permissions needed for the task |
| **Short-lived credentials** | Use short-lived tokens instead of long-lived keys |
| **Separation of duties** | Separate read, write, and admin permissions |
| **Regular review** | Periodically review and revoke unused permissions |

### Kubernetes RBAC for secrets

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: secret-reader
  namespace: production
rules:
  - apiGroups: [""]
    resources: ["secrets"]
    verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: read-secrets
  namespace: production
subjects:
  - kind: ServiceAccount
    name: app-sa
    namespace: production
roleRef:
  kind: Role
  name: secret-reader
  apiGroup: rbac.authorization.k8s.io
```

### Vault policies

```hcl
# policy.hcl
path "secret/data/production/*" {
  capabilities = ["read"]
}

path "secret/data/production/database" {
  capabilities = ["read", "list"]
}

path "auth/token/lookup-self" {
  capabilities = ["read"]
}
```

```bash
vault policy write my-app-policy policy.hcl
```

### Cloud IAM for secrets

| Provider | Service | Example |
|----------|---------|---------|
| AWS | IAM policies | `secretsmanager:GetSecretValue` on specific secret ARN |
| GCP | IAM roles | `roles/secretmanager.secretAccessor` |
| Azure | RBAC | `Key Vault Secrets User` role |

---

## 11. Software Supply Chain Overview

**Software supply chain** is the entire lifecycle of software from code commit to deployment, including all dependencies, build tools, and infrastructure.

### Supply chain components

```
Code → Build → Package → Distribute → Deploy → Run
 │         │         │           │         │
 └──► Dependencies ──► SBOM ──► Signing ──► Policy check ──► Runtime protection
```

### Supply chain attack vectors

| Vector | Example |
|--------|---------|
| **Dependency compromise** | Malicious package published to npm/PyPI |
| **Build system compromise** | Build server compromised, malicious code injected |
| **Dependency confusion** | Public package with same name as internal package |
| **CI/CD compromise** | CI/CD credentials stolen, malicious code pushed |
| **Infrastructure compromise** | Build server or registry compromised |
| **Open source maintainer compromise** | Maintainer account compromised, malicious update published |

### Notable supply chain attacks

| Attack | Year | Impact |
|--------|------|--------|
| **SolarWinds** | 2020 | Compromised build server, malicious update to 18,000+ customers |
| **Codecov** | 2021 | Bash uploader modified, credentials exfiltrated |
| **Kaseya** | 2021 | Ransomware via MSP software |
| **Log4j (Log4Shell)** | 2021 | Vulnerability in widely used logging library |
| **node-ipc** | 2022 | Malicious code added to npm package |
| **PyPI typosquatting** | Ongoing | Malicious packages with similar names |

---

## 13. SBOMs (Software Bill of Materials)

**SBOM** is a machine-readable inventory of all components and dependencies in a software artifact.

### SBOM formats

| Format | Description |
|--------|-------------|
| **SPDX** | ISO/IEC 5962 standard, widely adopted |
| **CycloneDX** | OWASP standard, application-focused |
| **SWID** | ISO/IEC 19770-2, installation-focused |

### SBOM example (CycloneDX JSON)

```json
{
  "bomFormat": "CycloneDX",
  "specVersion": "1.4",
  "serialNumber": "urn:uuid:3e671687-395b-41f5-a30f-a58921a69b79",
  "version": 1,
  "metadata": {
    "timestamp": "2024-01-15T10:30:00Z",
    "tools": [
      {
        "name": "syft",
        "version": "0.60.0"
      }
    ],
    "component": {
      "type": "application",
      "name": "my-app",
      "version": "1.2.3"
    }
  },
  "components": [
    {
      "type": "library",
      "name": "lodash",
      "version": "4.17.21",
      "hashes": [
        {
          "alg": "SHA-256",
          "content": "a1b2c3d4..."
        }
      ],
      "licenses": [
        {
          "expression": "MIT"
        }
      ]
    }
  ],
  "vulnerabilities": [
    {
      "id": "CVE-2021-23337",
      "source": {
        "name": "NVD"
      },
      "ratings": [
        {
          "source": {
            "name": "NVD"
          },
          "severity": "high",
          "score": 7.5
        }
      ]
    }
  ]
}
```

### Generating SBOMs

```bash
# Syft
syft my-app:1.0 -o json > sbom.json

# Trivy
trivy image --format spdx-json -o sbom.json my-app:1.0

# Docker Scout
docker scout sbom my-app:1.0 > sbom.json
```

### SBOM use cases

| Use case | Description |
|----------|-------------|
| **Vulnerability management** | Quickly know if you're affected by a new CVE |
| **License compliance** | Track open source licenses |
| **Supply chain compliance** | Meet regulatory requirements (e.g., US Executive Order 14028) |
| **Incident response** | Quickly identify affected components during a supply chain attack |

---

## 14. Image Signing and Verification

### Image signing with cosign

```bash
# Sign image
cosign sign --key cosign.key myregistry.io/myapp:1.0

# Verify signature
cosign verify --key cosign.pub myregistry.io/myapp:1.0

# Verify with transparency log
cosign verify --key https://fulcio.codenotary.com/fulcio.crt myregistry.io/myapp:1.0
```

### Cosign workflow

```
Developer ──► cosign sign ──► Image in registry ──► cosign verify ──► Deploy
                              │
                              └──► Transparency log (Rekor)
```

### Policy enforcement with OPA/Kyverno

```yaml
# Kyverno policy
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: require-signed-images
spec:
  rules:
    - name: require-signed-images
      match:
        resources:
          kinds: ["Pod"]
      preconditions:
        - key: "{{ request.image }}"
          operator: NotIn
          value: ["gcr.io/distroless/*"]
      verifyImages:
        - image: "{{ request.image }}"
          attestations:
            - type: "https://sigstore.dev/intoto/v0.1"
```

---

## 15. Policy as Code

**Policy as Code** is the practice of defining security and compliance rules as code that can be automatically enforced.

### Policy engines

| Tool | Language | Best for |
|------|----------|----------|
| **OPA (Open Policy Agent)** | Rego | General purpose, Kubernetes admission |
| **Kyverno** | YAML | Kubernetes-native policy engine |
| **Sentinel** | HCL | HashiCorp products (Terraform, Vault, Consul) |
| **Cedar** | Cedar | AWS Verified Permissions |

### Kyverno policy example

```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: require-approved-registries
spec:
  rules:
    - name: require-approved-registries
      match:
        resources:
          kinds: ["Pod"]
      mutate:
        patches:
          - path: spec/initContainers/0/image
            value: "gcr.io/distroless/static-debian12:nonroot"
      validate:
        message: "Image must come from approved registry"
        pattern:
          spec:
            template:
              spec:
                containers:
                  - image: "gcr.io/*"
```

### OPA/Rego policy example

```rego
package kubernetes.admission

deny[msg] {
    container := input.review.object.spec.containers[_]
    not startswith(container.image, "gcr.io/my-org/")
    msg := sprintf("Image %v not from approved registry", [container.image])
}
```

### Policy enforcement points

| Enforcement point | When enforced | Tools |
|-------------------|---------------|-------|
| **Pre-commit** | Before commit | pre-commit, pre-push |
| **CI/CD** | During pipeline | OPA, Kyverno, Trivy, Snyk |
| **Admission controller** | Before deploy | Kyverno, OPA Gatekeeper |
| **Runtime** | During execution | Falco, Tetragon |

---

## 16. Dependency Scanning

### Dependency scanning tools

| Tool | Languages | Features |
|------|-----------|----------|
| **Snyk** | Multi-language | Vulnerability scanning, fix PRs, license compliance |
| **Dependabot** | Multi-language | GitHub native, PR-based updates |
| **Trivy** | Multi-language | Vulnerability scanning, SBOM, image scanning |
| **Grype** | Container images | Vulnerability scanning |
| **GitHub Code Scanning** | Multi-language | CodeQL integration |
| **Renovate** | Multi-language | Automated dependency updates |
| **npm audit** | Node.js | npm package vulnerabilities |
| **pip-audit** | Python | Python package vulnerabilities |

### Dependency scanning example (Trivy)

```bash
# Scan Docker image
trivy image myapp:1.0

# Scan filesystem
trivy fs .

# Scan with SARIF output
trivy image --format sarif -o results.sarif myapp:1.0

# Exit with code 1 if critical vulnerabilities found
trivy image --exit-code 1 --severity CRITICAL,HIGH myapp:1.0
```

### Dependency scanning example (npm audit)

```bash
# Audit Node.js dependencies
npm audit

# Fix automatically
npm audit fix

# Audit with JSON output
npm audit --json
```

### Dependency scanning in CI/CD

```yaml
# GitHub Actions example
- name: Run Trivy vulnerability scanner
  uses: aquasecurity/trivy-action@master
  with:
    image-ref: ${{ steps.build.outputs.image }}
    format: table
    exit-code: '1'
    severity: CRITICAL,HIGH
```

---

## 17. CI/CD Pipeline Security

### CI/CD security risks

| Risk | Description | Mitigation |
|------|-------------|------------|
| **Compromised CI credentials** | Attacker uses CI credentials to deploy malicious code | Short-lived tokens, OIDC, least privilege |
| **Malicious code in PR** | Malicious code merged via PR | Code review, signed commits, branch protection |
| **Compromised dependency** | Malicious dependency introduced | Dependency scanning, SBOM, pin versions |
| **Secrets in CI logs** | Secrets accidentally logged | Secret scanning, mask secrets |
| **Untrusted runner** | Malicious runner executes arbitrary code | Trusted runners, sandboxing |

### Secure CI/CD practices

| Practice | Description |
|----------|-------------|
| **Signed commits** | Verify commit author identity |
| **Branch protection** | Require reviews, status checks before merge |
| **OIDC tokens** | Short-lived cloud credentials instead of long-lived keys |
| **Secrets scanning** | Scan for secrets in CI logs and code |
| **Dependency scanning** | Scan dependencies for vulnerabilities |
| **Image signing** | Sign and verify container images |
| **Immutable builds** | Reproducible builds, content-addressable artifacts |
| **Pipeline as code** | Version-controlled pipeline definitions |

### GitHub Actions security example

```yaml
name: CI

on:
  push:
    branches: [ main ]

permissions:
  contents: read
  id-token: write   # For OIDC

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      id-token: write   # Needed for OIDC
      contents: read
    steps:
      - uses: actions/checkout@v4
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v3
        with:
          role-to-assume: arn:aws:iam::123456789012:role/github-actions-role
          aws-region: us-east-1
      - name: Deploy
        run: aws deploy create-deployment ...
```

---

## 18. Provenance and Attestation

**Provenance** is verifiable information about how an artifact was built, including who built it, when, from what source, and with what tools.

### SLSA (Supply-chain Levels for Software Artifacts)

SLSA is a framework for securing the software supply chain with four levels:

| Level | Requirements |
|-------|--------------|
| **SLSA 1** | Provenance exists (build process documented) |
| **SLSA 2** | Version control + build service (builds run on trusted infrastructure) |
| **SLSA 3** | Heredity + provenance (signed provenance, branch protection) |
| **SLSA 4** | Two-party review + hermetic build (hermetic, no network access during build) |

### SLSA provenance example (in-toto)

```json
{
  "_type": "https://in-toto.io/Statement/v0.1",
  "predicateType": "https://slsa.dev/provenance/v0.2",
  "subject": [
    {
      "name": "docker.io/myorg/myapp:1.0",
      "digest": {
        "sha256": "abc123..."
      }
    }
  ],
  "predicate": {
    "buildDefinition": {
      "buildType": "https://github.com/actions",
      "externalParameters": {
        "repository": "myorg/myapp",
        "ref": "refs/heads/main",
        "sha": "a1b2c3d..."
      }
    },
    "runDetails": {
      "builder": {
        "id": "https://github.com/actions"
      }
    }
  }
}
```

### Sigstore ecosystem

| Tool | Purpose |
|------|---------|
| **cosign** | Sign and verify container images |
| **fulcio** | Short-lived code signing certificates |
| **rekor** | Transparency log for signing operations |
| **pip install sigstore** | Python package signing |

---

## 19. Zero Trust for Supply Chain

### Zero Trust principles

| Principle | Description |
|-----------|-------------|
| **Never trust, always verify** | Verify every request regardless of origin |
| **Least privilege** | Grant minimum permissions |
| **Assume breach** | Assume compromise has occurred |
| **Verify explicitly** | Authenticate and authorize every request |
| **Micro-segmentation** | Limit blast radius |

### Zero Trust for software supply chain

| Area | Zero Trust practice |
|------|---------------------|
| **Build systems** | Isolated build environments, ephemeral runners |
| **Dependencies** | Verify every dependency, pin versions |
| **Artifacts** | Sign and verify all artifacts |
| **Access** | Short-lived credentials, no long-lived secrets |
| **Network** | Zero trust network access for build infrastructure |
| **Identity** | Workload identity, OIDC tokens |

---

## 20. Practical Examples

### 20.1 Vault with Kubernetes auth

```bash
# Enable Kubernetes auth in Vault
vault auth enable kubernetes

# Configure Kubernetes auth
vault write auth/kubernetes/config \
  kubernetes_host="https://${KUBERNETES_SERVICE_HOST}:${KUBERNETES_SERVICE_PORT}" \
  kubernetes_ca_cert=@/var/run/secrets/kubernetes.io/serviceaccount/ca.crt \
  token_reviewer_jwt=@/var/run/secrets/kubernetes.io/serviceaccount/token

# Create policy for app
vault policy write my-app - <<EOF
path "secret/data/production/myapp/*" {
  capabilities = ["read"]
}
EOF

# Create role
vault write auth/kubernetes/role/my-app \
  bound_service_account_names=my-app \
  bound_service_account_namespaces=default \
  policies=my-app-policy \
  ttl=24h
```

### 20.2 External Secrets Operator with AWS Secrets Manager

```yaml
# SecretStore
apiVersion: external-secrets.io/v1beta1
kind: ClusterSecretStore
metadata:
  name: aws-secret-store
spec:
  provider:
    aws:
      service: SecretsManager
      region: us-east-1
      auth:
        jwt:
          serviceAccountRef: eso-sa
```

```yaml
# ExternalSecret
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: db-secret
  namespace: default
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: aws-secret-store
    kind: ClusterSecretStore
  target:
    name: db-secret-k8s
  data:
    - secretKey: DB_PASSWORD
      remoteRef:
        key: prod/db/password
        property: password
```

### 20.3 Signing container image with cosign

```bash
# Sign image
cosign sign --key cosign.key myregistry.io/myapp:1.0

# Verify signature
cosign verify --key cosign.pub myregistry.io/myapp:1.0

# Attest SBOM to image
cosign attest --type spdx --key cosign.key myregistry.io/myapp:1.0 sbom.spdx.json
```

### 20.4 Dependency scanning with Trivy in CI

```yaml
# .github/workflows/security.yml
name: Security Scan

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  trivy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
      - name: Run Trivy vulnerability scanner
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: ${{ steps.build.outputs.image }}
          format: table
          exit-code: '1'
          severity: CRITICAL,HIGH
      - name: Run Trivy filesystem scan
        uses: aquasecurity/trivy-action@master
        with:
          scan-type: 'fs'
          scan-ref: '.'
          format: 'table'
          exit-code: '1'
          severity: 'CRITICAL,HIGH'
```

### 20.5 OPA policy for Kubernetes

```yaml
# Kyverno policy: require signed images
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: require-signed-images
spec:
  rules:
    - name: verify-image-signature
      match:
        resources:
          kinds: ["Pod"]
      verifyImages:
        - image: "{{ request.image }}"
          attestations:
            - type: "https://sigstore.dev/intoto/v0.1"
              keys:
                - publicKey: |
                    -----BEGIN PUBLIC KEY-----
                    ...
                    -----END PUBLIC KEY-----
```

---

## 21. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is secrets management?**
**A:** Secrets management is the practice of storing, accessing, rotating, and auditing sensitive credentials such as passwords, API keys, and certificates used by applications and infrastructure.

---

**Q2. What is a secret?**
**A:** A secret is sensitive information used for authentication or authorization, such as passwords, API keys, SSH keys, TLS certificates, and encryption keys.

---

**Q3. Why should you never store secrets in Git?**
**A:** Git history is immutable—even if you delete a secret in a later commit, it remains in the repository history and can be recovered by anyone with access to the repository.

---

**Q4. What is HashiCorp Vault?**
**A:** Vault is an open-source secrets management tool that provides secure storage, access control, lease management, and dynamic secrets.

---

**Q5. What is AWS Secrets Manager?**
**A:** AWS Secrets Manager is a managed service for storing, rotating, and retrieving secrets such as database credentials and API keys.

---

**Q6. What is dynamic secrets?**
**A:** Dynamic secrets are short-lived credentials generated on-demand (e.g., database credentials that expire after a short time), reducing the risk of long-lived credential theft.

---

**Q7. What is Kubernetes Secret?**
**A:** A Kubernetes Secret is an object that stores sensitive data such as passwords, tokens, or keys, which can be mounted into pods as files or environment variables.

---

**Q8. What is base64 encoding in Kubernetes Secrets?**
**A:** Kubernetes stores secret values as base64-encoded strings, which is not encryption—anyone with access to the Secret can decode the values.

---

**Q9. What is external Secrets Operator?**
**A:** External Secrets Operator is a Kubernetes operator that synchronizes secrets from external secret managers (AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault) into Kubernetes Secrets.

---

**Q10. What is software supply chain?**
**A:** Software supply chain is the entire lifecycle of software from code commit to deployment, including dependencies, build tools, registries, and deployment infrastructure.

---

**Q11. What is SBOM?**
**A:** SBOM (Software Bill of Materials) is a machine-readable inventory of all components and dependencies in a software artifact.

---

**Q12. What is supply chain attack?**
**A:** A supply chain attack targets software dependencies, build systems, or distribution channels to compromise downstream consumers (e.g., SolarWinds, Log4j).

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between static and dynamic secrets?**
**A:** Static secrets are long-lived credentials stored and retrieved (e.g., API keys). Dynamic secrets are short-lived credentials generated on-demand (e.g., database credentials with TTL).

---

**Q14. What is cosign?**
**A:** Cosign is a tool for signing and verifying container images, part of the Sigstore project for software supply chain security.

---

**Q15. What is OPA/Kyverno?**
**A:** OPA (Open Policy Agent) and Kyverno are policy engines that enforce policy as code, commonly used for Kubernetes admission control (e.g., requiring signed images).

---

**Q18. What is SBOM?**
**A:** SBOM (Software Bill of Materials) is a machine-readable inventory of all components and dependencies in a software artifact.

---

**Q19. What is supply chain attack?**
**A:** Supply chain attack targets software dependencies, build systems, or distribution channels to compromise downstream consumers (e.g., SolarWinds, Log4j).

---

**Q20. What is dependency scanning?**
**A:** Dependency scanning checks third-party libraries and dependencies for known vulnerabilities (CVEs) using tools like Trivy, Snyk, or Dependabot.

---

**Q21. What is image signing?**
**A:** Image signing is cryptographically signing container images to verify their integrity and origin before deployment.

---

**Q22. What is OIDC?**
**A:** OIDC (OpenID Connect) is an authentication layer on OAuth2 that provides short-lived identity tokens, often used for CI/CD authentication to cloud providers without long-lived keys.

---

**Q23. What is least privilege?**
**A:** Least privilege is granting only the minimum permissions needed for a task, reducing blast radius if credentials are compromised.

---

**Q24. What is secret rotation?**
**A:** Secret rotation is the practice of periodically changing credentials (passwords, API keys, certificates) to limit the impact of compromise.

---

**Q25. What is secret injection?**
**A:** Secret injection is the process of making secrets available to applications at runtime, typically via environment variables or mounted files.

---

**Q26. What is secrets manager?**
**A:** A secrets manager is a service or tool that securely stores, retrieves, and manages secrets (e.g., HashiCorp Vault, AWS Secrets Manager, Azure Key Vault).

---

**Q27. What is provenance?**
**A:** Provenance is verifiable information about how a software artifact was built, including who built it, when, from what source, and with what tools.

---

**Q28. What is SLSA?**
**A:** SLSA (Supply-chain Levels for Software Artifacts) is a framework for securing the software supply chain with four levels of increasing security guarantees.

---

**Q29. What is Sigstore?**
**A:** Sigstore is an open-source project that provides tools for signing, verifying, and protecting software artifacts (cosign, fulcio, rekor).

---

**Q30. What is policy as code?**
**A:** Policy as code is the practice of defining security and compliance rules as code that can be automatically enforced (e.g., OPA, Kyverno).

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you implement dynamic database secrets with Vault?**
**A:**
1. Enable the database secrets engine in Vault.
2. Configure Vault with database connection details and credentials.
3. Define roles that specify SQL for creating users with specific privileges and TTL.
4. Configure applications to request credentials from Vault via the Vault API or Vault agent.
5. Vault generates unique credentials with a lease; when the lease expires, credentials are automatically revoked.

---

**Q32. How do you implement SBOM in CI/CD?**
**A:**
1. Generate SBOM during build using tools like Syft, Trivy, or Docker Scout.
2. Attach SBOM to container image using cosign attestation.
3. Store SBOM in artifact registry or separate storage.
4. Scan SBOM for vulnerabilities using vulnerability databases.
5. Fail CI if new vulnerabilities exceed threshold.

---

**Q33. What is the difference between SAST, DAST, and SCA?**
**A:** SAST (Static Application Security Testing) analyzes source code without running it. DAST (Dynamic Application Security Testing) tests running applications. SCA (Software Composition Analysis) scans third-party dependencies for known vulnerabilities.

---

**Q34. How do you secure CI/CD pipelines?**
**A:**
1. Use OIDC tokens instead of long-lived cloud credentials.
2. Pin dependency versions and use lockfiles.
3. Scan dependencies and container images for vulnerabilities.
4. Sign and verify container images.
5. Use branch protection and require code review.
6. Scan for secrets in code and logs.
7. Use ephemeral, isolated runners.

---

**Q35. What is the difference between SAST, DAST, and SCA?**
**A:** SAST (Static Application Security Testing) analyzes source code without running it. DAST (Dynamic Application Security Testing) tests running applications. SCA (Software Composition Analysis) scans third-party dependencies for known vulnerabilities.

---

**Q36. How do you implement zero trust in software supply chain?**
**A:**
1. Verify every build artifact with signatures and attestations.
2. Use short-lived, workload-specific credentials (OIDC).
3. Enforce policy as code (OPA/Kyverno) at every stage.
4. Scan all dependencies and container images.
5. Isolate build environments (ephemeral runners).
6. Maintain SBOMs and provenance records.

---

**Q37. What is the difference between SAST, DAST, and SCA?**
**A:** SAST (Static Application Security Testing) analyzes source code without running it. DAST (Dynamic Application Security Testing) tests running applications. SCA (Software Composition Analysis) scans third-party dependencies for known vulnerabilities.

---

**Q38. How do you rotate secrets in Kubernetes?**
**A:**
1. For Kubernetes Secrets: update the Secret object, pods with mounted volumes see changes automatically, env vars require pod restart.
2. For external secrets: use External Secrets Operator to sync from external secret manager.
3. For application credentials: implement dual-read pattern or use short-lived dynamic secrets.

---

**Q39. What is `git secrets`?**
**A:** `git secrets` is a tool that scans Git repositories for secrets (AWS keys, passwords, private keys) committed to history, usable as a pre-commit hook.

---

**Q40. How do you handle secrets in serverless (Lambda, Cloud Functions)?**
**A:**
1. Store secrets in cloud secrets manager (AWS Secrets Manager, GCP Secret Manager).
2. Grant function invocation role permission to read secrets.
3. Fetch secrets at initialization (cold start) or runtime.
4. Cache secrets in memory with appropriate TTL.
5. Use environment variables only for non-secret configuration.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A developer committed an AWS secret key to a public GitHub repo. What do you do?**
**A:**
1. Immediately revoke and rotate the exposed AWS access key.
2. Check CloudTrail logs for unauthorized API calls made with the key.
3. Remove the secret from Git history using `git filter-repo` or BFG Repo-Cleaner.
4. Force push the rewritten history to all branches (coordinate with team).
5. Add pre-commit hooks (git-secrets, Gitleaks) to prevent recurrence.
6. Audit all repositories for other committed secrets.
7. Migrate to OIDC or short-lived credentials where possible to reduce long-lived key risk.

---

**Q42. Your container image was found to contain a hardcoded database password. How do you fix it?**
**A:**
1. Rotate the database password immediately.
2. Remove the hardcoded password from the Dockerfile.
3. Use multi-stage builds to ensure secrets don't persist in image layers.
4. Inject secrets at runtime via environment variables from Kubernetes Secrets or secret injection.
5. Scan all existing images for hardcoded secrets using Trivy or similar.
6. Implement pipeline scanning to block images with hardcoded secrets.

---

**Q43. Your CI/CD pipeline was compromised via a compromised dependency. How do you respond?**
**A:**
1. Revoke all CI/CD credentials and tokens.
2. Audit all pipeline runs since the compromise for unauthorized changes.
3. Rebuild from clean source and redeploy from known-good artifacts.
4. Update all dependencies to patched versions.
5. Implement dependency scanning and pin versions with lockfiles.
6. Add SBOM generation and signing to CI pipeline.
7. Review and harden runner security (ephemeral, isolated runners).

---

**Q44. Your Kubernetes cluster was found to have secrets stored as plaintext in etcd. How do you remediate?**
**A:**
1. Enable encryption at rest for etcd (Kubernetes `EncryptionConfiguration`).
2. Rotate all existing secrets (create new secrets, update references, delete old ones).
3. Restrict access to etcd and Kubernetes API server.
4. Implement External Secrets Operator or Vault CSI provider to avoid storing secrets in etcd.
5. Audit RBAC to ensure only authorized service accounts can read secrets.
6. Enable audit logging to track secret access.

---

**Q45. Your team needs to share database credentials across multiple services. How do you structure this?**
**A:**
1. Create a dedicated database user per service (least privilege).
2. Store each service's credentials in a secrets manager (Vault, AWS Secrets Manager).
3. Inject secrets at runtime via environment variables or mounted files.
4. Use dynamic secrets where possible (short-lived database credentials).
5. Implement secret rotation for each service independently.
6. Audit access via secrets manager audit logs.
7. Never share a single database credential across multiple services.

---

## 22. Glossary

| Term | Meaning |
|------|---------|
| **Secret** | Sensitive information used for authentication or authorization |
| **Secrets manager** | Service for storing and distributing secrets (Vault, AWS Secrets Manager) |
| **Static secret** | Long-lived credential (API key, password) |
| **Dynamic secret** | Short-lived credential generated on-demand |
| **SBOM** | Software Bill of Materials — inventory of components in an artifact |
| **Supply chain attack** | Attack targeting dependencies, build systems, or distribution |
| **Image signing** | Cryptographically signing container images |
| **SRI** | Subresource Integrity — hash verification of fetched resources |
| **OPA** | Open Policy Agent — policy engine |
| **Kyverno** | Kubernetes-native policy engine |
| **SLSA** | Supply-chain Levels for Software Artifacts framework |
| **Sigstore** | Open-source project for signing and verifying artifacts (cosign) |
| **CI/CD** | Continuous Integration / Continuous Deployment |
| **OIDC** | OpenID Connect — authentication layer on OAuth2 |
| **Least privilege** | Granting minimum permissions needed |
| **Secret rotation** | Periodically changing credentials |
| **Provenance** | Verifiable information about how an artifact was built |
| **Zero trust** | Security model: never trust, always verify |

---

## 23. Further Reading

- *Secrets Management* — HashiCorp Vault documentation
- [OWASP Software Supply Chain Security](https://owasp.org/www-community/attacks/supply_chain_attack)
- [SLSA Framework](https://slsa.dev/)
- [Sigstore Documentation](https://docs.sigstore.dev/)
- [Kyverno Documentation](https://kyverno.io/docs/)
- [Open Policy Agent (OPA)](https://www.openpolicyagent.org/)
- [External Secrets Operator](https://external-secrets.io/)
- [AWS Secrets Manager Documentation](https://docs.aws.amazon.com/secretsmanager/)
- [GCP Secret Manager Documentation](https://cloud.google.com/secret-manager/docs)
- [Azure Key Vault Documentation](https://docs.microsoft.com/azure/key-vault/)

---

### ✅ Summary

> **Secrets management** protects sensitive credentials through secure storage, access control, rotation, and injection—never storing secrets in Git or container images. Use secrets managers (Vault, AWS Secrets Manager, GCP Secret Manager, Azure Key Vault) with dynamic secrets and least-privilege access. **Supply chain security** protects the entire software lifecycle from code to deployment through SBOMs, image signing (cosign/Sigstore), dependency scanning, policy as code (OPA/Kyverno), and SLSA provenance. Implement CI/CD security with OIDC, signed commits, dependency scanning, and image verification. Adopt zero trust principles: never trust, always verify, use short-lived credentials, and enforce policy at every stage. Test regularly, rotate secrets, and maintain audit trails for all access.

*End of document.*
