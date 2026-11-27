# GitHub Workflow and CI/CD Guidelines

**Project:** TalentFit Interview Preparation Platform
**Target Audience:** Project contributors

This document outlines how contributors use Git, GitHub, and GitHub Actions to collaborate safely, prevent merge conflicts, and keep the product working.

---

## 1. Branching Strategy

We use a Gitflow-inspired branching model to keep our code stable.

*   **`main` branch:** This is the **Production/Evaluation** branch. Code here MUST ALWAYS compile, run via a single `docker-compose up`, and be fully functional. Nobody pushes directly to `main`.
*   **`devolop` branch:** This is the **Integration** branch. All completed features are merged here first. This allows us to test how the Frontend, Backend, and shared Infrastructure work together before putting it into `main`.
*   **Feature Branches:** All active development happens here. Branch off of `develop`.
    *   Format: `feature/<feature-name>`
    *   Examples: `feature/talent-profile`, `feature/infra-elk`, `feature/oauth-integration`
*   **Bugfix Branches:** For fixing issues found in `develop` or `main`.
    *   Format: `bugfix/<bug-name>`
    *   Example: `bugfix/chat-unread-state`

**How to start a new feature:**
```bash
git checkout develop
git pull origin develop
git checkout -b feature/my-new-feature
```

---

## 2. Conventional Commits

We use structured commit messages. This makes our repository history clean and easy for 42 evaluators to read.

**Format:** `<type>(<scope>): <description>`

**Allowed Types:**
*   `feat`: A new feature (e.g., `feat(ai): add streaming LLM interface`)
*   `fix`: A bug fix (e.g., `fix(auth): resolve 42 OAuth redirect loop`)
*   `chore`: Maintenance, config, or Docker updates (e.g., `chore(docker): update Nginx entrypoint`)
*   `docs`: Documentation changes (e.g., `docs(readme): update API endpoints`)
*   `refactor`: Code changes that neither fix a bug nor add a feature.

*Keep the description under 72 characters and use the imperative mood ("add", not "added").*

---

## 3. Pull Request (PR) Workflow

Direct pushes to `develop` and `main` are blocked by branch protection rules. All code must go through a Pull Request.

1.  **Draft Early:** Open a Draft PR as soon as you push your first commit. This lets the team know what you are working on.
2.  **Keep it Small:** Do not combine multiple unrelated features in one PR. 
3.  **Cross-Role Reviews:** Require at least **one approving review** from a teammate before merging. 
4.  **Resolve Conflicts Locally:** If your branch is out of date with `develop`, you must pull `develop` into your feature branch and resolve conflicts locally before merging.

---

## 4. GitHub Actions (CI/CD)

GitHub Actions configuration is maintained with the repository. CI/CD does not replace the `develop` branch; it *protects* it.

The GitHub Actions workflow runs on pushes and Pull Requests targeting `develop` and `main`. It currently performs:
*   **Code checks:** Typechecks and builds the backend and frontend.
*   **Tests:** Runs the AI-service tests and backend auth tests against a temporary PostgreSQL database after applying Prisma migrations.
*   **Docker smoke tests:** Builds production images, validates the development, production, and monitoring Compose configurations, then checks the production services and Nginx routes.

Dedicated linting and formatting checks are not configured yet.

**Rule:** You cannot click the "Merge" button on a PR until the GitHub Actions checks show a green checkmark (✅).

---

## 5. Repository maintenance

Keep the repository history complete and avoid creating parallel repositories for the same product.