---
title: Linux & OS Fundamentals — Part 1
topic: linux
---
# Linux & OS Fundamentals — A Complete Guide

> **Author's note:** This document is a self-contained reference on Operating System fundamentals and Linux. It covers OS theory, Linux architecture, the file system, processes, permissions, networking, package management, the boot process, shell scripting, and a large Q&A section at the end. It assumes no prior Linux knowledge but goes deep enough to be useful for sysadmins, DevOps engineers, and developers.

---

## Table of Contents

1. [What Is an Operating System?](#1-what-is-an-operating-system)
2. [Core Functions of an OS](#2-core-functions-of-an-os)
3. [OS Architecture — Kernel vs. User Space](#3-os-architecture--kernel-vs-user-space)
4. [Process Management](#4-process-management)
5. [Memory Management](#5-memory-management)
6. [File Systems](#6-file-systems)
7. [Introduction to Linux](#7-introduction-to-linux)
8. [Linux Distributions](#8-linux-distributions)
9. [The Linux File System Hierarchy (FHS)](#9-the-linux-file-system-hierarchy-fhs)
10. [Essential Linux Commands](#10-essential-linux-commands)
11. [Users, Groups, and Permissions](#11-users-groups-and-permissions)
12. [Processes in Linux](#12-processes-in-linux)
13. [systemd and Service Management](#13-systemd-and-service-management)
14. [Package Management](#14-package-management)
15. [Networking Fundamentals](#15-networking-fundamentals)
16. [The Linux Boot Process](#16-the-linux-boot-process)
17. [Logs, Monitoring, and Troubleshooting](#17-logs-monitoring-and-troubleshooting)
18. [Shell Scripting Basics](#18-shell-scripting-basics)
19. [Questions & Answers](#19-questions--answers)
20. [Glossary](#20-glossary)
21. [Further Reading](#21-further-reading)

---

## 1. What Is an Operating System?

> **An Operating System (OS)** is system software that manages computer hardware and software resources and provides common services for computer programs.

It sits between **applications** and **hardware**, acting as a **resource manager** and an **abstraction layer**.

```
┌─────────────────────────────────────────────┐
│              Applications                   │  ← user programs (browsers, servers, editors)
├─────────────────────────────────────────────┤
│         System Libraries / Runtime          │  ← libc, language runtimes
├─────────────────────────────────────────────┤
│               Kernel                        │  ← core of the OS
├─────────────────────────────────────────────┤
│              Hardware                       │  ← CPU, RAM, disks, NICs
└─────────────────────────────────────────────┘
```

### Why do we need an OS?

Without an OS, every program would have to:

- Talk directly to hardware (different for every device)
- Manage its own memory
- Handle CPU scheduling
- Implement file systems and networking

The OS provides **abstraction** (a uniform interface to hardware), **resource management** (sharing CPU, memory, disks fairly), and **isolation/security** (programs can't clobber each other).

---

## 2. Core Functions of an OS

| Function | What it does | Linux example |
|----------|-------------|---------------|
| **Process management** | Create, schedule, suspend, and terminate processes | `fork()`, `exec()`, CFS scheduler |
| **Memory management** | Allocate/free RAM, virtual memory, paging | `malloc()`, demand paging, swap |
| **File system management** | Organize, store, and retrieve data | ext4, XFS, Btrfs |
| **Device management** | Communicate with hardware via drivers | `/dev`, kernel modules |
| **Networking** | Implement protocols and sockets | TCP/IP stack, `socket()` |
| **Security & access control** | Authenticate users, enforce permissions | Users, groups, capabilities, SELinux |
| **I/O management** | Manage input/output operations | Buffered I/O, drivers |
| **Inter-process communication (IPC)** | Let processes exchange data | pipes, sockets, shared memory |

---

## 3. OS Architecture — Kernel vs. User Space

Modern OSes separate execution into two **privilege levels** (protection rings), usually referred to as **kernel space** and **user space**.

### Kernel space

- Runs with **full hardware privileges** (Ring 0 on x86).
- Can execute **privileged instructions** (disable interrupts, modify page tables, access I/O ports).
- Contains the **kernel**, **device drivers**, and **core subsystems**.

### User space

- Runs with **restricted privileges** (Ring 3).
- Cannot directly access hardware or kernel memory.
- Requests kernel services via **system calls**.

### System calls — the bridge

A **system call** is the mechanism by which a user-space program asks the kernel to do something privileged.

```
User program
    │  calls open("file.txt")
    ▼
glibc wrapper (sets up syscall)
    │  triggers a software interrupt / syscall instruction
    ▼
Kernel (validates args, checks permissions, does the work)
    │
    ▼
Returns result to user program
```

Common Linux syscalls: `read`, `write`, `open`, `close`, `fork`, `execve`, `mmap`, `socket`, `ioctl`.

### Kernel architectures

| Architecture | Description | Example |
|--------------|-------------|---------|
| **Monolithic** | Entire kernel runs in one address space (fast, but large) | Linux (modular monolithic) |
| **Microkernel** | Minimal kernel; services run in user space (robust, slower) | MINIX, QNX, seL4 |
| **Hybrid** | Mix of both | Windows NT, macOS (XNU) |

> **Note:** Linux is often called *monolithic*, but it supports **loadable kernel modules (LKMs)** — so you can add drivers at runtime without recompiling.

---

## 4. Process Management

A **process** is a program in execution — it has its own **address space**, **registers**, **stack**, **heap**, and **program counter**.

### Process states

```
          ┌────────────┐
          │  New       │
          └─────┬──────┘
                ▼
          ┌────────────┐   admitted   ┌────────────┐
          │  Ready     │ ───────────► │  Running   │
          └─────┬──────┘              └─────┬──────┘
                ▲                           │
                │  preempted / I/O complete │  exit
                │                           ▼
          ┌─────┴──────┐   wait      ┌────────────┐
          │  Waiting   │ ◄────────── │  Terminated│
          │  (Blocked) │  (I/O)      └────────────┘
          └────────────┘
```

### Process Control Block (PCB)

The kernel stores per-process metadata in a **PCB** (in Linux: `task_struct`). It includes:

- PID (process ID), PPID (parent PID)
- Process state
- CPU registers and program counter
- Memory management info (page tables)
- Open file descriptors
- Signal handlers
- Scheduling priority
- Credentials (UID, GID)
- Resource limits

### Context switching

When the CPU switches from one process to another, it saves the current process's state and loads the next one's. This is **context switching** — fast but not free (cache/TLB pollution).

### Scheduling

The scheduler decides **which runnable process gets the CPU next**.

- **Linux CFS** (Completely Fair Scheduler) — default until recently; aims for fairness using a red-black tree keyed on virtual runtime.
- **EEVDF** (Earliest Eligible Virtual Deadline First) — the newer Linux default (since 6.6).

**Scheduling types:**
- **Preemptive** — the OS can interrupt a running process (Linux).
- **Cooperative** — processes yield voluntarily (old Windows, classic macOS).

### Inter-process communication (IPC)

| Mechanism | Description |
|-----------|-------------|
| **Pipes** (`\|`) | Unidirectional byte stream between related processes |
| **Named pipes (FIFOs)** | Pipes backed by a file in the FS |
| **Signals** | Async notifications (`SIGTERM`, `SIGKILL`) |
| **Sockets** | Bidirectional, across networks |
| **Shared memory** | Fastest; multiple processes map the same RAM |
| **Message queues** | Structured messages |
| **Semaphores** | Synchronization primitives |

---

## 5. Memory Management

### Why virtual memory?

Without it, programs would have to know physical addresses, and one buggy program could corrupt another. **Virtual memory** gives every process the illusion of a large, private, contiguous address space.

### Paging

Physical memory is divided into **frames**; virtual memory into **pages** (typically 4 KB). A **page table** maps virtual pages → physical frames.

```
Virtual address
   ┌──────────────┬──────────────┐
   │  Page number │  Offset      │
   └──────┬───────┴──────────────┘
          │
          ▼  page table lookup
   Physical frame number
          │
          ▼
   ┌──────────────┬──────────────┐
   │  Frame num   │  Offset      │
   └──────────────┴──────────────┘
```

### The MMU and TLB

- **MMU (Memory Management Unit)** — hardware that translates virtual → physical addresses.
- **TLB (Translation Lookaside Buffer)** — a cache of recent translations to speed this up.

### Demand paging & page faults

Pages are loaded **on demand**. Accessing a page not in RAM triggers a **page fault**; the kernel loads it from disk. If RAM is full, the kernel **evicts** a page using a replacement policy (LRU-ish).

### Swap

When RAM is scarce, the kernel moves inactive pages to **swap** (disk). Too much swapping = **thrashing** (system spends all time paging, not working).

### Memory in Linux — key terms

| Term | Meaning |
|------|---------|
| **RSS** | Resident Set Size — physical RAM actually used |
| **VSZ** | Virtual Size — total virtual address space |
| **Page cache** | Kernel cache of file contents in RAM |
| **OOM killer** | Kills processes when memory is exhausted |
| **Overcommit** | Kernel allows allocating more virtual than physical memory |
| **Huge pages** | Larger pages (2 MB/1 GB) to reduce TLB pressure |

Useful commands: `free -h`, `vmstat`, `top`, `ps`, `/proc/meminfo`.

---

## 6. File Systems

A **file system** organizes data on storage: how files are named, stored, indexed, and accessed.

### Core concepts

| Concept | Description |
|---------|-------------|
| **Inode** | Metadata structure (permissions, size, timestamps, block pointers) — *not* the filename |
| **Directory** | Special file mapping names → inodes |
| **Block** | Smallest unit of storage (typically 4 KB) |
| **Superblock** | Metadata about the whole file system |
| **Journaling** | Write-ahead log so crashes don't corrupt the FS |
| **Mount** | Attaching a file system to a directory in the tree |

### Common Linux file systems

| FS | Notes |
|----|-------|
| **ext4** | Default on many distros; journaled, mature, reliable |
| **XFS** | High-performance, great for large files, default on RHEL |
| **Btrfs** | Copy-on-write, snapshots, checksums, subvolumes |
| **ZFS** | Advanced CoW FS (not in mainline kernel; via OpenZFS) |
| **vfat/exFAT/NTFS** | Windows/interop file systems |
| **tmpfs** | RAM-backed, lost on reboot |
| **overlayfs** | Layered FS — the backbone of Docker images |

### Journaling

Before modifying metadata, the FS writes the intent to a **journal**. If the machine crashes mid-write, the FS can replay or discard the journal to stay consistent.

### The VFS layer

Linux abstracts all file systems behind the **Virtual File System (VFS)**, so applications use the same `open`/`read`/`write` regardless of the underlying FS.

Useful commands: `df -h`, `du -sh`, `lsblk`, `mount`, `findmnt`, `fsck`, `mkfs`.

---

## 7. Introduction to Linux

**Linux** is a free, open-source, Unix-like operating system kernel created by **Linus Torvalds** in **1991**.

Strictly speaking:
- **Linux** = the **kernel**.
- A **Linux distribution (distro)** = the kernel + GNU utilities + package manager + desktop + installer + ecosystem.

### Key characteristics

| Property | Description |
|----------|-------------|
| **Open source** | GPLv2 licensed; anyone can inspect/modify/distribute |
| **Multiuser, multitasking** | Many users, many processes simultaneously |
| **Portable** | Runs on x86, ARM, RISC-V, POWER, mainframes, embedded |
| **Modular** | Loadable kernel modules |
| **Everything is a file** | Devices, sockets, pipes are exposed via the file system |
| **Case-sensitive** | `File.txt` ≠ `file.txt` |
| **Text-based configuration** | Config is human-readable text in `/etc` |
| **Strong CLI** | The shell is the primary power-user interface |

### GNU + Linux

Much of the userland is from **GNU** (bash, coreutils, gcc, glibc). That's why the FSF prefers "GNU/Linux". The kernel is Linux.

---

## 8. Linux Distributions

A **distro** bundles the kernel with software, a package manager, and a philosophy.

### Major families

```
Linux
├── Debian family
│   ├── Debian (dpkg, apt)
│   └── Ubuntu, Linux Mint, Pop!_OS (apt)
├── Red Hat family
│   ├── RHEL (dnf/yum, rpm)
│   ├── Fedora (dnf)
│   ├── CentOS Stream
│   ├── Rocky Linux
│   └── AlmaLinux
├── SUSE family
│   ├── openSUSE (zypper, rpm)
│   └── SLES
├── Arch family
│   ├── Arch (pacman)
│   └── Manjaro, EndeavourOS
└── Others: Alpine (apk), Gentoo (portage), Void, NixOS, ...
```

### Choosing a distro

| Use case | Recommended |
|----------|-------------|
| Desktop beginner | Ubuntu, Linux Mint, Fedora |
| Enterprise server | RHEL, Ubuntu LTS, Rocky, SLES |
| Containers / minimal | Alpine, Debian slim, distroless |
| Latest software / power user | Arch, Fedora |
| Reproducibility | NixOS |

### LTS vs. rolling release

- **LTS (Long Term Support)** — fixed versions, security patches, stable. E.g., Ubuntu 22.04 LTS.
- **Rolling release** — continuous updates, newest software. E.g., Arch, openSUSE Tumbleweed.

---

## 9. The Linux File System Hierarchy (FHS)

Everything starts at `/` (**root**). There are no drive letters (`C:\`). Drives are **mounted** onto directories.

| Path | Purpose |
|------|---------|
| `/` | Root of the entire hierarchy |
| `/bin` | Essential user binaries (`ls`, `cp`) — often symlink to `/usr/bin` |
| `/sbin` | System binaries (`fsck`, `reboot`) — often symlink to `/usr/sbin` |
| `/lib`, `/lib64` | Shared libraries for binaries in `/bin`, `/sbin` |
| `/usr` | Userland programs, libraries, docs (`/usr/bin`, `/usr/lib`, `/usr/share`) |
| `/etc` | **Configuration files** (text) |
| `/home` | User home directories (`/home/alice`) |
| `/root` | Home directory of the root user |
| `/var` | Variable data — logs (`/var/log`), spools, caches |
| `/tmp` | Temporary files (often cleared on reboot) |
| `/opt` | Optional/add-on software (e.g., `/opt/google/chrome`) |
| `/srv` | Data served by services (web, FTP) |
| `/dev` | **Device files** (`/dev/sda`, `/dev/null`, `/dev/tty`) |
| `/proc` | Virtual FS exposing kernel/process info (`/proc/cpuinfo`) |
| `/sys` | Virtual FS for kernel/device info |
| `/run` | Runtime data (PIDs, sockets) since last boot |
| `/boot` | Kernel, initramfs, bootloader config |
| `/mnt` | Temporary mount point for manual mounts |
| `/media` | Auto-mounted removable media (USB sticks) |

### Special device files

| Path | Meaning |
|------|---------|
| `/dev/null` | Discards all writes; reads return EOF |
| `/dev/zero` | Endless stream of zero bytes |
| `/dev/random`, `/dev/urandom` | Random bytes |
| `/dev/sda`, `/dev/sdb` | SCSI/SATA disks |
| `/dev/nvme0n1` | NVMe SSD |
| `/dev/tty` | Current terminal |
| `/dev/stdin`, `/dev/stdout`, `/dev/stderr` | Standard streams as files |

---

## 10. Essential Linux Commands

### Navigation & files

```bash
pwd                      # print working directory
ls -lah                  # list files (long, all, human-readable)
cd /var/log              # change directory
cd ~                     # go home
cd -                     # go to previous directory
tree -L 2                # directory tree
```

### Files & directories

```bash
touch file.txt                  # create empty file / update timestamp
mkdir -p a/b/c                  # create nested dirs
cp -r src/ dest/                # copy recursively
mv old.txt new.txt              # move / rename
rm -rf dir/                     # remove recursively (CAREFUL)
ln -s /target linkname          # symbolic link
stat file.txt                   # inode / detailed metadata
file file.txt                   # detect file type
```

### Viewing & searching

```bash
cat file.txt                    # print whole file
less file.txt                   # paginated view (q to quit)
head -n 20 file.txt             # first 20 lines
tail -f /var/log/syslog         # follow a growing file
grep -rn "error" /var/log/      # search recursively with line numbers
find / -name "*.conf" 2>/dev/null
locate file.txt                 # fast search (uses database)
which python3                   # path of executable
```

### Text processing

```bash
wc -l file.txt                  # count lines
sort file.txt | uniq -c         # count unique lines
cut -d: -f1 /etc/passwd         # extract field 1 using ':' delimiter
sed 's/foo/bar/g' file.txt      # replace
awk '{print $1, $3}' file.txt   # print columns 1 and 3
tr 'a-z' 'A-Z' < file.txt       # translate chars
```

### Permissions

```bash
chmod 755 script.sh             # rwxr-xr-x
chmod u+x script.sh             # add execute for user
chown alice:devs file.txt       # change owner and group
umask                           # default permission mask
```

### Processes

```bash
ps aux                          # all processes
ps -ef                          # another format, shows PPID
top                             # live process monitor
htop                            # nicer top (if installed)
kill 1234                       # send SIGTERM to PID 1234
kill -9 1234                    # SIGKILL (force)
pkill -f "python app.py"        # kill by pattern
jobs, fg, bg                    # shell job control
nohup cmd &                     # run immune to hangup
```

### System info

```bash
uname -a                        # kernel + arch info
hostnamectl                     # hostname / OS / kernel
uptime                          # load average
free -h                         # memory
df -h                           # disk usage per FS
du -sh dir/                     # directory size
lsblk                           # block devices
lscpu                           # CPU details
```

### Networking

```bash
ip a                            # interfaces & IPs
ip r                            # routing table
ss -tulpn                       # listening sockets
ping -c 4 8.8.8.8               # connectivity
curl -I https://example.com     # HTTP headers
dig example.com                 # DNS lookup
traceroute example.com          # path to host
```

### Archives

```bash
tar -czf archive.tar.gz dir/    # create gzipped tarball
tar -xzf archive.tar.gz         # extract
zip -r a.zip dir/               # zip
unzip a.zip                     # unzip
```

### Redirection & pipes

```bash
cmd > out.txt                   # stdout to file (overwrite)
cmd >> out.txt                  # append
cmd 2> err.txt                  # stderr to file
cmd &> all.txt                  # both streams
cmd < input.txt                 # stdin from file
cmd1 | cmd2                     # pipe stdout of 1 into stdin of 2
cmd | tee log.txt               # tee to file AND stdout
```

---

## 11. Users, Groups, and Permissions

### Users

- **root** — UID 0; the superuser, bypasses most permission checks.
- **System users** — UIDs typically < 1000; run services (e.g., `www-data`, `sshd`).
- **Regular users** — UIDs ≥ 1000.

User info is stored in `/etc/passwd`; hashed passwords in `/etc/shadow` (readable only by root).

```bash
whoami                          # current user
id                              # UID, GID, groups
useradd -m -s /bin/bash alice   # create user with home + shell
passwd alice                    # set password
usermod -aG sudo alice          # add to sudo group
userdel -r alice                # delete user + home
```

### Groups

Groups simplify permission management. Each user has a **primary group** and may belong to **supplementary groups**.

```bash
groupadd devs
usermod -aG devs alice
groups alice
```

### File permissions — the classic model

Every file has:
- **Owner (user)** permissions
- **Group** permissions
- **Others** permissions

Each set has **read (r=4)**, **write (w=2)**, **execute (x=1)**.

```
-rwxr-xr--  1 alice devs  4096 Jan 1 12:00 script.sh
 │└┬┘└┬┘└┬┘
 │ │  │  └── others: r--  (4)
 │ │  └───── group:  r-x  (5)
 │ └──────── user:   rwx  (7)
 └────────── file type: - (regular file), d (dir), l (symlink)
```

Common octal values:

| Octal | Symbolic | Meaning |
|-------|----------|---------|
| 755 | rwxr-xr-x | owner full; others read+execute |
| 644 | rw-r--r-- | owner read/write; others read |
| 600 | rw------- | owner only |
| 777 | rwxrwxrwx | everyone full (**dangerous**) |
| 700 | rwx------ | private directory |

### Special permission bits

| Bit | Symbol | Effect |
|-----|--------|--------|
| **SUID** | `s` in user execute | Run as the file's owner (e.g., `passwd`) |
| **SGID** | `s` in group execute | Run as file's group; on a dir, new files inherit the dir's group |
| **Sticky** | `t` in others execute | Only owner can delete files in the dir (e.g., `/tmp`) |

### sudo

`sudo` lets permitted users run commands as root (or another user) without sharing the root password. Config lives in `/etc/sudoers` (edit with `visudo`).

```bash
sudo apt update
sudo -u www-data whoami
```

### Extended ACLs

For finer control than the classic u/g/o model:

```bash
getfacl file.txt
setfacl -m u:bob:rw file.txt    # grant bob read/write
```

### SELinux / AppArmor

**Mandatory Access Control (MAC)** systems that confine processes even if UNIX permissions would allow access.

- **SELinux** — default on RHEL/Fedora; label-based.
- **AppArmor** — default on Ubuntu/SUSE; path-based.

---

## 12. Processes in Linux

### Process creation — `fork()` + `exec()`

A new process is created by `fork()`, which duplicates the parent (copy-on-write). Then `exec()` replaces the child's memory image with a new program.

```c
pid_t pid = fork();
if (pid == 0) {
    execl("/bin/ls", "ls", "-l", NULL);  // child becomes ls
} else {
    waitpid(pid, NULL, 0);               // parent waits
}
```

### PIDs and PPIDs

- **PID** — unique process ID.
- **PPID** — parent PID.
- PID 1 is `systemd` (or `init`) on most systems — the ancestor of all processes.
- PIDs are recycled after a process exits.

### Zombies and orphans

- **Zombie** — a process that finished but whose parent hasn't called `wait()` yet (still has a PID entry). It's harmless but indicates a bug if many accumulate.
- **Orphan** — a process whose parent died; it's reparented to PID 1 (or a subreaper), which reaps it.

### Signals

| Signal | Number | Meaning |
|--------|--------|---------|
| `SIGHUP` | 1 | Hangup (often reload config) |
| `SIGINT` | 2 | Interrupt (Ctrl+C) |
| `SIGKILL` | 9 | Force kill (cannot be caught/ignored) |
| `SIGTERM` | 15 | Graceful termination (default) |
| `SIGSTOP` | 19 | Pause (cannot be caught) |
| `SIGCONT` | 18 | Resume |
| `SIGSEGV` | 11 | Segmentation fault |

```bash
kill -TERM 1234
kill -9 1234
killall nginx
pkill -f "python app.py"
```

### Daemons and background jobs

- **Daemon** — a background process detached from a terminal (e.g., `sshd`, `crond`).
- `systemd` starts/manages daemons via **units** (see §13).

### Nice and priority

```bash
nice -n 10 command       # lower priority (higher nice = lower priority)
renice -n 5 -p 1234      # change existing
```

### Load average

`uptime` shows the 1/5/15-minute load average = average runnable + uninterruptible processes. On an 8-core box, load ≈ 8 means fully loaded.

---

## 13. systemd and Service Management

**systemd** is the default init system on most modern distros. It starts services, manages dependencies, logs, users, mounts, timers, and more.

### Core concepts

| Concept | Description |
|---------|-------------|
| **Unit** | A resource systemd manages (`.service`, `.socket`, `.timer`, `.mount`, `.target`) |
| **Target** | A group of units (like a runlevel), e.g., `multi-user.target` |
| **Socket activation** | Start a service on demand when a socket receives traffic |
| **Journal** | systemd's structured logging system (`journalctl`) |

### Essential systemctl commands

```bash
systemctl status nginx
systemctl start nginx
systemctl stop nginx
systemctl restart nginx
systemctl reload nginx
systemctl enable nginx         # start on boot
systemctl disable nginx
systemctl is-enabled nginx
systemctl list-units --type=service
systemctl list-unit-files
systemctl --failed
systemctl daemon-reload        # after editing unit files
```

### A simple service unit (`/etc/systemd/system/myapp.service`)

```ini
[Unit]
Description=My App
After=network.target

[Service]
Type=simple
User=appuser
WorkingDirectory=/opt/myapp
ExecStart=/usr/bin/python3 /opt/myapp/app.py
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

### Journal (logs)

```bash
journalctl -u nginx                 # logs for a unit
journalctl -f                       # follow
journalctl --since "1 hour ago"
journalctl -p err                   # errors only
journalctl -b                       # current boot
journalctl --disk-usage
```

### Timers (cron replacement)

```bash
systemctl list-timers
```

---

## 14. Package Management

Linux software is packaged into **packages** with metadata (dependencies, version, files) and distributed via **repositories**.

### Debian family — `apt` / `dpkg`

```bash
# apt (high-level, handles deps and repos)
sudo apt update                 # refresh package lists
sudo apt upgrade                # upgrade installed packages
sudo apt install nginx
sudo apt remove nginx
sudo apt purge nginx            # remove + config
apt search nginx
apt show nginx
apt list --installed

# dpkg (low-level, operates on .deb files)
sudo dpkg -i pkg.deb
dpkg -l                         # list installed
dpkg -L nginx                   # files in a package
dpkg -S /usr/sbin/nginx         # which package owns a file
```

### Red Hat family — `dnf` / `rpm`

```bash
sudo dnf install nginx
sudo dnf remove nginx
sudo dnf upgrade
dnf search nginx
dnf info nginx
dnf list installed

rpm -qa                         # list installed
rpm -qi nginx                   # info
rpm -ql nginx                   # files
rpm -qf /usr/sbin/nginx         # owner of a file
sudo rpm -ivh pkg.rpm
```

### SUSE — `zypper`

```bash
sudo zypper refresh
sudo zypper install nginx
sudo zypper remove nginx
```

### Arch — `pacman`

```bash
sudo pacman -Syu                # sync + upgrade
sudo pacman -S nginx
sudo pacman -Rns nginx
```

### Alpine — `apk`

```bash
apk add nginx
apk del nginx
```

### Universal / language-specific

| Tool | Ecosystem |
|------|-----------|
| **Snap** | Cross-distro, sandboxed |
| **Flatpak** | Desktop apps |
| **AppImage** | Portable single-file apps |
| **pip** | Python |
| **npm / yarn / pnpm** | Node.js |
| **cargo** | Rust |
| **go install** | Go |

---

## 15. Networking Fundamentals

### The TCP/IP model

```
┌─────────────────────────┐
│ Application (HTTP, DNS) │
├─────────────────────────┤
│ Transport (TCP, UDP)    │
├─────────────────────────┤
│ Internet (IP, ICMP)     │
├─────────────────────────┤
│ Link (Ethernet, Wi-Fi)  │
└─────────────────────────┘
```

### IP addresses and subnets (IPv4)

- 32-bit addresses written as four octets: `192.168.1.10`.
- **Subnet mask** (e.g., `/24` = `255.255.255.0`) splits network vs. host bits.
- **Private ranges:** `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`.
- **Loopback:** `127.0.0.1` / `::1`.

IPv6: 128-bit, written hex with `:` separators (e.g., `2001:db8::1`).

### Ports

A port identifies a service on a host. Common ports:

| Port | Service |
|------|---------|
| 22 | SSH |
| 25 | SMTP |
| 53 | DNS |
| 80 | HTTP |
| 443 | HTTPS |
| 3306 | MySQL |
| 5432 | PostgreSQL |
| 6379 | Redis |
| 8080 | Common HTTP alt |
