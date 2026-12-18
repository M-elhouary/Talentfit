---
title: Networking for DevOps
topic: networking-devops
role: devops
license_note: Original engineering handbook material.
---

# Networking for DevOps — A Complete Guide

> **Author's note:** This document is a self-contained reference on computer networking for DevOps engineers. It covers the OSI and TCP/IP models, IP addressing (IPv4/IPv6), subnetting, DNS, DHCP, routing, TCP/UDP, HTTP/HTTPS, load balancing, VPN, NAT, firewalling, network troubleshooting tools, cloud networking (VPC), service mesh, and operational troubleshooting. It assumes familiarity with Linux command line and basic cloud concepts but goes deep enough to be useful for designing, debugging, and operating networked infrastructure in production. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Networking for DevOps](#1-introduction-to-networking-for-devops)
2. [Networking Models: OSI and TCP/IP](#2-networking-models-osi-and-tcpip)
3. [IP Addressing: IPv4 and IPv6](#3-ip-addressing-ipv4-and-ipv6)
4. [Subnetting and CIDR](#4-subnetting-and-cidr)
5. [DNS: Domain Name System](#5-dns-domain-name-system)
6. [DHCP: Dynamic Host Configuration Protocol](#6-dhcp-dynamic-host-configuration-protocol)
7. [TCP and UDP](#7-tcp-and-udp)
8. [HTTP, HTTPS, and TLS](#8-http-https-and-tls)
9. [Routing and Gateways](#9-routing-and-gateways)
10. [NAT and Private IP Ranges](#10-nat-and-private-ip-ranges)
11. [Virtual Private Cloud (VPC) Networking](#11-virtual-private-cloud-vpc-networking)
12. [Load Balancing](#12-load-balancing)
13. [Firewalls and Security Groups](#13-firewalls-and-security-groups)
14. [VPN and Remote Access](#14-vpn-and-remote-access)
15. [Service Mesh](#15-service-mesh)
16. [Network Troubleshooting Tools](#16-network-troubleshooting-tools)
17. [Common Network Issues and Resolution](#17-common-network-issues-and-resolution)
18. [Network Performance and Tuning](#18-network-performance-and-tuning)
19. [Cloud Networking Patterns](#19-cloud-networking-patterns)
20. [Practical Examples](#20-practical-examples)
21. [Questions & Answers](#21-questions--answers)
22. [Glossary](#22-glossary)
23. [Further Reading](#23-further-reading)

---

## 1. Introduction to Networking for DevOps

**Networking** is the practice of connecting computers, devices, and services so they can exchange data. For DevOps engineers, networking is not optional: applications run on networks, services discover each other over networks, deployments depend on DNS and load balancers, and incidents are often network-related.

### Why DevOps engineers need networking

- Deploying applications requires understanding subnets, security groups, and load balancers.
- Debugging "it works on my machine but not in prod" often means DNS, firewall, or routing issues.
- CI/CD pipelines need network access to registries, artifact stores, and cloud APIs.
- Observability depends on understanding where latency is introduced (network vs application).

### Common networking pain points

| Symptom | Likely network cause |
|---------|---------------------|
| Application can't reach database | Security group, DNS, or routing |
| High latency between services | Cross-region, congested link, or missing keepalive |
| Intermittent 502 errors | Load balancer health checks, backend saturation |
| DNS resolution failures | Misconfigured resolvers, split-horizon DNS |
| TLS handshake failures | Certificate mismatch, SNI, cipher mismatch |

---

## 2. Networking Models: OSI and TCP/IP

### OSI model (7 layers)

| Layer | Name | Examples |
|-------|------|----------|
| 7 | Application | HTTP, DNS, DHCP, SSH, SMTP |
| 6 | Presentation | TLS/SSL, JSON, ASCII, compression |
| 5 | Session | NetBIOS, RPC, SIP |
| 4 | Transport | TCP, UDP, SCTP |
| 3 | Network | IP, ICMP, BGP, OSPF, IPsec |
| 2 | Data link | Ethernet, ARP, MAC, VLAN |
| 1 | Physical | Cables, fiber, radio, hubs |

### TCP/IP model (4 layers)

| Layer | Name | Protocols |
|-------|------|-----------|
| Application | HTTP, DNS, DHCP, SSH, SMTP, FTP |
| Transport | TCP, UDP |
| Internet | IP, ICMP, IGMP, ARP |
| Link | Ethernet, PPP, Wi-Fi, ARP |

### Encapsulation

```
Application data
└── Transport header (TCP/UDP) ──► Segment/Datagram
    └── Internet header (IP) ───► Packet
        └── Link header/trailer (Ethernet) ──► Frame
            └── Physical bits on wire
```

### PDU names by layer

| Layer | PDU name |
|-------|----------|
| Application | Data |
| Transport (TCP) | Segment |
| Transport (UDP) | Datagram |
| Internet | Packet |
| Data link | Frame |
| Physical | Bits |

### Why models matter

They provide a common language for troubleshooting. If you can't reach a service, you can ask: "Is it a physical issue (cable), link issue (switch port), network issue (routing/IP), transport issue (port blocked), or application issue (service not listening)?"

---

## 3. IP Addressing: IPv4 and IPv6

### IPv4

IPv4 addresses are 32-bit numbers, usually written in dotted-decimal notation: `192.168.1.10`.

```
11000000.10101000.00000001.00001010
```

Each octet ranges from 0 to 255.

### IPv4 address types

| Type | Range | Purpose |
|------|-------|---------|
| Public | Globally unique | Routable on the internet |
| Private | See Section 10 | Internal networks only |
| Loopback | `127.0.0.0/8` | Local host (`127.0.0.1`) |
| Link-local | `169.254.0.0/16` | Auto-assigned when DHCP fails |
| Multicast | `224.0.0.0/4` | One-to-many |
| Broadcast | `255.255.255.255` | All hosts on subnet |

### IPv6

IPv6 addresses are 128-bit, written as eight groups of four hexadecimal digits: `2001:0db8:85a3:0000:0000:8a2e:0370:7334`.

Can be compressed: `2001:db8:85a3::8a2e:370:7334`.

| Type | Prefix | Purpose |
|------|--------|---------|
| Unicast | `2000::/3` | Global unicast (public) |
| Link-local | `fe80::/10` | Link-local only |
| Unique local | `fc00::/7` | Private (RFC 4193) |
| Loopback | `::1` | Local host |
| Multicast | `ff00::/8` | One-to-many |

### Comparison

| Feature | IPv4 | IPv6 |
|---------|------|------|
| Address length | 32-bit | 128-bit |
| Address space | ~4.3 billion | ~3.4 × 10³⁸ |
| Notation | Dotted decimal | Hexadecimal |
| Header | Complex, variable | Simplified, fixed |
| NAT | Common | Not needed (abundant addresses) |
| NAT | Common | Not needed (abundant addresses) |
| Autoconfiguration | DHCP | SLAAC / DHCPv6 |

---

## 4. Subnetting and CIDR

### CIDR (Classless Inter-Domain Routing)

CIDR notation: `192.168.1.0/24`. The number after the slash is the prefix length — how many leading bits are the network portion.

| CIDR | Usable hosts | Common use |
|------|-------------|------------|
| /32 | 1 | Single host |
| /31 | 2 | Point-to-point links |
| /30 | 2 | Small point-to-point |
| /29 | 6 | Small subnet |
| /28 | 14 | Small subnet |
| /27 | 30 | Small department |
| /26 | 62 | Department |
| /25 | 126 | Large department |
| /24 | 254 | Classic office subnet |
| /23 | 510 | Multiple departments |
| /22 | 1022 | Small campus |
| /16 | 65,534 | Large organization |
| /8 | 16,777,214 | Very large organization |

### Subnetting example

Given `10.0.0.0/16`, create 4 equal subnets:

- Borrow 2 bits from host portion: `/18`
- Each subnet has 2^(32-18) = 16,384 addresses, 16,382 usable
- Subnets: `10.0.0.0/18`, `10.0.64.0/18`, `10.0.128.0/18`, `10.0.192.0/18`

### VLSM (Variable Length Subnet Masking)

Subnets of different sizes within the same network. Allows efficient address allocation.

```
10.0.0.0/24 split:
├── 10.0.0.0/25   (126 hosts)
├── 10.0.0.128/26  (62 hosts)
├── 10.0.0.192/27  (30 hosts)
└── 10.0.0.224/27  (30 hosts)
```

### Supernetting (route aggregation)

Combining multiple contiguous networks into one larger prefix to reduce routing table size.

```
192.168.0.0/24 and 192.168.1.0/24 → 192.168.0.0/23
```

---

## 5. DNS: Domain Name System

### What DNS does

DNS translates human-readable domain names (`api.example.com`) into IP addresses (`104.18.12.45`).

### DNS hierarchy

```
Root (.)
├── .com
│   └── example.com
│       ├── www.example.com (A record)
│       ├── api.example.com (A record)
│       └── mail.example.com (MX record)
├── .org
└── .io
```

### DNS record types

| Record | Purpose | Example |
|--------|---------|---------|
| **A** | IPv4 address | `example.com → 93.184.216.34` |
| **AAAA** | IPv6 address | `example.com → 2606:2800:220:1:248:1893:25c8:1946` |
| **CNAME** | Canonical name (alias) | `www.example.com → example.com` |
| **MX** | Mail exchange | `example.com → mail.example.com (priority 10)` |
| **TXT** | Text / verification / SPF | `v=spf1 include:_spf.google.com ~all` |
| **NS** | Name server | `example.com → ns1.example.com` |
| **SOA** | Start of authority | Zone authority info |
| **PTR** | Reverse DNS | IP → hostname |
| **SRV** | Service location | `_sip._tcp.example.com` |
| **CAA** | Certificate authority authorization | Restricts CAs |

### DNS resolution process

```
1. Browser checks local cache
2. OS checks /etc/hosts and local cache
3. OS asks configured DNS resolver (e.g., 8.8.8.8, 1.1.1.1)
4. Resolver queries root server → TLD server → authoritative server
5. Resolver returns IP to OS
6. OS returns IP to application
7. Result cached per TTL
```

### DNS best practices

| Practice | Reason |
|----------|--------|
| Use multiple redundant resolvers | Resilience |
| Set appropriate TTLs | Balance freshness vs query load |
| Use private DNS in VPCs | Internal name resolution |
| Enable DNSSEC | Prevent DNS spoofing |
| Monitor DNS latency and failures | Catch resolution issues early |
| Avoid CNAME at zone apex | RFC violation, causes issues |

### Common DNS tools

```bash
dig example.com
dig example.com A
dig @8.8.8.8 example.com
dig +short example.com
dig -x 93.184.216.34   # reverse lookup
nslookup example.com
host example.com
```

---

## 6. DHCP: Dynamic Host Configuration Protocol

### What DHCP does

DHCP automatically assigns IP addresses, subnet masks, gateways, and DNS servers to clients on a network.

### DHCP process (DORA)

| Step | Message | Direction | Purpose |
|------|---------|-----------|---------|
| **D** | DHCPDISCOVER | Client → Broadcast | Find DHCP servers |
| **O** | DHCPOFFER | Server → Client | Offer an IP |
| **R** | DHCPREQUEST | Client → Broadcast | Request offered IP |
| **A** | DHCPACK | Server → Client | Acknowledge and assign |

### Lease

DHCP leases have a time limit. Clients renew before expiration (typically at 50% and 87.5% of lease time).

### Why DHCP matters for DevOps

- Ephemeral instances (containers, VMs, serverless) get IPs automatically.
- DHCP failures mean new instances can't get network config.
- Cloud metadata services often provide config alongside DHCP.

---

## 7. TCP and UDP

### TCP (Transmission Control Protocol)

Connection-oriented, reliable, ordered delivery.

**TCP header fields:** Source port, destination port, sequence number, acknowledgment number, flags (SYN, ACK, FIN, RST, PSH, URG), window size, checksum.

**Three-way handshake:**

```
Client:      SYN (seq=x)
Server:      SYN-ACK (seq=y, ack=x+1)
Client:      ACK (ack=y+1)
```

**TCP features:**
- Reliability (retransmission on loss)
- Ordering (sequence numbers)
- Flow control (window size)
- Congestion control

**Common TCP ports:** 22 (SSH), 25 (SMTP), 53 (DNS TCP), 80 (HTTP), 443 (HTTPS), 3306 (MySQL), 5432 (PostgreSQL), 6379 (Redis), 8080 (HTTP alt), 8443 (HTTPS alt), 27017 (MongoDB).

### UDP (User Datagram Protocol)

Connectionless, unreliable, no ordering guarantee.

**UDP header fields:** Source port, destination port, length, checksum.

**Use cases:** DNS (queries), DHCP, NTP, SNMP, VoIP, streaming, gaming, QUIC/HTTP/3.

**Trade-off:** Faster, lower overhead, but packets can be lost, duplicated, or arrive out of order.

### TCP vs UDP comparison

| Feature | TCP | UDP |
|---------|-----|-----|
| Connection | Connection-oriented | Connectionless |
| Reliability | Guaranteed | Best effort |
| Ordering | Guaranteed | Not guaranteed |
| Flow control | Yes | No |
| Congestion control | Yes | No |
| Header size | 20-60 bytes | 8 bytes |
| Speed | Slower | Faster |
| Use case | Web, email, file transfer | DNS, streaming, gaming |

---

## 8. HTTP, HTTPS, and TLS

### HTTP

Hypertext Transfer Protocol — application layer protocol for transferring hypertext (HTML, JSON, etc.).

**Request:**
```http
GET /api/users/123 HTTP/1.1
Host: api.example.com
Accept: application/json
Authorization: Bearer <token>
```

**Response:**
```http
HTTP/1.1 200 OK
Content-Type: application/json
Content-Length: 87

{"id":123,"name":"Alice"}
```

### HTTPS

HTTP over TLS (Transport Layer Security). Encrypts and authenticates.

**TLS handshake (simplified):**
1. ClientHello (client lists supported versions/ciphers)
2. ServerHello + Certificate (server sends cert)
3. ServerKeyExchange (optional)
4. ServerHelloDone
5. ClientKeyExchange
6. ChangeCipherSpec + Finished (both sides)
7. Encrypted application data

### Ports

- HTTP: 80
- HTTPS: 443

### Common TLS issues

| Symptom | Cause |
|---------|-------|
| Certificate expired | Cert not renewed |
| Certificate name mismatch | Cert doesn't match hostname |
| Self-signed certificate | Not trusted by clients |
| Wrong intermediate chain | Incomplete certificate chain |
| TLS version mismatch | Client doesn't support server's TLS version |
| Cipher suite mismatch | No common cipher |

---

## 9. Routing and Gateways

### What routing does

Routing determines the path packets take from source to destination across networks.

### Routing table example

```
Destination     Gateway         Genmask         Flags   Iface
0.0.0.0         10.0.1.1        0.0.0.0         UG      eth0   (default gateway)
10.0.1.0        0.0.0.0         255.255.255.0   U       eth0   (directly connected)
```

### Static vs dynamic routing

| Type | Description |
|------|-------------|
| **Static** | Manually configured routes. Good for small, stable networks. |
| **Dynamic** | Routes learned automatically via routing protocols. Good for large, changing networks. |

### Common dynamic routing protocols

| Protocol | Type | Scope |
|----------|------|-------|
| **BGP** | Path vector | Internet (between ASes) |
| **OSPF** | Link-state | Within an organization |
| **IS-IS** | Link-state | Service provider backbones |
| **EIGRP** | Advanced distance vector | Cisco (mostly) |
| **RIP** | Distance vector | Small, legacy networks |

### Autonomous System (AS)

A collection of IP networks under a single administrative control, identified by an AS number (ASN). BGP is used between ASes on the public internet.

### Default gateway

The router a host sends traffic to when the destination is not on the local subnet.

---

## 10. NAT and Private IP Ranges

### NAT (Network Address Translation)

NAT translates private IP addresses to public IP addresses (and vice versa) at a gateway/router.

**Why NAT:**
- Conserves public IPv4 addresses
- Provides a level of obscurity for internal hosts
- Allows multiple devices to share one public IP

### Types of NAT

| Type | Description |
|------|-------------|
| **Static NAT** | One-to-one mapping (private IP ↔ public IP) |
| **Dynamic NAT** | Private IP → any available public IP from a pool |
| **PAT (Port Address Translation)** | Many private IPs → one public IP, distinguished by port (most common) |

### Private IP ranges (RFC 1918)

| Range | CIDR | Usable hosts |
|-------|------|--------------|
| 10.0.0.0 – 10.255.255.255 | 10.0.0.0/8 | 16,777,214 |
| 172.16.0.0 – 172.31.255.255 | 172.16.0.0/12 | 1,048,574 |
| 192.168.0.0 – 192.168.255.255 | 192.168.0.0/16 | 65,534 |

### IPv6 unique local addresses

`fc00::/7` (specifically `fc00::/8` for currently assigned) is the IPv6 equivalent of private address space.

---

## 11. Virtual Private Cloud (VPC) Networking

### Cloud VPC concepts

| Provider | Service |
|----------|---------|
| AWS | VPC |
| GCP | VPC (global by default) |
| Azure | Virtual Network (VNet) |

### VPC components

| Component | Purpose |
|-----------|---------|
| **VPC** | Isolated virtual network |
| **Subnet** | IP range within VPC, tied to an AZ |
| **Route table** | Directs traffic within and outside VPC |
| **Internet Gateway** | Connects VPC to internet |
| **NAT Gateway** | Outbound internet from private subnets |
| **Security Group** | Instance-level stateful firewall |
| **Network ACL** | Subnet-level stateless firewall |
| **VPC Peering** | Connect two VPCs (same or different accounts/regions) |
| **Transit Gateway** | Hub connecting many VPCs/on-prem |
| **VPN Gateway** | Site-to-site IPsec VPN |
| **PrivateLink / Private Service Connect** | Private access to services without public IP |

### Public vs private subnets

| Feature | Public subnet | Private subnet |
|---------|---------------|----------------|
| Route table | Has route to IGW | No route to IGW (routes via NAT GW) |
| Resources can initiate outbound | Yes | Yes (via NAT GW) |
| Resources can receive inbound from internet | Yes | No |
| Typical use | Load balancers, bastion hosts | App servers, databases |

### Cloud networking example (AWS)

```
VPC 10.0.0.0/16
├── Public subnet 10.0.1.0/24 (us-east-1a)
│   └── ALB (internet-facing)
├── Private subnet 10.0.2.0/24 (us-east-1a)
│   └── App servers
├── Private subnet 10.0.3.0/24 (us-east-1b)
│   └── Database (no internet access)
└── NAT Gateway in public subnet (for private subnet outbound)
```

---

## 12. Load Balancing

### What load balancing does

Distributes incoming traffic across multiple backend targets to ensure availability, scalability, and performance.

### Load balancer types

| Layer | Protocol | Examples |
|-------|----------|----------|
| **L4** | TCP/UDP | NLB (AWS), GLB (GCP), Standard LB (Azure) |
| **L7** | HTTP/HTTPS | ALB (AWS), Cloud Load Balancing (GCP), Application Gateway (Azure) |

### Load balancer algorithms

| Algorithm | Description |
|-----------|-------------|
| Round robin | Rotate through targets evenly |
| Least connections | Send to target with fewest active connections |
| IP hash | Hash client IP to same target (session affinity) |
| Weighted | Assign weights to targets |
| Random | Random selection |

### Health checks

Load balancers periodically check target health (HTTP GET, TCP connect, etc.). Unhealthy targets are removed from rotation.

| Parameter | Typical value |
|-----------|---------------|
| Interval | 5-30 seconds |
| Threshold (unhealthy) | 2-3 consecutive failures |
| Threshold (healthy) | 2-3 consecutive successes |
| Timeout | 3-10 seconds |

### Cloud load balancers

| Provider | L4 | L7 |
|----------|----|----|
| AWS | Network Load Balancer (NLB) | Application Load Balancer (ALB) |
| GCP | TCP/UDP Load Balancing | HTTP(S) Load Balancing |
| Azure | Standard Load Balancer | Application Gateway |

---

## 13. Firewalls and Security Groups

### Types of firewalls

| Type | Scope | Stateful? | Example |
|------|-------|-----------|---------|
| **Host-based** | Individual host | Yes | iptables, nftables, ufw, Windows Firewall |
| **Network** | Network perimeter | Yes | Palo Alto, Fortinet, Check Point |
| **Cloud security group** | Instance level | Yes | AWS SG, Azure NSG, GCP firewall rules |
| **Cloud NACL** | Subnet level | No | AWS NACL |
| **WAF** | Application layer | Yes | AWS WAF, Cloudflare, Azure WAF |

### Security group rules

```yaml
# Example: AWS security group rules
Ingress:
  - Protocol: tcp, Port: 22, Source: 10.0.0.0/8 (internal only)
  - Protocol: tcp, Port: 80, Source: 0.0.0.0/0 (public HTTP)
  - Protocol: tcp, Port: 443, Source: 0.0.0.0/0 (public HTTPS)
Egress:
  - Protocol: all, Port: all, Destination: 0.0.0.0/0
```

### Best practices

- Default deny: block all inbound by default, allow only what's needed.
- Use security groups (stateful) as primary defense; NACLs as secondary.
- Don't open SSH (22) or RDP (3389) to `0.0.0.0/0`.
- Use bastion hosts or VPN for administrative access.
- Apply security groups at the resource level, not just subnet level.
- Regularly review and remove unused rules.

---

## 14. VPN and Remote Access

### VPN types

| Type | Description |
|------|-------------|
| **Site-to-site** | Connects two networks (e.g., on-premises to cloud VPC) via IPsec |
| **Remote access / Client-to-site** | Connects individual users to a network |
| **SSL/TLS VPN** | Uses TLS for encryption (e.g., OpenVPN, WireGuard) |
| **IPsec VPN** | Uses IPsec suite (site-to-site common) |

### Cloud VPN options

| Provider | Service |
|----------|---------|
| AWS | AWS VPN (Site-to-Site, Client VPN) |
| GCP | Cloud VPN |
| Azure | Azure VPN Gateway |

### Direct connect alternatives

For dedicated private connections (not VPN over internet):
- AWS Direct Connect
- GCP Cloud Interconnect
- Azure ExpressRoute

### WireGuard example (simplified)

```bash
# Server
wg genkey | tee server_private.key | wg pubkey > server_public.key
# /etc/wireguard/wg0.conf:
[Interface]
Address = 10.0.0.1/24
PrivateKey = <server_private>
ListenPort = 51820

[Peer]
PublicKey = <client_public>
AllowedIPs = 10.0.0.2/32
```

---

## 15. Service Mesh

### What a service mesh does

A dedicated infrastructure layer for service-to-service communication, handling:
- Service discovery
- Load balancing
- Encryption (mTLS)
- Observability (metrics, traces, logs)
- Resilience (retries, timeouts, circuit breakers)
- Traffic management (canary, fault injection)

### Service mesh architecture

```
┌─────────────┐      ┌─────────────┐
│   App A     │      │   App B     │
│ (sidecar)   │      │ (sidecar)   │
│   Envoy     │──────│    Envoy    │
└─────────────┘      └─────────────┘
       │                   │
       └──── Control plane ┘
            (Istio, Linkerd, Consul)
```

### Service mesh options

| Tool | Language | Notes |
|------|----------|-------|
| **Istio** | Go/Envoy | Feature-rich, complex |
| **Linkerd** | Go/Rust | Lightweight, simple |
| **Consul Connect** | Go | Integrated with Consul service discovery |
| **Kuma** | Go | Multi-platform |
| **App Mesh** | AWS | AWS-managed (Envoy-based) |

### When to use a service mesh

- Many microservices (complex service-to-service communication)
- Need mTLS without app changes
- Need advanced traffic management (canary, fault injection)
- Team has operational capacity to manage the mesh

> **Caveat:** Service mesh adds operational complexity. Don't adopt it just because it's trendy.

---

## 16. Network Troubleshooting Tools

### Essential CLI tools

| Tool | Purpose | Example |
|------|---------|---------|
| **ping** | ICMP echo test | `ping 8.8.8.8` |
| **traceroute / traceroute6** | Path discovery | `traceroute example.com` |
| **mtr** | Combined ping + traceroute | `mtr example.com` |
| **dig / host / nslookup** | DNS queries | `dig example.com` |
| **curl / wget** | HTTP testing | `curl -v https://example.com` |
| **telnet / nc** | TCP port testing | `nc -vz example.com 443` |
| **ss / netstat** | Socket statistics | `ss -tulpn` |
| **ip / ifconfig** | Interface config | `ip addr show` |
| **arp** | ARP cache | `arp -a` |
| **tcpdump / tshark** | Packet capture | `tcpdump -i eth0 port 443` |
| **nc (netcat)** | Debug connections | `nc -zv example.com 443` |
| **iptables / nftables** | Firewall rules | `iptables -L -v -n` |
| **sshlocal / ssh -L** | SSH tunneling | `ssh -L 8080:localhost:80 user@host` |

### Tool selection guide

| Question | Tool |
|----------|------|
| Is the host reachable? | `ping` |
| Where is traffic dropping? | `traceroute`, `mtr` |
| Is DNS resolving correctly? | `dig`, `nslookup` |
| Is a port open? | `nc -zv`, `telnet` |
| What's listening on a port? | `ss -tulpn` |
| What's happening on the wire? | `tcpdump`, `tshark` |
| Is HTTP working? | `curl -v` |
| What are firewall rules? | `iptables -L`, `nft list ruleset` |

---

## 17. Common Network Issues and Resolution

| Symptom | Likely causes | Diagnosis | Fix |
|---------|--------------|-----------|-----|
| Connection timeout | Host down, firewall blocking, wrong IP | `ping`, `telnet`/`nc`, `traceroute` | Fix firewall, correct IP, start service |
| Connection refused | Service not listening, wrong port | `ss -tulpn`, `nc -zv` | Start service, correct port |
| DNS resolution failure | DNS server down, wrong resolvers, no route | `dig`, `/etc/resolv.conf` | Fix DNS config, check resolver reachability |
| High latency | Congestion, distance, packet loss | `mtr`, `ping` | Optimize route, reduce hops, upgrade link |
| Packet loss | Bad cable, congestion, overloaded device | `mtr`, `ping` | Replace hardware, reduce load |
| DNS spoofing / cache poisoning | Malicious DNS responses | DNSSEC, multiple resolvers | Enable DNSSEC, use trusted resolvers |
| TLS handshake failure | Cert mismatch, expired, wrong SNI | `openssl s_client` | Fix cert, configure SNI |
| Asymmetric routing | Return path differs from forward path | `traceroute` both directions | Fix routing, use NAT |
| MTU issues / fragmentation | Packets too large, dropped | `ping -M do -s 1472` | Adjust MTU, enable PMTUD |

### TCP three-way handshake troubleshooting

```
SYN sent, no SYN-ACK → Firewall blocking, service not listening, wrong IP
SYN-ACK received, no ACK → Client-side issue, middlebox dropping ACK
RST received → Service actively refusing connection
```

---

## 18. Network Performance and Tuning

### Key network metrics

| Metric | Meaning | Good target |
|--------|---------|-------------|
| **Latency** | Time for packet round trip | < 10ms (same region), < 50ms (cross-region) |
| **Jitter** | Variation in latency | Low (< 5ms) |
| **Packet loss** | Packets dropped | 0% (or < 0.1%) |
| **Throughput** | Data transferred per second | Depends on link |
| **Bandwidth** | Maximum theoretical capacity | Depends on link |
| **Retransmissions** | TCP packets resent | Low (< 1%) |

### Network performance tuning

| Tuning | Description |
|--------|-------------|
| **TCP window size** | Larger windows improve high-latency throughput |
| **TCP keepalive** | Detect dead connections |
| **TCP fast open** | Reduce handshake latency |
| **ECN (Explicit Congestion Notification)** | Signal congestion before dropping |
| **Jumbo frames** | Larger MTU (9000 bytes) for reduced overhead |
| **TCP segmentation offload** | Offload segmentation to NIC |

### Bufferbloat

Excessive buffering in network devices causes high latency under load. Mitigate with QoS, SQM (Smart Queue Management), and proper buffer sizing.

---

## 19. Cloud Networking Patterns

### Multi-tier architecture

```
Internet
    │
    ▼
[Public Subnet]  ALB (internet-facing)
    │
    ▼
[Private Subnet]  App servers
    │
    ▼
[Private Subnet]  Database (no internet)
```

### Hub-and-spoke (hub VPC)

```
[Hub VPC] ← Transit Gateway ──→ [Spoke VPC 1]
                                  → [Spoke VPC 2]
                                  → [On-premises via VPN/Direct Connect]
```

### Service mesh networking

Services communicate via sidecar proxies; mesh handles mTLS, retries, observability.

### Service discovery patterns

| Pattern | Description |
|---------|-------------|
| **DNS-based** | Services resolve via DNS (Kubernetes DNS, Consul DNS) |
| **Client-side discovery** | Client queries service registry, picks instance |
| **Server-side discovery** | Load balancer routes to instance |

---

## 20. Practical Examples

### 20.1 Basic Linux networking commands

```bash
# Show IP addresses
ip addr show
ip -4 addr show eth0

# Show routing table
ip route show
route -n

# Show listening ports
ss -tulpn
netstat -tulpn

# Test connectivity to port 443
nc -zv example.com 443
telnet example.com 443

# Trace route to host
traceroute example.com
mtr --report example.com

# DNS lookup
dig example.com A +short
dig @1.1.1.1 example.com MX

# Reverse DNS
dig -x 8.8.8.8 +short

# Packet capture (filter port 443)
tcpdump -i eth0 -n port 443

# Check ARP table
arp -a
ip neigh show

# Test MTU (don't fragment, 1472 = 1500 - 28 IP/ICMP headers)
ping -M do -s 1472 example.com
```

### 20.2 AWS security group example (Terraform)

```hcl
resource "aws_security_group" "web" {
  name        = "web-sg"
  description = "Allow HTTP/HTTPS and SSH from internal"
  vpc_id      = aws_vpc.main.id

  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
    description = "HTTP from anywhere"
  }

  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
    description = "HTTPS from anywhere"
  }

  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["10.0.0.0/8"]  # Internal only
    description = "SSH from internal network"
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
    description = "Allow all outbound"
  }

  tags = { Name = "web-sg" }
}
```

### 20.3 Nginx as a reverse proxy / load balancer

```nginx
upstream backend {
    server 10.0.1.10:8080;
    server 10.0.1.11:8080;
    least_conn;
}

server {
    listen 80;
    server_name app.example.com;

    location / {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 5s;
        proxy_read_timeout 30s;
    }

    location /health {
        access_log off;
        return 200 "ok\n";
        add_header Content-Type text/plain;
    }
}
```

### 20.4 Docker networking

```bash
# Create custom bridge network
docker network create --driver bridge my-app-net

# Run container on network
docker run -d --name web --network my-app-net nginx

# Container can reach another by name
docker exec web ping db

# Inspect network
docker network inspect my-app-net

# Disconnect/connect
docker network disconnect my-app-net web
docker network connect my-app-net web
```

### 20.5 Kubernetes Service example

```yaml
apiVersion: v1
kind: Service
metadata:
  name: backend
spec:
  selector:
    app: backend
  ports:
    - protocol: TCP
      port: 80
      targetPort: 8080
  type: ClusterIP   # ClusterIP (default), NodePort, LoadBalancer
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: app-ingress
spec:
  ingressClassName: nginx
  rules:
    - host: app.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: backend
                port:
                  number: 80
  tls:
    - hosts:
        - app.example.com
      secretName: app-tls
```

---

## 21. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is networking?**
**A:** Networking is the practice of connecting computers, devices, and services so they can exchange data.

---

**Q2. What is the OSI model?**
**A:** The OSI model is a 7-layer conceptual framework for understanding network communication: Physical, Data Link, Network, Transport, Session, Presentation, Application.

---

**Q3. What is the TCP/IP model?**
**A:** The TCP/IP model is a 4-layer model: Application, Transport, Internet, Link. It's the practical model used by the internet.

---

**Q4. What is an IP address?**
**A:** An IP address is a numerical identifier assigned to each device on a network. IPv4 uses 32-bit addresses (e.g., 192.168.1.1); IPv6 uses 128-bit addresses.

---

**Q5. What is CIDR notation?**
**A:** CIDR notation (e.g., `192.168.1.0/24`) specifies an IP network and the number of leading bits used for the network portion.

---

**Q6. What is a subnet mask?**
**A:** A subnet mask determines which portion of an IP address is the network portion and which is the host portion.

---

**Q7. What is DNS?**
**A:** DNS (Domain Name System) translates human-readable domain names (example.com) into IP addresses.

---

**Q8. What is DHCP?**
**A:** DHCP (Dynamic Host Configuration Protocol) automatically assigns IP addresses and network configuration to clients.

---

**Q9. What is the difference between TCP and UDP?**
**A:** TCP is connection-oriented, reliable, and ordered; UDP is connectionless, faster, but unreliable (no delivery guarantee).

---

**Q10. What is a port?**
**A:** A port is a 16-bit number that identifies a specific process or service on a host (e.g., 80 for HTTP, 443 for HTTPS).

---

**Q11. What is a MAC address?**
**A:** A MAC address is a hardware address burned into a network interface, used for communication at the data link layer (Layer 2).

---

**Q12. What is a default gateway?**
**A:** A default gateway is the router a host sends traffic to when the destination is not on the local subnet.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is NAT?**
**A:** NAT (Network Address Translation) translates private IP addresses to public IP addresses (and vice versa) at a gateway, allowing multiple devices to share one public IP.

---

**Q14. What are private IP ranges?**
**A:** Private IP ranges (RFC 1918): 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16. These are not routable on the public internet.

---

**Q15. What is a subnet?**
**A:** A subnet is a segmented piece of a larger IP network, created by borrowing bits from the host portion of the address.

---

**Q16. What is a security group?**
**A:** A security group is a stateful, instance-level firewall that controls inbound and outbound traffic to cloud resources.

---

**Q17. What is a network ACL?**
**A:** A network ACL is a stateless, subnet-level firewall that can allow or deny traffic based on rules evaluated in order.

---

**Q18. What is a load balancer?**
**A:** A load balancer distributes incoming traffic across multiple targets to improve availability, scalability, and performance.

---

**Q19. What is a health check in load balancing?**
**A:** A health check periodically tests whether targets are healthy; unhealthy targets are removed from rotation.

---

**Q20. What is a VPN?**
**A:** A VPN (Virtual Private Network) creates an encrypted tunnel over a public network, allowing secure remote access or site-to-site connectivity.

---

**Q21. What is VPC peering?**
**A:** VPC peering connects two VPCs so resources in each can communicate using private IP addresses.

---

**Q22. What is a transit gateway?**
**A:** A transit gateway is a hub that connects multiple VPCs and on-premises networks, simplifying hub-and-spoke networking.

---

**Q23. What is a service mesh?**
**A:** A service mesh is a dedicated infrastructure layer for service-to-service communication, handling security (mTLS), observability, and traffic management.

---

**Q24. What is a reverse proxy?**
**A:** A reverse proxy sits in front of backend servers and forwards client requests to them, providing load balancing, SSL termination, and caching.

---

**Q25. What is `traceroute`?**
**A:** `traceroute` shows the path packets take to a destination, displaying each hop (router) along the way.

---

**Q26. What is `mtr`?**
**A:** `mtr` combines ping and traceroute, continuously polling hops to show latency and packet loss over time.

---

**Q27. What is `tcpdump`?**
**A:** `tcpdump` is a command-line packet analyzer that captures and displays network traffic.

---

**Q28. What is ARP?**
**A:** ARP (Address Resolution Protocol) maps IP addresses to MAC addresses on a local network.

---

**Q29. What is MTU?**
**A:** MTU (Maximum Transmission Unit) is the largest packet size (in bytes) that can be sent over a network interface (typically 1500 bytes).

---

**Q30. What is DNS TTL?**
**A:** TTL (Time to Live) is the time a DNS record can be cached before it must be refreshed.

---

### 🔴 Advanced Level (≥ 10)

**Q31. What is asymmetric routing and why is it problematic?**
**A:** Asymmetric routing occurs when outbound and return traffic take different paths. It can break stateful firewalls and NAT because the return path doesn't pass through the same device that saw the outbound packet.

---

**Q32. What is BGP and where is it used?**
**A:** BGP (Border Gateway Protocol) is the path-vector protocol used to exchange routing information between autonomous systems on the public internet.

---

**Q33. What is anycast?**
**A:** Anycast is a routing method where multiple servers share the same IP address, and packets are routed to the nearest one (used by DNS root servers, CDNs).

---

**Q34. What is split-horizon DNS?**
**A:** Split-horizon DNS returns different IP addresses for the same domain depending on whether the query comes from inside or outside a network.

---

**Q35. What is DNSSEC?**
**A:** DNSSEC (DNS Security Extensions) adds cryptographic signatures to DNS records to prevent spoofing and cache poisoning.

---

**Q36. What is a route table in a VPC?**
**A:** A route table contains rules that determine where network traffic from a subnet or gateway is directed.

---

**Q37. What is an internet gateway (IGW)?**
**A:** An internet gateway is a horizontally scaled, redundant VPC component that allows communication between VPC resources and the internet.

---

**Q38. What is a NAT Gateway?**
**A:** A NAT Gateway allows instances in private subnets to initiate outbound internet traffic while preventing inbound connections from the internet.

---

**Q39. What is PrivateLink / Private Service Connect?**
**A:** These services provide private connectivity between VPCs and services without exposing traffic to the public internet.

---

**Q40. What is ECN (Explicit Congestion Notification)?**
**A:** ECN is an IP/TCP extension that allows networks to signal impending congestion before dropping packets, enabling senders to reduce transmission rates proactively.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A web application in a private subnet cannot reach the internet to download updates. How do you troubleshoot?**
**A:**
1. Verify the instance has a private IP and is in a private subnet (no route to IGW).
2. Check the subnet's route table: it should have a route to a NAT Gateway for `0.0.0.0/0`.
3. Verify the NAT Gateway is in a public subnet with an Elastic IP and a route to the IGW.
4. Check security groups: outbound rules must allow HTTPS (443) to the internet.
5. Check NACLs: both inbound and outbound must allow the traffic (NACLs are stateless).
6. Test from the instance: `curl -v https://example.com`; if it hangs, check routing; if it gets DNS but no connection, check security group/NACL.
7. Fix the missing route or security group rule and retest.

---

**Q42. Users report intermittent 502 errors from a load balancer. How do you investigate?**
**A:**
1. Check load balancer logs and target health: are targets being marked unhealthy?
2. Check target health: are backend services responding to health checks within the timeout?
3. Check backend resource utilization: CPU, memory, connections.
4. Check for slow responses causing health check timeouts: increase timeout or threshold.
5. Check for recent deployments that may have introduced bugs.
6. Check network path between load balancer and backends: security groups, NACLs, routing.
7. Fix the root cause (e.g., increase health check timeout, fix application, scale out).

---

**Q43. DNS resolution fails inside a Kubernetes cluster for a service in another namespace. How do you fix it?**
**A:**
1. Verify the service exists in the target namespace: `kubectl get svc -n other-namespace`.
2. Use the fully qualified domain name: `service-name.namespace.svc.cluster.local`.
3. Check CoreDNS is running: `kubectl get pods -n kube-system -l k8s-app=kube-dns`.
4. Check CoreDNS logs for errors.
5. Verify the pod's `/etc/resolv.conf` has the correct search domains and nameserver (cluster DNS IP).
6. Test from within a pod: `kubectl exec -it pod -- nslookup service-name.namespace.svc.cluster.local`.
7. Fix the FQDN usage or CoreDNS configuration.

---

**Q44. An application cannot connect to a database in another VPC. How do you troubleshoot?**
**A:**
1. Confirm VPC peering is established and active between the two VPCs.
2. Check route tables in both VPCs: each must have a route for the other's CIDR via the peering connection.
3. Check security groups on both sides: database security group must allow inbound from the app's security group or CIDR.
4. Check NACLs on both subnets: must allow the traffic in both directions (remember NACLs are stateless).
5. Verify the database is listening on the expected port and bound to the right interface (`0.0.0.0` not `localhost`).
6. Test from an app instance: `telnet db-host 5432` or `nc -zv db-host 5432`.
7. Fix routing, security groups, or NACLs as needed.

---

**Q45. A new application deployment causes network timeouts to an external API. What do you check?**
**A:**
1. Check if the deployment changed outbound network configuration (new subnets, security groups, NAT Gateway).
2. Check security groups: outbound HTTPS (443) to the API's IP range must be allowed.
3. Check NACLs: both inbound and outbound rules for the response traffic.
4. Check if the deployment changed routing (new route table without a route to the internet/NAT).
5. Check if the API rate-limited or blocked the new IP addresses.
6. Test directly from an instance: `curl -v https://api.example.com`.
7. Check cloud provider status page for regional networking issues.
8. Fix the network configuration or contact the API provider if their end is blocking.

---

## 22. Glossary

| Term | Meaning |
|------|---------|
| **Networking** | Connecting computers and devices to exchange data |
| **OSI model** | 7-layer conceptual networking model |
| **TCP/IP model** | 4-layer practical networking model |
| **IP address** | Numerical identifier for a network device |
| **CIDR** | Classless Inter-Domain Routing notation (`10.0.0.0/24`) |
| **Subnet** | Segment of an IP network |
| **DNS** | Domain Name System — name-to-IP resolution |
| **DHCP** | Dynamic Host Configuration Protocol — automatic IP assignment |
| **TCP** | Transmission Control Protocol — reliable, connection-oriented |
| **UDP** | User Datagram Protocol — connectionless, best-effort |
| **HTTP/HTTPS** | Hypertext Transfer Protocol (Secure) |
| **TLS** | Transport Layer Security — encryption for HTTP |
| **NAT** | Network Address Translation — private-to-public IP translation |
| **VPC** | Virtual Private Cloud — isolated cloud network |
| **Security group** | Instance-level stateful firewall |
| **Network ACL** | Subnet-level stateless firewall |
| **Load balancer** | Distributes traffic across multiple targets |
| **VPN** | Virtual Private Network — encrypted tunnel over public network |
| **Service mesh** | Dedicated layer for service-to-service communication |
| **BGP** | Border Gateway Protocol — internet routing protocol |
| **MTU** | Maximum Transmission Unit — largest packet size |
| **Latency** | Time for a packet to travel source to destination |
| **Throughput** | Data transferred per unit time |
| **Packet loss** | Packets dropped in transit |

---

## 23. Further Reading

- *TCP/IP Illustrated, Vol. 1* — W. Richard Stevens
- *Computer Networking: A Top-Down Approach* — Kurose & Ross
- *High Performance Browser Networking* — Ilya Grigorik (https://hpbn.co)
- [AWS VPC Documentation](https://docs.aws.amazon.com/vpc/)
- [GCP VPC Documentation](https://cloud.google.com/vpc/docs)
- [Azure Virtual Network Documentation](https://learn.microsoft.com/azure/virtual-network/)
- [Linux Networking](https://www.kernel.org/doc/html/networking/index.html)
- [ISTIO Service Mesh](https://istio.io/latest/docs/)
- [Linkerd Service Mesh](https://linkerd.io/)
- [Wireshark](https://www.wireshark.org/) — packet analysis

---

### ✅ Summary

> **Networking for DevOps** is the foundation of modern infrastructure: applications run on networks, services discover each other over networks, and most production incidents have a network component. Master the fundamentals: the OSI/TCP/IP models, IPv4/IPv6 addressing, CIDR subnetting, DNS, DHCP, TCP vs UDP, HTTP/HTTPS/TLS, routing, NAT, and private IP ranges. In the cloud, master VPCs, subnets, security groups, NAT Gateways, and load balancers. Debug systematically: ping → traceroute → DNS → port checks → packet capture. Automate networking with IaC (Terraform), enforce security with least-privilege security groups, and observe with metrics and packet capture. Remember: the network is rarely "just fine"—verify it.

*End of document.*
