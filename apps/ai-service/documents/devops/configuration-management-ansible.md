---
title: Configuration Management (Ansible)
topic: configuration-management-ansible
role: devops
license_note: Original engineering handbook material.
---

# Configuration Management (Ansible) — A Complete Guide

> **Author's note:** This document is a self-contained reference on configuration management with Ansible for DevOps engineers, system administrators, and platform engineers. It covers configuration management concepts, Ansible architecture, inventory, playbooks, modules, tasks, handlers, roles, variables, vault encryption, conditionals, loops, templates, ad-hoc commands, idempotency, idempotent execution, CI/CD integration, idempotent execution, testing with molecule, vault security, pull vs push models, inventory management, dynamic inventory, vault, roles, galaxy, and operational best practices. It assumes familiarity with Linux, SSH, YAML, and basic networking but goes deep enough to be useful for designing, writing, and operating Ansible automation in production. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Configuration Management](#1-introduction-to-configuration-management)
2. [Why Configuration Management Matters](#2-why-configuration-management-matters)
3. [Ansible Architecture and Model](#3-ansible-architecture-and-model)
4. [Inventory and Host Management](#4-inventory-and-host-management)
5. [Ad-Hoc Commands](#5-ad-hoc-commands)
6. [Playbooks and YAML Syntax](#6-playbooks-and-yaml-syntax)
7. [Tasks, Modules, and Idempotency](#7-tasks-modules-and-idempotency)
8. [Handlers and Notifications](#8-handlers-and-notifications)
9. [Variables, Facts, and Registration](#9-variables-facts-and-registration)
10. [Conditionals, Loops, and Blocks](#10-conditionals-loops-and-blocks)
11. [Templates and Jinja2](#11-templates-and-jinja2)
12. [Roles and Galaxy](#12-roles-and-galaxy)
13. [Ansible Vault and Secrets](#13-ansible-vault-and-secrets)
14. [Privilege Escalation and Connection](#14-privilege-escalation-and-connection)
15. [Dynamic Inventory](#15-dynamic-inventory)
16. [Roles, Collections, and Execution Environments](#16-roles-collections-and-execution-environments)
17. [Testing with Molecule](#17-testing-with-molecule)
18. [CI/CD Integration](#18-cicd-integration)
19. [Troubleshooting Ansible](#19-troubleshooting-ansible)
20. [Practical Examples](#20-practical-examples)
21. [Questions & Answers](#21-questions--answers)
22. [Glossary](#22-glossary)
23. [Further Reading](#23-further-reading)

---

## 1. Introduction to Configuration Management

**Configuration Management** is the practice of maintaining computer systems, servers, and software in a known, consistent, and desired state. It automates the installation, configuration, and maintenance of software across fleets of servers.

### Core idea

Instead of logging into each server and running commands manually, you define the desired state in code (playbooks, manifests, recipes), and a configuration management tool enforces that state across all target hosts.

```
Manual ops:                        Configuration Management:
SSH into server-1                  ansible-playbook site.yml
apt-get install nginx              Playbook: nginx installed,
systemctl start nginx              config file templated,
echo "config" > /etc/nginx/...     service started, verified
SSH into server-2 (repeat)         across 100 servers in one run
```

### Configuration management tools

| Tool | Model | Language | Best for |
|------|-------|----------|----------|
| **Ansible** | Push, agentless | YAML/Python | General app/config management |
| **Chef** | Pull, agent-based | Ruby DSL | Complex infrastructure, enterprise |
| **Puppet** | Pull, agent-based | Ruby DSL | Large-scale, strict compliance |
| **Salt** | Push/pull, agent-based | Python | High-scale, event-driven |
| **Terraform** | Declarative, IaC | HCL | Infrastructure provisioning (not CM) |

---

## 2. Why Configuration Management Matters

### Benefits

| Benefit | Explanation |
|---------|-------------|
| **Consistency** | Every server gets the same packages, config files, and services |
| **Speed** | Configure hundreds of servers in minutes |
| **Repeatability** | Rebuild a server from scratch in minutes |
| **Auditability** | Changes are version-controlled and reviewable |
| **Idempotency** | Running the same playbook twice produces the same result |
| **Disaster recovery** | Rebuild infrastructure from code after outage |

### The cost of manual configuration

- **Configuration drift:** Servers that should be identical slowly diverge as admins make one-off changes.
- **Ticket-based provisioning:** Weeks of wait time for environment changes.
- **Human error:** A typo in a config file on one server causes subtle, hard-to-debug issues.
- **No audit trail:** Nobody knows who changed what or when.

---

## 3. Ansible Architecture and Model

### Push model, agentless

Ansible uses a **push model**: a control machine pushes changes to target hosts over SSH. No agent software needs to be installed on target nodes.

```
Control Machine (Ansible)
     │
     ├── SSH ──► Target Host 1 (web-01)
     ├── SSH ──► Target Host 2 (web-02)
     └── SSH ──► Target Host 3 (db-01)
```

### Components

| Component | Purpose |
|-----------|---------|
| **Control machine** | Where Ansible is installed; runs playbooks and commands |
| **Inventory** | List of managed hosts and groups |
| **Modules** | Units of work (apt, copy, template, service, etc.) |
| **Playbooks** | YAML files defining tasks to run |
| **Roles** | Reusable bundles of tasks, vars, templates |
| **Facts** | Automatic system information gathered from targets |
| **Vault** | Encryption for sensitive data |

### How Ansible works

1. Read inventory to determine target hosts.
2. Connect to each host via SSH (or WinRM for Windows).
3. Copy small Python modules to the target (tmp dir).
4. Execute modules with parameters.
5. Remove modules after execution.
6. Report results back to control machine.

### Idempotency

Ansible modules are **idempotent**: running the same task multiple times produces the same result and makes no changes if the desired state is already achieved.

```yaml
# Running this 10 times installs nginx only once
- name: Install nginx
  ansible.builtin.apt:
    name: nginx
    state: present
```

---

## 4. Inventory and Host Management

### Static inventory (INI format)

```ini
[webservers]
web-01.example.com
web-02.example.com ansible_host=10.0.1.10

[dbservers]
db-01.example.com ansible_user=ubuntu ansible_become=yes

[loadbalancers]
lb-01.example.com

[production:children]
webservers
dbservers
loadbalancers

[production:vars]
ansible_user=admin
ansible_python_interpreter=/usr/bin/python3
```

### Inventory file locations

```bash
ansible all -i inventory.ini -m ping
ansible-playbook -i inventory.ini site.yml
```

### Targeting hosts

```bash
ansible all -m ping                      # all hosts
ansible webservers -m ping               # one group
ansible web-01.example.com -m ping       # one host
ansible webservers:dbservers -m ping     # multiple groups
ansible "web-0[1:2].example.com" -m ping # pattern
```

### Host and group variables

```ini
[webservers]
web-01 http_port=80 max_clients=200
web-02 http_port=8080 max_clients=100

[webservers:vars]
http_max_clients=200
```

Or in `group_vars/` and `host_vars/` directories:

```
group_vars/
  webservers.yml
  dbservers.yml
host_vars/
  web-01.example.com.yml
```

---

## 5. Ad-Hoc Commands

Ad-hoc commands run a single module against one or more hosts without writing a playbook. Useful for quick checks and one-off tasks.

### Common ad-hoc commands

```bash
# Check connectivity
ansible all -i inventory.ini -m ping

# Check uptime
ansible webservers -i inventory.ini -a "uptime"

# Install a package
ansible webservers -i inventory.ini -m ansible.builtin.apt -a "name=nginx state=present" --become

# Copy a file
ansible webservers -i inventory.ini -m ansible.builtin.copy -a "src=/local/conf dest=/etc/nginx/nginx.conf" --become

# Restart a service
ansible webservers -i inventory.ini -m ansible.builtin.service -a "name=nginx state=restarted" --become

# Gather facts
ansible web-01 -i inventory.ini -m ansible.builtin.setup
```

### Common modules

| Module | Purpose |
|--------|---------|
| `ansible.builtin.ping` | Test connectivity |
| `ansible.builtin.apt` / `yum` / `dnf` | Package management |
| `ansible.builtin.copy` | Copy files to remote |
| `ansible.builtin.template` | Template files with Jinja2 |
| `ansible.builtin.file` | Manage files/directories/symlinks |
| `ansible.builtin.service` / `systemd` | Manage services |
| `ansible.builtin.user` / `group` | Manage users/groups |
| `ansible.builtin.command` / `shell` | Run arbitrary commands |
| `ansible.builtin.apt_key` / `apt_repository` | Manage apt repos |
| `ansible.builtin.get_url` | Download files from URLs |
| `ansible.builtin.wait_for` | Wait for a port/service to become available |

---

## 6. Playbooks and YAML Syntax

A **playbook** is a YAML file containing one or more plays. Each play maps a group of hosts to a set of tasks.

### Basic playbook structure

```yaml
---
- name: Configure web servers
  hosts: webservers
  become: yes
  vars:
    http_port: 80
    max_clients: 200

  tasks:
    - name: Install nginx
      ansible.builtin.apt:
        name: nginx
        state: present
        update_cache: yes

    - name: Ensure nginx is running
      ansible.builtin.service:
        name: nginx
        state: started
        enabled: yes

    - name: Write nginx config
      ansible.builtin.template:
        src: templates/nginx.conf.j2
        dest: /etc/nginx/nginx.conf
        mode: '0644'
      notify: Restart nginx

  handlers:
    - name: Restart nginx
      ansible.builtin.service:
        name: nginx
        state: restarted
```

### Playbook execution

```bash
ansible-playbook -i inventory.ini site.yml
ansible-playbook -i inventory.ini site.yml --limit web-01
ansible-playbook -i inventory.ini site.yml --tags nginx
ansible-playbook -i inventory.ini site.yml --check      # dry run
ansible-playbook -i inventory.ini site.yml --diff       # show file diffs
ansible-playbook -i inventory.ini site.yml --vault-password-file vault.pass
```

### Playbook syntax rules

- YAML is whitespace-sensitive (use spaces, not tabs).
- `---` document start (optional but recommended).
- Lists start with `-`.
- Key-value mappings use `key: value`.
- Strings with special characters need quotes.

---

## 7. Tasks, Modules, and Idempotency

### Task structure

```yaml
tasks:
  - name: Install nginx                      # human-readable name
    ansible.builtin.apt:                     # module (FQCN)
      name: nginx                            # module argument
      state: present
    become: yes                              # privilege escalation for this task
    when: ansible_os_family == "Debian"      # conditional
    tags:
      - web                                  # tag for selective runs
```

### Common package modules

| Module | OS | Example |
|--------|-----|---------|
| `ansible.builtin.apt` | Debian/Ubuntu | `name=nginx state=present` |
| `ansible.builtin.yum` | RHEL/CentOS | `name=httpd state=present` |
| `ansible.builtin.dnf` | Fedora/RHEL 8+ | `name=nginx state=latest` |
| `ansible.builtin.apk` | Alpine | `name=nginx state=present` |
| `ansible.builtin.pip` | Python | `name=requests state=present` |
| `ansible.builtin.npm` | Node.js | `name=express state=present` |
| `ansible.builtin.gem` | Ruby | `name=rails state=present` |

### Idempotency in practice

```yaml
# Good: idempotent - no change if already present
- ansible.builtin.file:
    path: /etc/myapp/config.conf
    state: touch
    mode: '0644'

# Risky: not idempotent - runs every time
- ansible.builtin.shell: "echo 'config' >> /etc/myapp/config.conf"
```

> **Rule:** Prefer modules over `shell`/`command` because modules are idempotent and self-documenting.

---

## 8. Handlers and Notifications

**Handlers** are tasks that run only when notified by another task. They are typically used for restarting services after config changes.

```yaml
tasks:
  - name: Write nginx config
    ansible.builtin.template:
      src: templates/nginx.conf.j2
      dest: /etc/nginx/nginx.conf
    notify: Restart nginx   # triggers handler if task changed

  - name: Write app config
    ansible.builtin.copy:
      src: app.conf
      dest: /etc/myapp/app.conf
    notify:
      - Restart nginx
      - Restart app

handlers:
  - name: Restart nginx
    ansible.builtin.service:
      name: nginx
      state: restarted

  - name: Restart app
    ansible.builtin.systemd:
      name: myapp
      state: restarted
        daemon_reload: yes
```

### Handler behavior

- Handlers run **once** at the end of a play, even if notified multiple times.
- Handlers only run if the notifying task reported `changed`.
- Use `meta: flush_handlers` to force handlers to run immediately.

```yaml
- name: Write config and restart immediately
  ansible.builtin.template:
    src: app.conf.j2
    dest: /etc/app.conf
  notify: Restart app
  - ansible.builtin.meta: flush_handlers
```

---

## 9. Variables, Facts, and Registration

### Variable precedence (low to high)

1. Role defaults (`roles/x/defaults/main.yml`)
2. Inventory `group_vars` / `host_vars`
3. Playbook `vars`
4. Inventory `group_vars/all`
5. Command-line `-e` / `--extra-vars` (highest)

### Facts

Facts are automatically discovered system information:

```bash
ansible web-01 -i inventory.ini -m ansible.builtin.setup
```

Common facts: `ansible_distribution`, `ansible_os_family`, `ansible_interfaces`, `ansible_default_ipv4.address`, `ansible_memtotal_mb`, `ansible_processor_count`.

```yaml
- name: Use distro-specific package
  ansible.builtin.apt:
    name: "{{ 'nginx' if ansible_os_family == 'Debian' else 'httpd' }}"
    state: present
```

### Registered variables

```yaml
- name: Check if config file exists
  ansible.builtin.stat:
    path: /etc/myapp/config.conf
  register: config_stat

- name: Create config only if missing
  ansible.builtin.copy:
    src: config.conf
    dest: /etc/myapp/config.conf
  when: not config_stat.stat.exists
```

---

## 10. Conditionals, Loops, and Blocks

### Conditionals

```yaml
- name: Install package only on Ubuntu
  ansible.builtin.apt:
    name: nginx
    state: present
  when: ansible_distribution == "Ubuntu"

- name: Install multiple packages conditionally
  ansible.builtin.apt:
    name: "{{ item }}"
    state: present
  loop:
    - nginx
    - python3
    - git
  when: ansible_os_family == "Debian"
```

### Loops

```yaml
- name: Create multiple users
  ansible.builtin.user:
    name: "{{ item.name }}"
    groups: "{{ item.groups }}"
    state: present
  loop:
    - { name: alice, groups: "developers" }
    - { name: bob, groups: "developers" }
    - { name: carol, groups: "admins" }

# Loop with index
- name: Create numbered directories
  ansible.builtin.file:
    path: "/opt/app/{{ item }}"
    state: directory
  loop:
    - logs
    - data
    - config
```

### Blocks

```yaml
- name: Deploy application
  block:
    - name: Check prerequisites
      ansible.builtin.stat:
        path: "/opt/app/{{ app_name }}"
      register: app_stat

    - name: Deploy app
      ansible.builtin.copy:
        src: dist/app.tar.gz
        dest: "/tmp/app.tar.gz"
  rescue:
    - name: Report failure
      ansible.builtin.debug:
        msg: "Deployment failed!"
  always:
    - name: Always run cleanup
      ansible.builtin.file:
        path: /tmp/app.tar.gz
        state: absent
```

---

## 11. Templates and Jinja2

Ansible uses **Jinja2** for templating. Templates generate dynamic config files.

### Template example (`templates/nginx.conf.j2`)

```jinja
server {
    listen {{ http_port }};
    server_name {{ ansible_fqdn }};

    location / {
        proxy_pass http://127.0.0.1:{{ app_port }};
        proxy_set_header Host $host;
    }

    {% for upstream in upstreams %}
    upstream {{ upstream.name }} {
        {% for server in upstream.servers %}
        server {{ server }}:{{ upstream.port }};
        {% endfor %}
    }
    {% endfor %}

    {% if enable_ssl %}
    listen 443 ssl;
    ssl_certificate /etc/ssl/certs/{{ ssl_cert }};
    {% endif %}
}
```

### Usage in playbook

```yaml
- name: Render nginx config
  ansible.builtin.template:
    src: templates/nginx.conf.j2
    dest: /etc/nginx/nginx.conf
    mode: '0644'
  vars:
    http_port: 8080
    app_port: 3000
    upstreams:
      - name: backend
        servers:
          - 10.0.1.10
          - 10.0.1.11
        port: 8080
    enable_ssl: false
  notify: Restart nginx
```

### Common Jinja2 filters

| Filter | Purpose | Example |
|--------|---------|---------|
| `default` | Default value | `{{ var | default('nginx') }}` |
| `to_json` | Serialize to JSON | `{{ data | to_json }}` |
| `from_json` | Parse JSON | `{{ json_str | from_json }}` |
| `to_yaml` | Serialize to YAML | `{{ data | to_nice_yaml }}` |
| `ipaddr` | IP address math | `{{ '10.0.0.0/24' | ipaddr('netmask') }}` |
| `password` | Generate random password | `{{ lookup('password', '/dev/null', length=16) }}` |
| `basename` | File basename | `{{ path | basename }}` |

---

## 12. Roles and Galaxy

**Roles** group tasks, variables, templates, files, and handlers into a reusable unit.

### Role directory structure

```
roles/
  webserver/
    tasks/main.yml
    handlers/main.yml
    templates/nginx.conf.j2
    files/
    vars/main.yml
    defaults/main.yml
    meta/main.yml
    README.md
    tests/test.yml
```

### Using roles

```yaml
- hosts: webservers
  become: yes
  roles:
    - role: common
    - role: webserver
      vars:
        http_port: 8080
    - role: geerlingguy.mysql
      vars:
        mysql_root_password: "{{ vault_mysql_root_password }}"
```

### Ansible Galaxy

Galaxy is a public repository of roles and collections.

```bash
# Install a role
ansible-galaxy install geerlingguy.mysql

# Install from requirements file
ansible-galaxy install -r requirements.yml
```

```yaml
# requirements.yml
- name: geerlingguy.mysql
  version: 3.6.0
- name: community.postgresql
  type: collection
  version: 3.4.0
```

### Role design principles

| Principle | Explanation |
|-----------|-------------|
| **Single responsibility** | One role does one thing (webserver, database, monitoring) |
| **Configurable** | Use variables with sensible defaults |
| **Idempotent** | Running twice is safe |
| **Documented** | README explains variables and usage |
| **Tested** | Molecule tests validate role behavior |

---

## 13. Ansible Vault and Secrets

**Ansible Vault** encrypts sensitive data (passwords, keys, tokens) so it can be safely stored in version control.

### Vault commands

```bash
# Create an encrypted file
ansible-vault create group_vars/prod/secrets.yml

# Encrypt an existing file
ansible-vault encrypt group_vars/prod/secrets.yml

# Edit an encrypted file
ansible-vault edit group_vars/prod/secrets.yml

# View without modifying
ansible-vault view group_vars/prod/secrets.yml

# Decrypt permanently
ansible-vault decrypt group_vars/prod/secrets.yml

# Rekey (change password)
ansible-vault rekey group_vars/prod/secrets.yml
```

### Using vault in playbooks

```bash
ansible-playbook -i inventory.ini site.yml --ask-vault-pass
ansible-playbook -i inventory.ini site.yml --vault-password-file .vault_pass
```

### Vault IDs (multiple vaults)

```bash
ansible-vault create --vault-id dev@prompt group_vars/dev/secrets.yml
ansible-vault create --vault-id prod@prompt group_vars/prod/secrets.yml
```

### Best practices

- Store vault password in a protected file (not in Git).
- Use different vault IDs per environment (dev/staging/prod).
- Rotate vault passwords periodically.
- Encrypt entire `group_vars` files, not just individual values.
- Use `ansible-vault` in CI with a masked secret variable.

---

## 14. Privilege Escalation and Connection

### Privilege escalation

```yaml
- name: Install package as root
  ansible.builtin.apt:
    name: nginx
    state: present
  become: yes              # equivalent to sudo
  become_user: root        # target user
  become_method: sudo      # method (sudo, su, pbrun, doas)
```

### Connection options

```yaml
- name: Connect with specific settings
  ansible.builtin.command: whoami
  vars:
    ansible_user: admin
    ansible_ssh_private_key_file: ~/.ssh/id_ed25519
    ansible_ssh_common_args: '-o StrictHostKeyChecking=no'
    ansible_port: 2222
```

### Connection in inventory

```ini
[webservers]
web-01 ansible_user=ubuntu ansible_ssh_private_key_file=~/.ssh/id_rsa
```

---

## 15. Dynamic Inventory

Dynamic inventory pulls host information from external sources (cloud providers, CMDBs) instead of static files.

### Common dynamic inventory plugins

| Plugin | Source |
|--------|--------|
| `amazon.aws.aws_ec2` | AWS EC2 |
| `azure.azcollection.azure_rm` | Azure |
| `google.cloud.gcp_compute` | GCP |
| `community.general.vmware_vmware_vm_inventory` | VMware |
| `community.general.digital_ocean` | DigitalOcean |
| `community.general.ini` | Static INI (default) |

### Example: AWS EC2 dynamic inventory

```yaml
# inventory/aws_ec2.yml
plugin: amazon.aws.aws_ec2
regions:
  - us-east-1
  - us-west-2
keyed_groups:
  - prefix: tag
    key: tags
  - prefix: region
    key: placement.region
hostnames:
  - ip-address
  - dns-name
```

```bash
ansible-inventory -i inventory/aws_ec2.yml --graph
ansible all -i inventory/aws_ec2.yml -m ping
```

### Caching dynamic inventory

```ini
# ansible.cfg
[inventory]
enable_plugins = host_list, script, auto, yaml, ini, toml
cache = true
cache_plugin = jsonfile
cache_connection = /tmp/ansible-fact-cache
cache_timeout = 3600
```

---

## 16. Roles, Collections, and Execution Environments

### Collections

Collections are a distribution format for Ansible content (roles, modules, playbooks, plugins) grouped under a namespace.

```yaml
# Fully qualified collection name (FQCN)
community.general.docker_container
community.windows.win_updates
community.kubernetes.k8s
```

### Execution Environments (EE)

Execution Environments are container images containing Ansible and its dependencies, ensuring consistent runtime across control machines.

```yaml
# requirements.yml (EE requirements)
collections:
  - name: amazon.aws
  - name: community.general
roles:
  - name: geerlingguy.docker
```

```bash
ansible-builder build -t my-ee:latest
ansible-playbook -i inventory.ini site.yml --ee my-ee:latest
```

---

## 17. Testing with Molecule

**Molecule** is a testing framework for Ansible roles. It provisions temporary instances, runs the role, and verifies idempotency.

### Molecule structure

```
roles/
  myrole/
    molecule/
      default/
        molecule.yml       # scenario config
        converge.yml       # playbook to test role
        verify.yml         # verification tests
        create.yml         # provision instances
        destroy.yml        # cleanup instances
        prepare.yml        # prep before converge
```

### Molecule commands

```bash
molecule init role geerlingguy.mysql
molecule test              # full test lifecycle
molecule converge          # apply role
molecule verify            # run verification
molecule idempotence       # run twice, verify no changes
molecule destroy           # cleanup
```

### Example `molecule.yml`

```yaml
---
dependency:
  name: galaxy
driver:
  name: docker
platforms:
  - name: instance
    image: geerlingguy/docker-ubuntu2204-ansible
provisioner:
  name: ansible
  playbooks:
    converge: ../converge.yml
verifier:
  name: ansible
scenario:
  name: default
```

---

## 18. CI/CD Integration

### Pipeline example (GitHub Actions)

```yaml
name: Ansible CI

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Install Ansible
        run: pip install ansible molecule[docker]
      - name: Lint
        run: ansible-lint
      - name: Syntax check
        run: ansible-playbook site.yml --syntax-check
      - name: Molecule test
        run: molecule test

  deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4
      - name: Run playbook
        env:
          VAULT_PASSWORD: ${{ secrets.VAULT_PASSWORD }}
        run: ansible-playbook -i inventory.ini site.yml --vault-password-file <(echo "$VAULT_PASSWORD")
```

### Best practices

- Run `ansible-lint` on every PR.
- Use `--check` (dry run) in CI before applying.
- Store vault password as CI secret, never in code.
- Tag playbooks for selective runs (`--tags security`).
- Pin collection versions in `requirements.yml`.

---

## 19. Troubleshooting Ansible

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| `Unreachable` | SSH unreachable, wrong key, wrong user | Check `ansible_user`, `ansible_ssh_private_key_file`, host reachability |
| `Permission denied` | Missing `become: yes` or wrong sudoers | Add `become: yes`, check sudoers |
| `Module not found` | Missing collection | `ansible-galaxy collection install <namespace.collection>` |
| `Syntax error` | YAML indentation | Use spaces, consistent indentation |
| `Variable not defined` | Misspelled variable or wrong scope | Check variable precedence and spelling |
| `Template error` | Jinja2 syntax error | Check `{{ }}`, loops, conditionals |
| `Idempotency failure` | Non-idempotent command | Replace `shell` with proper module |
| `Vault password incorrect` | Wrong password file | Check `--vault-password-file` or `VAULT_PASSWORD` env |

### Debugging commands

```bash
ansible-playbook -i inventory.ini site.yml -vvv      # verbose output
ansible-playbook -i inventory.ini site.yml --start-at-task="Install nginx"
ansible-webserver -i inventory.ini -m ansible.builtin.debug -a "msg={{ ansible_facts }}"
```

---

## 20. Practical Examples

### 20.1 Complete playbook: Nginx web server

```yaml
---
- name: Configure Nginx web servers
  hosts: webservers
  become: yes
  vars:
    nginx_port: 80
    nginx_max_clients: 200

  pre_tasks:
    - name: Update apt cache
      ansible.builtin.apt:
        update_cache: yes
      when: ansible_os_family == "Debian"

  roles:
    - role: common
    - role: geerlingguy.nginx
      vars:
        nginx_listen_port: "{{ nginx_port }}"

  post_tasks:
    - name: Verify nginx is responding
      ansible.builtin.uri:
        url: "http://localhost:{{ nginx_port }}/"
        return_content: yes
      register: result
      until: result.status == 200
      retries: 5
      delay: 2
```

### 20.2 Custom role: Hardening SSH

`roles/ssh_hardening/tasks/main.yml`:

```yaml
---
- name: Install OpenSSH server
  ansible.builtin.package:
    name: openssh-server
    state: present

- name: Configure SSH daemon
  ansible.builtin.template:
    src: sshd_config.j2
    dest: /etc/ssh/sshd_config
    mode: '0600'
  notify: Restart ssh

- name: Ensure SSH service is enabled
  ansible.builtin.service:
    name: sshd
    state: started
    enabled: yes
```

`roles/ssh_hardening/templates/sshd_config.j2`:

```jinja
Port {{ ssh_port | default(22) }}
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
ClientAliveInterval 300
ClientAliveCountMax 0
{% if allow_tcp_forwarding | default(false) | bool %}
AllowTcpForwarding yes
{% else %}
AllowTcpForwarding no
{% endif %}
```

### 20.3 Vault-encrypted variables

```bash
# Create encrypted secrets
ansible-vault create group_vars/production/vault.yml
# Add:
# db_password: super-secret-value
# api_key: sk-abc123

# Reference in playbook
- name: Deploy app with DB password
  ansible.builtin.template:
    src: app.conf.j2
    dest: /etc/app/app.conf
  vars:
    db_password: "{{ vault_db_password }}"
```

```bash
ansible-playbook -i inventory.ini site.yml --vault-password-file .vault_pass
```

---

## 21. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is configuration management?**
**A:** Configuration management is the practice of maintaining systems in a known, consistent, desired state by automating installation, configuration, and maintenance of software.

---

**Q2. What is Ansible?**
**A:** Ansible is an open-source configuration management, application deployment, and orchestration tool that uses YAML playbooks and SSH to manage systems.

---

**Q3. What is an agentless architecture?**
**A:** Agentless means Ansible does not require agent software on managed nodes; it connects via SSH (or WinRM) and executes modules directly.

---

**Q4. What is an Ansible playbook?**
**A:** A playbook is a YAML file containing one or more plays, each mapping hosts to tasks that define the desired state.

---

**Q5. What is an Ansible module?**
**A:** A module is a unit of work that performs a specific task (install package, copy file, start service) and is idempotent.

---

**Q6. What is idempotency?**
**A:** Idempotency means running the same operation multiple times produces the same result and makes no changes if the desired state is already met.

---

**Q7. What is an Ansible inventory?**
**A:** An inventory is a file (INI or YAML) listing managed hosts and groups, optionally with host/group variables.

---

**Q8. What is an ad-hoc command?**
**A:** An ad-hoc command runs a single Ansible module against one or more hosts without writing a full playbook (`ansible all -m ping`).

---

**Q9. What is a handler?**
**A:** A handler is a task that runs only when notified by another task, typically used to restart services after config changes.

---

**Q10. What are Ansible facts?**
**A:** Facts are automatically discovered system information (OS, IP, memory, disks) gathered by the `setup` module and available as variables.

---

**Q11. What is Ansible Vault?**
**A:** Ansible Vault encrypts sensitive data (passwords, keys) so it can be safely stored in version control and decrypted at runtime with a password.

---

**Q12. What is `become` in Ansible?**
**A:** `become` enables privilege escalation (e.g., sudo) so a task runs as a different user, typically root.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between `copy` and `template` modules?**
**A:** `copy` transfers a file unchanged; `template` renders a Jinja2 template with variables before transferring.

---

**Q14. What is variable precedence in Ansible?**
**A:** Precedence from low to high: role defaults, inventory group_vars/host_vars, playbook vars, command-line `-e` (highest).

---

**Q15. What is `register` in Ansible?**
**A:** `register` captures the output of a task into a variable for use in later tasks or conditionals.

---

**Q16. What is `when` in Ansible?**
**A:** `when` is a conditional that controls whether a task runs based on a boolean expression.

---

**Q17. What is `loop` in Ansible?**
**A:** `loop` iterates a task over a list of items, analogous to a `for` loop.

---

**Q18. What is a block in Ansible?**
**A:** A block groups tasks together for error handling (`rescue` on failure, `always` regardless of outcome).

---

**Q19. What is Jinja2 in Ansible?**
**A:** Jinja2 is the templating engine Ansible uses to generate dynamic configuration files with variables, loops, and conditionals.

---

**Q20. What is Ansible Galaxy?**
**A:** Galaxy is a public repository and CLI tool for sharing and installing Ansible roles and collections.

---

**Q21. What is a collection in Ansible?**
**A:** A collection is a distribution format for Ansible content (roles, modules, plugins) grouped under a namespace (e.g., `community.general`).

---

**Q22. What is an Execution Environment (EE)?**
**A:** An EE is a container image containing Ansible and its dependencies, ensuring a consistent runtime environment.

---

**Q23. What is Molecule?**
**A:** Molecule is a testing framework for Ansible roles that provisions instances, applies roles, and verifies idempotency.

---

**Q24. What is dynamic inventory?**
**A:** Dynamic inventory pulls host information from external sources (AWS EC2, Azure, VMware) instead of a static file.

---

**Q25. What is `ansible.cfg`?**
**A:** `ansible.cfg` is the Ansible configuration file controlling behavior (inventory path, host key checking, forks, etc.).

---

**Q26. What is `ansible-pull`?**
**A:** `ansible-pull` is a mode where nodes pull and run playbooks from a Git repository periodically, rather than being pushed from a control machine.

---

**Q27. What is `check mode` (`--check`)?**
**A:** Check mode runs a playbook in simulation mode, reporting what would change without making changes (dry run).

---

**Q28. What is `diff mode` (`--diff`)?**
**A:** Diff mode shows the differences between existing and target files for template/copy tasks.

---

**Q29. What is `meta: flush_handlers`?**
**A:** It forces handlers to run immediately at that point in the play rather than waiting until the end.

---

**Q30. What is `no_log: true`?**
**A:** `no_log` prevents task output from being logged, useful for hiding sensitive values like passwords.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How does Ansible achieve idempotency?**
**A:** Modules check the current state before making changes; if the desired state already exists, they report `changed: false` and do nothing.

---

**Q32. How does Ansible handle secrets securely?**
**A:** Use Ansible Vault to encrypt sensitive files/variables, combine with `no_log: true` to prevent logging, and store vault passwords outside Git (CI secrets).

---

**Q33. What is the difference between `shell` and `command` modules?**
**A:** `command` runs a command directly without a shell (no shell features like pipes); `shell` runs through `/bin/sh` and supports pipes, redirection, and shell built-ins.

---

**Q34. What is `ansible_python_interpreter`?**
**A:** It tells Ansible which Python binary to use on the target, important when the default Python version differs (e.g., Python 3 vs 2).

---

**Q35. What is `ansible_connection` and common values?**
**A:** It specifies the connection plugin: `ssh` (default), `winrm` (Windows), `docker` (containers), `local` (localhost).

---

**Q36. How do you test Ansible roles?**
**A:** Use Molecule with scenarios (converge, verify, idempotence), `ansible-lint` for style, `ansible-playbook --syntax-check`, and integration tests.

---

**Q37. What is `ansible-inventory`?**
**A:** It is a command-line tool to inspect and debug inventory, including dynamic inventory, showing groups, variables, and hosts.

---

**Q38. What is `delegate_to` in Ansible?**
**A:** `delegate_to` runs a task on a different host than the current one in the loop, useful for load balancer updates or database migration coordination.

---

**Q39. What is `serial` in Ansible?**
**A:** `serial` controls how many hosts run a play at once (rolling updates), e.g., `serial: 1` updates one host at a time.

---

**Q40. What is `max_fail_percentage` in Ansible?**
**A:** It aborts the play if the percentage of failed hosts exceeds the threshold, preventing partial deployment across a fleet.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A playbook fails on one host with "Permission denied" while others succeed. How do you troubleshoot?**
**A:**
1. Run with `-vvv` to see the exact failing command and user.
2. Verify the target user exists on that host and has sudo access.
3. Check `ansible_user` and `ansible_become` settings for that host/group.
4. Verify SSH key permissions and that the key is loaded (`ssh-add -l`).
5. Test manually: `ssh user@host sudo -n true`.
6. Fix the sudoers file or inventory variables and re-run.

---

**Q42. A playbook task runs every time even though nothing changed. How do you fix idempotency?**
**A:**
1. Identify the task (look for `changed: true` every run).
2. Replace `shell`/`command` with the proper module (`apt`, `copy`, `template`, `file`) that supports idempotency.
3. If a custom command is unavoidable, use `creates` (file exists check) or `register` + `changed_when` to define idempotency logic.
4. Add `changed_when: false` if the task should never report change.
5. Re-run and confirm `changed: false` on the second run.

---

**Q43. A new team member cannot run playbooks because of vault password errors. How do you resolve it?**
**A:**
1. Share the vault password through a secure channel (password manager, not email/chat).
2. Provide the `.vault_pass` file or set `ANSIBLE_VAULT_PASSWORD_FILE` / `VAULT_PASSWORD` env var.
3. Document where to find the password in onboarding docs.
4. Consider rotating the vault password and re-encrypting with `ansible-vault rekey`.
5. Ensure CI has the vault password as a masked secret.

---

**Q44. Dynamic inventory returns no hosts for a group you expect. How do you debug?**
**A:**
1. Run `ansible-inventory -i inventory/aws_ec2.yml --graph` to see what hosts/groups were discovered.
2. Verify the inventory plugin config (regions, filters, keyed_groups).
3. Check AWS credentials and permissions (`ec2:DescribeInstances`).
4. Verify the region and tag filters match the running instances.
5. Check the inventory cache if caching is enabled (`--flush-cache` to disable temporarily).

---

**Q45. You need to update 500 web servers with zero downtime. How do you structure the playbook?**
**A:**
1. Set `serial: 5` (or 10%) to update hosts in batches.
2. Use `max_fail_percentage: 0` to stop if any host fails.
3. Use a load balancer to drain traffic from each host before updating (`delegate_to` to LB to remove from pool).
4. Run the update tasks (install package, restart service).
5. Run health checks (`ansible.builtin.uri`) after restart.
6. Use `delegate_to` to add the host back to the load balancer pool.
7. Repeat for the next batch.

---

## 22. Glossary

| Term | Meaning |
|------|---------|
| **Ansible** | Open-source configuration management, deployment, and orchestration tool |
| **Playbook** | YAML file defining plays and tasks |
| **Module** | Unit of work executed on managed nodes |
| **Play** | Mapping of hosts to tasks in a playbook |
| **Task** | Individual action calling a module with arguments |
| **Handler** | Task triggered by notification from another task |
| **Inventory** | List of managed hosts and groups |
| **Facts** | Automatically gathered system information |
| **Role** | Reusable bundle of tasks, vars, templates, handlers |
| **Collection** | Distribution format grouping roles, modules, plugins under a namespace |
| **Galaxy** | Public repository for roles and collections |
| **Vault** | Encryption for sensitive Ansible data |
| **Execution Environment** | Container image with Ansible and dependencies |
| **Molecule** | Testing framework for Ansible roles |
| **Idempotency** | Running repeatedly produces same result without extra changes |
| **Dynamic inventory** | Hosts sourced from external systems (cloud providers) |
| **Ad-hoc command** | One-off command run without a playbook |
| **Privilege escalation** | Running tasks as another user (`become`) |

---

## 23. Further Reading

- *Ansible for DevOps* — Jeff Geerling
- *Ansible: Up and Running* — Lorin Hochstein & René Moser
- [Ansible Documentation](https://docs.ansible.com/)
- [Ansible Galaxy](https://galaxy.ansible.com/)
- [Molecule Documentation](https://molecule.readthedocs.io/)
- [Ansible Lint](https://ansible-lint.readthedocs.io/)
- [Jinja2 Template Designer Documentation](https://jinja.palletsprojects.com/)
- [Community Ansible Collections](https://docs.ansible.com/ansible/latest/collections/index.html)

---

### ✅ Summary

> **Configuration Management with Ansible** automates server setup and maintenance using agentless, push-based YAML playbooks. Key concepts: inventory defines hosts, modules perform idempotent work, playbooks orchestrate tasks, handlers react to changes, variables/templates drive dynamic config, roles enable reuse, and Vault protects secrets. Test roles with Molecule, lint with ansible-lint, integrate into CI/CD with dry-run checks, and manage secrets through Vault with passwords stored outside Git. Prefer modules over ad-hoc shell commands, use dynamic inventory for cloud scale, and structure playbooks with `serial` and health checks for zero-downtime rolling updates.

*End of document.*
