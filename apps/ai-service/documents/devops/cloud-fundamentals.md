---
title: Cloud Fundamentals
topic: cloud-fundamentals
role: devops
license_note: Original engineering handbook material.
---

# Cloud Fundamentals — A Complete Guide

> **Author's note:** This document is a self-contained reference on cloud computing fundamentals for DevOps engineers, cloud engineers, and architects. It covers cloud service models (IaaS, PaaS, SaaS), deployment models (public, private, hybrid, multi-cloud), core cloud concepts (regions, availability zones, VPC, compute, storage, networking, IAM, serverless, containers), AWS/GCP/Azure service mappings, cost management, well-architected frameworks, migration strategies, cloud-native design, and operational best practices. It assumes familiarity with operating systems, networking, and virtualization but goes deep enough to be useful for designing, provisioning, and operating workloads in public clouds. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Cloud Computing](#1-introduction-to-cloud-computing)
2. [Service Models: IaaS, PaaS, SaaS](#2-service-models-iaas-paas-saas)
3. [Deployment Models](#3-deployment-models)
4. [Core Cloud Concepts](#4-core-cloud-concepts)
5. [Compute Services](#5-compute-services)
6. [Storage Services](#6-storage-services)
7. [Networking in the Cloud](#7-networking-in-the-cloud)
8. [Identity and Access Management](#8-identity-and-access-management)
9. [Serverless and Event-Driven Cloud](#9-serverless-and-event-driven-cloud)
10. [Containers and Kubernetes in the Cloud](#10-containers-and-kubernetes-in-the-cloud)
11. [Database Services](#11-database-services)
12. [Cloud Providers: AWS, GCP, Azure](#12-cloud-providers-aws-gcp-azure)
13. [Cost Management and FinOps](#13-cost-management-and-finops)
14. [Well-Architected Frameworks](#14-well-architected-frameworks)
15. [Migration Strategies](#15-migration-strategies)
16. [Cloud-Native Design Principles](#16-cloud-native-design-principles)
17. [Observability and Operations in the Cloud](#17-observability-and-operations-in-the-cloud)
18. [Security and Compliance in the Cloud](#18-security-and-compliance-in-the-cloud)
19. [Multi-Cloud and Hybrid Cloud](#19-multi-cloud-and-hybrid-cloud)
20. [Practical Examples](#20-practical-examples)
21. [Questions & Answers](#21-questions--answers)
22. [Glossary](#22-glossary)
23. [Further Reading](#23-further-reading)

---

## 1. Introduction to Cloud Computing

**Cloud computing** is the on-demand delivery of computing resources — servers, storage, databases, networking, software, analytics, and intelligence — over the internet with pay-as-you-go pricing.

### Essential characteristics (NIST definition)

| Characteristic | Meaning |
|----------------|---------|
| **On-demand self-service** | Users provision resources without human interaction with the provider |
| **Broad network access** | Resources accessible over the network via standard mechanisms |
| **Resource pooling** | Multi-tenancy; provider resources pooled to serve multiple consumers |
| **Rapid elasticity** | Capabilities scale out and in rapidly, often automatically |
| **Measured service** | Resource usage is measured, controlled, and reported (billing) |

### Why cloud computing

| Driver | Explanation |
|--------|-------------|
| **Agility** | Provision infrastructure in minutes instead of weeks |
| **Elasticity** | Scale to match demand; no over-provisioning |
| **Cost** | Shift from CapEx (buying hardware) to OpEx (paying for use) |
| **Global reach** | Deploy in regions close to users |
| **Reliability** | Multi-AZ, multi-region architectures for HA |
| **Managed services** | Offload undifferentiated heavy lifting (patching, backups) |

### Cloud economics

```
Traditional data center:          Cloud:
CapEx (servers, racks, power)     OpEx (hourly/monthly usage)
Long procurement cycles           Self-service, minutes
Fixed capacity                    Elastic, pay for what you use
Data center staffing              Managed services reduce staffing
Capital depreciation              No depreciation; expense as used
```

---

## 2. Service Models: IaaS, PaaS, SaaS

### Comparison

| Model | What you manage | What provider manages | Examples |
|-------|----------------|----------------------|----------|
| **IaaS** | OS, middleware, runtime, apps, data | Virtualization, servers, storage, networking | AWS EC2, GCP Compute Engine, Azure VMs |
| **PaaS** | Apps, data | OS, middleware, runtime, servers, storage | AWS Elastic Beanstalk, GCP App Engine, Azure App Service |
| **SaaS** | Nothing (just use it) | Everything | Salesforce, Gmail, Office 365, Slack |

### Shared responsibility model

| Layer | Cloud Provider | Customer |
|-------|---------------|----------|
| Physical facilities, hardware, hypervisor | ✅ | ❌ |
| Guest OS, patching | Varies (PaaS: provider; IaaS: customer) | Varies |
| Application code, data | ❌ | ✅ |
| Identity and access policies | ❌ | ✅ |
| Network configuration (firewall rules, VPC) | Infrastructure | Customer configures |

> **Rule:** The cloud provider secures the **cloud**; the customer secures what is **in the cloud**.

---

## 3. Deployment Models

| Model | Description | Use case |
|-------|-------------|----------|
| **Public cloud** | Resources shared over public internet; owned by provider | Startups, web apps, variable workloads |
| **Private cloud** | Dedicated infrastructure for one organization | Regulated industries, legacy apps |
| **Hybrid cloud** | Mix of on-premises and public cloud with orchestration | Data residency, gradual migration |
| **Multi-cloud** | Use of multiple public cloud providers | Avoid vendor lock-in, best-of-breed services |
| **Community cloud** | Shared infrastructure for specific community | Government, healthcare consortia |

---

## 4. Core Cloud Concepts

### Regions and Availability Zones

```
Region (geographic area)
├── Availability Zone 1 (isolated data center)
├── Availability Zone 2 (isolated data center)
└── Availability Zone 3 (isolated data center)
```

- **Region:** A geographic area containing multiple AZs (e.g., `us-east-1`, `eu-west-1`).
- **Availability Zone (AZ):** One or more discrete data centers with redundant power, networking, and connectivity within a region. AZs are isolated from failures in other AZs but connected via low-latency links.
- **Edge locations / Points of Presence (PoP):** Smaller sites for content delivery (CDN) and DNS.

### Compute, Storage, Networking primitives

```
┌─────────────────────────────────────────┐
│              Cloud Region               │
│  ┌──────────┐  ┌──────────┐  ┌──────┐  │
│  │  AZ-1    │  │  AZ-2    │  │ AZ-3 │  │
│  │  ┌────┐  │  │  ┌────┐  │  │      │  │
│  │  │ VM │  │  │  │ VM │  │  │  ... │  │
│  │  └────┘  │  │  └────┘  │  │      │  │
│  └──────────┘  └──────────┘  └──────┘  │
│                                         │
│  VPC (virtual network)                  │
│  ┌──────────┐  ┌──────────┐            │
│  │ Subnet A │  │ Subnet B │            │
│  └──────────┘  └──────────┘            │
└─────────────────────────────────────────┘
```

---

## 5. Compute Services

### Virtual machines (IaaS)

| Provider | Service | Description |
|----------|---------|-------------|
| AWS | EC2 | Elastic Compute Cloud — resizable VMs |
| GCP | Compute Engine | Scalable VMs |
| Azure | Virtual Machines | General-purpose VMs |

### Instance types

| Family | Use case |
|--------|----------|
| General purpose | Balanced compute/memory (web servers, dev environments) |
| Compute optimized | CPU-bound (batch processing, gaming servers) |
| Memory optimized | In-memory databases, real-time analytics |
| Storage optimized | High I/O (NoSQL, data warehousing) |
| GPU accelerated | ML training, rendering, video transcoding |

### Purchasing options

| Option | Description | Discount |
|--------|-------------|----------|
| **On-demand** | Pay by second/hour, no commitment | Baseline |
| **Reserved / Committed use** | Commit to 1-3 years | Up to 70% off |
| **Spot / Preemptible** | Interruptible capacity | Up to 90% off |
| **Savings plans** | Commit to spend amount | Discount across services |

### Key concepts

- **Amazon Machine Image (AMI)** / **Custom image**: Pre-configured OS image for VMs.
- **User data / cloud-init**: Script executed at first boot for bootstrapping.
- **Instance metadata**: Metadata service (e.g., `169.254.169.254`) providing instance info.
- **Placement groups**: Control placement of instances (cluster, spread, partition).

---

## 6. Storage Services

### Object storage

| Provider | Service | Use case |
|----------|---------|----------|
| AWS | S3 | Objects, backups, static websites, data lakes |
| GCP | Cloud Storage | Objects, archival |
| Azure | Blob Storage | Objects, backup |

| Storage class | Use case | Retrieval |
|---------------|----------|-----------|
| Standard | Frequently accessed | Milliseconds |
| Standard-IA / Infrequent Access | Less frequent, rapid access | Milliseconds |
| One Zone-IA | Non-critical, infrequent | Milliseconds |
| Glacier / Archive | Long-term archival | Minutes to hours |
| Deep Archive | Rarely accessed | Hours |

### Block storage

| Provider | Service | Use case |
|----------|---------|----------|
| AWS | EBS | EC2 root volumes, databases |
| GCP | Persistent Disk | VM boot disks |
| Azure | Managed Disks | VM storage |

### File storage (managed NAS)

| Provider | Service | Use case |
|----------|---------|----------|
| AWS | EFS | Shared Linux file systems |
| GCP | Filestore | Managed NFS |
| Azure | Azure Files | SMB file shares |

### Comparison

| Storage type | Access | Use case |
|--------------|--------|----------|
| Object (S3) | HTTP/REST | Backups, media, data lakes |
| Block (EBS) | Low-level disk | Databases, boot volumes |
| File (EFS) | NFS/SMB | Shared app config, home directories |

---

## 7. Networking in the Cloud

### Virtual Private Cloud (VPC)

A VPC is a logically isolated virtual network dedicated to your account.

| Provider | Service |
|----------|---------|
| AWS | VPC |
| GCP | VPC |
| Azure | Virtual Network (VNet) |

### Core networking components

| Component | Purpose |
|-----------|---------|
| **Subnet** | Segment of a VPC IP range in a specific AZ |
| **Route table** | Rules directing traffic |
| **Internet Gateway (IGW)** | VPC-to-internet connectivity |
| **NAT Gateway** | Outbound internet for private subnets |
| **Security Group** | Instance-level firewall (stateful) |
| **Network ACL** | Subnet-level firewall (stateless) |
| **VPC Peering** | Connect two VPCs |
| **Transit Gateway** | Hub for many VPCs/on-prem |
| **VPN Gateway** | Site-to-site IPsec VPN |
| **Direct Connect / Interconnect / ExpressRoute** | Dedicated private connection to cloud |

### Security Group vs NACL

| Aspect | Security Group | Network ACL |
|--------|---------------|-------------|
| Scope | Instance level | Subnet level |
| Stateful | Yes (return traffic allowed) | No (stateless) |
| Rules | Allow only | Allow and deny |
| Evaluation | All rules evaluated | Ordered rules |

---

## 8. Identity and Access Management

### Core concepts

| Concept | Description |
|---------|-------------|
| **Identity** | User, role, or service account |
| **Authentication** | Proving identity (password, MFA, keys) |
| **Authorization** | What an identity can do (policies) |
| **Principal** | Entity making a request |

### IAM model

```
Principal (user/role/service account)
     │
     ▼
Policy (JSON document: effect, action, resource, condition)
     │
     ▼
Allow / Deny decision
```

### IAM best practices

| Practice | Explanation |
|----------|-------------|
| **Least privilege** | Grant minimum permissions needed |
| **Roles over long-term keys** | Use temporary credentials (STS) |
| **MFA** | Multi-factor authentication for human users |
| **Rotate credentials** | Regularly rotate access keys |
| **Audit** | CloudTrail / Cloud Audit Logs / Azure Activity Log |

### Example policy (AWS IAM)

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject"],
      "Resource": "arn:aws:s3:::my-bucket/*"
    },
    {
      "Effect": "Deny",
      "Action": ["ec2:TerminateInstances"],
      "Resource": "*",
      "Condition": {
        "StringNotEquals": {"aws:PrincipalTag/team": "platform"}
      }
    }
  ]
}
```

---

## 9. Serverless and Event-Driven Cloud

### Serverless compute (FaaS)

| Provider | Service | Trigger examples |
|----------|---------|-----------------|
| AWS | Lambda | S3 upload, API Gateway, DynamoDB stream |
| GCP | Cloud Functions | Cloud Storage, Pub/Sub, HTTP |
| Azure | Azure Functions | Blob storage, Event Grid, HTTP |

### Event-driven architecture

```
Event Source (S3 upload) ─────► Event Bus (EventBridge/EventGrid/Pub/Sub) ─────► Consumer (Lambda/Function)
```

### Benefits

- No servers to manage
- Automatic scaling (including to zero)
- Pay per invocation and duration
- Event-driven, loosely coupled

### Limitations

- Cold starts (latency on first invocation)
- Execution time limits (e.g., 15 min Lambda)
- Vendor lock-in
- Debugging complexity across services

---

## 10. Containers and Kubernetes in the Cloud

### Managed Kubernetes (K8s)

| Provider | Service |
|----------|---------|
| AWS | EKS (Elastic Kubernetes Service) |
| GCP | GKE (Google Kubernetes Engine) |
| Azure | AKS (Azure Kubernetes Service) |

### Container registry

| Provider | Service |
|----------|---------|
| AWS | ECR |
| GCP | Artifact Registry / GCR |
| Azure | ACR |

### Serverless containers

| Provider | Service |
|----------|---------|
| AWS | Fargate, ECS |
| GCP | Cloud Run, GKE Autopilot |
| Azure | Container Apps, ACI |

### Key concepts

- **Cluster:** Set of nodes running containers.
- **Node:** VM running kubelet and container runtime.
- **Pod:** Smallest deployable unit (one or more containers).
- **Service:** Stable network endpoint for pods.
- **Ingress:** HTTP(S) routing to services.
- **CSI:** Container Storage Interface for persistent volumes.
- **CNIs:** Container Networking Interface for pod networking.

---

## 11. Database Services

### Relational (RDS)

| Provider | Service |
|----------|---------|
| AWS | RDS (Aurora, MySQL, PostgreSQL, Oracle, SQL Server) |
| GCP | Cloud SQL, AlloyDB |
| Azure | Azure Database for PostgreSQL/MySQL, Azure SQL |

### NoSQL

| Provider | Service | Type |
|----------|---------|------|
| AWS | DynamoDB | Key-value / document |
| AWS | DocumentDB | Document (Mongo-compatible) |
| GCP | Firestore / Datastore | Document |
| GCP | Bigtable | Wide-column |
| Azure | Cosmos DB | Multi-model |

### In-memory / caching

| Provider | Service |
|----------|---------|
| AWS | ElastiCache (Redis, Memcached) |
| GCP | Memorystore (Redis, Memcached) |
| Azure | Azure Cache for Redis |

### Data warehousing

| Provider | Service |
|----------|---------|
| AWS | Redshift |
| GCP | BigQuery |
| Azure | Synapse Analytics |

### Database selection guide

| Workload | Recommendation |
|----------|---------------|
| Relational, ACID, complex queries | RDS / Cloud SQL / Azure SQL |
| Key-value, high throughput, low latency | DynamoDB |
| Document, flexible schema | DocumentDB / Firestore / Cosmos DB |
| Wide-column, time series | Bigtable / Cosmos DB |
| Analytics, petabyte scale | Redshift / BigQuery / Synapse |
| Caching, sessions | ElastiCache / Memorystore / Azure Cache for Redis |

---

## 12. Cloud Providers: AWS, GCP, Azure

### Service mapping

| Category | AWS | GCP | Azure |
|----------|-----|-----|-------|
| Compute | EC2 | Compute Engine | Virtual Machines |
| Serverless | Lambda | Cloud Functions | Azure Functions |
| Containers | EKS, ECS, Fargate | GKE, Cloud Run | AKS, Container Apps |
| Object storage | S3 | Cloud Storage | Blob Storage |
| Block storage | EBS | Persistent Disk | Managed Disks |
| File storage | EFS | Filestore | Azure Files |
| Relational DB | RDS, Aurora | Cloud SQL, AlloyDB | Azure SQL, Database for PostgreSQL |
| NoSQL | DynamoDB | Firestore, Datastore, Bigtable | Cosmos DB |
| Cache | ElastiCache | Memorystore | Azure Cache for Redis |
| Data warehouse | Redshift | BigQuery | Synapse Analytics |
| Kubernetes | EKS | GKE | AKS |
| Container registry | ECR | Artifact Registry | ACR |
| CDN | CloudFront | Cloud CDN | Azure CDN |
| DNS | Route 53 | Cloud DNS | Azure DNS |
| CI/CD | CodeBuild, CodePipeline | Cloud Build | Azure DevOps |
| IaC | CloudFormation | Deployment Manager / Terraform | ARM / Bicep / Terraform |
| Secrets | Secrets Manager | Secret Manager | Key Vault |
| Monitoring | CloudWatch | Cloud Monitoring | Azure Monitor |
| Logging | CloudTrail / CloudWatch Logs | Cloud Audit Logs / Logging | Azure Monitor Logs |
| IAM | IAM | IAM | Azure AD / Entra ID |
| VPC | VPC | VPC | Virtual Network |
| Load balancer | ALB / NLB | Cloud Load Balancing | Load Balancer / Application Gateway |
| VPN / Direct connect | VPN / Direct Connect | Cloud VPN / Interconnect | VPN Gateway / ExpressRoute |

### Choosing a provider

| Factor | Consideration |
|--------|---------------|
| Existing agreements | Enterprise agreements, existing licenses |
| Workload fit | Some services stronger on certain providers (e.g., BigQuery for analytics) |
| Talent | Team's existing expertise |
| Region coverage | Where your users and data must reside |
| Cost | Pricing models differ; model your workload |
| Lock-in | Consider abstraction (Terraform, Kubernetes) |

---

## 13. Cost Management and FinOps

### Cloud cost pillars

| Pillar | Focus |
|--------|-------|
| **Visibility** | Tagging, cost allocation, dashboards |
| **Optimization** | Right-sizing, reserved instances, spot instances |
| **Governance** | Budgets, alerts, policies |
| **Chargeback/showback** | Allocate costs to teams |

### Cost optimization strategies

| Strategy | Savings potential |
|----------|-------------------|
| **Right-sizing** | Downsize overprovisioned instances | 20-40% |
| **Reserved instances / Committed use** | 1-3 year commitment | 40-70% |
| **Spot / Preemptible** | Interruptible workloads | 60-90% |
| **Savings plans** | Commit to hourly spend | 30-66% |
| **Delete unused resources** | Orphaned volumes, IPs, snapshots | Variable |
| **Auto-scaling** | Match capacity to demand | 20-50% |
| **Storage tiering** | Move cold data to cheaper tiers | 50-90% |

### FinOps lifecycle

```
Inform → Optimize → Operate
(visibility)   (savings)   (governance)
```

### Common cost pitfalls

- Data egress charges (data leaving cloud to internet)
- Overprovisioned instances
- Unattended load balancers, NAT gateways
- Unused IP addresses
- Expensive storage class for cold data
- No tagging → cannot allocate costs

---

## 14. Well-Architected Frameworks

### AWS Well-Architected Pillars

| Pillar | Focus |
|--------|-------|
| **Operational Excellence** | Run and monitor, improve |
| **Security** | Protect data, systems, assets |
| **Reliability** | Recover from failure, scale |
| **Performance Efficiency** | Use resources efficiently |
| **Cost Optimization** | Avoid unnecessary cost |
| **Sustainability** (added later) | Reduce environmental impact |

### General design questions

- How do you handle failure of any single component?
- How do you scale horizontally?
- How is data encrypted at rest and in transit?
- How do you detect and respond to security events?
- How do you track and control costs?

---

## 15. Migration Strategies

### The 6 Rs of migration

| Strategy | Description |
|----------|-------------|
| **Rehost** ("lift and shift") | Move VMs as-is to cloud (EC2) |
| **Replatform** | Minor changes (e.g., move DB to RDS) |
| **Repurchase** | Move to SaaS (e.g., CRM to Salesforce) |
| **Refactor** | Re-architect for cloud-native |
| **Retire** | Decommission unused |
| **Retain** | Keep on-premises (regulatory, legacy) |

### Migration steps

1. **Discover:** Inventory on-premises assets, dependencies.
2. **Plan:** Design target architecture, choose migration wave.
3. **Migrate:** Use migration services (AWS Migration Hub, GCP Migrate for Compute Engine, Azure Migrate).
4. **Modernize:** Refactor for cloud-native benefits.
5. **Operate:** Implement monitoring, cost governance.

### Data transfer options

| Method | Use case |
|--------|---------|
| **Online transfer** | AWS DataSync, GCP Transfer Service, Azure Data Factory |
| **Offline physical** | AWS Snowball, GCP Transfer Appliance, Azure Data Box |
| **Database migration** | AWS DMS, GCP Database Migration Service, Azure DMS |

---

## 16. Cloud-Native Design Principles

### Twelve-Factor App principles

| Factor | Principle |
|--------|-----------|
| **Codebase** | One codebase tracked in revision control, many deploys |
| **Dependencies** | Explicitly declare and isolate dependencies |
| **Config** | Store config in environment variables |
| **Backing services** | Treat databases, queues as attached resources |
| **Build, release, run** | Strictly separate build and run stages |
| **Processes** | Execute as stateless processes |
| **Port binding** | Export services via port binding |
| **Concurrency** | Scale via process model |
| **Disposability** | Fast startup, graceful shutdown |
| **Dev/prod parity** | Keep environments similar |
| **Logs** | Treat logs as event streams |
| **Admin processes** | Run admin/management tasks as one-off processes |

### Cloud-native characteristics

- Microservices architecture
- Containers and Kubernetes
- Declarative APIs
- Immutable infrastructure
- Observability (metrics, logs, traces)
- Automation (CI/CD, GitOps)
- Resilience (retries, circuit breakers, bulkheads)

---

## 17. Observability and Operations in the Cloud

### Observability stack

| Layer | AWS | GCP | Azure |
|-------|-----|-----|-------|
| **Metrics** | CloudWatch | Cloud Monitoring | Azure Monitor |
| **Logs** | CloudWatch Logs | Cloud Logging | Azure Monitor Logs |
| **Traces** | X-Ray | Cloud Trace | Azure Monitor Application Insights |
| **Alerting** | CloudWatch Alarms | Alerting | Azure Monitor Alerts |
| **Dashboard** | CloudWatch Dashboards | Dashboards | Azure Dashboards |

### Key metrics to monitor

- CPU, memory, disk, network utilization
- Request latency (p50, p95, p99)
- Error rates (4xx, 5xx)
- Queue depth
- Connection pool utilization
- Cost per hour/day

### CloudWatch / Monitoring best practices

- Create alarms on SLA-relevant thresholds.
- Use anomaly detection for baselines.
- Correlate metrics with deployment events.
- Retain logs per compliance requirements.

---

## 18. Security and Compliance in the Cloud

### Cloud security best practices

| Area | Practice |
|------|----------|
| **Identity** | IAM roles, MFA, least privilege, no root account |
| **Network** | Private subnets, security groups, WAF, private endpoints |
| **Data** | Encrypt at rest (KMS), in transit (TLS), classify data |
| **Secrets** | Secrets Manager / Secret Manager / Key Vault |
| **Logging** | CloudTrail / Audit Logs / Activity Log retained |
| **Compliance** | AWS Artifact, GCP Compliance, Azure Compliance |
| **Patching** | Automated patch management (SSM, Update Manager) |

### Key Management Service (KMS)

| Provider | Service |
|----------|---------|
| AWS | KMS |
| GCP | Cloud KMS |
| Azure | Key Vault |

### Compliance frameworks

- SOC 2, ISO 27001, PCI-DSS, HIPAA, GDPR, FedRAMP
- Cloud providers publish compliance reports (AWS Artifact).

---

## 19. Multi-Cloud and Hybrid Cloud

### Multi-cloud strategies

| Strategy | Description |
|----------|-------------|
| **Best-of-breed** | Use each provider for what it does best |
| **Risk mitigation** | Avoid single-provider outage risk |
| **Negotiation** | Leverage competition for pricing |
| **Data residency** | Store data in specific regions/providers |

### Multi-cloud challenges

- Different APIs, terminology, and tooling
- Data transfer costs between providers
- Inconsistent security models
- Skills required for multiple platforms
- No unified control plane by default

### Multi-cloud enabling technologies

- **Kubernetes:** Abstracts compute across providers.
- **Terraform:** Provider-agnostic IaC.
- **Service mesh (Istio, Linkerd):** Connects services across clouds.
- **Multi-cloud DNS (Cloudflare, Route 53):** Global traffic steering.

### Hybrid cloud

- Connect on-premises to cloud via VPN, Direct Connect, Interconnect, ExpressRoute.
- Extend on-premises identity to cloud (AD federation).
- Use cloud for burst capacity ("cloud bursting").

---

## 20. Practical Examples

### 20.1 AWS: Launch EC2 with user data

```bash
aws ec2 run-instances \
  --image-id ami-0c101f26f147fa7fd \
  --instance-type t3.micro \
  --key-name my-key \
  --security-group-ids sg-0123456789abcdef0 \
  --subnet-id subnet-0123456789abcdef0 \
  --user-data file://user-data.sh \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=web-server}]'
```

`user-data.sh`:
```bash
#!/bin/bash
apt-get update
apt-get install -y nginx
systemctl enable nginx
systemctl start nginx
echo "<h1>Hello from $(hostname)</h1>" > /var/www/html/index.html
```

### 20.2 AWS CLI: Create S3 bucket with encryption

```bash
aws s3 mb s3://my-app-backups
aws s3api put-bucket-encryption \
  --bucket my-app-backups \
  --server-side-encryption-configuration '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
aws s3api put-public-access-block \
  --bucket my-app-backups \
  --public-access-block-configuration "BlockPublicAcls=true,BlockPublicPolicy=true,IgnorePublicAcls=true,RestrictPublicBuckets=true"
```

### 20.3 GCP: Create a Cloud Run service

```bash
gcloud run deploy my-service \
  --image gcr.io/PROJECT_ID/my-app \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi \
  --cpu 1
```

### 20.4 Azure: Create a resource group and VM

```bash
az group create --name myResourceGroup --location eastus
az vm create \
  --resource-group myResourceGroup \
  --name myVM \
  --image Ubuntu2204 \
  --admin-username azureuser \
  --generate-ssh-keys \
  --size Standard_D2s_v3
```

### 20.4b: Terraform: Multi-provider (AWS + GCP)

```hcl
provider "aws" {
  region = "us-east-1"
  alias  = "aws_useast1"
}

provider "google" {
  project = "my-project"
  region  = "us-central1"
  alias   = "gcp_uscentral1"
}

resource "aws_instance" "web" {
  provider = aws.aws_useast1
  ami           = "ami-0c101f26f147fa7fd"
  instance_type = "t3.micro"
}

resource "google_compute_instance" "web" {
  provider = google.gcp_uscentral1
  name         = "web-instance"
  machine_type = "e2-medium"
  zone         = "us-central1-a"
  boot_disk {
    initialize_params {
      image = "debian-cloud/debian-11"
    }
  }
  network_interface {
    network = "default"
    access_config = {}
  }
}
```

---

## 21. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is cloud computing?**
**A:** Cloud computing is the on-demand delivery of computing resources (servers, storage, databases, networking, software) over the internet with pay-as-you-go pricing.

---

**Q2. What is the difference between IaaS, PaaS, and SaaS?**
**A:** IaaS provides virtualized infrastructure (you manage OS/apps); PaaS provides a platform (you manage apps/data); SaaS provides complete software (you just use it).

---

**Q3. What is a region in cloud computing?**
**A:** A region is a geographic area containing multiple isolated data centers (Availability Zones) where cloud providers operate.

---

**Q4. What is an Availability Zone (AZ)?**
**A:** An AZ is one or more discrete data centers with redundant power, networking, and connectivity within a region, isolated from failures in other AZs.

---

**Q5. What is a VPC?**
**A:** A Virtual Private Cloud is a logically isolated virtual network dedicated to your cloud account, where you control IP ranges, subnets, and routing.

---

**Q6. What is a security group?**
**A:** A security group is a stateful, instance-level firewall that controls inbound and outbound traffic to resources.

---

**Q7. What is IAM?**
**A:** IAM (Identity and Access Management) is the service that controls who (identity) can do what (permissions) on which resources.

---

**Q8. What is least privilege?**
**A:** Least privilege means granting only the minimum permissions required for a task, reducing blast radius if credentials are compromised.

---

**Q9. What is serverless computing?**
**A:** Serverless computing (FaaS) runs code in response to events without managing servers; you pay per invocation and duration.

---

**Q10. What is a managed database (RDS/Cloud SQL)?**
**A:** A managed database is a database service where the cloud provider handles patching, backups, scaling, and high availability.

---

**Q11. What is object storage?**
**A:** Object storage (S3, Cloud Storage, Blob Storage) stores unstructured data as objects accessible via HTTP, ideal for backups, media, and data lakes.

---

**Q12. What is spot/preemptible instance pricing?**
**A:** Spot/preemptible instances are spare capacity sold at a discount but can be reclaimed by the provider with short notice.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the shared responsibility model?**
**A:** The cloud provider secures the cloud (physical infrastructure, hypervisor); the customer secures what is in the cloud (OS, applications, data, IAM policies).

---

**Q14. What is the difference between public, private, hybrid, and multi-cloud?**
**A:** Public cloud is shared infrastructure; private cloud is dedicated to one organization; hybrid mixes on-premises and public cloud; multi-cloud uses multiple public providers.

---

**Q15. What is auto-scaling?**
**A:** Auto-scaling automatically adds or removes compute capacity based on demand (CPU, request count, custom metrics).

---

**Q16. What is a load balancer?**
**A:** A load balancer distributes incoming traffic across multiple targets (instances, containers, IP addresses) to improve availability and performance.

---

**Q17. What is a NAT Gateway?**
**A:** A NAT Gateway allows instances in a private subnet to initiate outbound internet traffic while preventing inbound connections from the internet.

---

**Q18. What is VPC peering?**
**A:** VPC peering connects two VPCs so resources in each can communicate using private IP addresses, as if on the same network.

---

**Q19. What is Direct Connect / Interconnect / ExpressRoute?**
**A:** These are dedicated private network connections between on-premises infrastructure and cloud providers, bypassing the public internet.

---

**Q20. What is a reserved instance / committed use discount?**
**A:** A commitment to use a specific amount of compute for 1-3 years in exchange for a significant discount compared to on-demand pricing.

---

**Q21. What is a spot instance / preemptible VM?**
**A:** A spot/preemptible instance is unused cloud capacity offered at a steep discount that can be reclaimed by the provider when capacity is needed elsewhere.

---

**Q22. What is a CDN?**
**A:** A Content Delivery Network (CloudFront, Cloud CDN, Azure CDN) caches static content at edge locations close to users to reduce latency.

---

**Q23. What is Infrastructure as Code (IaC)?**
**A:** IaC is managing infrastructure through machine-readable definition files (Terraform, CloudFormation, ARM, Bicep) rather than manual console operations.

---

**Q24. What is a service mesh?**
**A:** A service mesh (Istio, Linkerd) is a dedicated infrastructure layer for service-to-service communication, handling security, observability, and reliability.

---

**Q25. What is cloud bursting?**
**A:** Cloud bursting is a hybrid cloud pattern where on-premises infrastructure bursts into the public cloud during peak demand.

---

**Q26. What is a managed Kubernetes service (EKS/GKE/AKS)?**
**A:** A managed Kubernetes service where the cloud provider manages the control plane (masters), and you manage worker nodes (or use serverless nodes).

---

**Q27. What is serverless container (Fargate/Cloud Run/Container Apps)?**
**A:** Serverless containers run containers without managing underlying servers; the provider provisions and scales infrastructure automatically.

---

**Q28. What is FinOps?**
**A:** FinOps (Financial Operations) is the practice of managing cloud costs through visibility, optimization, and governance across teams.

---

**Q29. What is right-sizing?**
**A:** Right-sizing is matching instance size to actual workload demand to avoid over-provisioning and wasted spend.

---

**Q30. What is a service level objective (SLO)?**
**A:** An SLO is a target value for a service level indicator (e.g., 99.9% availability, p99 latency < 200ms).

---

### 🔴 Advanced Level (≥ 10)

**Q31. How does AWS IAM differ from GCP IAM and Azure AD/Entra ID?**
**A:** AWS IAM is account-centric with users/roles/policies; GCP IAM is organization/folder/project-centric with role bindings; Azure Entra ID (formerly AD) is identity-centric with role-based access control at subscription/resource group scope.

---

**Q32. What is a VPC endpoint and why use it?**
**A:** A VPC endpoint enables private connectivity between your VPC and supported AWS services (S3, DynamoDB) without traversing the public internet or requiring a NAT gateway.

---

**Q33. What is the difference between a public and private subnet?**
**A:** A public subnet has a route to an Internet Gateway; a private subnet does not and typically routes outbound traffic through a NAT Gateway.

---

**Q34. What is a NAT Gateway and when is it needed?**
**A:** A NAT Gateway allows instances in private subnets to access the internet for updates while blocking inbound internet connections.

---

**Q35. How does auto-scaling work with load balancers?**
**A:** The load balancer distributes traffic across healthy instances; auto-scaling adds/removes instances based on metrics (CPU, request count) to maintain performance.

---

**Q36. What is a cold start in serverless?**
**A:** A cold start is the latency incurred when a serverless function is invoked after being idle, because the provider must initialize a new execution environment.

---

**Q37. What is event-driven architecture in the cloud?**
**A:** Event-driven architecture uses events (object uploads, messages, schedule) to trigger loosely coupled services via event buses (EventBridge, EventGrid, Pub/Sub).

---

**Q38. What is data egress cost and why does it matter?**
**A:** Data egress cost is charged for data leaving the cloud provider's network to the internet; it can be significant for architectures with heavy outbound traffic.

---

**Q39. What is a CloudFormation / ARM / Bicep template?**
**A:** These are provider-native IaC templates (AWS CloudFormation, Azure ARM/Bicep) that declaratively define cloud resources.

---

**Q40. How do you achieve multi-region disaster recovery in the cloud?**
**A:** Deploy critical workloads across multiple regions, replicate data (RDS cross-region replication, S3 cross-region replication), use global load balancing (Route 53, Global Traffic Manager), and automate failover.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. Your AWS bill spiked 300% last month. How do you investigate and reduce it?**
**A:**
1. Open AWS Cost Explorer and filter by service, linked account, and usage type to identify the spike source.
2. Check for unexpected data egress, NAT Gateway usage, or unused resources (EBS volumes, snapshots, Elastic IPs, load balancers).
3. Identify newly launched large instances or data transfer between regions.
4. Right-size or terminate unused resources; move cold data to S3 Glacier; enable S3 Intelligent Tiering.
5. Set up AWS Budgets with alerts and Reserved Instance/Savings Plan recommendations.
6. Implement tagging for cost allocation and review weekly.

---

**Q42. You need to migrate a 100 TB on-premises database to the cloud with minimal downtime. How do you do it?**
**A:**
1. Assess database size, change rate, and acceptable downtime.
2. For minimal downtime, use AWS DMS (Database Migration Service) for continuous replication: initial load + ongoing CDC (change data capture).
3. Alternatively, use physical offline transfer (AWS Snowball) for the bulk initial load, then DMS for delta sync.
4. Test the migration in a staging environment first.
5. Cut over during a maintenance window: stop writes to on-prem, let DMS catch up, point applications to the cloud database.
6. Decommission on-premises database after validation.

---

**Q43. Your application is in a single region and suffered an outage. How do you make it multi-region?**
**A:**
1. Deploy the same infrastructure to a second region using IaC (Terraform/CloudFormation).
2. Replicate data: RDS cross-region read replicas, S3 cross-region replication, DynamoDB global tables.
3. Deploy a global load balancer (Route 53, Azure Traffic Manager, GCP Cloud Load Balancing) with health checks.
4. Configure active-passive or active-active routing based on RTO/RPO requirements.
5. Automate failover: Route 53 ARC or custom health checks trigger DNS failover.
6. Test failover regularly (game days).

---

**Q44. You need to run a batch job nightly that processes 10 TB of data. How do you architect it cost-effectively?**
**A:**
1. Store data in S3 (cheap object storage).
2. Use spot instances or preemptible VMs in an auto-scaling group for compute (60-90% cheaper).
3. Use a managed batch service (AWS Batch, GCP Batch, Azure Batch) to orchestrate.
4. Process in parallel across many spot instances.
5. Write results back to S3 or a data warehouse (Redshift/BigQuery/Synapse).
6. Schedule via EventBridge/Cloud Scheduler/Azure Logic Apps.
7. Use lifecycle policies to move older data to cheaper storage tiers.

---

**Q45. Your cloud security team found public S3 buckets exposing customer data. How do you remediate and prevent recurrence?**
**A:**
1. Immediately make affected buckets private (`BlockPublicAccess` at account and bucket level).
2. Audit all S3 buckets with `s3:GetBucketAcl` / `s3:GetBucketPolicy` or Config rules; identify public buckets.
3. Enable S3 Block Public Access at the AWS account level to prevent future public buckets.
4. Enforce via SCPs (Service Control Policies) or Azure Policy / GCP Organization Policies that deny public access.
5. Enable S3 server-side encryption (SSE-S3 or SSE-KMS) and default encryption.
6. Rotate any exposed credentials and review CloudTrail logs for unauthorized access.
7. Add a Config rule / Terraform policy (Sentinel/OPA) to fail CI if a bucket is public.

---

## 22. Glossary

| Term | Meaning |
|------|---------|
| **Cloud computing** | On-demand delivery of computing resources over the internet |
| **IaaS** | Infrastructure as a Service — virtualized compute, storage, network |
| **PaaS** | Platform as a Service — managed platform for applications |
| **SaaS** | Software as a Service — complete applications over the internet |
| **Region** | Geographic area containing multiple Availability Zones |
| **Availability Zone (AZ)** | Isolated data center(s) within a region |
| **VPC** | Virtual Private Cloud — isolated virtual network |
| **Subnet** | Segment of a VPC IP range in an AZ |
| **Security Group** | Stateful instance-level firewall |
| **Network ACL** | Stateless subnet-level firewall |
| **IAM** | Identity and Access Management |
| **Least privilege** | Granting minimum permissions needed |
| **Serverless / FaaS** | Function-as-a-Service — event-driven compute without servers |
| **Object storage** | S3/Cloud Storage/Blob — unstructured data via HTTP |
| **Block storage** | EBS/Persistent Disk — raw disk volumes for VMs |
| **File storage** | EFS/Filestore/Azure Files — shared NFS/SMB |
| **Managed Kubernetes** | EKS/GKE/AKS — managed control plane |
| **Serverless containers** | Fargate/Cloud Run/Container Apps — containers without servers |
| **FinOps** | Cloud financial management and optimization |
| **Reserved instance** | Committed-use discount for 1-3 years |
| **Spot instance** | Interruptible spare capacity at a discount |
| **Multi-cloud** | Using multiple public cloud providers |
| **Hybrid cloud** | Mix of on-premises and public cloud |
| **Well-Architected Framework** | Cloud provider's architectural best practices |
| **Shared responsibility model** | Division of security responsibilities between provider and customer |

---

## 23. Further Reading

- *Architecting for the Cloud* — AWS Whitepapers (aws.amazon.com/whitepapers)
- *The Well-Architected Framework* — AWS, GCP, Azure documentation
- *Cloud Native Patterns* — Boris Scholl, Trent Swanson, Peter Jausel
- *Designing Data-Intensive Applications* — Martin Kleppmann
- [AWS Well-Architected Framework](https://docs.aws.amazon.com/wellarchitected/)
- [Google Cloud Architecture Framework](https://cloud.google.com/architecture/framework)
- [Azure Well-Architected Framework](https://learn.microsoft.com/azure/architecture/framework/)
- [FinOps Foundation](https://www.finops.org/)
- [CNCF Cloud Native Landscape](https://landscape.cncf.io/)
- [AWS Pricing Calculator](https://calculator.aws/), [GCP Pricing Calculator](https://cloud.google.com/products/calculator), [Azure Pricing Calculator](https://azure.microsoft.com/pricing/calculator/)

---

### ✅ Summary

> **Cloud computing** delivers on-demand computing resources over the internet with pay-as-you-go economics. The three service models (IaaS, PaaS, SaaS) offer different levels of abstraction and management responsibility, governed by the shared responsibility model. Core building blocks include regions/AZs, VPCs, compute (VMs, serverless, containers), storage (object/block/file), databases (relational, NoSQL, cache, warehouse), and IAM. AWS, GCP, and Azure offer equivalent services with different naming and nuances. Cost management (FinOps), security (least privilege, encryption, secrets management), and observability are essential operational practices. Cloud-native design embraces elasticity, automation, microservices, and observability, while migration strategies range from rehosting to refactoring. Multi-cloud and hybrid cloud extend these principles across providers and on-premises environments.

*End of document.*
