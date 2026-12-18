---
title: Git & Version Control Deep Dive
topic: git-version-control
role: devops
license_note: Original engineering handbook material.
---

# Git & Version Control Deep Dive — A Complete Guide

> **Author's note:** This document is a self-contained reference on Git and version control for DevOps engineers, developers, and operators. It covers version control concepts, Git internals, repositories, commits, branching, merging, rebasing, remotes, collaboration workflows, undoing changes, submodules, monorepos, CI/CD integration, security, troubleshooting, and advanced techniques. It assumes familiarity with the command line and basic software development but goes deep enough to be useful for managing source code, CI/CD pipelines, and infrastructure-as-code repositories in production. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Version Control](#1-introduction-to-version-control)
2. [Why Version Control Matters](#2-why-version-control-matters)
3. [Git Architecture and Internals](#3-git-architecture-and-internals)
4. [The Three Trees Model](#4-the-three-trees-model)
5. [Basic Git Workflow](#5-basic-git-workflow)
6. [Branching and Merging](#6-branching-and-merging)
7. [Rebasing](#7-rebasing)
8. [Remote Repositories and Collaboration](#8-remote-repositories-and-collaboration)
9. [Undoing Changes](#9-undoing-changes)
10. [Stashing](#10-stashing)
11. [Tags and Releases](#11-tags-and-releases)
12. [Submodules and Monorepos](#12-submodules-and-monorepos)
13. [Git Hooks](#13-git-hooks)
14. [Git and CI/CD](#14-git-and-cicd)
15. [Security and Secrets in Git](#15-security-and-secrets-in-git)
16. [Troubleshooting Git](#16-troubleshooting-git)
17. [Advanced Git Techniques](#17-advanced-git-techniques)
18. [Git Workflow Models](#18-git-workflow-models)
19. [Practical Examples](#19-practical-examples)
20. [Questions & Answers](#20-questions--answers)
21. [Glossary](#21-glossary)
22. [Further Reading](#22-further-reading)

---

## 1. Introduction to Version Control

**Version control** is a system that records changes to files over time so you can recall specific versions later. It enables collaboration, history tracking, and the ability to undo mistakes.

### Why version control matters

| Benefit | Explanation |
|---------|-------------|
| **History** | Every change is recorded with author, timestamp, and message |
| **Collaboration** | Multiple people can work on the same codebase simultaneously |
| **Undo mistakes** | Revert to previous versions when something breaks |
| **Branching** | Isolate experimental work without affecting main code |
| **Audit trail** | Know who changed what and why |
| **Backup** | Distributed copies mean no single point of failure |

### Types of version control

| Type | Examples | Characteristics |
|------|----------|-----------------|
| **Local** | RCS | Single user, local files |
| **Centralized** | SVN, Perforce | Central server, clients check out |
| **Distributed** | Git, Mercurial | Every client has full history |

---

## 2. Why Version Control Matters

### Without version control

```
file_v1.py
file_v2_final.py
file_v2_final_REAL.py
file_v3_with_fixes.py
```

### With version control

```
commit a1b2c3d - Add login feature (Alice, 10:00)
commit d4e5f6g - Fix password validation (Bob, 10:15)
commit g7h8i9j - Refactor auth module (Alice, 10:30)
```

### Benefits for DevOps

- Infrastructure as Code (Terraform, Ansible) stored in Git
- CI/CD pipelines triggered by Git events
- Configuration as Code tracked and versioned
- Rollback of bad deployments via Git revert
- Audit trail for compliance

---

## 3. Git Architecture and Internals

Git is a distributed version control system. Every clone is a full backup of the repository.

### Git directory structure

```
.git/
├── HEAD              # Pointer to current branch
├── config            # Repository configuration
├── objects/          # Git object database (blobs, trees, commits, tags)
├── refs/             # References (branches, tags)
│   ├── heads/        # Branch references
│   └── tags/         # Tag references
├── index             # Staging area
├── objects/pack/     # Packed objects
└── logs/             # Reflog
```

### Git objects

Git stores four types of objects:

| Object type | Stores | Content-addressed by |
|-------------|--------|----------------------|
| **Blob** | File contents | SHA-1 hash of content |
| **Tree** | Directory structure | SHA-1 hash of tree |
| **Commit** | Snapshot + metadata | SHA-1 hash of commit |
| **Tag** | Annotated tag | SHA-1 hash of tag |

### The object database

```
Object storage (content-addressed):
└── .git/objects/
    ├── ab/  (first 2 chars of hash = directory)
    │   └── cdef1234...  (remaining 38 chars = file)
    └── cd/
        └── ef567890...
```

### Git internals commands

```bash
# See object type
git cat-file -t <hash>

# See object content
git cat-file -p <hash>

# Create a blob from content
echo "hello" | git hash-object -w --stdin

# Create a tree
git mktree
```

---

## 4. The Three Trees Model

Git maintains three trees:

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   HEAD      │      │   Index     │      │ Working     │
│  (Last      │      │  (Staging   │      │  Directory  │
│   commit)   │      │   area)     │      │  (Files)    │
└─────────────┘      └─────────────┘      └─────────────┘
```

### The three trees explained

| Tree | Purpose | Command to inspect |
|------|---------|-------------------|
| **HEAD** | Last commit, pointer to current branch | `git cat-file -p HEAD` |
| **Index** | Staging area, what will be committed | `git ls-files --stage` |
| **Working directory** | Actual files on disk | `ls -la` |

### Moving between trees

| Direction | Command |
|-----------|---------|
| Working → Index | `git add` |
| Index → HEAD | `git commit` |
| HEAD → Working | `git checkout`, `git restore` |
| Index → Working | `git checkout -- <file>` |

---

## 5. Basic Git Workflow

### Typical workflow

```bash
# 1. Initialize or clone
git init
git clone https://github.com/org/repo.git

# 2. Make changes
echo "hello" > README.md

# 3. Stage changes
git add README.md

# 4. Commit
git commit -m "Add README"

# 5. Push to remote
git push origin main
```

### Checking status

```bash
git status          # Working tree status
git diff            # Unstaged changes
git diff --cached   # Staged changes
git log             # Commit history
git log --oneline   # Compact history
```

---

## 6. Branching and Merging

### Branches

A branch is a lightweight pointer to a commit.

```bash
# Create branch
git branch feature/login

# Switch branch
git checkout feature/login

# Create and switch
git checkout -b feature/login

# List branches
git branch

# Delete branch
git branch -d feature/login
```

### Merging

```bash
# Merge feature into current branch
git checkout main
git merge feature/login
```

### Merge commit

When merging, Git creates a merge commit with two parents:

```
    A---B---C  main
         \
          D---E  feature
               \
                F  merge commit (parents: C, E)
```

### Fast-forward merge

If no new commits on the target branch, Git can fast-forward:

```
A---B---C  main, feature
```

After `git merge feature` from main:
```
A---B---C  main, feature
```

---

## 7. Rebasing

Rebasing replays commits on top of another base commit.

```bash
# Rebase feature onto main
git checkout feature
git rebase main
```

### Rebase vs Merge

| Aspect | Merge | Rebase |
|--------|-------|--------|
| History | Preserves actual history | Rewrites history |
| Complexity | Simple | More complex |
| Best for | Shared branches | Feature branches before merge |

```
Before rebase:
  A---B---C  main
       \
        D---E  feature

After rebase feature onto main:
      A---B---C  main
             \
              D'---E'  feature
```

> **Rule:** Never rebase public branches (branches others have pulled). Only rebase your own local, unpushed commits.

---

## 8. Remote Repositories and Collaboration

### Remote management

```bash
# List remotes
git remote -v

# Add remote
git remote add origin https://github.com/org/repo.git

# Rename remote
git remote rename origin upstream

# Remove remote
git remote remove origin
```

### Push and pull

```bash
# Push to remote
git push origin main
git push origin feature/login

# Fetch from remote
git fetch origin

# Fetch and merge
git pull origin main

# Pull with rebase
git pull --rebase origin main
```

### Tracking branches

```bash
# Set upstream
git branch --set-upstream-to=origin/main

# Push and set upstream
git push -u origin feature/login
```

### Fork and pull request workflow

1. Fork repository on GitHub/GitLab
2. Clone your fork
3. Create feature branch
4. Push to your fork
5. Open pull request
6. Maintainer reviews and merges

---

## 9. Undoing Changes

### Unstage a file

```bash
git restore --staged file.txt
git reset HEAD file.txt   # Older Git
```

### Discard working directory changes

```bash
git restore file.txt
git checkout -- file.txt   # Older Git
```

### Undo last commit (keep changes)

```bash
git reset --soft HEAD~1
```

### Undo last commit (discard changes)

```bash
git reset --hard HEAD~1
```

### Amend last commit

```bash
git commit --amend -m "New message"
git commit --amend --no-edit
```

### Revert a commit (create new commit that undoes changes)

```bash
git revert <commit-hash>
```

### Reset vs Revert

| Command | Effect | Safe for shared history? |
|---------|--------|---------------------------|
| `git reset` | Rewrites history | No |
| `git revert` | Creates new commit | Yes |

---

## 10. Stashing

Stash saves uncommitted changes temporarily.

```bash
# Stash changes
git stash
git stash push -m "WIP: login feature"

# List stashes
git stash list

# Apply stash (keeps stash)
git stash apply stash@{0}

# Pop stash (applies and removes)
git stash pop

# Drop stash
git stash drop stash@{0}

# Clear all stashes
git stash clear
```

---

## 11. Tags and Releases

### Lightweight tag

```bash
git tag v1.0.0
```

### Annotated tag

```bash
git tag -a v1.0.0 -m "Release version 1.0.0"
```

### List tags

```bash
git tag
git tag -l "v1.*"
```

### Push tags

```bash
git push origin v1.0.0
git push origin --tags
```

### Delete tag

```bash
git tag -d v1.0.0
git push origin :refs/tags/v1.0.0
```

### Semantic versioning

| Format | Meaning | Example |
|--------|---------|---------|
| `MAJOR.MINOR.PATCH` | Breaking.Feature.Fix | `2.1.3` |
| Major | Breaking changes | `2.0.0` |
| Minor | New feature, backward compatible | `1.1.0` |
| Patch | Bug fix, backward compatible | `1.0.1` |

---

## 12. Submodules and Monorepos

### Git submodules

Submodules embed another repository as a subdirectory.

```bash
# Add submodule
git submodule add https://github.com/org/lib.git lib/

# Initialize and update
git submodule update --init --recursive

# Update all submodules
git submodule update --remote
```

### Submodule workflow

```bash
# In submodule directory
cd lib/
git checkout main
git pull origin main
cd ..

# Record submodule change
git add lib/
git commit -m "Update lib submodule"
```

### Monorepos

A monorepo stores multiple projects in one repository.

| Approach | Tool | Description |
|----------|------|-------------|
| **Monorepo** | Single repo | All projects in one repo |
| **Multirepo** | Multiple repos | Each project separate |
| **Metarepo** | Repo of repos | Repo containing submodules |

### Monorepo tools

| Tool | Description |
|------|-------------|
| **Lerna** | JavaScript monorepo tool |
| **Nx** | Build system for monorepos |
| **Bazel** | Build and test tool |
| **Bazel/Buck/Pants** | Large-scale monorepo tools |

### Monorepo pros and cons

| Pros | Cons |
|------|------|
| Atomic changes across projects | Large repository size |
| Simplified dependency management | Slower clone/checkout |
| Shared tooling | Complex CI/CD |
| Easier refactoring | Access control harder |

---

## 13. Git Hooks

Git hooks are scripts that run automatically on certain events.

### Hook locations

```
.git/hooks/
├── pre-commit        # Before commit
├── pre-push          # Before push
├── post-commit       # After commit
├── pre-receive       # Server-side, before accepting push
├── post-receive      # Server-side, after accepting push
└── prepare-commit-msg # Before commit message editor
```

### Example: pre-commit hook

```bash
#!/bin/sh
# .git/hooks/pre-commit
files=$(git diff --cached --name-only --diff-filter=ACM | grep '\.js$')
if [ -n "$files" ]; then
  npx eslint $files
  if [ $? -ne 0 ]; then
    echo "ESLint failed. Commit aborted."
    exit 1
  fi
fi
```

### Using pre-commit framework

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v4.4.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
  - repo: https://github.com/psf/black
    rev: 23.3.0
    hooks:
      - id: black
```

```bash
# Install hooks
pre-commit install

# Run on all files
pre-commit run --all-files
```

---

## 14. Git and CI/CD

### CI/CD triggered by Git events

| Event | Action |
|-------|--------|
| `git push` | Trigger CI pipeline |
| `pull request` | Run tests, report status |
| `tag push` | Trigger release pipeline |
| `merge to main` | Deploy to production |

### Example: GitHub Actions

```yaml
name: CI

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm test
      - run: npm run build
```

### Example: GitLab CI

```yaml
stages:
  - build
  - test
  - deploy

build_job:
  stage: build
  script:
    - docker build -t myapp:$CI_COMMIT_SHA .
    - docker push myapp:$CI_COMMIT_SHA

deploy_job:
  stage: deploy
  script:
    - kubectl set image deployment/myapp myapp=$CI_COMMIT_SHA
  only:
    - main
```

### Commit message conventions

```
<type>(<scope>): <subject>

<body>

<footer>
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `ci`, `build`, `revert`

Example:
```
feat(api): add user authentication endpoint

Adds POST /api/auth/login endpoint with JWT token generation.

Closes #123
```

---

## 15. Security and Secrets in Git

### Never commit secrets

Never commit passwords, API keys, private keys, or tokens to Git.

### Detect secrets

```bash
# git-secrets
git secrets --install
git secrets --register-aws
git secrets --scan

# truffleHog
trufflehog https://github.com/org/repo.git

# gitleaks
gitleaks protect --source . --verbose
```

### .gitignore

```
# .gitignore
*.env
*.env.local
*.pem
*.key
*.crt
secrets/
config/secrets.yml
.terraform/*
*.tfstate
*.tfstate.backup
```

### .gitignore example

```gitignore
# Node
node_modules/
npm-debug.log

# Python
__pycache__/
*.pyc
.env

# Terraform
.terraform/
*.tfstate
*.tfstate.backup

# IDE
.idea/
.vscode/
*.swp
```

---

## 16. Troubleshooting Git

| Symptom | Cause | Fix |
|---------|-------|-----|
| Detached HEAD | Checked out commit, not branch | `git checkout main` or create branch |
| Merge conflict | Conflicting changes | Edit files, `git add`, `git commit` |
| Detached HEAD after checkout | Checked out commit hash | Create branch: `git checkout -b new-branch` |
| Forgot to add file | Committed without file | `git commit --amend` |
| Wrong commit message | Typo in message | `git commit --amend -m "New message"` |
| Accidental commit | Committed wrong changes | `git reset --soft HEAD~1` then recommit |
| Lost commit | Accidental reset | `git reflog` to find hash, `git cherry-pick` or `git reset` |
| Large file in repo | Committed binary file | Use `git filter-repo` or BFG Repo-Cleaner |

### Reflog

```bash
# See all HEAD movements
git reflog

# Restore to previous state
git reset --hard HEAD@{1}
```

### Reflog example

```
a1b2c3d HEAD@{0}: commit: Fix bug
d4e5f6g HEAD@{1}: checkout: moving from main to feature
g7h8i9j HEAD@{2}: commit: Add feature
```

---

## 17. Advanced Git Techniques

### Interactive rebase

```bash
# Rebase last 5 commits interactively
git rebase -i HEAD~5
```

Interactive rebase commands:
- `pick` - Keep commit
- `reword` - Keep commit, edit message
- `edit` - Keep commit, stop for changes
- `squash` - Combine into previous commit
- `fixup` - Like squash, discard message
- `drop` - Remove commit

### Cherry-pick

```bash
# Apply specific commit from another branch
git cherry-pick <commit-hash>
```

### Bisect (find bug introduction)

```bash
# Start bisect
git bisect start
git bisect bad          # Current is bad
git bisect good v1.0    # v1.0 was good
# Git checks out middle commit, test it
git bisect good         # or git bisect bad
# Repeat until found
git bisect reset        # Clean up
```

### Blame

```bash
# Who changed each line
git blame file.txt

# Blame with origin
git blame -w file.txt   # Ignore whitespace
```

### Grep in history

```bash
# Search all commits
git log -S "search-term"
git log -G "regex-pattern"
```

### Stash with untracked files

```bash
git stash -u          # Include untracked files
git stash -a          # Include untracked and ignored
```

### Sparse checkout

```bash
# Only checkout specific directories
git sparse-checkout init
git sparse-checkout set docs/ src/
```

---

## 18. Git Workflow Models

### GitFlow

```
main          - Production code
develop       - Integration branch
feature/*     - Feature development
release/*     - Release preparation
hotfix/*      - Production hotfixes
```

### GitHub Flow

```
main          - Always deployable
feature/*     - Feature branches (PRs)
```

### GitLab Flow

```
main          - Production
pre-production - Staging
feature/*     - Feature branches
```

### Trunk-based development

```
main          - Always deployable, short-lived feature branches (1-2 days)
feature/*     - Short-lived branches
```

### Workflow comparison

| Model | Best for | Complexity |
|-------|----------|------------|
| **GitFlow** | Versioned software, multiple releases | High |
| **GitHub Flow** | Web apps, continuous deployment | Low |
| **GitLab Flow** | Environments (prod, staging, dev) | Medium |
| **Trunk-based** | High velocity, CI/CD | Low |

---

## 19. Practical Examples

### 19.1 Initialize and push to GitHub

```bash
# Initialize local repo
git init
git add .
git commit -m "Initial commit"

# Create repository on GitHub (web UI), then:
git remote add origin https://github.com/username/repo.git
git branch -M main
git push -u origin main
```

### 19.2 Contribute to open source (fork + PR)

```bash
# Fork on GitHub, then clone your fork
git clone https://github.com/YOUR_USERNAME/repo.git
cd repo

# Add upstream remote
git remote add upstream https://github.com/ORIGINAL_OWNER/repo.git

# Create feature branch
git checkout -b feature/awesome-feature

# Make changes, commit
git add .
git commit -m "feat: add awesome feature"

# Push to your fork
git push origin feature/awesome-feature

# Open pull request on GitHub
```

### 19.3 Sync fork with upstream

```bash
git fetch upstream
git checkout main
git merge upstream/main
git push origin main
```

### 19.4 Fix a commit mistake

```bash
# Amend last commit message
git commit --amend -m "Correct message"

# Amend last commit to include forgotten file
git add forgotten-file.txt
git commit --amend --no-edit

# Undo last commit (keep changes)
git reset --soft HEAD~1
```

### 19.5 Resolve merge conflict

```bash
# Start merge
git merge feature-branch
# CONFLICT (content): file.txt

# Edit file.txt, resolve conflict
# Look for <<<<<<<, =======, >>>>>>> markers

# Mark resolved
git add file.txt

# Complete merge
git commit
```

### 19.6 Squash commits before merge

```bash
# Interactive rebase last 3 commits
git rebase -i HEAD~3

# In editor:
pick a1b2c3d First commit
squash d4e5f6g Second commit
squash g7h8i9j Third commit

# Edit combined commit message
```

### 19.7 Find commit that introduced bug

```bash
# Start bisect
git bisect start
git bisect bad          # Current state is bad
git bisect good v1.0    # Tag v1.0 was good

# Git checks out commit. Test it:
# ./run-tests.sh

# Mark result
git bisect good   # or git bisect bad

# Repeat until Git finds the commit
# Then:
git bisect reset
```

### 19.8 Remove sensitive file from history

```bash
# Using git filter-repo (recommended)
git filter-repo --path secrets.txt --invert-paths

# Force push (rewrites history)
git push origin --force --all
git push origin --force --tags
```

> **Warning:** Rewriting history affects all collaborators. Coordinate with team first.

---

## 20. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is Git?**
**A:** Git is a distributed version control system that tracks changes in source code and enables collaboration among developers.

---

**Q2. What is a commit?**
**A:** A commit is a snapshot of changes in the repository, identified by a unique SHA-1 hash, with author, timestamp, and message.

---

**Q3. What is a branch?**
**A:** A branch is a lightweight pointer to a specific commit, allowing parallel development.

---

**Q4. What is a merge?**
**A:** A merge combines changes from one branch into another, creating a new commit if needed.

---

**Q5. What is a rebase?**
**A:** Rebase replays commits on top of another base commit, creating a linear history.

---

**Q6. What is a remote?**
**A:** A remote is a shared repository (e.g., on GitHub) that team members push to and pull from.

---

**Q7. What is `git clone`?**
**A:** `git clone` copies an existing repository from a remote to your local machine, including full history.

---

**Q8. What is `git pull`?**
**A:** `git pull` fetches changes from a remote and merges them into your current branch.

---

**Q9. What is `git push`?**
**A:** `git push` uploads your local commits to a remote repository.

---

**Q10. What is `git status`?**
**A:** `git status` shows the state of your working directory and staging area (which files are modified, staged, or untracked).

---

**Q11. What is `git add`?**
**A:** `git add` stages changes (moves them from working directory to staging area) before committing.

---

**Q12. What is `git log`?**
**A:** `git log` shows the commit history.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between `git reset` and `git revert`?**
**A:** `git reset` rewrites history (moves HEAD), while `git revert` creates a new commit that undoes changes. Revert is safe for shared history; reset is not.

---

**Q14. What is `git stash`?**
**A:** `git stash` temporarily saves uncommitted changes so you can switch branches, then reapply them later.

---

**Q15. What is `git cherry-pick`?**
**A:** `git cherry-pick` applies the changes from a specific commit onto your current branch.

---

**Q16. What is `git bisect`?**
**A:** `git bisect` uses binary search to find the commit that introduced a bug.

---

**Q17. What is `git blame`?**
**A:** `git blame` shows which commit and author last modified each line of a file.

---

**Q18. What is a lightweight tag vs annotated tag?**
**A:** A lightweight tag is just a pointer to a commit. An annotated tag is a full object with message, author, date, and can be GPG-signed.

---

**Q19. What is `.gitignore`?**
**A:** `.gitignore` lists files and directories that Git should ignore (not track).

---

**Q20. What is a submodule?**
**A:** A submodule is a repository embedded inside another repository as a subdirectory.

---

**Q21. What is `git rebase`?**
**A:** `git rebase` reapplies commits on top of another base commit, creating a linear history.

---

**Q22. What is `git cherry-pick`?**
**A:** `git cherry-pick` applies changes from a specific commit onto your current branch.

---

**Q23. What is `git reflog`?**
**A:** `git reflog` records updates to branch tips and other references, useful for recovering lost commits.

---

**Q24. What is `git cherry-pick -n`?**
**A:** `git cherry-pick -n` applies changes without committing, allowing you to review before committing.

---

**Q25. What is `git stash pop`?**
**A:** `git stash pop` applies the most recent stash and removes it from the stash list.

---

**Q26. What is `git cherry-pick --no-commit`?**
**A:** Same as `git cherry-pick -n` - applies changes without creating a commit.

---

**Q27. What is `git worktree`?**
**A:** `git worktree` allows checking out multiple branches in separate directories from the same repository.

---

**Q28. What is `git archive`?**
**A:** `git archive` creates a tar or zip archive of a specific tree or commit.

---

**Q29. What is `git blame -L`?**
**A:** `git blame -L start,end` shows blame information for specific line range.

---

**Q30. What is `git grep`?**
**A:** `git grep` searches for patterns in tracked files.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How does Git store objects internally?**
**A:** Git stores objects (blobs, trees, commits, tags) in `.git/objects/`, content-addressed by SHA-1 hash. The first two characters of the hash form a directory name.

---

**Q32. What is the Git index (staging area)?**
**A:** The index is a binary file (`.git/index`) that stores the proposed next commit, representing the staging area.

---

**Q33. What is `git filter-repo`?**
**A:** `git filter-repo` is a tool for rewriting Git history (removing files, replacing text, renaming branches), replacing `git filter-branch`.

---

**Q34. What is `git replace`?**
**A:** `git replace` allows replacing one object with another without changing history, useful for fixing broken commits.

---

**Q35. What is `git notes`?**
**A:** `git notes` allows adding annotations to commits without changing the commit itself.

---

**Q36. What is `git worktree`?**
**A:** `git worktree` allows checking out multiple branches in separate working directories from the same repository.

---

**Q37. What is `git subtree`?**
**A:** `git subtree` allows embedding one repository into another as a subdirectory, similar to submodules but with different merge behavior.

---

**Q38. What is `git notes` vs `git blame`?**
**A:** `git notes` adds annotations to commits without changing them; `git blame` shows which commit last modified each line.

---

**Q39. What is `git filter-branch`?**
**A:** `git filter-branch` is an older command for rewriting Git history, now superseded by `git filter-repo`.

---

**Q40. How do you recover a lost commit?**
**A:** Use `git reflog` to find the commit hash, then `git cherry-pick <hash>` or `git reset --hard <hash>` to restore it.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. You accidentally committed sensitive data (API key) to a public repository. How do you handle it?**
**A:**
1. Immediately revoke/rotate the exposed API key.
2. Remove the secret from Git history using `git filter-repo` or BFG Repo-Cleaner.
3. Force push the rewritten history to all branches and tags.
4. Notify team members to re-clone (not pull, as rewritten history will conflict).
5. Check if the key was already used maliciously by reviewing cloud audit logs.
6. Add pre-commit hooks (git-secrets, Gitleaks) to prevent recurrence.

---

**Q42. You're in the middle of a feature and need to switch branches urgently. How do you handle uncommitted changes?**
**A:**
1. Use `git stash` to save uncommitted changes.
2. Switch to the other branch with `git checkout`.
3. Do the urgent work, commit, and push.
4. Switch back to your feature branch with `git checkout`.
5. Restore your changes with `git stash pop`.
6. Resolve any conflicts if they arise.

---

**Q43. You merged a feature branch and realized it introduced a bug. How do you undo it?**
**A:**
1. Identify the merge commit hash with `git log`.
2. Revert the merge commit: `git revert -m 1 <merge-commit-hash>` (the `-m 1` specifies the mainline parent).
3. Alternatively, if the merge hasn't been pushed, use `git reset --hard` to before the merge.
4. Push the revert commit.
5. Fix the bug in a new branch and merge again after testing.

---

**Q44. You need to contribute to a project but don't have write access. How do you proceed?**
**A:**
1. Fork the repository on GitHub/GitLab.
2. Clone your fork locally.
3. Add the original repo as `upstream` remote.
4. Create a feature branch from `main`.
5. Make changes, commit, and push to your fork.
6. Open a pull request from your fork's branch to the original repo's `main`.
7. Address review comments and update your branch with new commits.

---

**Q45. You cloned a repository but need to work on two features simultaneously. How do you manage this?**
**A:**
1. Option A: Create two branches in the same working directory and switch between them with `git checkout`. Stash changes when switching if needed.
2. Option B: Use `git worktree add ../feature-b2 feature-branch-2` to create a separate working directory for the second feature.
3. Work on both in parallel, push each branch separately.
4. Open separate pull requests for each feature.

---

## 21. Glossary

| Term | Meaning |
|------|---------|
| **Git** | Distributed version control system |
| **Commit** | Snapshot of changes with unique hash |
| **Branch** | Lightweight pointer to a commit |
| **Merge** | Combining changes from branches |
| **Rebase** | Replaying commits on another base |
| **Remote** | Shared repository copy |
| **Clone** | Copying a repository locally |
| **Push** | Uploading local commits to remote |
| **Pull** | Fetching and merging remote changes |
| **Fetch** | Downloading remote changes without merging |
| **Stage/Index** | Staging area for next commit |
| **Stash** | Temporary storage for uncommitted changes |
| **Tag** | Pointer to a specific commit (release marker) |
| **Submodule** | Repository embedded in another repository |
| **Hook** | Script triggered by Git events |
| **Merge conflict** | Conflicting changes requiring manual resolution |
| **Detached HEAD** | Checking out a commit, not a branch |
| **Reflog** | Log of HEAD and reference changes |
| **Cherry-pick** | Applying a specific commit to another branch |
| **Bisect** | Binary search to find bug-introducing commit |
| **Workflow** | Team's agreed Git process (GitFlow, GitHub Flow, etc.) |

---

## 22. Further Reading

- *Pro Git* — Scott Chacon & Ben Straub (free at git-scm.com/book)
- *Version Control with Git* — Jon Loeliger & Matthew McCullough
- [Git Documentation](https://git-scm.com/docs/)
- [GitHub Guides](https://guides.github.com/)
- [GitLab Documentation](https://docs.gitlab.com/)
- [Atlassian Git Tutorials](https://www.atlassian.com/git/tutorials)
- [git-filter-repo](https://github.com/newren/git-filter-repo)
- [BFG Repo-Cleaner](https://rtyley.github.io/bfg-repo-cleaner/)
- [pre-commit](https://pre-commit.com/)
- [Conventional Commits](https://www.conventionalcommits.org/)

---

### ✅ Summary

> **Git** is the standard version control system for modern software development and infrastructure-as-code. It stores content-addressed objects (blobs, trees, commits, tags) and uses a three-tree model (working directory, index, HEAD). Master the essentials: commit, branch, merge, rebase, remote operations, and undoing changes. Use feature branches and pull requests for collaboration, tags for releases, and `.gitignore` to exclude secrets. Never commit secrets; use secret scanning tools. Follow commit message conventions and workflow models (GitFlow, GitHub Flow, trunk-based) that suit your team. Test changes with `git bisect`, recover mistakes with `git reflog`, and keep history clean with interactive rebase. Integrate Git with CI/CD so every push is tested and deployed safely.

*End of document.*
