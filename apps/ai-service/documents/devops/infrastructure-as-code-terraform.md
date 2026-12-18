---
title: Infrastructure as Code (Terraform)
topic: iac-terraform
role: devops
license_note: Original engineering handbook material.
---

# Infrastructure as Code (Terraform) — A Complete Guide

> **Author's note:** This document is a self-contained reference on Infrastructure as Code (IaC) with a focus on Terraform for DevOps engineers, platform engineers, and SREs. It covers IaC concepts, Terraform architecture, HCL syntax, providers, resources, state management, modules, workspaces, remote state, provisioners, dependency management, testing, CI/CD integration, drift detection, security, and operational best practices. It assumes familiarity with cloud concepts and the command line but goes deep enough to be useful for designing, provisioning, and operating infrastructure as code in production. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Infrastructure as Code](#1-introduction-to-infrastructure-as-code)
2. [Why IaC Matters](#2-why-iaas-matters)
3. [Terraform Architecture and Workflow](#3-terraform-architecture-and-workflow)
4. [HCL Syntax and Language Fundamentals](#4-hcl-syntax-and-language-fundamentals)
5. [Providers, Resources, and Data Sources](#5-providers-resources-and-data-sources)
6. [Variables, Outputs, and Locals](#6-variables-outputs-and-locals)
7. [Modules and Module Design](#7-modules-and-module-design)
8. [State Management and Remote State](#8-state-management-and-remote-state)
9. [Workspaces and Environment Isolation](#9-workspaces-and-environment-isolation)
10. [Dependencies, Lifecycles, and Targeting](#10-dependencies-lifecycles-and-targeting)
11. [Provisioners and Bootstrap](#11-provisioners-and-bootstrap)
12. [Terraform Cloud and Enterprise](#12-terraform-cloud-and-enterprise)
13. [Testing and Validation](#13-testing-and-validation)
14. [CI/CD Integration](#14-cicd-integration)
15. [Drift Detection and Remediation](#15-drift-detection-and-remediation)
16. [Security and Secrets in IaC](#16-security-and-secrets-in-iaac)
17. [Cost Estimation and Governance](#17-cost-estimation-and-governance)
18. [Troubleshooting Terraform](#18-troubleshooting-terraform)
19. [Practical Examples](#19-practical-examples)
20. [Questions & Answers](#20-questions--answers)
21. [Glossary](#21-glossary)
22. [Further Reading](#22-further-reading)

---

## 1. Introduction to Infrastructure as Code

**Infrastructure as Code (IaC)** is the practice of managing and provisioning infrastructure (networks, virtual machines, load balancers, databases, Kubernetes clusters, etc.) using machine-readable definition files rather than manual console clicks or interactive shell commands.

### Core idea

IaC treats infrastructure like software: it is version-controlled, tested, reviewed via pull requests, deployed through CI/CD, and subject to the same engineering discipline as application code.

```
Traditional ops:                  Infrastructure as Code:
Admin clicks in console           terraform apply
SSH into box, run commands        git push -> pipeline -> terraform apply
"Who changed the firewall?"       git log / terraform state show
Manual, unrepeatable              Declarative, reproducible, auditable
```

### Declarative vs imperative

| Approach | Description | Example |
|----------|-------------|---------|
| **Declarative** | Declare the desired state; the tool figures out how to achieve it | Terraform, CloudFormation, Pulumi |
| **Imperative** | Specify step-by-step commands to reach the state | Shell scripts, Ansible playbooks (mostly), Chef recipes |

Terraform is primarily **declarative**: you describe what infrastructure should exist, and Terraform creates, updates, or deletes resources to converge the real world to that state.

---

## 2. Why IaC Matters

### Benefits

| Benefit | Explanation |
|---------|-------------|
| **Consistency** | The same definition produces identical environments (dev, staging, prod) |
| **Speed** | Provisioning takes minutes instead of days |
| **Version control** | Infrastructure changes are tracked, reviewed, and auditable via Git |
| **Reusability** | Modules encapsulate patterns and can be reused across teams |
| **Disaster recovery** | Infrastructure can be rebuilt from code after an outage |
| **Cost control** | Resources are tagged, tracked, and can be torn down when unused |

### The cost of manual ops

- **Snowflake environments:** No two environments are identical; bugs appear only in prod.
- **Knowledge silos:** Only one person knows how the infrastructure was built.
- **Slow recovery:** Rebuilding after an outage requires remembering manual steps.
- **Untracked changes:** Manual console edits drift from documentation.

> **Rule:** If it runs in production and it isn't defined in code, it doesn't exist.

---

## 3. Terraform Architecture and Workflow

### Core workflow

```
Write configuration (HCL)  →  terraform init  →  terraform plan  →  terraform apply
```

| Command | Purpose |
|---------|---------|
| `terraform init` | Initialize working directory, download providers, configure backend |
| `terraform plan` | Preview changes Terraform will make (dry run) |
| `terraform apply` | Apply changes to reach desired state |
| `terraform destroy` | Destroy all managed infrastructure |
| `terraform fmt` | Format configuration files canonically |
| `terraform validate` | Check configuration for internal consistency |
| `terraform show` | Inspect current state or plan output |
| `terraform state list` / `state show` | Inspect state contents |

### Terraform architecture

```
terraform CLI
     │
     ▼
┌─────────────┐      ┌──────────────────┐
│   Core      │─────►│  Provider        │
│ (graph,     │      │  (AWS, Azure,    │
│  plan,      │      │   GCP, K8s,      │
│  apply)     │      │   etc.)          │
└─────────────┘      └──────────────────┘
     │                        │
     ▼                        ▼
┌─────────────┐      ┌──────────────────┐
│   State     │      │  Cloud APIs      │
│ (terraform  │─────►│  (create, read,  │
│  state)     │      │  update, delete) │
└─────────────┘      └──────────────────┘
```

### Provider model

Providers are plugins that understand a specific platform's API (AWS, Azure, Google Cloud, Kubernetes, Helm, GitHub, Cloudflare, etc.). Terraform Core is provider-agnostic; providers implement resources and data sources for their platform.

---

## 4. HCL Syntax and Language Fundamentals

**HCL** (HashiCorp Configuration Language) is Terraform's configuration language. It is declarative, human-readable, and designed for infrastructure.

### Basic blocks

```hcl
# Resource block: manages infrastructure
resource "aws_instance" "web" {
  ami           = "ami-0c101f26f147fa7fd"
  instance_type = "t3.micro"
  tags = {
    Name = "web-server"
    Environment = "production"
  }
}

# Data source: reads existing information
data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical
  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }
}

# Variable declaration
variable "instance_count" {
  description = "Number of EC2 instances"
  type        = number
  default     = 2
}

# Output block: exposes values after apply
output "instance_ids" {
  value       = aws_instance.web[*].id
  description = "IDs of provisioned instances"
}
```

### Comments and strings

```hcl
# Single-line comment
# Multi-line strings use heredoc syntax
user_data = <<-EOF
              #!/bin/bash
              apt-get update
              apt-get install -y nginx
            EOF
```

### Expressions and functions

```hcl
# String interpolation
name = "web-${var.environment}"

# Conditionals
instance_count = var.environment == "production" ? 3 : 1

# Functions
cidrnetmask("10.0.0.0/8")   # "255.0.0.0"
cidrhost("10.0.0.0/8", 5)   # "10.0.0.5"
lookup(var.tags, "Environment", "unknown")
```

### Meta-arguments

| Meta-argument | Purpose |
|---------------|---------|
| `count` | Create multiple instances of a resource |
| `for_each` | Create multiple instances from a map or set |
| `provider` | Specify a non-default provider configuration |
| `depends_on` | Explicit dependency ordering |
| `lifecycle` | Customize create/update/destroy behavior |
| `alias` | Configure multiple provider instances |

### count vs for_each

```hcl
# count: simple list
resource "aws_instance" "web" {
  count         = var.instance_count
  instance_type = "t3.micro"
  tags = { Name = "web-${count.index}" }
}

# for_each: map-based, stable identities
locals {
  instance_names = {
    web1 = { size = "t3.micro" }
    web2 = { size = "t3.small" }
  }
}

resource "aws_instance" "web" {
  for_each        = local.instance_names
  instance_type   = each.value.size
  tags = { Name = each.key }
}
```

> **Rule:** Use `for_each` over `count` when you need stable identities (so removing one item doesn't renumber the rest).

---

## 5. Providers, Resources, and Data Sources

### Provider configuration

```hcl
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
  # Multiple provider instances for multi-region
}

provider "aws" {
  alias  = "eu"
  region = "eu-west-1"
}

resource "aws_instance" "eu_web" {
  provider = aws.eu
  # ...
}
```

### Resource lifecycle

A Terraform resource represents a managed object (EC2 instance, VPC, IAM role). Terraform tracks it in state and ensures the real object matches the configuration.

### Data sources

Data sources read information from providers without managing it:

```hcl
data "aws_caller_identity" "current" {}
data "aws_availability_zones" "available" {}
data "aws_ssm_parameter" "db_password" {
  name = "/prod/db/password"
}
```

### Common provider resources

| Provider | Common resources |
|----------|------------------|
| AWS | `aws_instance`, `aws_vpc`, `aws_subnet`, `aws_security_group`, `aws_rds_instance`, `aws_lb`, `aws_eks_cluster` |
| Azure | `azurerm_resource_group`, `azurerm_virtual_network`, `azurerm_linux_virtual_machine`, `azurerm_kubernetes_cluster` |
| GCP | `google_compute_instance`, `google_compute_network`, `google_container_cluster`, `google_sql_database_instance` |
| Kubernetes | `kubernetes_deployment`, `kubernetes_service`, `kubernetes_namespace` |
| Cloudflare | `cloudflare_zone`, `cloudflare_record`, `cloudflare_load_balancer_pool` |

---

## 6. Variables, Outputs, and Locals

### Variables

```hcl
variable "environment" {
  description = "Deployment environment"
  type        = string
  validation {
    condition     = contains(["dev", "staging", "production"], var.environment)
    error_message = "Environment must be dev, staging, or production."
  }
}

variable "instance_tags" {
  description = "Tags to apply to instances"
  type        = map(string)
  default     = {}
}
```

### Passing variables

```bash
# CLI
terraform apply -var="environment=production" -var="instance_count=5"

# Variable file (.tfvars)
terraform apply -var-file="prod.tfvars"

# Environment variables
export TF_VAR_environment=production
```

### Outputs

```hcl
output "vpc_id" {
  value       = aws_vpc.main.id
  description = "The ID of the VPC"
  sensitive   = false
}

output "db_password" {
  value     = aws_db_instance.password
  sensitive = true   # Hidden in CLI output by default
}
```

### Locals

```hcl
locals {
  common_tags = {
    Environment = var.environment
    ManagedBy   = "terraform"
    Team        = "platform"
  }
  
  instance_names = [for i in range(var.instance_count) : "web-${i}"]
}

resource "aws_instance" "web" {
  count   = var.instance_count
  tags    = merge(local.common_tags, { Name = local.instance_names[count.index] })
}
```

---

## 7. Modules and Module Design

A **module** is a container for multiple resources that are used together. Modules encapsulate infrastructure patterns and promote reuse.

### Module structure

```
modules/
  vpc/
    main.tf      # resources
    variables.tf # inputs
    outputs.tf   # outputs
    README.md    # documentation
  rds/
    main.tf
    variables.tf
    outputs.tf
```

### Using a module

```hcl
module "vpc" {
  source = "./modules/vpc"
  name   = "prod-vpc"
  cidr   = "10.0.0.0/16"
}

module "eks" {
  source  = "./modules/eks"
  vpc_id  = module.vpc.vpc_id
  subnet_ids = module.vpc.private_subnet_ids
  version = "1.28"
}
```

### Module best practices

| Practice | Reason |
|----------|--------|
| Version pin external modules | Prevents unexpected breaking changes |
| Use `output` for all values consumers need | Explicit interface |
| Keep modules focused (one concern) | Easier to test and reuse |
| Document variables and outputs in README | Discoverability |
| Validate inputs with `validation` blocks | Fail fast on bad config |

### Module sources

```hcl
# Local path
source = "./modules/vpc"

# Terraform Registry
source = "terraform-aws-modules/vpc/aws"
version = "5.0.0"

# Git
source = "git::https://github.com/example/terraform-module.git?ref=v1.2.0"

# S3 / other
source = "s3::https://bucket.example.com/module.zip"
```

> **Rule:** Pin registry and git module versions. Never use `latest` in production.

---

## 8. State Management and Remote State

### What is state?

Terraform state (`terraform.tfstate`) is a JSON file that maps configuration to real resources. It is the source of truth for what exists.

```json
{
  "resources": [
    {
      "mode": "managed",
      "type": "aws_instance",
      "name": "web",
      "instances": [
        {
          "attributes": {
            "id": "i-0a1b2c3d",
            "private_ip": "10.0.1.5"
          }
        }
      ]
    }
  ]
}
```

### Local state (not recommended for teams)

State stored locally works for individuals but breaks collaboration and is easily lost.

### Remote state (required for teams)

Store state in a shared backend with locking so only one person/apply runs at a time.

#### S3 backend (AWS)

```hcl
terraform {
  backend "s3" {
    bucket         = "my-org-terraform-state"
    key            = "prod/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "terraform-locks"   # for state locking
  }
}
```

#### Other backends

| Backend | Use case |
|---------|----------|
| `azurerm` | Azure Blob Storage |
| `gcs` | Google Cloud Storage |
| `consul` | Consul (locking + storage) |
| `etcd` | etcd |
| `remote` | Terraform Cloud/Enterprise |

### State locking

When `terraform apply` runs, it acquires a lock. If another apply runs concurrently, it waits or fails. This prevents state corruption.

### State isolation

Use separate state files per environment or per logical component:
- `prod/networking.tfstate`
- `prod/compute.tfstate`
- `staging/terraform.tfstate`

---

## 9. Workspaces and Environment Isolation

### Workspaces

Workspaces allow multiple state files from a single configuration. Useful for similar environments (dev/staging/prod) with minor differences.

```bash
terraform workspace list
terraform workspace new dev
terraform workspace new staging
terraform workspace new production
terraform workspace select production
terraform apply -var-file="production.tfvars"
```

### Workspaces vs separate directories

| Approach | When to use |
|----------|-------------|
| **Workspaces** | Same infrastructure, slight variations (same region, same resource types) |
| **Separate directories** | Different regions, different providers, significantly different architecture |
| **Modules + tfvars** | Recommended: one module, different `*.tfvars` files per environment |

### Recommended pattern

```
environments/
  dev/
    main.tf          # module calls
    terraform.tfvars
  staging/
    main.tf
    terraform.tfvars
  production/
    main.tf
    terraform.tfvars
modules/
  vpc/
  eks/
  rds/
```

---

## 10. Dependencies, Lifecycles, and Targeting

### Implicit dependencies

Terraform infers dependencies from references:

```hcl
resource "aws_instance" "web" {
  subnet_id = aws_subnet.public.id  # implicit dependency on aws_subnet.public
}
```

### Explicit dependencies

```hcl
resource "aws_instance" "web" {
  depends_on = [aws_iam_role_policy_attachment.example]
}
```

Use `depends_on` sparingly — only when there is a hidden dependency Terraform cannot infer.

### Lifecycle rules

```hcl
resource "aws_instance" "web" {
  lifecycle {
    create_before_destroy = true   # create new before destroying old
    prevent_destroy       = true   # block accidental deletion
    ignore_changes = [
      tags,                         # ignore tag changes made outside Terraform
    ]
  }
}
```

### Targeting (use sparingly)

```bash
terraform apply -target=aws_instance.web
```

Targeting applies changes to only one resource. It breaks the "single source of truth" model and can cause state drift. Use only for emergencies.

---

## 11. Provisioners and Bootstrap

Provisioners run commands on a resource after creation (e.g., install software, run bootstrap scripts). They are a last resort.

### Provisioner types

| Provisioner | Use |
|-------------|-----|
| `file` | Copy files to the resource |
| `local-exec` | Run commands on the machine running Terraform |
| `remote-exec` | Run commands on the created resource via SSH/WinRM |

### Example

```hcl
resource "aws_instance" "web" {
  # ...

  connection {
    host        = self.public_ip
    user        = "ec2-user"
    private_key = file("~/.ssh/id_rsa")
  }

  provisioner "file" {
    source      = "config/nginx.conf"
    destination = "/home/ec2-user/nginx.conf"
  }

  provisioner "remote-exec" {
    inline = [
      "sudo yum install -y nginx",
      "sudo systemctl start nginx",
    ]
  }
}
```

> **Rule:** Prefer cloud-init/user-data, Packer images, or configuration management (Ansible) over provisioners. Provisioners make infrastructure harder to test and less idempotent.

---

## 12. Terraform Cloud and Enterprise

Terraform Cloud (TFC) and Terraform Enterprise (TFE) provide:
- Remote state and locking as a service
- Sentinel policy enforcement (policy as code)
- Run triggers and VCS-driven runs
- Private module registry
- Cost estimation
- Team access control

### Sentinel policy example

```hcl
# Disallow public S3 buckets
import "tfplan"

main = rule {
  all tfplan.resource_changes as _, rc {
    if rc.type == "aws_s3_bucket" {
      all rc.change.after.tags as _, t {
        if t.key == "Environment" {
          t.value == "production"
        }
      }
    }
  }
}
```

---

## 13. Testing and Validation

### Validation

```bash
terraform validate       # config syntax and internal consistency
terraform fmt            # formatting
terraform fmt -check     # CI check (non-zero if files need formatting)
```

### Plan testing

```bash
terraform plan -out=tfplan
terraform show -json tfplan | jq ...   # assert on expected changes
```

### Terratest (Go)

Terratest is a Go framework for testing infrastructure:

```go
func TestAwsInstance(t *testing.T) {
    region := "us-east-1"
    expectedAmi := "ami-0c101f26f147fa7fd"

    terraformOptions := &terraform.Options{
        ConfigDir: "../examples/complete",
        Vars: map[string]interface{}{
            "region": region,
            "ami":    expectedAmi,
        },
    }

    defer terraform.Destroy(t, terraformOptions)
    terraform.InitAndApply(t, terraformOptions)

    // Verify the resource exists
    out := terraform.Output(t, terraformOptions, "instance_id")
    // ... assertions
}
```

### Checkov / tfsec

Static analysis for Terraform security:

```bash
checkov -d .
tfsec .
```

---

## 14. CI/CD Integration

### Pipeline stages

```yaml
# Example GitHub Actions
jobs:
  terraform:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
      - run: terraform init
      - run: terraform validate
      - run: terraform fmt -check
      - run: terraform plan -out=tfplan
      - run: terraform apply -auto-approve tfplan   # only on main branch
```

### Best practices

- Run `plan` on every pull request and comment results.
- Apply only on protected branches (main/prod) with manual approval.
- Use `-auto-approve` only in CI, never manually on a laptop for prod.
- Lock state backend; never store secrets in state files.
- Keep state files out of Git (add `*.tfstate*` to `.gitignore`).

---

## 15. Drift Detection and Remediation

### Drift

Drift occurs when real infrastructure diverges from Terraform state (manual console changes, scripts, failed applies).

### Detection

```bash
terraform plan   # shows differences between state and real world
```

### Remediation options

| Approach | When to use |
|----------|-------------|
| `terraform apply` | Reconcile real world to code (desired state wins) |
| `terraform import` | Bring existing resource under Terraform management |
| Update code to match reality | When the manual change was intentional |
| `terraform state rm` | Stop managing a resource without destroying it |

### Prevention

- Remove console access for day-to-day changes (break-glass only).
- Use policy as code (Sentinel, OPA) to block drift-prone actions.
- Run `terraform plan` regularly (scheduled CI job).

---

## 16. Security and Secrets in IaC

### Never store secrets in state

`terraform.tfstate` contains all resource attributes in plaintext, including database passwords and private keys.

### Better approaches

| Approach | Description |
|----------|-------------|
| **Data sources** | Read secrets from AWS SSM Parameter Store, AWS Secrets Manager, Azure Key Vault, GCP Secret Manager |
| **Vault provider** | Use Terraform Vault provider to generate dynamic credentials |
| **Cloud IAM roles** | Use instance roles instead of access keys |

### Example: Secrets Manager data source

```hcl
data "aws_secretsmanager_secret_version" "db_password" {
  secret_id = "prod/database/password"
}

resource "aws_db_instance" "prod" {
  # ...
  password = data.aws_secretsmanager_secret_version.db_version.secret_string
}
```

### State encryption

Always encrypt state at rest:
- S3: enable bucket encryption
- Azure: enable Storage Service Encryption
- GCS: default encryption
- Terraform Cloud: encrypted by default

### Policy as code

Use OPA (Open Policy Agent) or Sentinel to enforce:
- No public S3 buckets
- No SSH open to `0.0.0.0/0`
- Required tags on all resources
- Allowed regions and instance types

---

## 17. Cost Estimation and Governance

### `terraform plan` cost estimate

With Terraform Cloud, `terraform plan` can show cost estimates for supported resources.

### Cost governance

- Tag all resources with `Team`, `Environment`, `CostCenter`.
- Use Budgets and alerts in cloud consoles.
- Schedule non-production resources to stop overnight.
- Right-size instances based on actual utilization.

---

## 18. Troubleshooting Terraform

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| `Error: error configuring S3 Backend` | Missing credentials or wrong bucket | Check `AWS_PROFILE`, `AWS_ACCESS_KEY_ID`, bucket name |
| `Error: resource already exists` | Resource created outside Terraform | Import it with `terraform import` |
| `state lock failed` | Another apply is running | Wait, or force-unlock with `terraform force-unlock <LOCK_ID>` |
| `cycle: ...` | Circular dependency | Remove `depends_on` or restructure modules |
| `state out of sync` | Manual changes drifted | `terraform apply` to reconcile, or `import` / `state rm` |

### Inspecting state

```bash
terraform state list
terraform state show aws_instance.web
terraform show -json
```

### Force unlock (use with care)

```bash
terraform force-unlock <LOCK_ID>
```

---

## 19. Practical Examples

### 19.1 Minimal AWS VPC + EC2

```hcl
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

variable "region" {
  default = "us-east-1"
}

provider "aws" {
  region = var.region
}

resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
  tags = { Name = "main-vpc" }
}

resource "aws_subnet" "public" {
  vpc_id            = aws_vpc.main.id
  cidr_block        = "10.0.1.0/24"
  availability_zone = "us-east-1a"
  tags = { Name = "public-subnet-1a" }
}

resource "aws_security_group" "web" {
  vpc_id = aws_vpc.main.id

  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["10.0.0.0/8"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_instance" "web" {
  ami           = data.aws_ami.ubuntu.id
  instance_type = "t3.micro"
  subnet_id     = aws_subnet.public.id
  security_groups = [aws_security_group.web.id]

  tags = {
    Name = "web-server"
  }
}

data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"]
  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }
}

output "instance_public_ip" {
  value = aws_instance.web.public_ip
}
```

### 19.2 Initialize, plan, apply

```bash
# Initialize (download providers, configure backend)
terraform init

# Validate syntax
terraform validate

# Format files
terraform fmt

# Preview changes
terraform plan -out=tfplan

# Apply changes
terraform apply tfplan

# Inspect state
terraform state list
terraform show

# Destroy (use with caution)
terraform destroy
```

### 19.3 Migrate state to S3

```hcl
terraform {
  backend "s3" {
    bucket         = "my-org-terraform-state"
    key            = "prod/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "terraform-locks"
    encrypt        = true
  }
}
```

```bash
terraform init   # prompts to migrate state to S3
```

---

## 20. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is Infrastructure as Code (IaC)?**
**A:** IaC is the practice of managing and provisioning infrastructure using machine-readable definition files rather than manual console clicks or interactive commands.

---

**Q2. What is Terraform?**
**A:** Terraform is an open-source IaC tool by HashiCorp that uses declarative configuration files (HCL) to manage infrastructure across multiple cloud providers.

---

**Q3. What is HCL?**
**A:** HCL (HashiCorp Configuration Language) is Terraform's configuration language — declarative, human-readable, and designed for infrastructure.

---

**Q4. What is a Terraform provider?**
**A:** A provider is a plugin that understands a specific platform's API (AWS, Azure, GCP, Kubernetes, etc.) and implements resources and data sources for it.

---

**Q5. What is a Terraform resource?**
**A:** A resource is a manageable infrastructure object (EC2 instance, VPC, database) that Terraform creates, updates, or deletes to match the desired configuration.

---

**Q6. What is `terraform plan`?**
**A:** `terraform plan` is a dry run that compares the current state with the desired configuration and shows what Terraform will create, update, or destroy.

---

**Q7. What is `terraform apply`?**
**A:** `terraform apply` executes the planned changes to converge real infrastructure with the desired state defined in configuration.

---

**Q8. What is Terraform state?**
**A:** State is a JSON file (`terraform.tfstate`) that maps configuration to real resources. Terraform uses it to track what exists and detect drift.

---

**Q9. What is a Terraform module?**
**A:** A module is a container for multiple resources that work together, used to encapsulate reusable infrastructure patterns (e.g., a VPC module, an EKS module).

---

**Q10. What is `terraform init`?**
**A:** `terraform init` initializes a working directory: it downloads providers, configures the backend, and prepares the directory for `plan` and `apply`.

---

**Q11. What is a data source in Terraform?**
**A:** A data source reads information from a provider (e.g., an existing AMI, a caller identity) without managing or creating it.

---

**Q12. What is `terraform destroy`?**
**A:** `terraform destroy` removes all infrastructure managed by the current configuration and state.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between `count` and `for_each`?**
**A:** `count` creates multiple instances indexed by number; `for_each` creates instances from a map or set, giving each a stable key-based identity. Use `for_each` when removing items shouldn't renumber the rest.

---

**Q14. What is remote state and why use it?**
**A:** Remote state stores `terraform.tfstate` in a shared backend (S3, GCS, Azure Blob, Terraform Cloud) with locking, enabling team collaboration and preventing state corruption.

---

**Q15. What is state locking and why does it matter?**
**A:** State locking prevents concurrent `terraform apply` operations from corrupting state. Backends like S3 + DynamoDB provide distributed locking.

---

**Q16. What is a Terraform workspace?**
**A:** A workspace is a separate state file associated with the same configuration, used to isolate environments (dev, staging, prod) without duplicating code.

---

**Q17. What is `depends_on` and when should you use it?**
**A:** `depends_on` creates an explicit dependency between resources. Use it only when Terraform cannot infer the dependency from references; most dependencies are implicit.

---

**Q18. What is drift in Terraform?**
**A:** Drift occurs when real infrastructure diverges from Terraform state due to manual console changes, scripts, or failed applies. It is detected by `terraform plan`.

---

**Q19. What is `terraform import`?**
**A:** `terraform import` brings an existing, unmanaged resource under Terraform state management so future `apply` runs can manage it.

---

**Q20. What is `terraform state rm`?**
**A:** `terraform state rm` removes a resource from state without destroying the real resource, useful when you want Terraform to stop managing something.

---

**Q21. What is `lifecycle` in a resource block?**
**A:** `lifecycle` customizes resource behavior: `create_before_destroy`, `prevent_destroy`, and `ignore_changes` control how Terraform handles updates and deletion.

---

**Q22. What is `output` in Terraform?**
**A:** An `output` block exposes values (IPs, IDs, endpoints) after `apply`, making them available to other configurations or for human inspection.

---

**Q23. What is `locals` in Terraform?**
**A:** `locals` define temporary values within a configuration to avoid repetition and improve readability (similar to local variables in programming).

---

**Q24. What is a provisioner?**
**A:** A provisioner runs commands on a resource after creation (e.g., `remote-exec` via SSH). They are a last resort; prefer cloud-init, Packer images, or configuration management.

---

**Q25. What is `terraform fmt`?**
**A:** `terraform fmt` rewrites configuration files to canonical HCL formatting. Use `terraform fmt -check` in CI to enforce formatting.

---

**Q26. What is `terraform validate`?**
**A:** `terraform validate` checks the configuration for internal correctness (valid references, valid attribute names) without accessing cloud APIs.

---

**Q27. What is a provider version constraint?**
**A:** A version constraint (e.g., `~> 5.0`) pins the provider version to prevent unexpected breaking changes from automatic upgrades.

---

**Q28. What is `targeting` in `terraform apply -target`?**
**A:** Targeting applies changes to only a specific resource. It breaks the single-source-of-truth model and should be used only in emergencies.

---

**Q29. What is Terraform Cloud?**
**A:** Terraform Cloud is HashiCorp's SaaS platform providing remote state, run triggers, policy enforcement (Sentinel), private module registry, and team access control.

---

**Q30. What is a sentinel policy?**
**A:** Sentinel is HashiCorp's policy-as-code language used in Terraform Cloud/Enterprise to enforce governance rules (e.g., no public S3 buckets) before apply.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How does Terraform determine the order of operations?**
**A:** Terraform builds a dependency graph from implicit references (`aws_subnet.public.id`) and explicit `depends_on`, then creates/updates resources in dependency order and destroys in reverse order.

---

**Q32. What is state file corruption and how do you recover?**
**A:** Corruption happens when state is edited manually or concurrent writes occur. Recover from a backup (`terraform.tfstate.backup`) or remote state version history; never hand-edit state.

---

**Q33. What is `terraform force-unlock` and when is it safe?**
**A:** It removes a stale state lock. Use only when you are certain no other `apply` is running; otherwise you risk state corruption from concurrent writes.

---

**Q34. What is `ignore_changes` and when is it appropriate?**
**A:** `ignore_changes` tells Terraform to ignore changes to specific attributes (e.g., tags modified by another system). Use sparingly; it hides drift rather than fixing it.

---

**Q35. How do you handle secrets in Terraform state?**
**A:** Never hardcode secrets. Use data sources to read from secrets managers (AWS Secrets Manager, Azure Key Vault, HashiCorp Vault). Remember state itself may contain sensitive values — encrypt state at rest.

---

**Q36. What is `terraform plan -out=tfplan` and why use it?**
**A:** It saves the plan to a file. `terraform apply tfplan` then applies exactly that plan, guaranteeing no changes occurred between plan and apply.

---

**Q37. How do you test Terraform modules?**
**A:** Use `terraform validate`, `terraform plan`, Terratest (Go), and static analysis tools (Checkov, tfsec). Test modules in isolation with example configurations.

---

**Q38. What is `terraform state show`?**
**A:** It displays the attributes of a specific resource in state, useful for debugging what Terraform thinks exists.

---

**Q39. What is a provider alias and when is it needed?**
**A:** A provider alias configures multiple provider instances (e.g., AWS in two regions). Resources reference the alias via `provider = aws.eu` to use a non-default configuration.

---

**Q40. How do you handle circular dependencies in Terraform?**
**A:** Remove `depends_on`, restructure modules so data flows one direction, or split into separate configurations applied in sequence.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A teammate manually changed a security group in the AWS console. `terraform plan` now shows a diff. How do you handle it?**
**A:**
1. Run `terraform plan` to confirm the drift.
2. Ask the teammate why the change was made.
3. If it was a mistake: run `terraform apply` to revert infrastructure to the code-defined state.
4. If the change was intentional and correct: update the Terraform code to match, then run `terraform apply` to update state.
5. Remove console access for day-to-day changes and enforce via policy (Sentinel/OPA) to prevent recurrence.

---

**Q42. Two teammates run `terraform apply` simultaneously and corrupt state. How do you recover?**
**A:**
1. Stop all Terraform runs immediately.
2. Restore state from the remote backend's version history (S3 versioning, Terraform Cloud state history).
3. If no backup exists, recreate state using `terraform import` for each resource, or redeploy from scratch.
4. Enable state locking (DynamoDB table for S3 backend) if not already enabled.
5. Enforce that all changes go through CI/CD with state locking.

---

**Q43. You need to rename a resource in Terraform without destroying and recreating it. How do you do it?**
**A:**
1. Use the `moved` block (Terraform 1.1+):
   ```hcl
   moved {
     from = aws_instance.old
     to   = aws_instance.new
   }
   ```
2. Run `terraform plan` to confirm Terraform plans no destroy/create.
3. Run `terraform apply` to update state.
4. Alternatively, use `terraform state mv aws_instance.old aws_instance.new` in older versions.

---

**Q44. Your `terraform apply` fails halfway through, leaving some resources created and others not. How do you proceed?**
**A:**
1. Inspect `terraform state list` to see what was created.
2. Read the error message; fix the configuration issue.
3. Run `terraform apply` again — Terraform is idempotent and will resume creating only missing resources.
4. Check cloud console for orphaned resources that Terraform doesn't track; import or delete them manually.

---

**Q45. You need to move from local state to S3 remote state with a team of 10 engineers. How do you migrate safely?**
**A:**
1. Ensure all engineers stop running Terraform.
2. Have one person run `terraform init` with the new S3 backend block; Terraform prompts to copy local state to S3.
3. Enable state locking (DynamoDB table) in the backend config.
4. Add `.tfstate*` to `.gitignore`.
5. Have each teammate run `terraform init` to reconfigure their backend.
6. Verify `terraform plan` shows no changes for everyone before resuming work.

---

## 21. Glossary

| Term | Meaning |
|------|---------|
| **IaC** | Infrastructure as Code — managing infrastructure via machine-readable definition files |
| **Terraform** | HashiCorp's open-source IaC tool using HCL |
| **HCL** | HashiCorp Configuration Language — Terraform's declarative config language |
| **Provider** | Plugin implementing resources and data sources for a platform (AWS, Azure, etc.) |
| **Resource** | Manageable infrastructure object (EC2 instance, VPC, etc.) |
| **Data source** | Read-only information from a provider |
| **State** | `terraform.tfstate` — mapping of configuration to real resources |
| **Backend** | Where state is stored (local, S3, GCS, Terraform Cloud, etc.) |
| **Module** | Reusable container of related resources |
| **Workspace** | Separate state file from the same configuration |
| **Drift** | Real infrastructure diverging from Terraform state |
| **Plan** | Dry run showing intended changes |
| **Apply** | Executing planned changes |
| **Provider alias** | Multiple configurations of the same provider |
| **Provisioner** | Runs commands on a resource after creation |
| **Sentinel** | HashiCorp's policy-as-code language |
| **Terratest** | Go framework for testing Terraform infrastructure |

---

## 22. Further Reading

- *Terraform: Up & Running* — Yevgeniy Brikman
- [Terraform Documentation](https://developer.hashicorp.com/terraform/docs)
- [Terraform Registry](https://registry.terraform.io/)
- [HashiCorp Learn — Terraform](https://developer.hashicorp.com/terraform/tutorials)
- [Sentinel Policy Language](https://docs.hashicorp.com/sentinel)
- [Terratest](https://terratest.gruntwork.io/)
- [Checkov — Infrastructure as Code Scanning](https://www.checkov.io/)
- [tfsec — Terraform Security Scanner](https://tfsec.dev/)

---

### ✅ Summary

> **Infrastructure as Code with Terraform** lets you manage infrastructure declaratively through version-controlled HCL. Core workflow: write configuration, `terraform init`, `terraform plan`, `terraform apply`. Use remote state with locking for teams, modules for reuse, workspaces or separate directories for environments, and `for_each` over `count` for stable identities. Never store secrets in state; read them from secrets managers. Prevent drift by making all changes through code and enforcing policy with Sentinel or OPA. Test with `terraform validate`, plan diffs, and Terratest; integrate into CI/CD with plan-on-PR and apply-on-merge.

*End of document.*
