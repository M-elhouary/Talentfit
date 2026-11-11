# TalentFit frontend: a source-based learning guide

This guide describes the working tree inspected on **11 November 2026**, including local changes that have not been committed. Its source of truth is the files linked below, not older screenshots or product promises. No application files were changed to produce this guide. Environment values are deliberately excluded.

TalentFit presents a platform for interview preparation, technical practice, evidence-based hiring, and career opportunities. Talents are the people preparing and submitting work; companies are the people publishing opportunities and evaluating work. Administration is represented only by unused demo data in this frontend snapshot. The current application is a **single landing page**, not an implemented learning platform or administration portal.

The page actually implements theme switching and storage, animated sections, keyboard-operable Talents/Companies tabs, static service and team content, and a newsletter form that sends an email address to a Discord webhook through a Vite development proxy. It does not implement accounts, interview sessions, a code editor, lab execution, company verification, candidate scoring, invitations, email delivery, or a subscriber database. Descriptions of those capabilities in the tabs are product copy, not functioning workflows.

> The previous frontend README described three pages and administration routes. Those page files are absent from this working tree. Do not use that description as a routing specification. The root project README and all other existing documentation have been left untouched.

## Table of contents

1. [Project boundaries and technologies](#1-project-boundaries-and-technologies)
2. [Files and their responsibilities](#2-files-and-their-responsibilities)
3. [Startup from npm to the browser](#3-startup-from-npm-to-the-browser)
4. [Every React component](#4-every-react-component)
5. [JavaScript and TypeScript through this project](#5-javascript-and-typescript-through-this-project)
6. [React, state, and data flow](#6-react-state-and-data-flow)
7. [Dark mode from click to CSS](#7-dark-mode-from-click-to-css)
8. [Accessibility and interactions](#8-accessibility-and-interactions)
9. [Forms, requests, and security boundaries](#9-forms-requests-and-security-boundaries)
10. [Responsive design](#10-responsive-design)
11. [Navigation and page organization](#11-navigation-and-page-organization)
12. [Assets and image handling](#12-assets-and-image-handling)
13. [Development, validation, and deployment](#13-development-validation-and-deployment)
14. [Beginner learning path](#14-beginner-learning-path)
15. [Tailwind CSS v4 master reference](#15-tailwind-css-v4-master-reference)

## 1. Project boundaries and technologies

### 1.1 Implemented versus advertised

| Area | What the source actually does | Boundary |
|---|---|---|
| Landing page | Renders navigation, Hero, company-logo artwork, services, team, audience tabs, Footer | All visitors see this composition; no role-specific session |
| Talents | Displays seven product statements and an anchor | No practice engine, editor, submissions API, or dashboard |
| Companies | Displays seven product statements and an anchor | No lab creation, verification, review, or invitations |
| Administration | Exports demo records and navigation strings in `adminMock.ts` | Nothing imports or displays them |
| Theme | Changes React state, root HTML class, and localStorage | System preference fallback is ineffective; see chapter 7 |
| Newsletter | POSTs JSON to a local proxy forwarding to Discord | Not an email newsletter service; production proxy is missing |
| Authentication | A `#login` link exists | No matching target or authentication component |
| Notifications | Mounts `react-hot-toast`'s Toaster | Current components do not call `toast()` |
| Contact | Person/email assets remain | No `ContactUs.tsx` or contact form exists in this snapshot |

### 1.2 Technology responsibilities

These are explanations of each tool's role, not claims about the original author's undocumented motivation.

| Technology | What it is and solves | Actual example and cooperation |
|---|---|---|
| React | A UI library that computes element trees from props and state, then updates host DOM nodes | `App` owns `flipped`; `Features` uses it to choose panel opacity and accessibility attributes |
| React DOM | React's browser renderer; creates and updates DOM nodes | `createRoot(root).render(...)` in `main.tsx` connects React to HTML |
| TypeScript | A static checker and typed language extension; catches incompatible values before running | `theme: "light" | "dark"` excludes arbitrary theme names; Vite removes type syntax for browser JavaScript |
| Vite | Development server and production build tool | `index.html` imports `/src/main.tsx`; Vite transforms TSX, serves modules, supports HMR, and builds assets |
| Tailwind CSS v4 | Generates CSS utilities from detected class candidates and theme tokens | `@import "tailwindcss"`, `@theme`, and `dark:bg-gray-900` connect CSS configuration to JSX |
| `@tailwindcss/vite` | Integrates Tailwind compilation with Vite | `tailwindcss()` appears in `plugins` in `vite.config.ts` |
| Motion | Animation library with React components and variants | `motion.section` in Features coordinates tab controls and content through named `hidden`/`visible` states |
| Lucide React | SVG icon components | `BookOpen`, `CodeXml`, `Handshake` are stored in service data and rendered as `<Icon />` |
| react-hot-toast | Toast UI library | `App` mounts `<Toaster />`; it currently receives no application toast calls |
| Radix Dialog / Slot | Installed accessible primitives and component composition utilities | Listed dependencies, but no imports in the inspected source; no dialog behavior can be inferred |
| class-variance-authority / clsx / tailwind-merge | Installed tools for constructing or resolving class strings | Not used in the current components; dynamic classes use template literals instead |
| tw-animate-css | Installed CSS animation utilities | Not imported by `index.css`; do not attribute Motion animations to it |
| React/Node types | Compile-time descriptions of library and runtime APIs | `FormEvent<HTMLFormElement>` describes the newsletter event; types are erased at runtime |
| `@vitejs/plugin-react` | React transformation/development integration | `react()` in Vite's plugins enables the project's React development pipeline |

`package.json` version strings are compatibility ranges, not proof of installed versions. The repository-wide lockfile fixes dependency resolutions. A dependency is another package this application relies on; importing a package uses its exported values, while listing it alone does not activate its features.

## 2. Files and their responsibilities

### 2.1 Actual source tree

Generated dependencies (`node_modules/`) and generated `dist/` are shown as directories only. The frontend uses the **root** lockfile; it has no local lockfile. `.env.local` exists but its contents are private; there is no frontend environment-example file. There is no `public/`, separate `styles/`, or active `pages/` directory in this snapshot.

```text
apps/frontend/
├── .env.local
├── README.md
├── dist/
│   └──  [generated; not source]
├── index.html
├── node_modules/
│   └──  [installed; not source]
├── package.json
├── src/
│   ├── App.tsx
│   ├── assets/
│   │   ├── Adam.png
│   │   ├── BgImage.png
│   │   ├── BgImage2.png
│   │   ├── Dryouch.png
│   │   ├── Jamal.png
│   │   ├── Logo.png
│   │   ├── Mohamed.png
│   │   ├── Picture.png
│   │   ├── Salah.png
│   │   ├── arrow_icon.svg
│   │   ├── email_icon.svg
│   │   ├── facebook_icon.svg
│   │   ├── instagram_icon.svg
│   │   ├── linkedin_icon.svg
│   │   ├── logo_dark.png
│   │   ├── logo_light.png
│   │   ├── moon_icon.svg
│   │   ├── person_icon.svg
│   │   ├── sun_icon.svg
│   │   ├── talentfit.png
│   │   └── twitter_icon.svg
│   ├── components/
│   │   ├── Features.tsx
│   │   ├── Footer.tsx
│   │   ├── Hero.tsx
│   │   ├── Navbar.tsx
│   │   ├── ServiceCard.tsx
│   │   ├── Services.tsx
│   │   ├── TandC.tsx
│   │   ├── Teams.tsx
│   │   ├── ThemeToggelBtn.tsx
│   │   ├── Title.tsx
│   │   └── TrustedBy.tsx
│   ├── data/
│   │   └── adminMock.ts
│   ├── index.css
│   └── main.tsx
├── tsconfig.json
└── vite.config.ts
```

Shared workspace files: [../../package.json](../../package.json), [../../package-lock.json](../../package-lock.json).

### 2.2 Executed and configuration files

| File | What / why / responsibility | Read by; imports; exports | If removed; beginner lesson |
|---|---|---|---|
| [package.json](package.json) | Workspace identity, dependencies, four scripts | npm reads it; no JS imports/exports | npm scripts and dependency installation lose their manifest; learn package metadata |
| [../../package.json](../../package.json) | Declares `apps/*` and `packages/*` workspaces and root convenience scripts | npm reads it; no JS exports | Root workspace commands stop matching this setup; learn monorepos |
| [../../package-lock.json](../../package-lock.json) | Records dependency resolutions across workspaces | npm install/ci reads it | Reproducible `npm ci` becomes unavailable; learn declared versus resolved versions |
| [index.html](index.html) | Browser entry document, metadata, favicon, root mount, module script | Vite serves/transforms it; loads `src/main.tsx`; no exports | No entry document or React mount; learn document structure and module loading |
| [src/main.tsx](src/main.tsx) | Validates the mount and starts React | Imports StrictMode, createRoot, App, index.css; no exports | App never mounts; learn DOM lookup, guards, render roots |
| [src/App.tsx](src/App.tsx) | Owns shared theme and audience state; composes the page | Imported by main; imports React state, all sections, Toaster; default App export | Entry import fails; learn shared ownership and props |
| [src/index.css](src/index.css) | Font import, Tailwind import, universal font, dark variant, primary token | Side-effect imported by main; no JS exports | Layout utilities, font and theme rules disappear; learn CSS cascade and design tokens |
| [vite.config.ts](vite.config.ts) | React/Tailwind plugins and development Discord proxy | Vite executes it; imports defineConfig/loadEnv/react/tailwindcss; default config factory | Plugins and local request forwarding disappear; learn tool configuration versus browser code |
| [tsconfig.json](tsconfig.json) | ES2022, DOM libraries, strict checking, Bundler resolution, react-jsx and noEmit | TypeScript reads it; includes src; no module exports | Checks no longer use the documented settings; learn compiler configuration |
| `.env.local` | Private local environment overrides | Vite's `loadEnv` reads it; never imported into a component | If no alternative supplies `DISCORD_WEBHOOK_URL`, config throws; learn secret boundaries |
| [src/data/adminMock.ts](src/data/adminMock.ts) | Unused demonstration metrics, records, section type, and route labels | No current imports; named exports only | No current visible change; future imports would break; learn fixtures and derived types |
| [README.md](README.md) | This guide | Human readers; source links only | No runtime change; learn documentation versus application code |

`target: ES2022` selects modern JavaScript output assumptions; `lib` adds DOM and iterable DOM type declarations. `strict` enables a family of checks. `allowJs: false` excludes JavaScript source from the TS project; `skipLibCheck` avoids checking dependency declaration internals. `moduleResolution: Bundler` models bundler-style resolution, including asset types supplied through `vite/client`. `isolatedModules` requires code compatible with per-file transformation. `resolveJsonModule` permits typed JSON imports but no current component needs one. `esModuleInterop` and `allowSyntheticDefaultImports` support common package interoperation patterns. `forceConsistentCasingInFileNames` catches mismatched casing. `jsx: react-jsx` uses the automatic JSX runtime, so plain `import React` is unnecessary in some files. `noEmit` makes tsc validate without producing browser assets; Vite builds those. The config includes `src`, so `tsc --noEmit` does not independently typecheck `vite.config.ts`.

### 2.3 Component-file inventory

Every component file is walked through in chapter 4. Each exports its default component; removing any imported file prevents the corresponding import from resolving. `main.tsx` is the bootstrap module, not an additional custom React component.

- [src/App.tsx](src/App.tsx): imported by **main.tsx**. Imports: `react`, `./components/Navbar`, `./components/Hero`, `./components/TrustedBy`, `./components/Services`, `./components/Features`, `./components/Teams`, `react-hot-toast`, `./components/Footer`. Exports `App` as default. Removing it breaks that parent's import and page build. Its responsibility, props, and interactions appear in its component walkthrough.

- [src/components/Navbar.tsx](src/components/Navbar.tsx): imported by **App**. Imports: `../assets/logo_light.png`, `../assets/logo_dark.png`, `../assets/arrow_icon.svg`, `./ThemeToggelBtn`, `motion/react`. Exports `Navbar` as default. Removing it breaks that parent's import and page build. Its responsibility, props, and interactions appear in its component walkthrough.

- [src/components/Hero.tsx](src/components/Hero.tsx): imported by **App**. Imports: `react`, `../assets/Picture.png`, `../assets/BgImage.png`, `motion/react`. Exports `Hero` as default. Removing it breaks that parent's import and page build. Its responsibility, props, and interactions appear in its component walkthrough.

- [src/components/TrustedBy.tsx](src/components/TrustedBy.tsx): imported by **App**. Imports: `react`, `../assets/Logo.png`, `motion/react`. Exports `TrustedBy` as default. Removing it breaks that parent's import and page build. Its responsibility, props, and interactions appear in its component walkthrough.

- [src/components/Services.tsx](src/components/Services.tsx): imported by **App**. Imports: `lucide-react`, `../assets/BgImage.png`, `../components/Title`, `../components/ServiceCard`, `motion/react`. Exports `Services` as default. Removing it breaks that parent's import and page build. Its responsibility, props, and interactions appear in its component walkthrough.

- [src/components/ServiceCard.tsx](src/components/ServiceCard.tsx): imported by **Services**. Imports: `lucide-react`, `react`, `motion/react`. Exports `ServiceCard` as default. Removing it breaks that parent's import and page build. Its responsibility, props, and interactions appear in its component walkthrough.

- [src/components/Teams.tsx](src/components/Teams.tsx): imported by **App**. Imports: `./Title`, `../assets/Adam.png`, `../assets/Salah.png`, `../assets/Jamal.png`, `../assets/Mohamed.png`, `../assets/Dryouch.png`. Exports `Teams` as default. Removing it breaks that parent's import and page build. Its responsibility, props, and interactions appear in its component walkthrough.

- [src/components/Title.tsx](src/components/Title.tsx): imported by **Services and Teams**. Imports: `motion/react`. Exports `Title` as default. Removing it breaks that parent's import and page build. Its responsibility, props, and interactions appear in its component walkthrough.

- [src/components/Features.tsx](src/components/Features.tsx): imported by **App (under the local alias FT)**. Imports: `./TandC`, `motion/react`. Exports `Features` as default. Removing it breaks that parent's import and page build. Its responsibility, props, and interactions appear in its component walkthrough.

- [src/components/TandC.tsx](src/components/TandC.tsx): imported by **Features (twice)**. Imports: . Exports `TandC` as default. Removing it breaks that parent's import and page build. Its responsibility, props, and interactions appear in its component walkthrough.

- [src/components/ThemeToggelBtn.tsx](src/components/ThemeToggelBtn.tsx): imported by **Navbar**. Imports: `react`, `../assets/sun_icon.svg`, `../assets/moon_icon.svg`. Exports `ThemeToggelBtn` as default. Removing it breaks that parent's import and page build. Its responsibility, props, and interactions appear in its component walkthrough.

- [src/components/Footer.tsx](src/components/Footer.tsx): imported by **App**. Imports: `react`, `react`, `../assets/logo_light.png`, `../assets/logo_dark.png`, `../assets/facebook_icon.svg`, `../assets/twitter_icon.svg`, `../assets/linkedin_icon.svg`, `../assets/instagram_icon.svg`, `motion/react`. Exports `Footer` as default. Removing it breaks that parent's import and page build. Its responsibility, props, and interactions appear in its component walkthrough.

### 2.4 Assets: every file

Assets have no JavaScript exports in their file contents. Vite treats a default image import as a URL export for the importing module. Removing an imported image breaks resolution; removing an unreferenced image has no current rendering effect. SVG files are XML describing shapes, not React components here.

- [src/assets/Adam.png](src/assets/Adam.png) — Teams portrait for Adam Zahraoui. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/BgImage.png](src/assets/BgImage.png) — Hero and Services decorative image (Services calls its import BgImage2). Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/BgImage2.png](src/assets/BgImage2.png) — Not imported by current source; filename differs from the Services import alias. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/Dryouch.png](src/assets/Dryouch.png) — Teams portrait for Mohamed Dryouch. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/Jamal.png](src/assets/Jamal.png) — Teams portrait for Jamal Ait Chdid. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/Logo.png](src/assets/Logo.png) — TrustedBy composite company-logo artwork. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/Mohamed.png](src/assets/Mohamed.png) — Teams portrait for Mohamed El-Houary. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/Picture.png](src/assets/Picture.png) — Hero main illustration with a bottom mask. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/Salah.png](src/assets/Salah.png) — Teams portrait for Salah Eddine Hrimeche. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/arrow_icon.svg](src/assets/arrow_icon.svg) — Navbar Connect arrow. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/email_icon.svg](src/assets/email_icon.svg) — Unused contact-style email artwork. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/facebook_icon.svg](src/assets/facebook_icon.svg) — Footer static Facebook artwork. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/instagram_icon.svg](src/assets/instagram_icon.svg) — Footer static Instagram artwork. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/linkedin_icon.svg](src/assets/linkedin_icon.svg) — Footer static LinkedIn artwork. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/logo_dark.png](src/assets/logo_dark.png) — Navbar and Footer logo in dark mode. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/logo_light.png](src/assets/logo_light.png) — Navbar and Footer logo in light mode. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/moon_icon.svg](src/assets/moon_icon.svg) — ThemeToggelBtn, action to select dark mode. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/person_icon.svg](src/assets/person_icon.svg) — Unused contact-style person artwork. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/sun_icon.svg](src/assets/sun_icon.svg) — ThemeToggelBtn, action to select light mode. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/talentfit.png](src/assets/talentfit.png) — index.html favicon. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

- [src/assets/twitter_icon.svg](src/assets/twitter_icon.svg) — Footer static X artwork. Learn imported asset URLs, case-sensitive paths, and image semantics. PNG stores pixels; SVG describes scalable paths/shapes. No other source imports are inside this asset.

## 3. Startup from npm to the browser

From `apps/frontend`, `npm run dev` asks npm to execute the `dev` script in that directory's manifest. From the repository root, use `npm run dev:frontend`, which delegates to that workspace. The root does **not** have a `dev` script.

1. npm puts dependency executables on the command PATH and runs `vite --host 0.0.0.0 --port 5173 --strictPort`.
2. Vite evaluates its config. `loadEnv(mode, process.cwd(), "")` reads environment variables for the active mode, without limiting this config's reads to `VITE_` names. The command runs in the frontend workspace. Missing `DISCORD_WEBHOOK_URL` throws before the server starts. `new URL(...)` also throws for a malformed value.
3. The config registers React and Tailwind plugins and constructs a development proxy. `wait=true` is added to the webhook query string. This is server-side tool configuration, not component code shipped to a browser.
4. The development server listens on all interfaces at port 5173; `strictPort` fails instead of silently selecting a different port. A browser requesting that server receives `index.html`.
5. The doctype selects standards mode; `lang="en"` gives the document language. UTF-8 enables Unicode text. The viewport meta tag tells mobile browsers to use the device layout width. Description and title identify the page; the favicon points at a source asset transformed by Vite. `scroll-smooth` applies smooth anchor scrolling to HTML.
6. `<div id="root"></div>` is an empty host container. It is not a React component. The module script loads `/src/main.tsx`; Vite transforms its imports and TSX into executable browser modules.
7. `getElementById("root")` searches the real DOM. If null, the explicit error prevents calling createRoot with an invalid container.
8. `createRoot(root)` creates a React rendering root. `.render(<StrictMode><App /></StrictMode>)` supplies a React element tree to render into it.
9. StrictMode enables development checks, including extra render/effect checks to expose impure logic and missing cleanup. It is not a production instruction to display two copies of the page.
10. App calls hooks, returns elements for its children, and React recursively renders them. The CSS side-effect import makes Tailwind and the shared font/theme rules available.
11. Events call setters. React schedules another render, reconciles the next tree with the previous one, and commits needed DOM changes. Motion also manages animation-related DOM styles.

```mermaid
flowchart TD
  N[Workspace npm run dev] --> V[Vite reads config and environment]
  V --> G{Webhook configuration valid?}
  G -->|No| E[Startup error]
  G -->|Yes| H[Serve index.html and transformed modules]
  H --> M[main.tsx imports App and CSS]
  M --> R[Find root and createRoot]
  R --> S[StrictMode renders App]
  S --> C[Render sections and commit DOM]
  C --> U[User event]
  U --> T[State setter]
  T --> C
```

### Terms in context

| Term | Accurate meaning here |
|---|---|
| Browser | Client program that fetches resources, runs JavaScript, builds DOM/CSSOM, and paints the page |
| Server | A process responding to network requests; Vite in development, Nginx for built files |
| Development server | Tooling server that transforms source on request and supports development updates |
| DOM | Browser objects representing document elements; `document.documentElement` is the HTML element |
| React element | A description such as `<Title title="..." desc="..." />`; not itself a DOM node |
| Component | A function React invokes to compute part of an element tree |
| Virtual DOM | Informal name for React's in-memory UI descriptions and reconciliation model; not a complete cloned browser document or a guarantee of faster code |
| Rendering | Computing the next UI; committing is the later phase that applies changes to the DOM |
| Re-rendering | Computing again after state, props, or parent rendering; it need not replace every DOM node |
| JSX / TSX | XML-like JavaScript expression syntax / a TypeScript file allowing that syntax; both require transformation |
| Module | A file with scoped code and imports/exports; dependencies are evaluated before dependent module execution |
| Build / production bundle | Transformation and bundling into deployable HTML, JavaScript and CSS, with asset URLs resolved |
| HMR | Hot Module Replacement updates changed modules without always reloading the whole document; state preservation depends on the update |

## 4. Every React component

The following sections include the complete inspected source followed by a first-to-last walkthrough. Source excerpts intentionally contain no environment values. Source listings are snapshots: open the linked file when the implementation changes. For exact explanations of every class expression, see the final chapter's component breakdown. HTML/JSX punctuation (`{}`, parentheses, closing tags and semicolons) delimits the constructs explained with it; it does not represent extra behavior.

**Component quick links:** [App](#41-app) · [Navbar](#42-navbar) · [Hero](#43-hero) · [TrustedBy](#44-trustedby) · [Services](#45-services) · [ServiceCard](#46-servicecard) · [Title](#47-title) · [Teams](#48-teams) · [Features](#49-features) · [TandC](#410-tandc) · [ThemeToggelBtn](#411-themetoggelbtn) · [Footer](#412-footer)

### 4.1 App

Source: [src/App.tsx](src/App.tsx). Parent: **main.tsx**. See the class-expression breakdown under this filename in chapter 15.

```tsx
import { useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import TrustedBy from "./components/TrustedBy";
import Services from "./components/Services";
import FT from "./components/Features";
import Teams from "./components/Teams";
import {Toaster} from 'react-hot-toast';
import Footer from "./components/Footer"


const App = () => {
  const [flipped, setFlipped] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(
    localStorage.getItem("theme") === "dark" ? "dark" : "light"
    );
  return (
    <div className="dark:bg-[#090F1C] relative overflow-x-clip">
      <Toaster />
      <Navbar theme={theme} setTheme={setTheme} setFlipped={setFlipped}/>
      <Hero />
      <TrustedBy />
      <Services />
      <Teams />
      <FT flipped={flipped} setFlipped={setFlipped} />
      <Footer theme={theme} setFlipped={setFlipped}/>
    </div>
  );
};

export default App;
```

#### Imports

**WHAT:** `useState` is the React hook; Navbar, Hero, TrustedBy, Services, Teams, Footer are default component imports; `FT` is a local name for Features, not another component. Toaster is a named library export.

**WHY:** The page needs both state and composition; importing FT lets JSX use `<FT />`.

**HOW:** Module imports resolve before App is invoked.

**EXAMPLE:** `<FT flipped={false} ... />` renders Features with the Talents selection.

**IF REMOVED:** Removing a used import leaves an unresolved identifier or missing section.

#### State initialization

**WHAT:** `flipped` starts false. `theme` is a union-typed state initialized to dark only when localStorage contains exactly `dark`; all other values produce light.

**WHY:** App is the nearest common owner of state needed by distant children.

**HOW:** useState keeps state across renders of this mounted component. The initializer expression is evaluated on renders, although only the initial value initializes the state.

**EXAMPLE:** Stored `light`, missing storage, or a different string selects light.

**IF REMOVED:** Without shared state, Navbar, Features and Footer cannot coordinate selection or theme.

#### Root and return

**WHAT:** The arrow component returns one wrapper with relative positioning, clipped horizontal overflow, and a dark background.

**WHY:** The wrapper contains all sections and prevents decorative images widening the horizontal scroll area.

**HOW:** React computes its children in the written order; Toaster creates its own notification UI infrastructure.

**EXAMPLE:** Teams is before Features even if an animation starts at a different time.

**IF REMOVED:** Removing the return renders no page; removing clipping can expose off-screen artwork.

#### Props and export

**WHAT:** Navbar receives theme and both setters; FT receives flipped/setFlipped; Footer receives theme/setFlipped. The other sections have no incoming props. `export default App` makes main.tsx able to import it.

**WHY:** Callbacks let children request changes without owning duplicate state.

**HOW:** A callback prop is a function value; a click later invokes it, causing App to render again.

**EXAMPLE:** Navbar Companies sets true; FT then shows the Companies panel.

**IF REMOVED:** Removing a required prop fails typechecking; removing the default export breaks the entry import.

**Data flow and rendering:** State flows downward through props; setters flow as callable props to descendants. Its own state updates recompute the page tree.

### 4.2 Navbar

Source: [src/components/Navbar.tsx](src/components/Navbar.tsx). Parent: **App**. See the class-expression breakdown under this filename in chapter 15.

```tsx
import LightLogo from "../assets/logo_light.png";
import DarkLogo from "../assets/logo_dark.png";
import arrow_icon from "../assets/arrow_icon.svg";
import ThemeToggelBtn from "./ThemeToggelBtn";
import { motion } from "motion/react";

type NavbarProps = {
  setFlipped: (flipped: boolean) => void;
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
};

const Navbar = ({theme, setTheme, setFlipped} : NavbarProps) => {
  return (
    <motion.nav
    initial={{opacity: 0, y: -50}}
    animate={{opacity: 1, y: 0}}
    transition={{duration: 0.4, ease: 'easeOut'}}
      className="sticky top-0 z-20 flex items-center justify-between
                 bg-white/50 px-4 py-4 font-medium backdrop-blur-xl
                 sm:px-12 lg:px-24 xl:px-40
                 dark:bg-gray-900/70"
    >
      <img src={theme == 'dark' ? DarkLogo : LightLogo} alt="" className="w-32 sm:w-40"
      />
      <div className="text-gray-700 dark:text-white sm:text-sm max-sm:w-60
      max-sm:pl-10 max-sm:fixed top-0 bottom-0 right-0 max-sm:min-h-screen
      max-sm:h-full max-sm:flex-col max-sm:bg-primary max-sm:text-white
      max-sm:pt-20 flex sm:items-center gap-5 transition-all">

        <a href="#" className="sm:hover:border-b" >Home</a>
        <a href="#services" className="sm:hover:border-b" >Services</a>
        <a href="#features" onClick={() => setFlipped(false)} className="sm:hover:border-b" >For Talents</a>
        <a href="#features" onClick={() => setFlipped(true)} className="sm:hover:border-b" >For Companies</a>
      </div>
      <div className="flex items-center gap-2 sm:gap-4">
        
        <ThemeToggelBtn theme={theme} setTheme={setTheme}/>

        <a href="#login" className="text-sm max-sm:hidden flex
        items-center gap-2 bg-primary text-white px-6 py-2 rounded-full
        cursor-pointer hover:scale-103 transition-all">
                Connect <img src={arrow_icon} width={14} alt=""/>
        </a>
      </div>
    </motion.nav>
  );
};

export default Navbar;
```

#### Imports and NavbarProps

**WHAT:** Imports two logo URLs, an arrow URL, ThemeToggelBtn and Motion. NavbarProps requires theme, a two-value theme setter, and a boolean audience setter.

**WHY:** Types express exactly what the parent must supply.

**HOW:** Destructuring extracts the props object fields into local names.

**EXAMPLE:** `setFlipped(true)` is accepted; `setFlipped("company")` is not.

**IF REMOVED:** Missing imports or required props prevent normal compilation.

#### motion.nav

**WHAT:** `initial` hides and lifts navigation by 50px; `animate` restores opacity/y; duration is 0.4 seconds with easeOut. It is sticky at top with z-20.

**WHY:** Navigation appears immediately on mount and stays available while scrolling.

**HOW:** Motion animates inline styles; sticky CSS uses the scrolling layout and ancestor constraints.

**EXAMPLE:** On initial render the navbar slides downward into place.

**IF REMOVED:** Without Motion props it displays without the entrance; without sticky it scrolls away.

#### Logo and menu

**WHAT:** The ternary chooses DarkLogo for dark mode, using `==` rather than `===`; both operands here are strings. Empty alt hides the logo from accessible image naming. The responsive menu div is a fixed side panel below sm and a horizontal flex row at larger widths.

**WHY:** One JSX layout adapts to different screen sizes.

**HOW:** CSS variants apply by width; React chooses only the logo URL.

**EXAMPLE:** At 500px the menu uses fixed positioning and full-height classes.

**IF REMOVED:** Removing responsive rules changes layout; no open/close state exists to replace them.

#### Navigation links

**WHAT:** Home uses `#`, Services uses `#services`, both audience links use `#features` while setting false/true. Connect uses `#login` with an arrow width of 14 pixels.

**WHY:** Anchors let the browser scroll; callbacks choose which shared panel should be visible.

**HOW:** An onClick function runs before the ordinary anchor navigation completes; no preventDefault is used.

**EXAMPLE:** Click Companies both updates flipped and navigates to Features.

**IF REMOVED:** Removing the callback leaves the previously selected audience; #login currently has no target.

#### Theme child and export

**WHAT:** ThemeToggelBtn gets theme and setTheme, so it can change App state; the default export is consumed by App.

**WHY:** State stays centralized while the button owns the DOM synchronization effects.

**HOW:** A theme update re-renders App and the receiving children.

**EXAMPLE:** Clicking the moon selects dark and changes Navbar logo.

**IF REMOVED:** Removing the child eliminates the visible theme control.

**Data flow and rendering:** Theme and setters arrive from App; actions invoke those setters, while anchors perform browser hash navigation.

### 4.3 Hero

Source: [src/components/Hero.tsx](src/components/Hero.tsx). Parent: **App**. See the class-expression breakdown under this filename in chapter 15.

```tsx
import React from "react";
import Picture from "../assets/Picture.png"
import BgImage from "../assets/BgImage.png"
import { motion } from "motion/react";



const Hero = () => {
    return (
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.15 }} variants={{ visible: { transition: { delayChildren: 0.15, staggerChildren: 0.15 } } }} id="hero" className="flex flex-col items-center gap-6 py-20 px-4 sm:px-12 
        lg:px-24 xl:px-40 text-center w-full overflow-hidden text-gray-700 
        dark:text-white">

            <motion.h1
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.5 }}
                className="text-4xl sm:text-5xl md:text6x1 xl:text-[84px] font-medium
            xl:leading-[95px] max-w-5xl">Prepare for opportunities <span className="bg-gradient-to-r from-[#5044E5] to-[#818CF8] bg-clip-text text-transparent">
                    Prove
                </span>{" "}
                <span className="bg-gradient-to-r from-[#2563EB] to-[#60A5FA] bg-clip-text text-transparent">
                    your
                </span>{" "}
                <span className="bg-gradient-to-r from-[#5044E5] to-[#D8CEFA] bg-clip-text text-transparent">
                    potential
                </span></motion.h1>

            <motion.p
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.5 }}
                className="text-sm sm:text-lg font-medium text-gray-500 dark:text-white/
                75 max-w-4/5 sm:max-w-lg pb-3">Practice technical interviews, sharpen your
                skills, and connect with companies <br />through real-world coding challenges</motion.p>

            <motion.div 
            variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.6 }}
            className="relative">
                <img src={Picture} alt="" className="w-full max-w-6xl 
                    [mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]"/>

                <img src={BgImage} alt="" className="absolute -top-0 -right-40 -z-1 " />
            </motion.div>

        </motion.div>
    )
};

export default Hero;
```

#### Imports and component

**WHAT:** React is imported but not referenced by name under the automatic JSX runtime. Picture and BgImage are image URLs; motion supplies animated elements. Hero has no props or hooks.

**WHY:** It is static marketing content with an animated entrance.

**HOW:** The function returns a section-like div rather than loading data.

**EXAMPLE:** Re-rendering App recomputes Hero but does not request interview data.

**IF REMOVED:** Removing assets breaks their imports; removing unused React would not change rendering.

#### Parent motion state

**WHAT:** Parent starts hidden and changes to visible when 15% is in view, once. Variants set delayChildren 0.15 and staggerChildren 0.15. `id="hero"` is an anchor target.

**WHY:** One trigger coordinates heading, paragraph and illustration instead of independent clocks.

**HOW:** Named states propagate to descendant Motion elements; stagger offsets starts, not finishes.

**EXAMPLE:** The second animated child begins 0.15s after the first, so animations overlap.

**IF REMOVED:** Removing the parent trigger leaves children without the expected visible state.

#### Heading and spans

**WHAT:** h1 fades/rises from y=20 to zero over 0.5s. The three spans set gradients clipped to transparent text; explicit `{" "}` expressions add spaces between words.

**WHY:** A top-level heading presents the message; gradients highlight the phrase.

**HOW:** JSX string whitespace and explicit expressions become text nodes; CSS paints backgrounds through glyphs.

**EXAMPLE:** Removing the explicit space may visually join highlighted words.

**IF REMOVED:** Removing text-transparent or clipping changes the gradient-text effect.

#### Paragraph

**WHAT:** The paragraph uses the same variant positions and 0.5s duration. `<br />` forces a line break. `dark:text-white/` is split from `75` by whitespace and is invalid.

**WHY:** The paragraph explains the product with responsive type and width limits.

**HOW:** Tailwind does not join tokens across spaces/newlines to create `dark:text-white/75`.

**EXAMPLE:** In dark mode the intended 75% white text rule is absent.

**IF REMOVED:** Removing the break allows natural wrapping; fixing the class would be an optional source change, not part of this documentation.

#### Illustration and export

**WHAT:** The relative motion.div fades/rises over 0.6s; Picture is masked from opaque at 70% height to transparent at the bottom. BgImage is absolutely offset to the right with negative z-index. The outer overflow-hidden contains decoration; Hero is default-exported.

**WHY:** Separates informational illustration from decorative backdrop.

**HOW:** Absolute positioning references the relative wrapper; it does not reserve layout space.

**EXAMPLE:** Negative right offset moves the artwork beyond the wrapper edge.

**IF REMOVED:** Without positioning/clipping the decoration can shift or cause overflow; without mask the image ends sharply.

**Data flow and rendering:** No props or local React state. Rendering is driven by its parent; any Motion viewport state is managed by the animation library. Static text is not fetched.

### 4.4 TrustedBy

Source: [src/components/TrustedBy.tsx](src/components/TrustedBy.tsx). Parent: **App**. See the class-expression breakdown under this filename in chapter 15.

```tsx
import React from "react";
import Logo from "../assets/Logo.png";
import { motion } from "motion/react";

const TrustedBy = () => {
    return (
        <motion.div
            initial="hidden"
            whileInView="visible"
            variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
            viewport={{ once: true, amount: 0.2 }}

            className="flex flex-col items-center px-4 sm:px-12 lg:px-24 xl:px-40 gap-3 text-gray-700 dark:text-white/80">
            <motion.h3
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.5 }}
                className="font-semibold">Trusted by Leading Companies</motion.h3>
            <motion.div
                className="flex w-full items-center justify-center">
                <motion.img
                variants={{
                    hidden: {opacity:0, y:10},
                    visible: {opacity:1, y:0},
                }}
                transition={{duration: 0.4}}
                src={Logo} alt="" className="w-full max-w-4xl h-auto object-contain dark:drop-shadow-xl" />
            </motion.div>
        </motion.div>
    );
};

export default TrustedBy;
```

#### Imports and outer trigger

**WHAT:** Imports React (not otherwise referenced), Logo URL and motion. The outer flex column triggers hidden/visible once at 20% visibility with staggerChildren 0.15.

**WHY:** Coordinates a short heading and one logo artwork.

**HOW:** The container supplies animation state to its descendants without translating the whole group.

**EXAMPLE:** The heading begins before the logo artwork.

**IF REMOVED:** Without state propagation descendants can remain hidden.

#### Heading and logo

**WHAT:** h3 rises 20px with opacity over 0.5s; an intermediate motion.div centers an img whose variants rise 10px over 0.4s. The PNG is a single composite image, not a mapped list of company components.

**WHY:** Avoids repeated parent-plus-child translation while keeping hierarchy.

**HOW:** Named animation state reaches the descendant Motion img; width/max-width/object-contain constrain its display.

**EXAMPLE:** There is one image element regardless of how many company marks appear in the bitmap.

**IF REMOVED:** Removing object-contain can change sizing behavior in constrained boxes; empty alt gives no company names to assistive technology.

#### Export and interactions

**WHAT:** Default TrustedBy is rendered by App and has no props, state, handlers, links, or requests.

**WHY:** This section is presentational evidence-style marketing artwork.

**HOW:** Parent renders can recompute it; viewport motion runs once per mount.

**EXAMPLE:** Clicking the artwork has no programmed result.

**IF REMOVED:** Removing it removes only this section, not an integration with those companies.

**Data flow and rendering:** No props or local React state. Rendering is driven by its parent; any Motion viewport state is managed by the animation library. Static text is not fetched.

### 4.5 Services

Source: [src/components/Services.tsx](src/components/Services.tsx). Parent: **App**. See the class-expression breakdown under this filename in chapter 15.

```tsx
import { BookOpen, CodeXml, Handshake } from "lucide-react";
import BgImage2 from "../assets/BgImage.png";
import Title from "../components/Title";
import ServiceCard from "../components/ServiceCard";
import { motion } from "motion/react";

const Services = () => {
  const servicesData = [
    {
      title: "Prepare",
      description: "Pick a track and get a clear path: what to review, in which order, and how long it takes.",
      icon: BookOpen,
    },
    {
      title: "Practice",
      description: "Solve labs in a real editor. Tests run against your code and explain every failure.",
      icon: CodeXml,
    },
    {
      title: "Connect",
      description: "Share your solved labs as proof of work and talk to companies reading the same results.",
      icon: Handshake,
    },
  ];
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={{ visible: { transition: { staggerChildren: 0.3 } } }}
      id="services" className="relative flex flex-col items-center gap-7 px-4
        sm:px-12 lg:px-24 xl:px-40 pt-30 text-gray-700 dark:text-white">

      <img src={BgImage2} alt="" className="absolute -top-110 -left-70 -z-1 dark:hidden" />

      <Title inheritAnimation title="How it works" desc="Three steps, one signal: the work itself" />

      <motion.div variants={{ visible: { transition: { staggerChildren: 0.12 } } }} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {servicesData.map((service, index) => (
          <ServiceCard key={index} service={service} />
        ))}
      </motion.div>
    </motion.div>
  );
};

export default Services;
```

#### Imports and data

**WHAT:** Imports three Lucide components, BgImage.png under the alias BgImage2, Title, ServiceCard and motion. `servicesData` is an array of three objects with title, description and component-valued icon fields.

**WHY:** Separates repeated card content from the shared card markup.

**HOW:** The array is recreated on a render; this is small static data, not fetched state.

**EXAMPLE:** Prepare maps to BookOpen; Practice maps to CodeXml; Connect maps to Handshake.

**IF REMOVED:** Without an icon field ServiceCard cannot instantiate its icon.

#### Container and title

**WHAT:** id services is the anchor destination. Parent variants start once at 15% visibility, staggering animated descendants by 0.3s. Decorative image has negative top/left offsets and is hidden in dark mode. Title receives inheritAnimation as shorthand for true.

**WHY:** The shared heading participates in the section timeline instead of triggering itself.

**HOW:** The Title component omits its own initial/whileInView settings when inheritance is true.

**EXAMPLE:** The title and description start before the card grid; stagger is not wait-until-all-complete sequencing.

**IF REMOVED:** Without inheritance, Title would run its own viewport schedule.

#### Grid and map

**WHAT:** The motion grid adds staggerChildren 0.12. map receives service and index, returns a keyed ServiceCard and passes the whole service object. Grid has one column by default and three from md.

**WHY:** Produces three cards consistently and adapts narrow screens.

**HOW:** map returns a new array of React elements; key identifies siblings to React and is not a ServiceCard prop.

**EXAMPLE:** The second and third cards start 0.12s apart after the first.

**IF REMOVED:** Removing map removes cards; unstable index keys become risky if the list later reorders, although this list is currently fixed.

#### Export and behavior

**WHAT:** Default Services is used by App. No API, loading state, or business action exists in the cards.

**WHY:** The statements explain the product rather than implement the steps.

**HOW:** Re-rendering recalculates the data/elements; Motion manages entrance styling.

**EXAMPLE:** A click on Practice does not open a lab.

**IF REMOVED:** Removing the component drops the #services target.

**Data flow and rendering:** No props or local React state. Rendering is driven by its parent; any Motion viewport state is managed by the animation library. Static text is not fetched.

### 4.6 ServiceCard

Source: [src/components/ServiceCard.tsx](src/components/ServiceCard.tsx). Parent: **Services**. See the class-expression breakdown under this filename in chapter 15.

```tsx
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { motion } from "motion/react";

type PropServices = {
    service: {
        icon: LucideIcon;
        title: string;
        description: string;
    };
};

const ServiceCard = ({ service }: PropServices) => {
    const Icon = service.icon;
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [visible, setVisible] = useState(false);

    return (
        <motion.div
            variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.45 }}
            className="relative overflow-hidden max-w-lg m-2 sm:m-4 rounded-xl border
        border-gray-200 dark:border-gray-700 shadow-2xl shadow-gray-100
        dark:shadow-white/10" onMouseEnter={() => setVisible(true)} onMouseLeave={() => setVisible(false)}>

            <div className={`pointer-events-none blur-2xl rounded-full bg-gradient-to-r
            from-blur-500 via-indigo-500 to-purple-500 w-[300px] h-[300px] absolute z-0 
            translation-opacitiy duration-500 mix-blend-lighten ${visible ? 'opacity-70' : 'opacity-0'}`} style={{ top: position.y - 150, left: position.x - 150 }} />

            <div className="flex items-center gap-10 p-8 hover:p-7.5 hover:m-0.5
                transition-all rounded-[10px] bg-white dark:bg-gray-900 z-10 relative">

                <div className="bg-gray-100 dark:bg-gray-700 rounded-full">
                    <Icon className="max-w-24 bg-white 
                        dark:bg-gray-900 rounded-full m-2"/>
                </div>
                <div className="flex-1">
                    <h3 className="font-blod">{service.title}</h3>
                    <p className="text-sm mt-2">{service.description}</p>
                </div>

            </div>
        </motion.div>
    );
}

export default ServiceCard;
```

#### Imports and PropServices

**WHAT:** LucideIcon is a type-only import; useState and motion are runtime imports. PropServices describes service.icon, service.title and service.description.

**WHY:** Supports any of the three compatible icon components with the same layout.

**HOW:** The type vanishes after checking; actual component values stay in the service object.

**EXAMPLE:** A title number would violate the string annotation.

**IF REMOVED:** Removing the type weakens checking, while removing the runtime icon value prevents rendering it.

#### Icon and local state

**WHAT:** `const Icon = service.icon` capitalizes the local component variable for JSX. position starts {x:0,y:0}; visible starts false. `setPosition` is declared but never called.

**WHY:** visible controls the hover glow; position appears intended for a pointer-following glow.

**HOW:** useState stores one value per mounted card; no mousemove handler changes position.

**EXAMPLE:** Entering card two affects card two visible state only; glow coordinates remain -150,-150.

**IF REMOVED:** Removing visible state removes this hover behavior; removing the unused setter alone has no visual effect.

#### Outer motion and hover

**WHAT:** The wrapper inherits hidden/visible variants from Services, rising 20px and fading over 0.45s. onMouseEnter sets visible true; onMouseLeave sets false.

**WHY:** Parent timing orders cards while local state controls decoration.

**HOW:** Callbacks execute on pointer events, causing only that stateful card to request rendering.

**EXAMPLE:** Hover sets opacity-70 on the glow; leave sets opacity-0.

**IF REMOVED:** Without inherited animation control the card will not receive the intended entrance schedule.

#### Glow expression and style

**WHAT:** A template literal combines static classes with one of two opacity strings. Inline top and left subtract 150 from position coordinates. pointer-events-none lets pointer input reach the card. from-blur-500 and translation-opacitiy are invalid candidates.

**WHY:** A 300px blurred circle is centered around a coordinate by subtracting half its size.

**HOW:** React sets numeric top/left styles in pixels; CSS opacity chooses visibility without removing DOM.

**EXAMPLE:** At initial x=0,y=0, the circle is placed 150px above/left of the origin.

**IF REMOVED:** Without pointer-events-none the decorative layer may intercept pointers; a correction could add pointer movement and use transition-opacity/from-blue-500.

#### Content and export

**WHAT:** Inner flex row contains icon background, `<Icon />`, and flex-1 text with title/description. font-blod is a typo. Hover padding/margin classes alter geometry. Default ServiceCard is imported only by Services.

**WHY:** Reusable card keeps the three services visually aligned.

**HOW:** JSX invokes the selected Lucide component, which generates SVG.

**EXAMPLE:** The h3 still renders its text but receives no font weight from font-blod.

**IF REMOVED:** Removing the inner content leaves only an empty decorated card. Hover geometry can cause visible movement; use targeted transforms as an optional future alternative.

**Data flow and rendering:** Service content arrives from Services. Hover state remains inside each card; no callback sends card data to the parent.

### 4.7 Title

Source: [src/components/Title.tsx](src/components/Title.tsx). Parent: **Services and Teams**. See the class-expression breakdown under this filename in chapter 15.

```tsx
import { motion } from "motion/react";

type TitleProps = {
    title: string;
    desc: string;
    inheritAnimation?: boolean;
};

const Title = ({ title, desc, inheritAnimation = false }: TitleProps) => {
    return (
        <motion.div
            className="flex flex-col items-center gap-7 w-full"
            initial={inheritAnimation ? undefined : "hidden"}
            whileInView={inheritAnimation ? undefined : "visible"}
            viewport={{ once: true, amount: 0.2 }}
            variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
        >
            <motion.h2
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.45 }}
                className="text-3xl sm:text-5xl font-medium">{title}</motion.h2>
            <motion.p
                variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.45 }}
                className="max-w-lg text-center text-gray-500
            dark:text-white/75 mb-6">{desc}</motion.p>
        </motion.div>
    )
};

export default Title;
```

#### Import and props

**WHAT:** Imports motion. TitleProps has required title and desc strings and optional inheritAnimation boolean. Destructuring defaults inheritance to false.

**WHY:** Supports independently triggered headings and coordinated Services headings.

**HOW:** A missing optional prop becomes false through the default parameter.

**EXAMPLE:** Teams omits it, Services writes `inheritAnimation` which means true.

**IF REMOVED:** Removing the optional switch makes coordinated and independent usage indistinguishable.

#### Parent trigger

**WHAT:** A full-width flex column wraps h2/p. With inheritance false it sets initial hidden and whileInView visible; true supplies undefined instead, preserving ancestor control. Once/amount 0.2 governs independent visibility. visible variants stagger children 0.15s.

**WHY:** Keeps description after title using one trigger.

**HOW:** The ternary chooses prop values; undefined does not create a literal animation named undefined.

**EXAMPLE:** In Teams the title triggers when its own wrapper becomes 20% visible.

**IF REMOVED:** Without the wrapper there is no shared timing or internal gap.

#### Text and export

**WHAT:** h2 and p each fade/rise from y20 over 0.45s and interpolate the incoming strings as text. Description has max width, centered text, dark color and bottom margin. Exports default Title.

**WHY:** Common heading design avoids duplicated markup.

**HOW:** React escapes text interpolation; it does not interpret desc as HTML.

**EXAMPLE:** A desc containing `<b>` appears as text, not a bold element.

**IF REMOVED:** Removing either child removes the corresponding text and changes the spacing; see class dictionary for each utility.

**Data flow and rendering:** Text and optional inheritance arrive as props; there is no outward callback or local React state.

### 4.8 Teams

Source: [src/components/Teams.tsx](src/components/Teams.tsx). Parent: **App**. See the class-expression breakdown under this filename in chapter 15.

```tsx
import Title from "./Title"
import Adam from "../assets/Adam.png"
import Salah from "../assets/Salah.png"
import Jamal from "../assets/Jamal.png"
import Mohamed from "../assets/Mohamed.png"
import Dryouch from "../assets/Dryouch.png"

const Teams = () => {
    return (
        <div className="flex flex-col items-center gap-7 px-4 sm:px-12 lg:px-24
        xl:px-40 pt-30 text-gray-800 dark:text-white">
            <Title title="Meet the team" desc="The people behind TalentFit, 
            building a bridge between talent, skills, and opportunities."/>


            <div className="grid grid-cols-5 gap-5">

                {/* Mohamed */}
                <div className="flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400">
                    <img src={Mohamed} alt="" className="w-12 h-12 rounded-full object-cover" />
                    <div className="flex-1">
                        <h3 className="font-bold text-sm">Mohamed El-Houary</h3>
                        <p className="text-xs opacity-60">Product Owner</p>
                    </div>
                </div>

                {/* Adam */}
                <div className="flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400">
                    <img src={Adam} alt="" className="w-12 h-12 rounded-full object-cover" />
                    <div className="flex-1">
                        <h3 className="font-bold text-sm">Adam Zahraoui</h3>
                        <p className="text-xs opacity-60">Project Manager</p>
                    </div>
                </div>

                {/* Jamal */}
                <div className="flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400">
                    <img src={Jamal} alt="" className="w-12 h-12 rounded-full object-cover" />
                    <div className="flex-1">
                        <h3 className="font-bold text-sm">Jamal Ait Chdid</h3>
                        <p className="text-xs opacity-60">Technical Lead / Architect</p>
                    </div>
                </div>

                {/* Salah */}
                <div className="flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400">
                    <img src={Salah} alt="" className="w-12 h-12 rounded-full object-cover" />
                    <div className="flex-1">
                        <h3 className="font-bold text-sm">Salah Eddine Hrimeche</h3>
                        <p className="text-xs opacity-60">Developer</p>
                    </div>
                </div>

                {/* Dryouch */}
                <div className="flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400">
                    <img src={Dryouch} alt="" className="w-12 h-12 rounded-full object-cover" />
                    <div className="flex-1">
                        <h3 className="font-bold text-sm">Mohamed Dryouch</h3>
                        <p className="text-xs opacity-60">Developer</p>
                    </div>
                </div>

            </div>

        </div>
    )
}

export default Teams;
```

#### Imports and wrapper

**WHAT:** Imports Title plus five portrait URLs. Teams has no props, state or functions beyond the component. Outer flex column provides shared spacing and theme text.

**WHY:** Shows the people behind the platform.

**HOW:** App mounts it; Title runs its own animation.

**EXAMPLE:** Team information is the same for every visitor.

**IF REMOVED:** Removing a used portrait file prevents its import resolving.

#### Heading and grid

**WHAT:** Title receives the fixed Meet the team strings. The grid is always grid-cols-5 with gap-5; max-sm:flex-col affects each card, not the grid.

**WHY:** Five members share one repeated visual format, but the layout is currently not adaptive in column count.

**HOW:** CSS grid keeps five columns even on small screens.

**EXAMPLE:** At phone width text can become cramped despite vertical card contents.

**IF REMOVED:** A future optional grid-cols-1/sm:grid-cols-2/lg:grid-cols-5 would change behavior; documentation does not apply it.

#### Five explicit cards

**WHAT:** Each card is separately written JSX with an empty-alt rounded object-cover portrait, flex-1 text, bold h3 name and lower-opacity role. Members: Mohamed El-Houary (Product Owner), Adam Zahraoui (Project Manager), Jamal Ait Chdid (Technical Lead / Architect), Salah Eddine Hrimeche (Developer), Mohamed Dryouch (Developer).

**WHY:** The names and roles provide the content; CSS gives shared borders, shadows and hover scale.

**HOW:** No map is used and no list keys are needed for these separately written siblings.

**EXAMPLE:** Hover scales a card to 103% over 400ms; it does not open a profile.

**IF REMOVED:** Removing a card removes that member; empty alt hides the portrait image from screen readers but adjacent text still names the person.

#### Return and export

**WHAT:** Returns the full wrapper and exports default Teams for App.

**WHY:** A dedicated file keeps team markup out of App.

**HOW:** Parent renders can recompute the static elements; only Title has Motion entrance.

**EXAMPLE:** The five cards do not have scroll entrance variants in this snapshot.

**IF REMOVED:** Removing Teams also removes its heading; no back-end employee data is affected.

**Data flow and rendering:** No props or local React state. Rendering is driven by its parent; any Motion viewport state is managed by the animation library. Static text is not fetched.

### 4.9 Features

Source: [src/components/Features.tsx](src/components/Features.tsx). Parent: **App (under the local alias FT)**. See the class-expression breakdown under this filename in chapter 15.

```tsx
import TandC from "./TandC"
import { motion } from "motion/react";

type FeaturesProps = {
    flipped: boolean;
    setFlipped: (flipped: boolean) => void;
};

const Features = ({ flipped, setFlipped }: FeaturesProps) => {
    return (
        <motion.section
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={{ visible: { transition: { staggerChildren: 0.15 } } }}
            id="features" className="scroll-mt-24 px-4 py-16 sm:px-12 lg:px-24 xl:px-40">
            <div className="mx-auto w-full max-w-4xl">
                <motion.div
                    variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                    transition={{ duration: 0.45 }}
                    role="tablist" aria-label="Explore TalentFit" className="mx-auto mb-6 flex w-fit rounded-full border border-gray-200 bg-gray-100 p-1 dark:border-gray-700 dark:bg-gray-900">
                    {["For Talents", "For Companies"].map((label, index) => {
                        const selected = flipped === (index === 1);
                        return (
                            <button
                                key={label}
                                id={`audience-tab-${index}`}
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                aria-controls={`audience-panel-${index}`}
                                tabIndex={selected ? 0 : -1}
                                onClick={() => setFlipped(index === 1)}
                                onKeyDown={(event) => {
                                    let next: number;
                                    if (event.key === "ArrowRight" || event.key === "ArrowLeft") next = 1 - index;
                                    else if (event.key === "Home") next = 0;
                                    else if (event.key === "End") next = 1;
                                    else return;
                                    event.preventDefault();
                                    setFlipped(next === 1);
                                    document.getElementById(`audience-tab-${next}`)?.focus();
                                }}
                                className={`rounded-full px-5 py-2.5 text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected ? "bg-primary text-white shadow-sm" : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"}`}
                            >
                                {label}
                            </button>
                        );
                    })}
                </motion.div>
                <motion.div
                    variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
                    transition={{ duration: 0.45 }}
                    className="relative overflow-hidden rounded-3xl">
                    <div
                        className="grid"
                    >
                        <div
                            id="audience-panel-0"
                            role="tabpanel"
                            aria-labelledby="audience-tab-0"
                            aria-hidden={flipped}
                            inert={flipped}
                            className={`h-full col-start-1 row-start-1 transition-opacity duration-200 ease-in-out motion-reduce:transition-none ${
                                flipped ? "opacity-0 pointer-events-none" : "opacity-100"
                            }`}
                        >
                            <TandC
                                label="FOR TALENTS"
                                title="Show what you can actually do"
                                description="Prepare for interviews, build your skills, and complete company labs in one place. Share your approach through real submissions and follow your progress from practice to company review."
                                features={[
                                    "Prepare with a guided Backend interview path, technical and HR practice, and skill labs",
                                    "Keep your practice feedback and learning progress private",
                                    "Explore published opportunities, required skills, lab instructions, and deadlines",
                                    "Write code in an editor with a terminal, save your work, and resume within the workspace lifetime",
                                    "Submit your solution with short explanations of your approach, difficulties, and improvements",
                                    "Revise your submission before the deadline and track company review separately from AI processing",
                                    "Receive company messages and interview invitations from your dashboard",
                                ]}
                                buttonText="For Talents"
                                href="#for-talents"
                            />
                        </div>

                        <div
                            id="audience-panel-1"
                            role="tabpanel"
                            aria-labelledby="audience-tab-1"
                            aria-hidden={!flipped}
                            inert={!flipped}
                            className={`h-full col-start-1 row-start-1 transition-opacity duration-200 ease-in-out motion-reduce:transition-none ${
                                flipped ? "opacity-100" : "opacity-0 pointer-events-none"
                            }`}
                        >
                            <TandC
                                label="FOR COMPANIES"
                                title="Hire from people who already proved it"
                                description="Turn role requirements into practical labs and review the work candidates submit. Inspect code, explanations, and available evidence, then decide who to contact or invite."
                                features={[
                                    "Create your company profile and manage opportunities with your team",
                                    "Generate an editable AI lab draft, refine the requirements and rubric, and approve a version",
                                    "Publish approved labs with a deadline once your company is verified",
                                    "Review submitted code, candidate explanations, and available build or run evidence",
                                    "Read advisory AI reports alongside the evidence; your team makes the hiring decisions",
                                    "Follow the latest submission while keeping earlier versions available for review",
                                    "Start candidate conversations and send formal interview invitations as separate actions",
                                ]}
                                buttonText="For Companies"
                                href="#for-companies"
                            />
                        </div>
                    </div>
                </motion.div>
            </div>
        </motion.section>
    );
};

export default Features;
```

#### Imports and props

**WHAT:** Imports TandC and motion. FeaturesProps requires flipped boolean and setFlipped callback. Destructuring reads both.

**WHY:** App owns audience selection, allowing Navbar and Footer to select this section.

**HOW:** Features computes UI directly from props without another local selected state.

**EXAMPLE:** false means Talents, true means Companies.

**IF REMOVED:** Removing shared props breaks cross-section audience links.

#### Section and entrance

**WHAT:** motion.section has id features, scroll margin, one-time viewport trigger at 15%, and staggerChildren 0.15. Its width-limited inner wrapper contains animated tablist and animated content frame, both fading/rising 20px over 0.45s.

**WHY:** Tabs start before panel content; the section is a meaningful navigation target.

**HOW:** Variants propagate through the ordinary div to the participating Motion children.

**EXAMPLE:** Scrolling to #features begins the entrance once per mount.

**IF REMOVED:** Removing id breaks hash targeting; removing viewport once allows repeated entrance behavior if otherwise configured.

#### Labels map and selected

**WHAT:** Maps a two-string array to buttons. `selected = flipped === (index === 1)` matches the boolean state to whether the button is Companies. key is label; ids link controls and panels.

**WHY:** Uses the same state calculation for visual and accessibility selection.

**HOW:** index 0 produces false, index 1 produces true; strict equality compares to flipped.

**EXAMPLE:** For flipped=true, only index 1 is selected; the full truth table is in chapter 5.

**IF REMOVED:** Without a stable key React warns; inconsistent selected calculations can mismatch styling and screen-reader state.

#### Button attributes and click

**WHAT:** type button avoids accidental submission. role tab, aria-selected, aria-controls and tabIndex expose a tab widget with one tab stop. onClick sets flipped to index===1. The class template chooses selected versus unselected colors.

**WHY:** Mouse users, keyboard users, and assistive technology share the same selected value.

**HOW:** Clicking updates parent state; React recalculates every button/panel attribute.

**EXAMPLE:** Click Talents sets false and styles it primary/white.

**IF REMOVED:** Without tabIndex roving behavior both buttons default into tab order; without aria relationships screen readers lose explicit panel association.

#### Keyboard handler

**WHAT:** Declares let next:number. Either arrow flips index with 1-index; Home chooses 0, End chooses 1; other keys return. preventDefault suppresses native arrow/page scrolling. Setter updates selection; DOM lookup with optional chaining focuses the next button.

**WHY:** Implements automatic activation and keyboard navigation within a two-tab list.

**HOW:** event.key branches execute synchronously; existing stable DOM ids let focus move before the scheduled render commits.

**EXAMPLE:** ArrowRight at index 1 wraps to index 0.

**IF REMOVED:** Without preventDefault the page may also scroll; without focus() selection changes while keyboard focus remains behind.

#### Overlapping panels

**WHAT:** Both panel divs occupy grid column 1 and row 1. Panel 0 uses aria-hidden/inert=flipped and hides with opacity-0/pointer-events-none when true. Panel 1 uses the inverse. Both have labeled tabpanel roles.

**WHY:** Keeping both mounted supports opacity crossfade and a height accommodating the taller panel.

**HOW:** Opacity does not remove layout or focus; inert disables interaction/focus in the inactive subtree, aria-hidden removes it from the accessibility tree.

**EXAMPLE:** Switching state leaves both TandC DOM trees mounted but only one interactive/visible.

**IF REMOVED:** Removing inert leaves transparent links keyboard-focusable; removing grid placement stacks the panels vertically.

#### TandC props and export

**WHAT:** Each panel passes label, title, description, seven feature strings, buttonText and href. Talents ends at #for-talents; Companies at #for-companies. Exports Features; App imports it as FT.

**WHY:** Reusable presentational cards display two audience descriptions.

**HOW:** String arrays are mapped by TandC, not sent to an API.

**EXAMPLE:** A feature mentioning AI reports describes a future platform workflow.

**IF REMOVED:** Removing one panel removes that audience content; both call-to-action target ids are currently missing.

**Data flow and rendering:** App supplies selection. Mouse/keyboard callbacks update App; new flipped props determine all tab/panel states.

### 4.10 TandC

Source: [src/components/TandC.tsx](src/components/TandC.tsx). Parent: **Features (twice)**. See the class-expression breakdown under this filename in chapter 15.

```tsx
type PropsTandC = {
  label: string;
  title: string;
  description: string;
  features: string[];
  buttonText: string;
  href: string;
};

const TandC = ({
  label,
  title,
  description,
  features,
  buttonText,
  href,
}: PropsTandC) => {
  return (
    <div className="flex h-full flex-col rounded-3xl border border-gray-200 bg-white p-6 sm:p-10 dark:border-gray-700 dark:bg-gray-900">

      <p className="text-sm font-semibold text-blue-600">
        {label}
      </p>

      <h2 className="mt-4 text-3xl font-bold text-gray-900 dark:text-white">
        {title}
      </h2>

      <p className="mt-4 text-gray-500 dark:text-gray-400">
        {description}
      </p>

      <ul className="mt-6 space-y-3">
        {features.map((feature) => (
          <li key={feature} className="flex gap-3 text-gray-700 dark:text-gray-200">
            <span className="text-blue-600">✓</span>
            {feature}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-8">
      <a
        href={href}
        className="inline-flex rounded-full border border-gray-200 px-5 py-2 text-sm dark:border-gray-600 dark:text-white"
      >
        {buttonText} →
      </a>

      </div>

    </div>
  );
};

export default TandC;
```

#### PropsTandC and destructuring

**WHAT:** Six fields are required: label, title, description, features:string[], buttonText, href. The function destructures all six across multiple lines. No imports or hooks are needed.

**WHY:** Allows Features to use one card layout for two distinct content sets.

**HOW:** TypeScript verifies each supplied field; JavaScript receives a normal props object.

**EXAMPLE:** features must be an array of strings, not one comma-separated string.

**IF REMOVED:** Removing required values either fails checking or leaves missing content if types are bypassed.

#### Card and text

**WHAT:** Outer full-height flex column gives rounded border, responsive padding and dark backgrounds. p displays the label, h2 the title, p the description.

**WHY:** Presents content hierarchy while flex permits a bottom-aligned action.

**HOW:** JSX interpolates text safely; CSS inherits font and colors except utility overrides.

**EXAMPLE:** The same markup displays FOR TALENTS or FOR COMPANIES based on props.

**IF REMOVED:** Removing the h2 weakens document heading structure and removes the main card title.

#### Feature list

**WHAT:** features.map returns li elements keyed by the feature string; each has a blue check span followed by the feature text.

**WHY:** A semantic list communicates multiple benefits.

**HOW:** map returns one element per string; key must be unique among these siblings.

**EXAMPLE:** Seven strings render seven li elements; duplicate text would duplicate keys.

**IF REMOVED:** Without key React warns; a decorative check could optionally get aria-hidden for less repetitive speech.

#### Action and export

**WHAT:** mt-auto pushes the action row toward the card bottom; the anchor uses href and buttonText with a right-arrow character. Exports default TandC.

**WHY:** A link should navigate rather than simulate a button action.

**HOW:** The browser handles hash navigation; no click callback or request exists here.

**EXAMPLE:** The Companies card produces href #for-companies.

**IF REMOVED:** Removing mt-auto changes bottom alignment; missing destination ids mean the link has no matching section to scroll to.

**Data flow and rendering:** All six content fields arrive from Features. There are no local state updates or callback props.

### 4.11 ThemeToggelBtn

Source: [src/components/ThemeToggelBtn.tsx](src/components/ThemeToggelBtn.tsx). Parent: **Navbar**. See the class-expression breakdown under this filename in chapter 15.

```tsx
import React, { useEffect } from "react";
import sun_icon from "../assets/sun_icon.svg";
import moon_icon from "../assets/moon_icon.svg";


type Props = {
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
};

const  ThemeToggelBtn = ({theme, setTheme}: Props) => {

    useEffect(() => {
        const prefersDarkMode = window.matchMedia('(prefers-color-scheme: dark').matches;
        setTheme(theme || (prefersDarkMode ? 'dark' : 'light'));
    },[]);

    useEffect(()=>{
        if(theme === 'dark')
            document.documentElement.classList.add('dark');
        else{
            document.documentElement.classList.remove('dark')
        }
        localStorage.setItem('theme', theme);
        },[theme]);

    return (
        <>
            <button>
                {theme === 'dark' ? (<img onClick={() => setTheme('light')} src={sun_icon} className="size-8.5 p-1.5 border border-gray-500 rounded-full" alt=""/>) 
                : (<img onClick={() => setTheme('dark')} src={moon_icon} className="size-8.5 p-1.5 border border-gray-500 rounded-full" alt=""/>)}
            </button>
        </>
    )
};

export default ThemeToggelBtn;
```

#### Imports and Props

**WHAT:** Imports React/useEffect, sun and moon image URLs. Props requires theme and setTheme. The filename/component spelling is ThemeToggelBtn, which callers must match.

**WHY:** Receives shared state while owning side effects on browser globals.

**HOW:** Hooks run in the component; the plain React identifier is otherwise unnecessary under automatic JSX.

**EXAMPLE:** setTheme("dark") is allowed; setTheme("blue") fails static checking.

**IF REMOVED:** Removing useEffect breaks root-class/storage synchronization.

#### First effect

**WHAT:** The [] effect reads matchMedia prefers-color-scheme and calls setTheme(theme || fallback).

**WHY:** Apparently intended to choose stored/current theme before a system fallback.

**HOW:** theme is always the nonempty string light or dark, so OR never evaluates the fallback value. The system preference is read but never actually chosen.

**EXAMPLE:** No saved theme + dark OS still starts light because App initializes light.

**IF REMOVED:** Removing this effect would not remove current manual theme switching; a future fix should decide initialization centrally.

#### Second effect

**WHAT:** [theme] effect adds or removes dark on document.documentElement and writes theme to localStorage.

**WHY:** Keeps browser CSS selectors and persisted choice synchronized with React.

**HOW:** Effects run after commits; classList mutates HTML directly and storage writes a string.

**EXAMPLE:** theme dark adds class dark; theme light removes it.

**IF REMOVED:** Without it, logo state may change but dark CSS and refresh persistence do not follow. Storage errors are not caught.

#### Button and conditional images

**WHAT:** A fragment contains a button; the ternary shows sun when dark and moon when light. The onClick is attached to each img, not the button. Each image has size/border/padding classes and empty alt.

**WHY:** The icon represents the opposite theme action.

**HOW:** Clicking the image invokes the callback; keyboard activation targets the button itself and does not invoke the child image click handler.

**EXAMPLE:** A mouse click on sun sets light; Enter on the unlabeled button may do nothing useful.

**IF REMOVED:** Optional correction: put onClick and an accessible action label on the button. No aria-pressed or title is present.

#### Export and re-render

**WHAT:** Exports default ThemeToggelBtn for Navbar. It has no local useState; theme changes originate through App.

**WHY:** Avoids duplicating theme ownership.

**HOW:** Changing theme causes parent/child rendering, then the [theme] effect synchronizes DOM/storage.

**EXAMPLE:** Only the matching icon branch exists in DOM.

**IF REMOVED:** Removing the component also removes the effects, so App alone would not apply dark mode classes.

**Data flow and rendering:** Theme/setTheme arrive through Navbar from App. Clicks call the setter outward; effects write to browser globals.

### 4.12 Footer

Source: [src/components/Footer.tsx](src/components/Footer.tsx). Parent: **App**. See the class-expression breakdown under this filename in chapter 15.

```tsx
import { useState } from "react";
import type { FormEvent } from "react";

import LightLogo from "../assets/logo_light.png";
import DarkLogo from "../assets/logo_dark.png";
import Fb from "../assets/facebook_icon.svg";
import X from "../assets/twitter_icon.svg";
import Lik from "../assets/linkedin_icon.svg";
import INSTA from "../assets/instagram_icon.svg";
import { motion } from "motion/react";

type FooterPropes = {
    setFlipped: (flipped: boolean) => void;
    theme: "light" | "dark";
};

const Footer = ({ theme, setFlipped }: FooterPropes) => {
    const [sending, setSending] = useState(false);
    const [status, setStatus] = useState("");

    const handleSubscribe = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (sending) return;

        const form = event.currentTarget;
        const formData = new FormData(form);
        const email = String(formData.get("email") ?? "").trim();

        if (!email) return;

        setSending(true);
        setStatus("Sending...");

        try {
            const response = await fetch("/discord-webhook", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    username: "TalentFit Newsletter",
                    content: `📩 New TalentFit Subscriber\n\nEmail: ${email}`,
                    allowed_mentions: {
                        parse: [],
                    },
                }),
            });

            if (!response.ok) {
                throw new Error(`Discord error: ${response.status}`);
            }

            setStatus("Thank you for subscribing! Stay tuned for updates.");
            form.reset();
        } catch (error) {
            console.error("Newsletter error:", error);
            setStatus("Failed to send. Please try again.");
        } finally {
            setSending(false);
        }
    };
    return (
        <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
            className="bg-slate-50 dark:bg-gray-900 pt-10 sm:pt-10 mt-20 sm:mt-40 px-4
        sm:px-10 lg:px-24 xl:px-40">
            {/* footer top */}
            <div className="flex justify-between lg:items-center max-lg:flex-col gap-10">
                <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    viewport={{ once: true }}
                    className="space-y-5 text-sm text-gray-700
                dark:text-gray-400">
                    <img src={theme === 'dark' ? DarkLogo : LightLogo} className="w-32 sm:w-44" alt="" />
                    <p className="max-w-md">Prepare for interviews, prove your skills
                        through real-world coding challenges, and connect with career opportunities.</p>
                    <ul className='flex gap-8'>
                        <li><a className="hover:text-primary" href="#hero">Home</a></li>
                        <li><a className="hover:text-primary" href="#hero">Services</a></li>
                        <li><a className="hover:text-primary" href="#features" onClick={() => setFlipped(false)}>For Talents</a></li>
                        <li><a className="hover:text-primary" href="#features" onClick={() => setFlipped(true)}>For Companies</a></li>
                    </ul>
                </motion.div>
                <motion.div
                    initial={{ opacity: 0, x: 30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: 0.3 }}
                    viewport={{ once: true }}
                    className="text-gray-600 dark:text-gray-400">
                    <h3 className="font-semibold">Stay in the Loop</h3>
                    <p className="text-sm mt-2 mb-6">Get the latest coding challenges, interview tips,
                        and career opportunities delivered to your inbox.</p>

                    <form onSubmit={handleSubscribe} className="flex gap-2 text-sm">
                        <input
                            type="email"
                            name="email"
                            placeholder="Enter your email"
                            required
                            maxLength={254}
                            className="w-full p-3 text-sm outline-none rounded
               dark:text-gray-200 bg-transparent border
               border-gray-300 dark:border-gray-500"
                        />

                        <button
                            type="submit"
                            disabled={sending}
                            className="bg-primary text-white rounded px-6
               disabled:opacity-50 cursor-pointer"
                        >
                            {sending ? "Sending..." : "Subscribe"}
                        </button>
                    </form>

                    <p role="status" className="mt-2 text-sm">
                        {status}
                    </p>

                </motion.div>
            </div>
            <hr className="border-gray-300 dark:border-gray-600 my-6" />
            {/* footer bottom */}
            <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                viewport={{ once: true }}
                className="pb-6 text-sm text-gray-500 flex
            justify-center sm:justify-between gap-4 flex-wrap">
                <p>Copyright © 2026 TalentFit. All rights reserved.</p>
                <div className="flex items-center justify-between gap-4">
                    <img src={Lik} alt="" />
                    <img src={X} alt="" />
                    <img src={Fb} alt="" />
                    <img src={INSTA} alt="" />
                </div>
            </motion.div>
        </motion.div>
    )
};

export default Footer;
```

#### Imports and props

**WHAT:** Imports useState, type-only FormEvent, light/dark logo URLs, four social SVG URLs and motion. FooterPropes (actual spelling) requires setFlipped and theme.

**WHY:** Combines navigation, newsletter interaction and branding.

**HOW:** Imports provide runtime values except FormEvent, which is erased.

**EXAMPLE:** theme selects the correct logo; callbacks select Features audience.

**IF REMOVED:** Removing FormEvent annotation changes checking; removing an asset import breaks its JSX reference.

#### Local state and submit guard

**WHAT:** sending starts false (boolean); status starts empty (string). handleSubscribe receives FormEvent<HTMLFormElement>, prevents browser submission and returns early if sending.

**WHY:** Keeps requests in the page and discourages duplicate submissions.

**HOW:** State is scoped to Footer; closure sees the current render value. The disabled button is the main user-facing duplicate guard.

**EXAMPLE:** While sending is true, an additional submit returns immediately.

**IF REMOVED:** Without preventDefault the browser performs default form navigation and can reload the page.

#### Extract form and email

**WHAT:** Captures event.currentTarget before await. new FormData(form) reads named successful controls. get(email) may be null; ?? chooses empty string; String converts to text; trim removes surrounding whitespace. An empty result returns.

**WHY:** Obtains the uncontrolled input value without a React state variable for each keystroke.

**HOW:** The browser already applies required/type=email validation for normal user submission; programmatic calls should not assume that alone is server validation.

**EXAMPLE:** Spaces-only text becomes empty; a normal email stays a string.

**IF REMOVED:** Without name=email FormData does not find the field; without capturing form the event target should not be relied on after asynchronous work.

#### Start and fetch

**WHAT:** Sets sending true/status Sending..., then awaits fetch(/discord-webhook) with POST and JSON Content-Type. JSON.stringify serializes username, interpolated email content with newline escapes, and allowed_mentions.parse=[].

**WHY:** Sends a Discord message while preventing user-controlled mention parsing.

**HOW:** fetch resolves to Response for HTTP failures too; the proxy chooses the external destination from private config.

**EXAMPLE:** A valid email produces a message headed New TalentFit Subscriber.

**IF REMOVED:** Without JSON serialization body would not be the required JSON string; without an external working proxy the request cannot complete as intended.

#### Success/error/finally

**WHAT:** !response.ok throws with status code. Success sets a thank-you status and calls form.reset(). catch logs a diagnostic and a generic user error; finally always clears sending.

**WHY:** Shows observable feedback and preserves entered text on failure for retry.

**HOW:** Thrown errors and rejected fetch promises enter catch; finally executes after either path.

**EXAMPLE:** A 429 response becomes a failure message; a 2xx clears the field.

**IF REMOVED:** Without ok checking a 4xx would appear successful; without finally the button could remain disabled.

#### Motion and navigation

**WHAT:** Outer motion.div rises 50px over 0.8s once. Brand column slides from x=-30 after 0.2s; newsletter from x=30 after 0.3s; bottom fades after 0.4s. Each currently has its own viewport trigger. Logo ternary and links resemble Navbar; Footer Services incorrectly targets #hero.

**WHY:** Decorates the footer and gives another route to audience tabs.

**HOW:** These are independent triggers, not the shared stagger model used by Features.

**EXAMPLE:** Navbar Companies and Footer Companies both set App flipped true.

**IF REMOVED:** Removing callbacks stops audience selection; independent entrance triggers can start at different scroll positions.

#### Form JSX

**WHAT:** form onSubmit uses the function reference. Input is email/name=email/required/maxLength254 and uncontrolled; placeholder is a hint, not an accessible label. Submit button is disabled by sending and switches its visible text. p role=status announces status updates.

**WHY:** Native form controls provide validation, keyboard submission and feedback.

**HOW:** Typing updates the DOM input value without a Footer state update; submit reads it.

**EXAMPLE:** When sending starts, the button says Sending... and disabled:opacity-50 applies.

**IF REMOVED:** Removing required allows blank native submission; missing associated label and removed outline reduce accessibility.

#### Bottom and export

**WHAT:** hr separates content. The bottom flex row renders static 2026 copyright and four img elements, not links. Default Footer is consumed by App.

**WHY:** Provides branding and visual social marks.

**HOW:** Images with empty alt and no anchors have no navigation or accessible destination.

**EXAMPLE:** Clicking LinkedIn artwork opens nothing.

**IF REMOVED:** Removing this row changes only footer presentation; optional improvements include semantic footer and real labeled social links.

**Data flow and rendering:** Theme and setFlipped arrive from App. Audience clicks call outward; sending/status updates stay local. Form typing is uncontrolled and does not itself trigger React rendering.

### 4.13 The non-component fixture module

[src/data/adminMock.ts](src/data/adminMock.ts) exports `adminMetrics`, an array of four label/value objects (128 Talents, 24 Companies, 36 Challenges, 92 Submissions); `adminMock`, an object with users/companies/challenges/submissions/reports/audit arrays; `AdminSection`, a type; and `adminNavigation`, a readonly array of label/URL tuples. These are sample records, not API results or current counts.

`keyof typeof adminMock` first asks TypeScript for the object's inferred type (`typeof` in type position), then takes its property-name union (`keyof`). Thus `AdminSection` is `"users" | "companies" | "challenges" | "submissions" | "reports" | "audit"`. `as const` preserves literal tuple values and readonly types in adminNavigation. It does not freeze the array at runtime. There are no imports, hooks, handlers, or mounted widgets in this module. Removing it has no visible effect today because nothing imports it.

## 5. JavaScript and TypeScript through this project

### 5.1 JavaScript expressions, data, and execution

| Concept | Definition and project use | Simpler equivalent / example | Common mistake and removal impact |
|---|---|---|---|
| const vs let | const prohibits rebinding a local name; let permits it. Components and form variables use const; Features declares let next | `let next; next = 0` chooses a keyboard destination | const does not make nested object fields immutable; assigning to a const name throws |
| Objects | Named properties group values: `{x:0,y:0}` and service objects | `service.title` reads the title field | A missing property is undefined at runtime even if types were bypassed |
| Arrays | Ordered zero-indexed collections; servicesData and features | `features[0]` is the first string | Index 1 is the second item; reading past the end gives undefined |
| Functions | Callable code with parameters and a return result | `setFlipped(true)` calls a function with boolean input | Passing the function is different from calling it immediately |
| Arrow functions | Concise function values; used for components and handlers | `() => setFlipped(false)` can be written `function () { return setFlipped(false); }` | Braced arrow bodies require explicit return for values; map callbacks must return JSX |
| Parameters | Local names receiving arguments: service, event, index | map supplies `(service,index)` | React supplies one props object, not separate positional prop arguments |
| Return | Exits a function with an optional value | `if (sending) return` exits without fetching | Returning JSX on a later line after an automatically terminated return would fail to return it |
| Destructuring | Extracts object properties or array positions | `const {theme}=props` means `const theme=props.theme`; `[sending,setSending]` reads the hook tuple | Destructuring undefined throws; required props are checked statically |
| map | Calls a function for every array element and returns an array of results | Three services become three ServiceCard elements | map does not mutate the source or automatically return a braced callback's result |
| Index | Callback's numeric array position | `index===1` identifies Companies | Index keys are less stable if rows reorder; labels are used as tab keys |
| Template literals | Backtick strings can interpolate expressions | `` `audience-tab-${index}` `` becomes audience-tab-0 | Ordinary quoted strings do not interpolate `${...}` |
| Ternary | condition ? first : second chooses one expression | `flipped ? "opacity-0" : "opacity-100"` | Nested branches become difficult to read; each branch is evaluated only if chosen |
| Logical OR | Returns left if truthy, otherwise right | `theme || fallback` always returns the valid nonempty theme here | OR also replaces empty strings/zero, not only missing values |
| Logical AND | Returns first falsy operand or the final value | No application JSX conditional uses && in this snapshot; `build` uses shell `&&` with different process-exit semantics | Do not confuse shell command sequencing with a React expression |
| NOT | `!` converts to boolean and negates | `!flipped` is true for Talents; `!response.ok` identifies a failed HTTP status | `!` is not assignment and does not mutate flipped |
| Strict equality | `===` compares without type coercion | `index===1` is false for numeric zero | Navbar uses `==` for its string comparison, but this does not make coercion a good general default |
| Nullish coalescing | `a ?? b` chooses b only for null/undefined | FormData's missing email returns null, becoming empty text | It differs from OR: `"" ?? "x"` stays empty |
| Optional chaining | `obj?.method()` stops if obj is nullish | Missing tab element skips focus without throwing | It does not make an existing method's own exception disappear |
| Event object | Describes an interaction; currentTarget is the element whose handler is executing | FormEvent's currentTarget is the form; target may be its originating descendant | event.target is not automatically typed as HTMLFormElement |
| DOM selection | `document.getElementById(...)` returns element or null | main checks root explicitly; Features uses optional chaining | TypeScript warns because an absent element is possible |
| classList | Browser DOMTokenList for classes | `.add("dark")` / `.remove("dark")` on HTML | `.toggle()` would add/remove depending on presence but is not used here; blind toggling can desynchronize state |
| localStorage | Per-origin persistent string storage | getItem returns string/null; setItem(theme,themeValue) saves preference | Storage can fail or be unavailable; it is not a secure token vault or React state |
| String/trim | Converts form result then removes leading/trailing whitespace | `String(null ?? "").trim()` becomes empty | Client sanitation is not server-side validation |
| JSON | Text format for structured data | JSON.stringify turns the newsletter object into a request body | A JS object is not itself JSON text; no response.json call exists in Footer |
| Promise | Represents eventual completion/failure | fetch returns Promise<Response> | An HTTP 400 normally resolves, rather than rejects, fetch |
| async/await | async returns a promise; await suspends that function until settlement | Footer awaits fetch but browser remains interactive | Await is not a blocking pause of the whole browser |
| try/catch/finally | Handles thrown errors/rejections and unconditional cleanup | Footer reports failure and always clears sending | Without the response.ok check, non-2xx statuses would reach success |
| throw/new | Constructs an Error or URL and can abort normal execution | vite config throws if webhook missing; Footer throws for non-ok response | Errors do not automatically create friendly UI; Footer explicitly sets status |

### 5.2 Decode the audience selection expression

```ts
const selected = flipped === (index === 1);
```

First evaluate `index === 1`: index zero means Talents/false, index one means Companies/true. Then compare that result to the shared boolean. The tab is selected if its meaning matches the state.

| flipped | index | index === 1 | selected | Meaning |
|---|---:|---|---|---|
| false | 0 | false | true | Talents selected |
| false | 1 | true | false | Companies not selected |
| true | 0 | false | false | Talents not selected |
| true | 1 | true | true | Companies selected |

A longer equivalent is `const selected = index === 1 ? flipped : !flipped;`. `1 - index` switches zero to one and one to zero; it only works as a toggle because there are exactly two tabs.

### 5.3 TypeScript without mystery

| Type concept | Source example | Meaning and mistake to avoid |
|---|---|---|
| Annotation | `let next: number` | next must be numeric when assigned; TS does not turn strings into numbers |
| Type alias | `type FeaturesProps = {...}` | Gives a structural type a name; no runtime object is created |
| Interface | None declared in this frontend | Interfaces are another way to describe object shapes; do not search for an interface-based props implementation here |
| Union | `"light" | "dark"` | Only these two string literals satisfy the type; not all strings |
| Boolean | `flipped: boolean` | true or false; state is not an audience string |
| Function type | `(flipped: boolean) => void` | A callable receiving a boolean; caller ignores a result |
| void | Callback return annotation | Not a promise that the function performs no work; it describes no useful return value for that caller |
| Array | `features: string[]` | Any-length string list; individual elements must be strings |
| Optional property | `inheritAnimation?: boolean` | Callers may omit it; the implementation supplies false |
| Generic | `useState<"light" | "dark">(...)` | Explicitly chooses the kind of state; angle brackets supply a type argument |
| Event generic | `FormEvent<HTMLFormElement>` | Narrows currentTarget to the form element interface |
| Type-only import | `import type { LucideIcon }` | Only checker information; removed from runtime JavaScript |
| Inference | `useState(false)` infers boolean | No explicit boolean annotation is needed here; inference is not untyped behavior |
| typeof/keyof | `keyof typeof adminMock` | Derives a valid key union from actual data shape |
| as const | adminNavigation tuple array | Narrows literals and marks types readonly; not Object.freeze |
| Strict checks | tsconfig strict true | Catch implicit any, null access, incompatible props, and more; types do not validate network data at runtime |

Example: `setTheme("blue")` fails because blue is not a member of the union. `new FormData(event.target)` can fail checking because EventTarget does not guarantee an HTML form; the current implementation uses `event.currentTarget`. An unknown catch error cannot safely be assumed to have a message; Footer logs it without accessing `.message`.

## 6. React, state, and data flow

A functional component is a function that returns elements. JSX such as `<Footer theme={theme} setFlipped={setFlipped} />` constructs an element describing a component and its props. React decides when to call it; ordinary application code should not directly call Footer as a substitute for rendering it. Component composition means nesting reusable components; Services composes Title and ServiceCard rather than duplicating their contents.

Props are inputs from the parent; do not assign to them. State is retained by React for a particular component position/key. A setter requests a render with a new state; it does not immediately mutate the state variable already captured in the current callback. A parent render normally causes its children to render too unless React can skip work through an applicable optimization; none of these components is explicitly memoized.

### Every application state variable

| Owner | Variable / initial / type | What changes it | Consumers and visible outcome |
|---|---|---|---|
| App | flipped / false / boolean | Navbar, Footer audience callbacks; Features click/keyboard | Features tab colors, aria attributes, inert state and panel opacity |
| App | theme / stored dark else light / light-or-dark union | ThemeToggelBtn callbacks and initial effect | Navbar/Footer logo; ThemeToggelBtn icon; effect changes global dark CSS and storage |
| ServiceCard (each instance) | position / {x:0,y:0} / object with numeric x/y | Nothing currently calls setPosition | Inline top/left of glow stay fixed at -150px |
| ServiceCard (each instance) | visible / false / boolean | Mouse enter/leave | Glow opacity switches 0/70% |
| Footer | sending / false / boolean | Submission starts; finally clears | Disables submit, dims button, switches its text and guards duplicate sends |
| Footer | status / empty string / string | Sending, success, catch | role=status paragraph text |

Motion's internal animation state is library-managed and is separate from these six explicit application state declarations. There are three ServiceCard instances, each with its own pair of local states.

### Effects and dependency arrays

useEffect synchronizes React with external systems after a commit; here those systems are the HTML class and localStorage. The theme control's [] effect runs on mounting (with additional StrictMode development checks), not on every theme change. Its [theme] effect runs after mounting and again when theme changes, comparing dependencies by React's dependency comparison rules. Neither has cleanup because they do not attach a listener or allocate a subscription. matchMedia is sampled once; no change event subscription keeps up with future OS theme changes. App itself has no effect.

### Callback timing: pass work, do not run work during render

```tsx
onClick={() => setTheme("dark")}
```

The arrow function is created during rendering, but its body runs when the event occurs. By comparison, `onClick={setTheme("dark")}` calls the setter while rendering, assigns its result (not a handler function), and can trigger repeated renders or a type error. The same distinction explains Footer's `onSubmit={handleSubscribe}`: passing the named function lets React call it with the event later.

### Conditional rendering versus styling

ThemeToggelBtn's ternary renders one image branch. Features renders **both** panels, then controls CSS opacity, inert and aria-hidden. This preserves panel DOM and uses the tallest content's grid height, unlike conditionally unmounting the inactive card. Re-render does not imply resetting inputs: the newsletter is an uncontrolled form, so its DOM value remains until `form.reset()` or unmounting. A controlled input would use `value={state}` and `onChange` to update that state; no such input exists in this frontend.

### Parent-child communication diagram

```mermaid
flowchart TD
  App[App: theme and flipped] --> Nav[Navbar]
  Nav --> Toggle[ThemeToggelBtn]
  Toggle -->|setTheme| App
  App --> Features[Features: selected tab and panels]
  Features -->|setFlipped| App
  Nav -->|setFlipped| App
  App --> Footer[Footer: local sending and status]
  Footer -->|setFlipped| App
  Features --> TC[TandC x2]
  App --> Services[Services]
  Services --> Title[Title]
  Services --> Cards[ServiceCard x3: local hover states]
```

Passing theme/setTheme through Navbar is a small example of props drilling: intermediate components pass data to descendants. There is no Context provider, Redux store, router state, or server cache here. Lists use labels or feature strings as keys where practical; the static services array uses indexes. Keys belong to React reconciliation and do not appear as normal child props or DOM attributes.

## 7. Dark mode from click to CSS

1. App reads `localStorage.getItem("theme")`. Only exactly dark produces dark; otherwise state starts light.
2. App passes state to Navbar and Footer; Navbar passes it and the setter to ThemeToggelBtn.
3. Clicking the visible icon calls setTheme with the opposite string.
4. React renders the affected tree: logos and icon change according to the ternaries.
5. The [theme] effect mutates `document.documentElement.classList`: add dark for dark, remove for light. This root is `<html>`, not the React `#root` div.
6. CSS rules generated from `@custom-variant dark (&:where(.dark, .dark *));` match the root and descendants of a .dark element.
7. The effect saves the chosen string with localStorage.setItem. Refreshing the same origin reads that stored preference.

```mermaid
flowchart LR
  C[Click theme image] --> S[setTheme in App]
  S --> R[Render new icon and logos]
  R --> E[theme effect after commit]
  E --> H[Add or remove dark class on HTML]
  H --> CSS[dark utilities match or stop matching]
  E --> L[Save theme in localStorage]
  L --> I[Next refresh initializes App]
```

**System theme is not the selected site theme.** `matchMedia('(prefers-color-scheme: dark)').matches` describes a browser/OS preference. The first effect tries `theme || fallback`, but the current type and initializer always supply a truthy theme, so the system fallback is unreachable. There is no listener for later OS changes, no third system option, and no cross-tab storage-event synchronization.

Potential issues: accessing storage without try/catch can throw in restricted environments; initial theme class is applied in an effect, allowing a flash of light styles; the [] effect references theme/setTheme without a dependency-driven synchronization design; an unlabeled image-handled button is not a reliable keyboard control. Optional future changes should centralize initialization, decide precedence (saved choice versus system), move onClick to the button, add an accessible label, and consider early root-class initialization. This guide makes none of those changes.

## 8. Accessibility and interactions

### HTML semantics and attributes actually used

| Construct | Browser/assistive-technology purpose | Actual situation |
|---|---|---|
| nav | Identifies a navigation region | Navbar uses motion.nav, which renders nav |
| section | Groups a named topical area; headings/labels can give a region name | Features uses motion.section; no explicit aria-labelledby on the section |
| div | Neutral layout container | Most sections and the Footer root use div, not semantic main/footer landmarks |
| button | An action, natively keyboard operable | Feature tabs and newsletter use buttons; theme click is attached to child img instead |
| anchor | Navigates to href | Hash navigation only in mounted UI; missing targets documented below |
| alt | Image text alternative | Most images use empty alt: good for decoration, insufficient for informative logos/company artwork |
| label | Accessible input name when associated via htmlFor/id or wrapping | Newsletter has no associated label; placeholder is not an adequate substitute |
| role | Adds widget semantics | tablist/tab/tabpanel and status are explicit |
| aria-label | Supplies accessible name | Explore TalentFit names the tablist |
| aria-selected | Exposes active tab | Computed from selected, exactly one true |
| aria-controls | Associates control with panel id | audience-tab-0 controls audience-panel-0 |
| aria-labelledby | Names panel using tab text | Each panel points back to its tab |
| aria-hidden | Excludes inactive content from accessibility tree | Does not itself prevent focus; paired with inert |
| tabIndex | Defines sequential focus eligibility | 0 on selected tab, -1 on inactive tab; -1 still permits focus() |
| inert | Disables focus/interaction in a subtree | Applied to inactive tab panel, important when opacity is zero |
| focus() | Imperatively moves keyboard focus | Features finds next tab by id after keyboard selection |
| focus-visible | Styles focus when browser considers a visible indication appropriate | Tabs get a 2px primary outline with 2px offset |
| role=status | Polite live-status announcement semantics | Newsletter updates status in an always-mounted p |
| reduced motion | User preference to limit motion | Only panel CSS crossfades use motion-reduce:transition-none; Motion entrances have no corresponding reduced-motion handling |

### Complete Features interaction cycle

A pointer click on Companies invokes its function with index one, requests App's flipped=true, then React re-renders the props-driven tabs and panels. Companies becomes aria-selected and tabIndex zero; Talents becomes tabIndex minus one. Panel one becomes aria-hidden=false, inert=false and opacity-100. Panel zero becomes hidden to accessibility, inert, transparent and pointer-events-none. CSS crossfades for 200ms unless reduced motion disables that transition. No route, network request, or mount/unmount is involved.

For keyboard input, Tab first reaches the selected tab. ArrowLeft and ArrowRight both choose the other index because there are only two tabs; Home selects Talents, End Companies. Recognized keys prevent native scrolling, set selection, then focus the existing next-tab element. Other keys return without intervention. aria attributes describe state; they do not implement keyboard behavior themselves.

### Other actual gaps to review

There is no `main` landmark or semantic footer element, no navigation collapse button for the mobile side panel, and social icons are neither links nor named controls. The newsletter input removes its default outline without a replacement focus utility. Empty alt on portraits can be acceptable because nearby text names the people, but the composite TrustedBy image provides no equivalent company names. Motion's opacity-zero content exists during its entrance, and reduced-motion users still receive Motion animation. These are source-level findings, not results of a browser accessibility audit.

## 9. Forms, requests, and security boundaries

### 9.1 The only current form: newsletter

The Footer input has type=email, name=email, required and maxLength=254. Native validation checks presence, a browser email format, and length before ordinary submission. There is no textarea, contact form, authentication form, or client-controlled input state. The submit button has an explicit type and disabled state; the displayed label changes while awaiting the request.

`event.preventDefault()` stops native navigation. `new FormData(form)` reads the DOM; `formData.get("email")` selects the named field. Nullish fallback, String conversion and trim produce a string. Empty input returns. This is not a complete email verification process, and client checks can be bypassed.

### 9.2 Exact development request/response path

```mermaid
sequenceDiagram
  actor User
  participant F as Footer in browser
  participant V as Vite dev proxy
  participant D as Discord
  User->>F: Submit a browser-valid email
  F->>F: preventDefault, read FormData, set sending/status
  F->>V: POST /discord-webhook with JSON
  V->>D: Forward to private configured URL with wait=true
  D-->>V: HTTP response
  V-->>F: HTTP response
  alt response.ok (2xx)
    F->>F: Thank-you status and form.reset()
  else HTTP failure or rejected request
    F->>F: Error status, keep input for retry
  end
  F->>F: finally set sending false
```

The body contains username TalentFit Newsletter, content with the email interpolated into a Discord message, and allowed_mentions.parse=[] to prevent parsed mentions. The browser never needs the webhook URL: it requests a same-origin relative path. Vite's config loads the private URL, parses its origin/path/query, adds wait=true, and rewrites an exact `^/discord-webhook$` proxy match to that destination with changeOrigin=true. The source does not parse the response JSON or retain a subscriber record.

A successful HTTP response is treated as success by Footer; its message does not prove mailing-list enrollment or future email delivery. The application does not have an email provider, confirmation email, unsubscribe flow, or subscriber database. A reachable Discord webhook makes this a real development-time outbound integration, but its success was **not live-tested** during documentation, to avoid sending a message to another service.

### 9.3 Development versus production

Vite `server.proxy` is a development-server feature; it is not bundled into `dist/`. The production Nginx configuration forwards `/api/` and serves static frontend files, but has no `/discord-webhook` location. Its general fallback can return index.html with status 200 for an unknown frontend path, so a request may even appear successful to Footer despite not reaching Discord. A production backend/proxy endpoint and server-side validation would be required for reliable deployment. Preview is not evidence that this integration exists in production.

### 9.4 Configuration and security

The private variable name is `DISCORD_WEBHOOK_URL`. Do not rename it with a VITE_ prefix, insert its real value into documentation or client source, or put it into a browser fetch URL. loadEnv with empty prefix gives the **config** access to all loaded variables; the returned config exposes only the server proxy setup here, not the entire env object. A missing value throws even for a production build, because config evaluation is unconditional.

The proxy currently has no application authentication, rate limiting, CAPTCHA or server-side email validation. Anyone able to reach it can submit requests; collecting email addresses also means sending personal information to Discord. allowed_mentions reduces one message-formatting risk but does not provide anti-spam protection or validate emails. A production design should validate payloads and apply appropriate abuse controls on the server. These observations explain the actual boundary; no secrets or external requests were used to verify it.

## 10. Responsive design

Mobile-first utilities apply everywhere until a matching variant overrides a property. The project uses default Tailwind breakpoint tokens: sm=40rem (640px), md=48rem (768px), lg=64rem (1024px), xl=80rem (1280px), assuming a 16px reference. max-sm applies below 40rem and max-lg below 64rem. No 2xl utility is used.

| Area | Phone/tablet | Laptop/desktop | Actual limitation |
|---|---|---|---|
| Shared section padding | px-4, then sm:px-12 | lg:px-24, xl:px-40 | Very large horizontal padding requires content sizing to remain flexible |
| Navbar | Fixed full-height right menu below sm; Connect hidden | Horizontal links with larger logo/padding | No mobile toggle/backdrop/close state; panel can obstruct content |
| Hero | text-4xl then sm:text-5xl, full-width image | xl 84px text/95px line height | md:text6x1 is invalid; split dark text class is invalid |
| Services | One-column grid | Three columns from md | Card row text/icon widths can still become cramped |
| Team | Always five grid columns; card interior becomes vertical below sm | Five columns | Changing card flex direction does not change the grid columns |
| Features | p-6 cards, full-width wrapper with max-w-4xl | sm:p-10 inside cards | Both panels share a grid cell, keeping height based on the taller panel |
| Footer | Columns stack below lg; bottom row wraps | Top becomes horizontal and center-aligned | Link list and newsletter row do not wrap themselves; narrow widths deserve testing |

`w-full` is 100% of the containing block, not 100vw. max-w utilities cap that width. `object-cover` fills a portrait box with possible cropping; object-contain preserves the whole logo artwork. Overflow clipping on App and Hero prevents negative-offset decoration from expanding visible page width, but clipping is not a substitute for fixing a genuinely too-wide control. Sticky navigation requires awareness of ancestor scrolling/overflow; `overflow-x-clip` avoids introducing the horizontal scrolling box associated with overflow-x-hidden.

## 11. Navigation and page organization

```mermaid
flowchart TD
  Main[main.tsx] --> App[App]
  App --> N[Navbar]
  N --> Theme[ThemeToggelBtn]
  App --> H[Hero]
  App --> T[TrustedBy]
  App --> S[Services]
  S --> Title1[Title]
  S --> Card[ServiceCard x3]
  App --> Team[Teams]
  Team --> Title2[Title]
  App --> F[Features imported as FT]
  F --> TC[TandC x2]
  App --> Foot[Footer]
  App --> Toast[Toaster library component]
```

### All actual navigation destinations

| Source | Destination | Current behavior |
|---|---|---|
| Navbar Home | `#` | Empty fragment, generally returns to top; not a route |
| Navbar Services | `#services` | Scrolls to Services |
| Navbar For Talents / For Companies | `#features` | Sets false/true then scrolls to audience tabs |
| Navbar Connect | `#login` | No matching id or implemented login view |
| Footer Home | `#hero` | Scrolls to Hero |
| Footer Services | `#hero` | Incorrect target for the Services label; optional correction is #services |
| Footer audience links | `#features` | Same selection-and-scroll flow as Navbar |
| TandC talent action | `#for-talents` | No matching id |
| TandC company action | `#for-companies` | No matching id |
| adminNavigation fixture | `/admin`, `/admin/users`, `/admin/companies`, `/admin/challenges`, `/admin/submissions`, `/admin/reports`, `/admin/audit`, `/admin/settings` | Unused strings; no rendered navigation or implemented routes |

A fragment/hash is the part after #; the browser can scroll to an element with that id in the same document. A normal anchor to a different path can request a new document (full-page navigation). Client-side routing would instead match location to UI through application code, often with a routing library. This frontend has no React Router dependency/import, no URL-driven route switch, and no active page modules. Nginx's SPA fallback serves index.html for paths but does not create React routes. Smooth scrolling comes from index.html's scroll-smooth class and currently has no reduced-motion override.

## 12. Assets and image handling

`import Picture from "../assets/Picture.png"` binds a URL string chosen by Vite. JSX uses it in src. Development serves a transformed source URL; the production build can hash or inline assets depending on build rules/size. This differs from a hypothetical public directory where files would be copied and referenced from root paths without imports; no public directory exists here.

PNG is a raster pixel format suitable for portraits or illustrations. SVG is XML defining vector geometry such as path, circle, line and rect. An img import displays SVG as an external image, so classes inside the SVG file do not inherit the surrounding React element's class list. The sun and moon SVG source files contain their own class strings; they are included in this guide's class inventory, but stylesheet rules inside the main document do not ordinarily style internal nodes of an external SVG image. Explicit fill/stroke attributes inside those SVGs can control color regardless of a text-color class on the surrounding element.

Hero's Picture image uses a CSS mask, not a background-image. The alpha mask keeps the upper 70% opaque and fades the lower portion away. The decorative BgImage is positioned absolutely within the relative illustration wrapper. Services imports that same BgImage.png under a different variable name, offsets it negatively and hides it in dark mode. Filename BgImage2.png exists but is unreferenced.

Portraits use w-12/h-12, rounded-full and object-cover: a square box becomes circular and image edges can be cropped. TrustedBy uses w-full/max-w-4xl/h-auto/object-contain: the composite artwork stays proportionate. Light/dark logos are selected by React state, independently of CSS background changes; theme state and HTML class therefore need to remain synchronized.

Empty alt means decorative/ignored image in accessibility terms, not missing content to be guessed by a screen reader. Informative artwork should have a meaningful alternative or adjacent equivalent content. The social SVGs are only artwork until wrapped in real, labeled links.

## 13. Development, validation, and deployment

### Supported commands

| Working directory | Command | Purpose/output |
|---|---|---|
| Repository root | `npm install` | Installs declared workspace dependencies and can update root lockfile; not a documentation verification step |
| Repository root | `npm ci` | Installs from existing lockfile reproducibly; removes/replaces installed dependency tree |
| Repository root | `npm run dev:frontend` | Delegates to frontend dev script; Vite on 5173 when configuration is valid |
| Repository root | `npm run build:frontend` | Delegates to frontend build (typecheck then Vite build) |
| Repository root | `npm run typecheck --workspace=apps/frontend` | Runs frontend tsc --noEmit without emitting files |
| apps/frontend | `npm run dev` | Vite binds 0.0.0.0:5173 with strictPort |
| apps/frontend | `npm run typecheck` | Static checks only; no browser UI, request, or build execution |
| apps/frontend | `npm run build` | Stops if typecheck fails; otherwise writes dist/ via vite build |
| apps/frontend | `npm run preview` | Serves built dist/ on 0.0.0.0:4173 with strictPort; requires a prior build |

There is **no lint script and no test script** in the frontend manifest. Do not assume `npm run lint` or `npm test` is supported. Typechecking alone does not check accessibility, missing hash destinations, valid Tailwind tokens, responsive appearance, or working remote endpoints.

### Configuration prerequisites and troubleshooting

A private valid DISCORD_WEBHOOK_URL must be available to Vite config (typically through frontend .env.local). Never paste the real value into issue reports. Vite modes load different environment files; changing them generally requires restarting Vite. The root .env is not automatically equivalent to apps/frontend/.env.local when loadEnv uses the workspace current directory.

- **Missing webhook error:** config throws before serving or building. Supply the variable privately; this is not a browser VITE_ variable.
- **Invalid URL:** new URL rejects malformed config. Verify the value privately without logging credentials.
- **Port in use:** strictPort deliberately fails. Inspect `lsof -nP -iTCP:5173 -sTCP:LISTEN` or choose a port explicitly; do not blindly terminate an unknown process.
- **Module cannot be found:** check exact filename casing, import path and whether local files are untracked or deleted. TypeScript typechecking helps with source imports.
- **Wrong-looking style but no TS error:** class strings are not checked as Tailwind utilities by TypeScript. See the final chapter's invalid token list.
- **Subscription fails:** inspect local request status and development proxy configuration; do not publish private webhook URLs from server logs.
- **Subscription looks successful after deployment but no Discord message:** production lacks the development proxy and may return the SPA document. The current success condition checks only response.ok.

### Grounded deployment context

[../../infrastructure/docker/frontend/dockerfile.dev](../../infrastructure/docker/frontend/dockerfile.dev) uses node:24-alpine, installs the frontend workspace dependencies and starts the dev script on port 5173. [../../infrastructure/docker/frontend/dockerfile](../../infrastructure/docker/frontend/dockerfile) builds the frontend then copies dist into an Nginx stage. These files use npm ci with workspace filtering. The production build still evaluates the current Vite config and therefore needs its webhook variable even though the dev proxy will not exist in the output.

[../../infrastructure/reverse-proxy/nginx.dev.conf](../../infrastructure/reverse-proxy/nginx.dev.conf) forwards general frontend requests to the Vite service and upgrades WebSocket connections for hot reload; `/api/` requests go to the backend. [../../infrastructure/reverse-proxy/nginx.conf](../../infrastructure/reverse-proxy/nginx.conf) serves built assets, forwards backend APIs, configures local TLS and an SPA fallback. Neither creates actual frontend authentication/admin workflows. No deployment was performed for this documentation.

### Verification performed for this guide

`npm run typecheck --workspace=apps/frontend` passed during inspection. Class CSS was inspected with the already-installed Tailwind design system, without installing dependencies or altering application files. No Discord request, production deployment, browser visual audit or end-to-end test was performed. Generated CSS values below are source/compiler observations, not measurements of a particular browser's computed style.

## 14. Beginner learning path

Work in a disposable branch for exercises; these are suggestions, not changes made by this guide.

| Stage | Study first | Exercise and expected learning |
|---|---|---|
| 1 HTML and DOM | index.html, src/main.tsx | Identify the root element and explain why getElementById can return null |
| 2 CSS foundations | src/index.css, TandC.tsx | Draw content/padding/border/margin boxes for the card |
| 3 Variables/functions | Features.tsx, Footer.tsx | Predict which code runs during render and which runs on a click |
| 4 Objects/arrays/destructuring | Services.tsx, adminMock.ts | Trace a service object from array to card |
| 5 Components | App.tsx, Teams.tsx | Sketch the hierarchy without adding routes |
| 6 JSX/TSX | Hero.tsx, TandC.tsx | Find expressions versus plain text, and explain explicit spaces |
| 7 Props | Features.tsx, TandC.tsx | Explain where each of the six content fields comes from |
| 8 Types | ThemeToggelBtn.tsx, tsconfig.json | Predict the error for theme blue without changing production code |
| 9 useState | App.tsx, ServiceCard.tsx | List state initial values and every setter call |
| 10 Events | Features.tsx | Manually trace ArrowRight and Home with the selected-tab truth table |
| 11 useEffect | ThemeToggelBtn.tsx | Explain [] versus [theme] and why OR never chooses the system fallback |
| 12 Tailwind | index.css, Title.tsx | Decode px-4 and dark:text-white/75 using the final reference |
| 13 Responsive layout | Navbar.tsx, Services.tsx, Teams.tsx | Predict layouts at 500, 800 and 1300px and compare in browser tools |
| 14 Dark mode | App.tsx, ThemeToggelBtn.tsx | Inspect HTML class and storage before/after a theme click |
| 15 Forms and requests | Footer.tsx, vite.config.ts | Draw the local proxy flow; do not send live test messages without intending to |
| 16 Accessibility | Features.tsx, Footer.tsx | Navigate tabs with keyboard and identify the missing newsletter label |
| 17 Build/deployment | package.json, Vite/Nginx configs | Explain why development proxy behavior is absent from static output |

## 15. Tailwind CSS v4 master reference

This is the final major chapter. It contains the complete extracted utility inventory, compiler-derived CSS, contextual explanations, every class expression, comparisons and troubleshooting. References to additional utilities in comparisons are educational alternatives; they do not claim those alternatives are used in the source.

### 15.1 Tailwind from zero

Tailwind is a utility-first CSS system: small class names each apply a narrow styling behavior, and composition builds a component. React decides which strings are present; Tailwind generates stylesheet rules; the browser's cascade/layout/painting systems apply them. Tailwind does not execute React event handlers.

`@import "tailwindcss"` loads Tailwind's layers/theme/utilities into the Vite CSS pipeline. `@theme { --color-primary: #5044E5; }` defines a theme token; color utilities such as bg-primary, hover:text-primary and focus-visible:outline-primary can reference it. A CSS custom property is a reusable value read through `var(--name)`; it can inherit/cascade rather than being substituted permanently like a JavaScript constant.

`@custom-variant dark (&:where(.dark, .dark *));` replaces the dark variant with a selector matching .dark and its descendants. It does not read OS theme on its own. Modifier prefixes restrict rules by screen width, selector state, or preference media query. `sm:hover:border-b` requires both a minimum width and a hover-capable active hover state.

Spacing uses --spacing=0.25rem. At a 16px root font, one step is 4px: gap-5=1.25rem=20px, px-4=1rem=16px, sm:px-12=3rem=48px, xl:px-40=10rem=160px. Decimal steps such as p-7.5 are supported by the installed v4 compiler. rem is relative to the root element's font size; browser preferences can change actual pixels, so pixel equivalents below are conditional. Percentages also depend on containing blocks, not a universal pixel count.

Square brackets allow arbitrary values or properties. xl:text-[84px] uses an explicit font size, rounded-[10px] an explicit radius, and [mask-image:...] supplies an entire CSS property. Underscores encode spaces where class tokens cannot contain literal spaces.

Conflicting classes are resolved by generated CSS order, layers, importance, selector specificity and active conditions—not simply the order of words in className. A responsive rule applies only when its media query matches. Inherited text can be overridden by a child utility. The global `* {font-weight:500}` is an unlayered author rule; normal unlayered declarations can override layered Tailwind font-weight utilities even when the class name is valid. Inspect the cascade rather than assuming font-bold wins.

### 15.2 Inventory method and scope

The scan covers all current frontend TSX, TS, HTML, CSS and SVG files outside node_modules/dist, including conditional template branches and SVG class attributes. It found **223 distinct class tokens** in **106 expressions**: **216 candidates generate utilities**, and **7 tokens generate no utility** under the installed configuration. The seven are retained and clearly marked instead of pretending they style anything. Whitespace separates tokens: the accidental standalone `75` is documented as a broken-class fragment, not as a legitimate utility. No clsx/cn/class arrays or @apply directives are used in this snapshot.

The dictionary treats responsive/state-prefixed classes as distinct entries. The external sun/moon SVG classes are included for completeness, but their presence in a stylesheet does not imply the host document styles internal elements of externally loaded SVG images. All locations are relative to this README. CSS excerpts come from the installed Tailwind design system using src/index.css; generated @property registration boilerplate is omitted when explaining individual rules. Theme tokens and actual resolved default values appear beneath each rule. Browser dimensions, inheritance and other active rules still determine final computed appearance.

### 15.3 Modifier dictionary

| Modifier | When active / generated condition | Actual example and combination |
|---|---|---|
| sm | width >= 40rem | sm:px-12 replaces horizontal padding from that width upward |
| md | width >= 48rem | md:grid-cols-3 selects three columns; md:text6x1 is invalid |
| lg | width >= 64rem | lg:items-center aligns Footer columns vertically |
| xl | width >= 80rem | xl:text-[84px] sets explicit Hero heading size |
| max-sm | width < 40rem | max-sm:hidden hides Connect; max-sm:fixed positions mobile links |
| max-lg | width < 64rem | max-lg:flex-col stacks Footer columns |
| dark | element matches :where(.dark,.dark *) | dark:bg-gray-900 activates when an ancestor/root has class dark |
| hover | :hover with hover:hover media capability | hover:scale-103 scales to 1.03; sm:hover:border-b combines conditions |
| focus-visible | :focus-visible | focus-visible:outline-primary colors the keyboard-visible tab outline |
| disabled | :disabled | disabled:opacity-50 dims the sending button |
| motion-reduce | prefers-reduced-motion: reduce | motion-reduce:transition-none disables only panel CSS transitions |

No standalone focus:, 2xl:, or focus-within: utility is used. Prefixes can be chained; they do not turn an invalid base utility into a valid one.

### 15.4 Exhaustive class table

| Tailwind Class | Category | CSS Effect | Exact Meaning | Where Used | Why Used |
|---|---|---|---|---|---|
| [`-left-70`](#utility-left-70-3008a869) | Position / Inset | left: calc(var(--spacing) * -70) | Sets left inset to -17.5rem (-280px at 16px root). Negative insets move the positioned decoration beyond that edge. | [src/components/Services.tsx:34](src/components/Services.tsx#L34) | Places navigation or decorative artwork relative to its container. |
| [`-right-40`](#utility-right-40-fc0bb2ea) | Position / Inset | right: calc(var(--spacing) * -40) | Sets right inset to -10rem (-160px at 16px root). Negative insets move the positioned decoration beyond that edge. | [src/components/Hero.tsx:42](src/components/Hero.tsx#L42) | Places navigation or decorative artwork relative to its container. |
| [`-top-0`](#utility-top-0-4fba8fbd) | Position / Inset | top: calc(var(--spacing) * -0) | Sets top inset to -0rem (-0px at 16px root). Negative insets move the positioned decoration beyond that edge. | [src/components/Hero.tsx:42](src/components/Hero.tsx#L42) | Places navigation or decorative artwork relative to its container. |
| [`-top-110`](#utility-top-110-1647561f) | Position / Inset | top: calc(var(--spacing) * -110) | Sets top inset to -27.5rem (-440px at 16px root). Negative insets move the positioned decoration beyond that edge. | [src/components/Services.tsx:34](src/components/Services.tsx#L34) | Places navigation or decorative artwork relative to its container. |
| [`-z-1`](#utility-z-1-beea3c02) | Z-index | z-index: calc(1 * -1) | Sets z-index to -1, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context. | [src/components/Hero.tsx:42](src/components/Hero.tsx#L42), [src/components/Services.tsx:34](src/components/Services.tsx#L34) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`75`](#utility-75-f369cb89) | Invalid fragment | No rule generated | This is the detached suffix of dark:text-white/ followed by whitespace in Hero. It is not a utility. | [src/components/Hero.tsx:31](src/components/Hero.tsx#L31) | No styling effect; retained as a documented source issue. |
| [`[mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]`](#utility-mask-image-linear-gradient-to-bottom-black-70-transparent-100-389aaa8b) | Masking / Arbitrary property | mask-image: linear-gradient(to bottom,black 70%,transparent 100%) | Sets mask-image:linear-gradient(to bottom,black 70%,transparent 100%); alpha retains the top and fades the bottom. | [src/components/Hero.tsx:39](src/components/Hero.tsx#L39) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`absolute`](#utility-absolute-747355bd) | Position | position: absolute | Removes the element from normal flow and positions it against its containing block, usually the nearest positioned ancestor. | [src/components/Hero.tsx:42](src/components/Hero.tsx#L42), [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26), [src/components/Services.tsx:34](src/components/Services.tsx#L34) | Places navigation or decorative artwork relative to its container. |
| [`backdrop-blur-xl`](#utility-backdrop-blur-xl-3da1caa2) | Filters | --tw-backdrop-blur: blur(var(--blur-xl)); -webkit-backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,); backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,) | Blurs pixels behind a translucent element using --blur-xl (24px), distinct from blurring its own text. | [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`bg-clip-text`](#utility-bg-clip-text-3a12d38c) | Background / Typography | background-clip: text | Clips background painting to text glyphs; paired with transparent text to reveal a gradient. | [src/components/Hero.tsx:18](src/components/Hero.tsx#L18), [src/components/Hero.tsx:21](src/components/Hero.tsx#L21), [src/components/Hero.tsx:24](src/components/Hero.tsx#L24) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`bg-gradient-to-r`](#utility-bg-gradient-to-r-d29c5b21) | Background / Gradient | --tw-gradient-position: to right in oklab; background-image: linear-gradient(var(--tw-gradient-stops)) | Builds a rightward linear gradient using Tailwind gradient stop variables and Oklab interpolation. | [src/components/Hero.tsx:18](src/components/Hero.tsx#L18), [src/components/Hero.tsx:21](src/components/Hero.tsx#L21), [src/components/Hero.tsx:24](src/components/Hero.tsx#L24), [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`bg-gray-100`](#utility-bg-gray-100-736d7c58) | Colors / background color | background-color: var(--color-gray-100) | Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/ServiceCard.tsx:33](src/components/ServiceCard.tsx#L33) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`bg-primary`](#utility-bg-primary-0c2864fb) | Colors / background color | background-color: var(--color-primary) | Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Footer.tsx:117](src/components/Footer.tsx#L117), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`bg-primary-dark/10`](#utility-bg-primary-dark-10-50b0e6ac) | Invalid color | No rule generated | No primary-dark color token is defined. The moon SVG includes this token but the compiler emits no rule. | [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1) | No styling effect; retained as a documented source issue. |
| [`bg-slate-50`](#utility-bg-slate-50-02dc7d20) | Colors / background color | background-color: var(--color-slate-50) | Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Footer.tsx:71](src/components/Footer.tsx#L71) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`bg-transparent`](#utility-bg-transparent-8fca9236) | Colors / background color | background-color: transparent | Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Footer.tsx:109](src/components/Footer.tsx#L109) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`bg-white`](#utility-bg-white-7eea8611) | Colors / background color | background-color: var(--color-white) | Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30), [src/components/ServiceCard.tsx:34](src/components/ServiceCard.tsx#L34), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`bg-white/50`](#utility-bg-white-50-2601a3fa) | Colors / background color | background-color: color-mix(in oklab, var(--color-white) 50%, transparent) | Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`blur-2xl`](#utility-blur-2xl-126ae199) | Filters | --tw-blur: blur(var(--blur-2xl)); filter: var(--tw-blur,) var(--tw-brightness,) var(--tw-contrast,) var(--tw-grayscale,) var(--tw-hue-rotate,) var(--tw-invert,) var(--tw-saturate,) var(--tw-sepia,) var(--tw-drop-shadow,) | Blurs the element itself using --blur-2xl (40px), softening the colored glow. | [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`border`](#utility-border-4f1a55de) | Border | border-style: var(--tw-border-style); border-width: 1px | Sets a 1px border using the active border style/color; color is supplied separately. | [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1), [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/Footer.tsx:109](src/components/Footer.tsx#L109), [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55), [src/components/ThemeToggelBtn.tsx:30](src/components/ThemeToggelBtn.tsx#L30), [src/components/ThemeToggelBtn.tsx:31](src/components/ThemeToggelBtn.tsx#L31) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`border-gray-100`](#utility-border-gray-100-0b068784) | Colors / border color | border-color: var(--color-gray-100) | Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`border-gray-200`](#utility-border-gray-200-5ec8a83f) | Colors / border color | border-color: var(--color-gray-200) | Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`border-gray-300`](#utility-border-gray-300-dceeb225) | Colors / border color | border-color: var(--color-gray-300) | Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Footer.tsx:109](src/components/Footer.tsx#L109), [src/components/Footer.tsx:130](src/components/Footer.tsx#L130) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`border-gray-500`](#utility-border-gray-500-5ed98f22) | Colors / border color | border-color: var(--color-gray-500) | Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/ThemeToggelBtn.tsx:30](src/components/ThemeToggelBtn.tsx#L30), [src/components/ThemeToggelBtn.tsx:31](src/components/ThemeToggelBtn.tsx#L31) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`border-indigo-500/15`](#utility-border-indigo-500-15-39b521f9) | Colors / border color | border-color: color-mix(in oklab, var(--color-indigo-500) 15%, transparent) | Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`border-white/15`](#utility-border-white-15-07b385a4) | Colors / border color | border-color: color-mix(in oklab, var(--color-white) 15%, transparent) | Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`bottom-0`](#utility-bottom-0-30150dd0) | Position / Inset | bottom: calc(var(--spacing) * 0) | Sets bottom inset to 0rem (0px at 16px root). Negative insets move the positioned decoration beyond that edge. | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Places navigation or decorative artwork relative to its container. |
| [`col-start-1`](#utility-col-start-1-20cb9e4e) | Grid | grid-column-start: 1 | Starts the grid item at column line 1. With row-start-1, both audience panels share a cell. | [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`cursor-pointer`](#utility-cursor-pointer-d2fa8848) | Interaction | cursor: pointer | Requests a pointing-hand pointer over the element. It does not add a click handler or keyboard behavior. | [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1), [src/components/Footer.tsx:117](src/components/Footer.tsx#L117), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`dark:bg-[#090F1C]`](#utility-dark-bg-090f1c-fb289554) | Colors / background color | background-color: #090F1C | Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/App.tsx:18](src/App.tsx#L18) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:bg-gray-700`](#utility-dark-bg-gray-700-adc5972f) | Colors / background color | background-color: var(--color-gray-700) | Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/ServiceCard.tsx:33](src/components/ServiceCard.tsx#L33) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:bg-gray-900`](#utility-dark-bg-gray-900-9aeeca6f) | Colors / background color | background-color: var(--color-gray-900) | Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/Footer.tsx:71](src/components/Footer.tsx#L71), [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30), [src/components/ServiceCard.tsx:34](src/components/ServiceCard.tsx#L34), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:bg-gray-900/70`](#utility-dark-bg-gray-900-70-2279f3fb) | Colors / background color | background-color: color-mix(in oklab, var(--color-gray-900) 70%, transparent) | Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:border-gray-500`](#utility-dark-border-gray-500-3ad6e987) | Colors / border color | border-color: var(--color-gray-500) | Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Footer.tsx:109](src/components/Footer.tsx#L109) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:border-gray-600`](#utility-dark-border-gray-600-09f1b172) | Colors / border color | border-color: var(--color-gray-600) | Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Footer.tsx:130](src/components/Footer.tsx#L130), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:border-gray-700`](#utility-dark-border-gray-700-51ebc0fe) | Colors / border color | border-color: var(--color-gray-700) | Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:drop-shadow-xl`](#utility-dark-drop-shadow-xl-d684564d) | Filters / Shadow | --tw-drop-shadow-size: drop-shadow(0 9px 7px var(--tw-drop-shadow-color, rgb(0 0 0 / 0.1))); --tw-drop-shadow: drop-shadow(var(--drop-shadow-xl)); filter: var(--tw-blur,) var(--tw-brightness,) var(--tw-contrast,) var(--tw-grayscale,) var(--tw-hue-rotate,) var(--tw-invert,) var(--tw-saturate,) var(--tw-sepia,) var(--tw-drop-shadow,) | Applies filter drop shadows following image alpha rather than the rectangular element box. | [src/components/TrustedBy.tsx:26](src/components/TrustedBy.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`dark:hidden`](#utility-dark-hidden-45312221) | Display | display: none | Sets display:none, removing the element box from layout and normal accessibility exposure. | [src/components/Services.tsx:34](src/components/Services.tsx#L34) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`dark:hover:text-white`](#utility-dark-hover-text-white-f1442712) | Colors / text color | color: var(--color-white) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Features.tsx:44](src/components/Features.tsx#L44) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:shadow-white/10`](#utility-dark-shadow-white-10-fdbc0b65) | Colors / box-shadow color | --tw-shadow-color: color-mix(in oklab, color-mix(in oklab, var(--color-white) 10%, transparent) var(--tw-shadow-alpha), transparent) | Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:shadow-white/5`](#utility-dark-shadow-white-5-827980f7) | Colors / box-shadow color | --tw-shadow-color: color-mix(in oklab, color-mix(in oklab, var(--color-white) 5%, transparent) var(--tw-shadow-alpha), transparent) | Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:text-gray-200`](#utility-dark-text-gray-200-dc9703ee) | Colors / text color | color: var(--color-gray-200) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Footer.tsx:109](src/components/Footer.tsx#L109), [src/components/TandC.tsx:35](src/components/TandC.tsx#L35) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:text-gray-400`](#utility-dark-text-gray-400-f7063e19) | Colors / text color | color: var(--color-gray-400) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Footer.tsx:80](src/components/Footer.tsx#L80), [src/components/Footer.tsx:97](src/components/Footer.tsx#L97), [src/components/TandC.tsx:29](src/components/TandC.tsx#L29) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:text-white`](#utility-dark-text-white-11f4aa41) | Colors / text color | color: var(--color-white) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/TandC.tsx:25](src/components/TandC.tsx#L25), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:text-white/`](#utility-dark-text-white-4359529d) | Invalid fragment | No rule generated | The opacity suffix is missing because the source line breaks before 75. No dark text-color rule is generated. | [src/components/Hero.tsx:31](src/components/Hero.tsx#L31) | No styling effect; retained as a documented source issue. |
| [`dark:text-white/75`](#utility-dark-text-white-75-017a0c08) | Colors / text color | color: color-mix(in oklab, var(--color-white) 75%, transparent) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Title.tsx:25](src/components/Title.tsx#L25) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`dark:text-white/80`](#utility-dark-text-white-80-153e38d7) | Colors / text color | color: color-mix(in oklab, var(--color-white) 80%, transparent) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`disabled:opacity-50`](#utility-disabled-opacity-50-4600b773) | Opacity | opacity: 50% | Sets opacity to 0.5 (50%); affects compositing of the whole element/subtree, not DOM presence or layout. | [src/components/Footer.tsx:117](src/components/Footer.tsx#L117) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`duration-200`](#utility-duration-200-10e9f177) | Transitions | --tw-duration: 200ms; transition-duration: 200ms | Sets transition duration to 200ms (0.2s). This controls CSS transitions, not Motion transition.duration props. | [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92) | Animates CSS state changes or respects the reduced-motion preference. |
| [`duration-400`](#utility-duration-400-9a45fe27) | Transitions | --tw-duration: 400ms; transition-duration: 400ms | Sets transition duration to 400ms (0.4s). This controls CSS transitions, not Motion transition.duration props. | [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Animates CSS state changes or respects the reduced-motion preference. |
| [`duration-500`](#utility-duration-500-cd4b2249) | Transitions | --tw-duration: 500ms; transition-duration: 500ms | Sets transition duration to 500ms (0.5s). This controls CSS transitions, not Motion transition.duration props. | [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | Animates CSS state changes or respects the reduced-motion preference. |
| [`ease-in-out`](#utility-ease-in-out-16c2539d) | Transitions | --tw-ease: var(--ease-in-out); transition-timing-function: var(--ease-in-out) | Sets the standard in-out cubic-bezier timing function for transitions. | [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92) | Animates CSS state changes or respects the reduced-motion preference. |
| [`flex`](#utility-flex-222f930b) | Display / Flexbox | display: flex | Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it. | [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/Footer.tsx:102](src/components/Footer.tsx#L102), [src/components/Footer.tsx:137](src/components/Footer.tsx#L137), [src/components/Footer.tsx:140](src/components/Footer.tsx#L140), [src/components/Footer.tsx:74](src/components/Footer.tsx#L74), [src/components/Footer.tsx:85](src/components/Footer.tsx#L85), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26), [src/components/Navbar.tsx:36](src/components/Navbar.tsx#L36), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/TandC.tsx:35](src/components/TandC.tsx#L35), [src/components/TandC.tsx:42](src/components/TandC.tsx#L42), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55), [src/components/Title.tsx:12](src/components/Title.tsx#L12), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13), [src/components/TrustedBy.tsx:19](src/components/TrustedBy.tsx#L19) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`flex-1`](#utility-flex-1-7bd5bab6) | Flexbox | flex: 1 | Uses flex:1 so the item grows and shrinks to share available main-axis space. | [src/components/ServiceCard.tsx:37](src/components/ServiceCard.tsx#L37), [src/components/Teams.tsx:21](src/components/Teams.tsx#L21), [src/components/Teams.tsx:30](src/components/Teams.tsx#L30), [src/components/Teams.tsx:39](src/components/Teams.tsx#L39), [src/components/Teams.tsx:48](src/components/Teams.tsx#L48), [src/components/Teams.tsx:57](src/components/Teams.tsx#L57) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`flex-col`](#utility-flex-col-302c0d12) | Flexbox | flex-direction: column | Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis. | [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/Title.tsx:12](src/components/Title.tsx#L12), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`flex-wrap`](#utility-flex-wrap-faa8a23c) | Flexbox | flex-wrap: wrap | Allows flex items to continue onto another line when the main-axis space is insufficient. | [src/components/Footer.tsx:137](src/components/Footer.tsx#L137), [src/components/TandC.tsx:42](src/components/TandC.tsx#L42) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`focus-visible:outline-2`](#utility-focus-visible-outline-2-40e9690f) | Focus outline | outline-style: var(--tw-outline-style); outline-width: 2px | Sets a 2px outline width and solid style; outlines do not reserve layout space. | [src/components/Features.tsx:44](src/components/Features.tsx#L44) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`focus-visible:outline-offset-2`](#utility-focus-visible-outline-offset-2-3910657f) | Focus outline | outline-offset: 2px | Offsets the outline 2px away from the border edge. | [src/components/Features.tsx:44](src/components/Features.tsx#L44) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`focus-visible:outline-primary`](#utility-focus-visible-outline-primary-2b1c7d88) | Colors / outline color | outline-color: var(--color-primary) | Sets the outline color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Features.tsx:44](src/components/Features.tsx#L44) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`font-blod`](#utility-font-blod-365e502d) | Invalid typography | No rule generated | Misspelling of font-bold in ServiceCard; no font weight is generated. | [src/components/ServiceCard.tsx:38](src/components/ServiceCard.tsx#L38) | No styling effect; retained as a documented source issue. |
| [`font-bold`](#utility-font-bold-06707103) | Typography | --tw-font-weight: var(--font-weight-bold); font-weight: var(--font-weight-bold) | Requests font-weight:700 using --font-weight-bold, subject to the unlayered universal 500 rule. | [src/components/TandC.tsx:25](src/components/TandC.tsx#L25), [src/components/Teams.tsx:22](src/components/Teams.tsx#L22), [src/components/Teams.tsx:31](src/components/Teams.tsx#L31), [src/components/Teams.tsx:40](src/components/Teams.tsx#L40), [src/components/Teams.tsx:49](src/components/Teams.tsx#L49), [src/components/Teams.tsx:58](src/components/Teams.tsx#L58) | Establishes hierarchy/readability for the linked text. |
| [`font-medium`](#utility-font-medium-daaac3fb) | Typography | --tw-font-weight: var(--font-weight-medium); font-weight: var(--font-weight-medium) | Requests font-weight:500 using --font-weight-medium. The global universal rule also sets 500. | [src/components/Hero.tsx:17](src/components/Hero.tsx#L17), [src/components/Hero.tsx:31](src/components/Hero.tsx#L31), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Title.tsx:21](src/components/Title.tsx#L21) | Establishes hierarchy/readability for the linked text. |
| [`font-semibold`](#utility-font-semibold-87e86ce3) | Typography | --tw-font-weight: var(--font-weight-semibold); font-weight: var(--font-weight-semibold) | Requests font-weight:600 using --font-weight-semibold, subject to the unlayered universal 500 rule. | [src/components/Footer.tsx:98](src/components/Footer.tsx#L98), [src/components/TandC.tsx:21](src/components/TandC.tsx#L21), [src/components/TrustedBy.tsx:17](src/components/TrustedBy.tsx#L17) | Establishes hierarchy/readability for the linked text. |
| [`from-[#2563EB]`](#utility-from-2563eb-8c92d137) | Colors / Gradient | --tw-gradient-from: #2563EB; --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position)) | Sets the starting gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Hero.tsx:21](src/components/Hero.tsx#L21) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`from-[#5044E5]`](#utility-from-5044e5-a98a1040) | Colors / Gradient | --tw-gradient-from: #5044E5; --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position)) | Sets the starting gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Hero.tsx:18](src/components/Hero.tsx#L18), [src/components/Hero.tsx:24](src/components/Hero.tsx#L24) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`from-blur-500`](#utility-from-blur-500-667c81f6) | Invalid gradient color | No rule generated | blur-500 is not a defined color palette name, so no starting gradient color is generated. | [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | No styling effect; retained as a documented source issue. |
| [`gap-10`](#utility-gap-10-aacb6183) | Spacing | gap: calc(var(--spacing) * 10) | Sets gap between direct flex/grid items to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem). | [src/components/Footer.tsx:74](src/components/Footer.tsx#L74), [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30) | Controls the spacing of the actual elements at the linked expressions. |
| [`gap-2`](#utility-gap-2-07456948) | Spacing | gap: calc(var(--spacing) * 2) | Sets gap between direct flex/grid items to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem). | [src/components/Footer.tsx:102](src/components/Footer.tsx#L102), [src/components/Navbar.tsx:36](src/components/Navbar.tsx#L36), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40) | Controls the spacing of the actual elements at the linked expressions. |
| [`gap-3`](#utility-gap-3-d7db3451) | Spacing | gap: calc(var(--spacing) * 3) | Sets gap between direct flex/grid items to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem). | [src/components/TandC.tsx:35](src/components/TandC.tsx#L35), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13) | Controls the spacing of the actual elements at the linked expressions. |
| [`gap-4`](#utility-gap-4-90fc3ec3) | Spacing | gap: calc(var(--spacing) * 4) | Sets gap between direct flex/grid items to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem). | [src/components/Footer.tsx:137](src/components/Footer.tsx#L137), [src/components/Footer.tsx:140](src/components/Footer.tsx#L140), [src/components/Services.tsx:38](src/components/Services.tsx#L38), [src/components/TandC.tsx:42](src/components/TandC.tsx#L42) | Controls the spacing of the actual elements at the linked expressions. |
| [`gap-5`](#utility-gap-5-9f9763f3) | Spacing | gap: calc(var(--spacing) * 5) | Sets gap between direct flex/grid items to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem). | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26), [src/components/Teams.tsx:16](src/components/Teams.tsx#L16), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Controls the spacing of the actual elements at the linked expressions. |
| [`gap-6`](#utility-gap-6-8c7e0067) | Spacing | gap: calc(var(--spacing) * 6) | Sets gap between direct flex/grid items to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem). | [src/components/Hero.tsx:10](src/components/Hero.tsx#L10) | Controls the spacing of the actual elements at the linked expressions. |
| [`gap-7`](#utility-gap-7-cc30d00b) | Spacing | gap: calc(var(--spacing) * 7) | Sets gap between direct flex/grid items to 1.75rem (28px with a 16px root). Numeric scale is 7 × --spacing (0.25rem). | [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/Title.tsx:12](src/components/Title.tsx#L12) | Controls the spacing of the actual elements at the linked expressions. |
| [`gap-8`](#utility-gap-8-a4070693) | Spacing | gap: calc(var(--spacing) * 8) | Sets gap between direct flex/grid items to 2rem (32px with a 16px root). Numeric scale is 8 × --spacing (0.25rem). | [src/components/Footer.tsx:85](src/components/Footer.tsx#L85) | Controls the spacing of the actual elements at the linked expressions. |
| [`grid`](#utility-grid-0f2a693e) | Display / Grid | display: grid | Creates a two-dimensional grid; direct children can be placed into columns and rows. | [src/components/Features.tsx:56](src/components/Features.tsx#L56), [src/components/Services.tsx:38](src/components/Services.tsx#L38), [src/components/Teams.tsx:16](src/components/Teams.tsx#L16) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`grid-cols-1`](#utility-grid-cols-1-3f2a1f2e) | Grid | grid-template-columns: repeat(1, minmax(0, 1fr)) | Defines 1 equal flexible tracks with repeat(1,minmax(0,1fr)); grid display must also be active. | [src/components/Services.tsx:38](src/components/Services.tsx#L38) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`grid-cols-5`](#utility-grid-cols-5-310b99a6) | Grid | grid-template-columns: repeat(5, minmax(0, 1fr)) | Defines 5 equal flexible tracks with repeat(5,minmax(0,1fr)); grid display must also be active. | [src/components/Teams.tsx:16](src/components/Teams.tsx#L16) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`h-12`](#utility-h-12-2bf5d58a) | Sizing | height: calc(var(--spacing) * 12) | Sets height to 3rem (48px with 16px root), using 12 spacing units. | [src/components/Teams.tsx:20](src/components/Teams.tsx#L20), [src/components/Teams.tsx:29](src/components/Teams.tsx#L29), [src/components/Teams.tsx:38](src/components/Teams.tsx#L38), [src/components/Teams.tsx:47](src/components/Teams.tsx#L47), [src/components/Teams.tsx:56](src/components/Teams.tsx#L56) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`h-8.5`](#utility-h-8-5-6b5228d9) | Sizing | height: calc(var(--spacing) * 8.5) | Sets height to 2.125rem (34px with 16px root), using 8.5 spacing units. | [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`h-[300px]`](#utility-h-300px-43c59226) | Sizing / Arbitrary value | height: 300px | Sets height to exactly 300px; here the glow uses a 300×300px box. | [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`h-auto`](#utility-h-auto-a66e9985) | Height | height: auto | Lets browser automatic sizing determine height, retaining image ratio when width is constrained. | [src/components/TrustedBy.tsx:26](src/components/TrustedBy.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`h-full`](#utility-h-full-57c930dc) | Height | height: 100% | Sets height:100%; percentage height resolution depends on the containing block. | [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`hover:m-0.5`](#utility-hover-m-0-5-90baa335) | Spacing | margin: calc(var(--spacing) * 0.5) | Sets margin on all sides to 0.125rem (2px with a 16px root). Numeric scale is 0.5 × --spacing (0.25rem). | [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30) | Controls the spacing of the actual elements at the linked expressions. |
| [`hover:p-7.5`](#utility-hover-p-7-5-6edd233d) | Spacing | padding: calc(var(--spacing) * 7.5) | Sets padding on all sides to 1.875rem (30px with a 16px root). Numeric scale is 7.5 × --spacing (0.25rem). | [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30) | Controls the spacing of the actual elements at the linked expressions. |
| [`hover:scale-103`](#utility-hover-scale-103-a62e3b44) | Transforms | --tw-scale-x: 103%; --tw-scale-y: 103%; --tw-scale-z: 103%; scale: var(--tw-scale-x) var(--tw-scale-y) | Scales the painted box to 103% on each axis without reserving extra layout space; neighboring content can be visually overlapped. | [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`hover:text-gray-900`](#utility-hover-text-gray-900-a255a0c4) | Colors / text color | color: var(--color-gray-900) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Features.tsx:44](src/components/Features.tsx#L44) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`hover:text-primary`](#utility-hover-text-primary-b443f387) | Colors / text color | color: var(--color-primary) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Footer.tsx:86](src/components/Footer.tsx#L86), [src/components/Footer.tsx:87](src/components/Footer.tsx#L87), [src/components/Footer.tsx:88](src/components/Footer.tsx#L88), [src/components/Footer.tsx:89](src/components/Footer.tsx#L89) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`inline-flex`](#utility-inline-flex-12330685) | Display / Flexbox | display: inline-flex | Creates a flex container participating as an inline-level box, fitting a compact call-to-action. | [src/components/TandC.tsx:45](src/components/TandC.tsx#L45) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`items-center`](#utility-items-center-71556df3) | Flexbox / Grid alignment | align-items: center | Sets align-items:center on the cross axis of a flex container or block axis of grid items. | [src/components/Footer.tsx:140](src/components/Footer.tsx#L140), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Navbar.tsx:36](src/components/Navbar.tsx#L36), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/TandC.tsx:42](src/components/TandC.tsx#L42), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55), [src/components/Title.tsx:12](src/components/Title.tsx#L12), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13), [src/components/TrustedBy.tsx:19](src/components/TrustedBy.tsx#L19) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`justify-between`](#utility-justify-between-32c92bb1) | Flexbox / Grid alignment | justify-content: space-between | Distributes remaining main-axis space between items, keeping edge items at opposite ends. | [src/components/Footer.tsx:140](src/components/Footer.tsx#L140), [src/components/Footer.tsx:74](src/components/Footer.tsx#L74), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/TandC.tsx:42](src/components/TandC.tsx#L42) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`justify-center`](#utility-justify-center-a503dd37) | Flexbox / Grid alignment | justify-content: center | Centers content along the flex main axis (or grid inline axis when extra track-space exists). | [src/components/Footer.tsx:137](src/components/Footer.tsx#L137), [src/components/TrustedBy.tsx:19](src/components/TrustedBy.tsx#L19) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`lg:items-center`](#utility-lg-items-center-0278e38d) | Flexbox / Grid alignment | align-items: center | Sets align-items:center on the cross axis of a flex container or block axis of grid items. | [src/components/Footer.tsx:74](src/components/Footer.tsx#L74) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`lg:px-24`](#utility-lg-px-24-a76ae3c5) | Spacing | padding-inline: calc(var(--spacing) * 24) | Sets horizontal/logical inline padding to 6rem (96px with a 16px root). Numeric scale is 24 × --spacing (0.25rem). | [src/components/Features.tsx:16](src/components/Features.tsx#L16), [src/components/Footer.tsx:71](src/components/Footer.tsx#L71), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13) | Controls the spacing of the actual elements at the linked expressions. |
| [`m-2`](#utility-m-2-8ae2a410) | Spacing | margin: calc(var(--spacing) * 2) | Sets margin on all sides to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem). | [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/ServiceCard.tsx:34](src/components/ServiceCard.tsx#L34) | Controls the spacing of the actual elements at the linked expressions. |
| [`max-lg:flex-col`](#utility-max-lg-flex-col-5f2dd7d8) | Flexbox | flex-direction: column | Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis. | [src/components/Footer.tsx:74](src/components/Footer.tsx#L74) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`max-sm:bg-primary`](#utility-max-sm-bg-primary-0d8e7f1b) | Colors / background color | background-color: var(--color-primary) | Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`max-sm:fixed`](#utility-max-sm-fixed-7e9b1dad) | Position | position: fixed | Positions outside normal flow, normally relative to the viewport; transformed ancestors can establish another containing block. | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Places navigation or decorative artwork relative to its container. |
| [`max-sm:flex-col`](#utility-max-sm-flex-col-22b63eb6) | Flexbox | flex-direction: column | Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis. | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`max-sm:h-full`](#utility-max-sm-h-full-939c3a6d) | Height | height: 100% | Sets height:100%; percentage height resolution depends on the containing block. | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`max-sm:hidden`](#utility-max-sm-hidden-98fd763e) | Display | display: none | Sets display:none, removing the element box from layout and normal accessibility exposure. | [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`max-sm:min-h-screen`](#utility-max-sm-min-h-screen-c3888ed1) | Height | min-height: 100vh | Sets min-height:100vh; mobile browser viewport behavior can affect the visible result. | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`max-sm:pl-10`](#utility-max-sm-pl-10-823e76f8) | Spacing | padding-left: calc(var(--spacing) * 10) | Sets left padding to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem). | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Controls the spacing of the actual elements at the linked expressions. |
| [`max-sm:pt-20`](#utility-max-sm-pt-20-ffc0b771) | Spacing | padding-top: calc(var(--spacing) * 20) | Sets top padding to 5rem (80px with a 16px root). Numeric scale is 20 × --spacing (0.25rem). | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Controls the spacing of the actual elements at the linked expressions. |
| [`max-sm:text-white`](#utility-max-sm-text-white-ddff3a6a) | Colors / text color | color: var(--color-white) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`max-sm:w-60`](#utility-max-sm-w-60-548e6450) | Sizing | width: calc(var(--spacing) * 60) | Sets width to 15rem (240px with 16px root), using 60 spacing units. | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`max-w-24`](#utility-max-w-24-c257e4de) | Sizing | max-width: calc(var(--spacing) * 24) | Sets maximum width to 6rem (96px with 16px root), using 24 spacing units. | [src/components/ServiceCard.tsx:34](src/components/ServiceCard.tsx#L34) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`max-w-4/5`](#utility-max-w-4-5-3fdaa9b9) | Width | max-width: calc(4 / 5 * 100%) | Sets max-width:80% of its containing block. | [src/components/Hero.tsx:31](src/components/Hero.tsx#L31) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`max-w-4xl`](#utility-max-w-4xl-0b7e63b9) | Width | max-width: var(--container-4xl) | Caps maximum width using --container-4xl=56rem; works together with w-full rather than forcing the viewport width. | [src/components/Features.tsx:17](src/components/Features.tsx#L17), [src/components/TrustedBy.tsx:26](src/components/TrustedBy.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`max-w-5xl`](#utility-max-w-5xl-0a27f7fe) | Width | max-width: var(--container-5xl) | Caps maximum width using --container-5xl=64rem; works together with w-full rather than forcing the viewport width. | [src/components/Hero.tsx:17](src/components/Hero.tsx#L17) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`max-w-6xl`](#utility-max-w-6xl-fe408d0f) | Width | max-width: var(--container-6xl) | Caps maximum width using --container-6xl=72rem; works together with w-full rather than forcing the viewport width. | [src/components/Hero.tsx:39](src/components/Hero.tsx#L39) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`max-w-lg`](#utility-max-w-lg-98e808fc) | Width | max-width: var(--container-lg) | Caps maximum width using --container-lg=32rem; works together with w-full rather than forcing the viewport width. | [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/Title.tsx:25](src/components/Title.tsx#L25) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`max-w-md`](#utility-max-w-md-7b757444) | Width | max-width: var(--container-md) | Caps maximum width using --container-md=28rem; works together with w-full rather than forcing the viewport width. | [src/components/Footer.tsx:83](src/components/Footer.tsx#L83) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`mb-6`](#utility-mb-6-33e782a0) | Spacing | margin-bottom: calc(var(--spacing) * 6) | Sets bottom margin to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem). | [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/Footer.tsx:99](src/components/Footer.tsx#L99), [src/components/Title.tsx:25](src/components/Title.tsx#L25) | Controls the spacing of the actual elements at the linked expressions. |
| [`md:grid-cols-3`](#utility-md-grid-cols-3-561afbec) | Grid | grid-template-columns: repeat(3, minmax(0, 1fr)) | Defines 3 equal flexible tracks with repeat(3,minmax(0,1fr)); grid display must also be active. | [src/components/Services.tsx:38](src/components/Services.tsx#L38) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`md:text6x1`](#utility-md-text6x1-df0719ba) | Invalid typography | No rule generated | There is no text6x1 utility; this cannot set the intended medium-screen heading size. | [src/components/Hero.tsx:17](src/components/Hero.tsx#L17) | No styling effect; retained as a documented source issue. |
| [`mix-blend-lighten`](#utility-mix-blend-lighten-02508c19) | Compositing | mix-blend-mode: lighten | Uses lighten blending against the backdrop, choosing lighter channel results during compositing. | [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`motion-reduce:transition-none`](#utility-motion-reduce-transition-none-b2ed949e) | Transitions | transition-property: none | Sets transition-property to none, disabling CSS transitions. See emitted CSS for default duration/easing declarations. | [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92) | Animates CSS state changes or respects the reduced-motion preference. |
| [`mt-2`](#utility-mt-2-f28fea81) | Spacing | margin-top: calc(var(--spacing) * 2) | Sets top margin to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem). | [src/components/Footer.tsx:124](src/components/Footer.tsx#L124), [src/components/Footer.tsx:99](src/components/Footer.tsx#L99), [src/components/ServiceCard.tsx:39](src/components/ServiceCard.tsx#L39) | Controls the spacing of the actual elements at the linked expressions. |
| [`mt-20`](#utility-mt-20-74ff1175) | Spacing | margin-top: calc(var(--spacing) * 20) | Sets top margin to 5rem (80px with a 16px root). Numeric scale is 20 × --spacing (0.25rem). | [src/components/Footer.tsx:71](src/components/Footer.tsx#L71) | Controls the spacing of the actual elements at the linked expressions. |
| [`mt-4`](#utility-mt-4-dc1d1f5a) | Spacing | margin-top: calc(var(--spacing) * 4) | Sets top margin to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem). | [src/components/TandC.tsx:25](src/components/TandC.tsx#L25), [src/components/TandC.tsx:29](src/components/TandC.tsx#L29) | Controls the spacing of the actual elements at the linked expressions. |
| [`mt-6`](#utility-mt-6-356df208) | Spacing | margin-top: calc(var(--spacing) * 6) | Sets top margin to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem). | [src/components/TandC.tsx:33](src/components/TandC.tsx#L33) | Controls the spacing of the actual elements at the linked expressions. |
| [`mt-auto`](#utility-mt-auto-930e37ac) | Spacing / Flexbox | margin-top: auto | Uses margin-top:auto, absorbing available vertical flex space above the action row. | [src/components/TandC.tsx:42](src/components/TandC.tsx#L42) | Controls the spacing of the actual elements at the linked expressions. |
| [`mx-auto`](#utility-mx-auto-1752f114) | Spacing | margin-inline: auto | Sets horizontal logical margins to auto; with a constrained width this centers a block. | [src/components/Features.tsx:17](src/components/Features.tsx#L17), [src/components/Features.tsx:21](src/components/Features.tsx#L21) | Controls the spacing of the actual elements at the linked expressions. |
| [`my-6`](#utility-my-6-5e36d9e2) | Spacing | margin-block: calc(var(--spacing) * 6) | Sets vertical/logical block margins to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem). | [src/components/Footer.tsx:130](src/components/Footer.tsx#L130) | Controls the spacing of the actual elements at the linked expressions. |
| [`object-contain`](#utility-object-contain-fa9f409f) | Images | object-fit: contain | Preserves the entire image inside its content box without cropping, potentially leaving spare space. | [src/components/TrustedBy.tsx:26](src/components/TrustedBy.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`object-cover`](#utility-object-cover-6ed49123) | Images | object-fit: cover | Preserves image ratio while filling the image box, cropping excess edges. | [src/components/Teams.tsx:20](src/components/Teams.tsx#L20), [src/components/Teams.tsx:29](src/components/Teams.tsx#L29), [src/components/Teams.tsx:38](src/components/Teams.tsx#L38), [src/components/Teams.tsx:47](src/components/Teams.tsx#L47), [src/components/Teams.tsx:56](src/components/Teams.tsx#L56) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`opacity-0`](#utility-opacity-0-94f91922) | Opacity | opacity: 0% | Sets opacity to 0 (0%); affects compositing of the whole element/subtree, not DOM presence or layout. | [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92), [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`opacity-100`](#utility-opacity-100-65694092) | Opacity | opacity: 100% | Sets opacity to 1 (100%); affects compositing of the whole element/subtree, not DOM presence or layout. | [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`opacity-60`](#utility-opacity-60-5efd07d8) | Opacity | opacity: 60% | Sets opacity to 0.6 (60%); affects compositing of the whole element/subtree, not DOM presence or layout. | [src/components/Teams.tsx:23](src/components/Teams.tsx#L23), [src/components/Teams.tsx:32](src/components/Teams.tsx#L32), [src/components/Teams.tsx:41](src/components/Teams.tsx#L41), [src/components/Teams.tsx:50](src/components/Teams.tsx#L50), [src/components/Teams.tsx:59](src/components/Teams.tsx#L59) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`opacity-70`](#utility-opacity-70-edf5f892) | Opacity | opacity: 70% | Sets opacity to 0.7 (70%); affects compositing of the whole element/subtree, not DOM presence or layout. | [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`outline-none`](#utility-outline-none-b30fc560) | Focus / Accessibility | --tw-outline-style: none; outline-style: none | Sets outline-style:none; it suppresses the ordinary outline rather than supplying an accessible replacement. | [src/components/Footer.tsx:109](src/components/Footer.tsx#L109) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`overflow-hidden`](#utility-overflow-hidden-d5111d0e) | Overflow | overflow: hidden | Clips overflow in both axes; unlike clip, hidden can create a programmatically scrollable container. | [src/components/Features.tsx:54](src/components/Features.tsx#L54), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`overflow-x-clip`](#utility-overflow-x-clip-da69da82) | Overflow | overflow-x: clip | Clips horizontal overflow without establishing a horizontal scroll container. | [src/App.tsx:18](src/App.tsx#L18) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`p-1`](#utility-p-1-1dee6e3e) | Spacing | padding: calc(var(--spacing) * 1) | Sets padding on all sides to 0.25rem (4px with a 16px root). Numeric scale is 1 × --spacing (0.25rem). | [src/components/Features.tsx:21](src/components/Features.tsx#L21) | Controls the spacing of the actual elements at the linked expressions. |
| [`p-1.5`](#utility-p-1-5-73d0224d) | Spacing | padding: calc(var(--spacing) * 1.5) | Sets padding on all sides to 0.375rem (6px with a 16px root). Numeric scale is 1.5 × --spacing (0.25rem). | [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1), [src/components/ThemeToggelBtn.tsx:30](src/components/ThemeToggelBtn.tsx#L30), [src/components/ThemeToggelBtn.tsx:31](src/components/ThemeToggelBtn.tsx#L31) | Controls the spacing of the actual elements at the linked expressions. |
| [`p-3`](#utility-p-3-094f5333) | Spacing | padding: calc(var(--spacing) * 3) | Sets padding on all sides to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem). | [src/components/Footer.tsx:109](src/components/Footer.tsx#L109) | Controls the spacing of the actual elements at the linked expressions. |
| [`p-4`](#utility-p-4-99df8659) | Spacing | padding: calc(var(--spacing) * 4) | Sets padding on all sides to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem). | [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Controls the spacing of the actual elements at the linked expressions. |
| [`p-6`](#utility-p-6-c4328367) | Spacing | padding: calc(var(--spacing) * 6) | Sets padding on all sides to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem). | [src/components/TandC.tsx:19](src/components/TandC.tsx#L19) | Controls the spacing of the actual elements at the linked expressions. |
| [`p-8`](#utility-p-8-c7902d77) | Spacing | padding: calc(var(--spacing) * 8) | Sets padding on all sides to 2rem (32px with a 16px root). Numeric scale is 8 × --spacing (0.25rem). | [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30) | Controls the spacing of the actual elements at the linked expressions. |
| [`pb-3`](#utility-pb-3-17b03732) | Spacing | padding-bottom: calc(var(--spacing) * 3) | Sets bottom padding to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem). | [src/components/Hero.tsx:31](src/components/Hero.tsx#L31) | Controls the spacing of the actual elements at the linked expressions. |
| [`pb-6`](#utility-pb-6-074cda75) | Spacing | padding-bottom: calc(var(--spacing) * 6) | Sets bottom padding to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem). | [src/components/Footer.tsx:137](src/components/Footer.tsx#L137) | Controls the spacing of the actual elements at the linked expressions. |
| [`pointer-events-none`](#utility-pointer-events-none-33228ff7) | Interaction | pointer-events: none | Excludes the element from pointer hit testing; it does not by itself remove keyboard focusability or accessibility exposure. | [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92), [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`pt-10`](#utility-pt-10-182d6134) | Spacing | padding-top: calc(var(--spacing) * 10) | Sets top padding to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem). | [src/components/Footer.tsx:71](src/components/Footer.tsx#L71) | Controls the spacing of the actual elements at the linked expressions. |
| [`pt-30`](#utility-pt-30-acaaae86) | Spacing | padding-top: calc(var(--spacing) * 30) | Sets top padding to 7.5rem (120px with a 16px root). Numeric scale is 30 × --spacing (0.25rem). | [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10) | Controls the spacing of the actual elements at the linked expressions. |
| [`pt-8`](#utility-pt-8-2ab30994) | Spacing | padding-top: calc(var(--spacing) * 8) | Sets top padding to 2rem (32px with a 16px root). Numeric scale is 8 × --spacing (0.25rem). | [src/components/TandC.tsx:42](src/components/TandC.tsx#L42) | Controls the spacing of the actual elements at the linked expressions. |
| [`px-4`](#utility-px-4-9513b396) | Spacing | padding-inline: calc(var(--spacing) * 4) | Sets horizontal/logical inline padding to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem). | [src/components/Features.tsx:16](src/components/Features.tsx#L16), [src/components/Footer.tsx:71](src/components/Footer.tsx#L71), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13) | Controls the spacing of the actual elements at the linked expressions. |
| [`px-5`](#utility-px-5-220ac1a9) | Spacing | padding-inline: calc(var(--spacing) * 5) | Sets horizontal/logical inline padding to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem). | [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45) | Controls the spacing of the actual elements at the linked expressions. |
| [`px-6`](#utility-px-6-25e12400) | Spacing | padding-inline: calc(var(--spacing) * 6) | Sets horizontal/logical inline padding to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem). | [src/components/Footer.tsx:117](src/components/Footer.tsx#L117), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40) | Controls the spacing of the actual elements at the linked expressions. |
| [`py-16`](#utility-py-16-b7f39944) | Spacing | padding-block: calc(var(--spacing) * 16) | Sets vertical/logical block padding to 4rem (64px with a 16px root). Numeric scale is 16 × --spacing (0.25rem). | [src/components/Features.tsx:16](src/components/Features.tsx#L16) | Controls the spacing of the actual elements at the linked expressions. |
| [`py-2`](#utility-py-2-b5edc3ea) | Spacing | padding-block: calc(var(--spacing) * 2) | Sets vertical/logical block padding to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem). | [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45) | Controls the spacing of the actual elements at the linked expressions. |
| [`py-2.5`](#utility-py-2-5-ee09e8f0) | Spacing | padding-block: calc(var(--spacing) * 2.5) | Sets vertical/logical block padding to 0.625rem (10px with a 16px root). Numeric scale is 2.5 × --spacing (0.25rem). | [src/components/Features.tsx:44](src/components/Features.tsx#L44) | Controls the spacing of the actual elements at the linked expressions. |
| [`py-20`](#utility-py-20-1209170a) | Spacing | padding-block: calc(var(--spacing) * 20) | Sets vertical/logical block padding to 5rem (80px with a 16px root). Numeric scale is 20 × --spacing (0.25rem). | [src/components/Hero.tsx:10](src/components/Hero.tsx#L10) | Controls the spacing of the actual elements at the linked expressions. |
| [`py-4`](#utility-py-4-f33d55d2) | Spacing | padding-block: calc(var(--spacing) * 4) | Sets vertical/logical block padding to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem). | [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19) | Controls the spacing of the actual elements at the linked expressions. |
| [`relative`](#utility-relative-d2d9e1f1) | Position | position: relative | Keeps the element in normal flow and establishes a positioning reference for absolute descendants. | [src/App.tsx:18](src/App.tsx#L18), [src/components/Features.tsx:54](src/components/Features.tsx#L54), [src/components/Hero.tsx:38](src/components/Hero.tsx#L38), [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30), [src/components/Services.tsx:31](src/components/Services.tsx#L31) | Places navigation or decorative artwork relative to its container. |
| [`right-0`](#utility-right-0-a74c4477) | Position / Inset | right: calc(var(--spacing) * 0) | Sets right inset to 0rem (0px at 16px root). Negative insets move the positioned decoration beyond that edge. | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Places navigation or decorative artwork relative to its container. |
| [`rounded`](#utility-rounded-01024dee) | Border radius | border-radius: 0.25rem | Uses the default radius token --radius (with fallback 0.25rem in generated CSS). | [src/components/Footer.tsx:109](src/components/Footer.tsx#L109), [src/components/Footer.tsx:117](src/components/Footer.tsx#L117) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`rounded-3xl`](#utility-rounded-3xl-035dbac9) | Border radius | border-radius: var(--radius-3xl) | Uses --radius-3xl, 1.5rem (24px at a 16px root). | [src/components/Features.tsx:54](src/components/Features.tsx#L54), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`rounded-[10px]`](#utility-rounded-10px-d0450b0c) | Border radius / Arbitrary value | border-radius: 10px | Sets exactly 10px corner radius independently of the theme scale. | [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`rounded-full`](#utility-rounded-full-b005d61d) | Border radius | border-radius: calc(infinity * 1px) | Uses a very large radius, producing a circle for equal width/height or a pill for a wide element. | [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1), [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26), [src/components/ServiceCard.tsx:33](src/components/ServiceCard.tsx#L33), [src/components/ServiceCard.tsx:34](src/components/ServiceCard.tsx#L34), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45), [src/components/Teams.tsx:20](src/components/Teams.tsx#L20), [src/components/Teams.tsx:29](src/components/Teams.tsx#L29), [src/components/Teams.tsx:38](src/components/Teams.tsx#L38), [src/components/Teams.tsx:47](src/components/Teams.tsx#L47), [src/components/Teams.tsx:56](src/components/Teams.tsx#L56), [src/components/ThemeToggelBtn.tsx:30](src/components/ThemeToggelBtn.tsx#L30), [src/components/ThemeToggelBtn.tsx:31](src/components/ThemeToggelBtn.tsx#L31) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`rounded-xl`](#utility-rounded-xl-6ad537f2) | Border radius | border-radius: var(--radius-xl) | Uses --radius-xl, 0.75rem (12px at a 16px root). | [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`row-start-1`](#utility-row-start-1-fadce0e7) | Grid | grid-row-start: 1 | Starts the grid item at row line 1; together with col-start-1 it overlays panel layouts. | [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`scroll-mt-24`](#utility-scroll-mt-24-e62f9415) | Spacing | scroll-margin-top: calc(var(--spacing) * 24) | Sets top scroll margin used when scrolling an anchor into view to 6rem (96px with a 16px root). Numeric scale is 24 × --spacing (0.25rem). | [src/components/Features.tsx:16](src/components/Features.tsx#L16) | Controls the spacing of the actual elements at the linked expressions. |
| [`scroll-smooth`](#utility-scroll-smooth-3ee2fceb) | Scrolling | scroll-behavior: smooth | Uses scroll-behavior:smooth for applicable programmatic/hash scrolling; users still control ordinary scrolling. | [index.html:2](index.html#L2) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`shadow-2xl`](#utility-shadow-2xl-5b90a071) | Shadows | --tw-shadow: 0 25px 50px -12px var(--tw-shadow-color, rgb(0 0 0 / 0.25)); box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow) | Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it. | [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`shadow-gray-100`](#utility-shadow-gray-100-fe42011e) | Colors / box-shadow color | --tw-shadow-color: color-mix(in oklab, var(--color-gray-100) var(--tw-shadow-alpha), transparent) | Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`shadow-sm`](#utility-shadow-sm-70acc1d5) | Shadows | --tw-shadow: 0 1px 3px 0 var(--tw-shadow-color, rgb(0 0 0 / 0.1)), 0 1px 2px -1px var(--tw-shadow-color, rgb(0 0 0 / 0.1)); box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow) | Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it. | [src/components/Features.tsx:44](src/components/Features.tsx#L44) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`shadow-xl`](#utility-shadow-xl-dd3cce62) | Shadows | --tw-shadow: 0 20px 25px -5px var(--tw-shadow-color, rgb(0 0 0 / 0.1)), 0 8px 10px -6px var(--tw-shadow-color, rgb(0 0 0 / 0.1)); box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow) | Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it. | [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`size-8.5`](#utility-size-8-5-2209fa7c) | Sizing | width: calc(var(--spacing) * 8.5); height: calc(var(--spacing) * 8.5) | Sets both width and height to 2.125rem (34px with 16px root), using 8.5 spacing units. | [src/components/ThemeToggelBtn.tsx:30](src/components/ThemeToggelBtn.tsx#L30), [src/components/ThemeToggelBtn.tsx:31](src/components/ThemeToggelBtn.tsx#L31) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`sm:gap-4`](#utility-sm-gap-4-aad2ebb9) | Spacing | gap: calc(var(--spacing) * 4) | Sets gap between direct flex/grid items to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem). | [src/components/Navbar.tsx:36](src/components/Navbar.tsx#L36) | Controls the spacing of the actual elements at the linked expressions. |
| [`sm:hover:border-b`](#utility-sm-hover-border-b-990771ad) | Border | border-bottom-style: var(--tw-border-style); border-bottom-width: 1px | Sets only the bottom border to 1px, used for a hover underline-like border. | [src/components/Navbar.tsx:31](src/components/Navbar.tsx#L31), [src/components/Navbar.tsx:32](src/components/Navbar.tsx#L32), [src/components/Navbar.tsx:33](src/components/Navbar.tsx#L33), [src/components/Navbar.tsx:34](src/components/Navbar.tsx#L34) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`sm:items-center`](#utility-sm-items-center-0a545249) | Flexbox / Grid alignment | align-items: center | Sets align-items:center on the cross axis of a flex container or block axis of grid items. | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`sm:justify-between`](#utility-sm-justify-between-fc4cd156) | Flexbox / Grid alignment | justify-content: space-between | Distributes remaining main-axis space between items, keeping edge items at opposite ends. | [src/components/Footer.tsx:137](src/components/Footer.tsx#L137) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`sm:m-4`](#utility-sm-m-4-89ae7e01) | Spacing | margin: calc(var(--spacing) * 4) | Sets margin on all sides to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem). | [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22) | Controls the spacing of the actual elements at the linked expressions. |
| [`sm:max-w-lg`](#utility-sm-max-w-lg-9b16f7b0) | Width | max-width: var(--container-lg) | Caps maximum width using --container-lg=32rem; works together with w-full rather than forcing the viewport width. | [src/components/Hero.tsx:31](src/components/Hero.tsx#L31) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`sm:mt-40`](#utility-sm-mt-40-e0a407ea) | Spacing | margin-top: calc(var(--spacing) * 40) | Sets top margin to 10rem (160px with a 16px root). Numeric scale is 40 × --spacing (0.25rem). | [src/components/Footer.tsx:71](src/components/Footer.tsx#L71) | Controls the spacing of the actual elements at the linked expressions. |
| [`sm:p-10`](#utility-sm-p-10-b5743598) | Spacing | padding: calc(var(--spacing) * 10) | Sets padding on all sides to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem). | [src/components/TandC.tsx:19](src/components/TandC.tsx#L19) | Controls the spacing of the actual elements at the linked expressions. |
| [`sm:pt-10`](#utility-sm-pt-10-b0830b78) | Spacing | padding-top: calc(var(--spacing) * 10) | Sets top padding to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem). | [src/components/Footer.tsx:71](src/components/Footer.tsx#L71) | Controls the spacing of the actual elements at the linked expressions. |
| [`sm:px-10`](#utility-sm-px-10-8107275a) | Spacing | padding-inline: calc(var(--spacing) * 10) | Sets horizontal/logical inline padding to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem). | [src/components/Footer.tsx:71](src/components/Footer.tsx#L71) | Controls the spacing of the actual elements at the linked expressions. |
| [`sm:px-12`](#utility-sm-px-12-a3036aa3) | Spacing | padding-inline: calc(var(--spacing) * 12) | Sets horizontal/logical inline padding to 3rem (48px with a 16px root). Numeric scale is 12 × --spacing (0.25rem). | [src/components/Features.tsx:16](src/components/Features.tsx#L16), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13) | Controls the spacing of the actual elements at the linked expressions. |
| [`sm:text-5xl`](#utility-sm-text-5xl-9c99a471) | Typography | font-size: var(--text-5xl); line-height: var(--tw-leading, var(--text-5xl--line-height)) | Sets font-size:3rem with default line-height:1 (subject to an explicit leading utility). | [src/components/Hero.tsx:17](src/components/Hero.tsx#L17), [src/components/Title.tsx:21](src/components/Title.tsx#L21) | Establishes hierarchy/readability for the linked text. |
| [`sm:text-lg`](#utility-sm-text-lg-8726703f) | Typography | font-size: var(--text-lg); line-height: var(--tw-leading, var(--text-lg--line-height)) | Sets font-size:1.125rem with default line-height:1.75rem (subject to an explicit leading utility). | [src/components/Hero.tsx:31](src/components/Hero.tsx#L31) | Establishes hierarchy/readability for the linked text. |
| [`sm:text-sm`](#utility-sm-text-sm-e7acee1e) | Typography | font-size: var(--text-sm); line-height: var(--tw-leading, var(--text-sm--line-height)) | Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility). | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Establishes hierarchy/readability for the linked text. |
| [`sm:w-40`](#utility-sm-w-40-c30f8e75) | Sizing | width: calc(var(--spacing) * 40) | Sets width to 10rem (160px with 16px root), using 40 spacing units. | [src/components/Navbar.tsx:24](src/components/Navbar.tsx#L24) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`sm:w-44`](#utility-sm-w-44-433afda6) | Sizing | width: calc(var(--spacing) * 44) | Sets width to 11rem (176px with 16px root), using 44 spacing units. | [src/components/Footer.tsx:82](src/components/Footer.tsx#L82) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`space-y-3`](#utility-space-y-3-b8ceaab1) | Spacing | --tw-space-y-reverse: 0; margin-block-start: calc(calc(var(--spacing) * 3) * var(--tw-space-y-reverse)); margin-block-end: calc(calc(var(--spacing) * 3) * calc(1 - var(--tw-space-y-reverse))) | Sets vertical spacing between successive non-hidden direct children to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem). | [src/components/TandC.tsx:33](src/components/TandC.tsx#L33) | Controls the spacing of the actual elements at the linked expressions. |
| [`space-y-5`](#utility-space-y-5-3d231851) | Spacing | --tw-space-y-reverse: 0; margin-block-start: calc(calc(var(--spacing) * 5) * var(--tw-space-y-reverse)); margin-block-end: calc(calc(var(--spacing) * 5) * calc(1 - var(--tw-space-y-reverse))) | Sets vertical spacing between successive non-hidden direct children to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem). | [src/components/Footer.tsx:80](src/components/Footer.tsx#L80) | Controls the spacing of the actual elements at the linked expressions. |
| [`sticky`](#utility-sticky-964a9431) | Position | position: sticky | Participates in normal flow but sticks at its inset threshold inside its scroll/containing constraints. | [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19) | Places navigation or decorative artwork relative to its container. |
| [`text-3xl`](#utility-text-3xl-08bcbbaf) | Typography | font-size: var(--text-3xl); line-height: var(--tw-leading, var(--text-3xl--line-height)) | Sets font-size:1.875rem with default line-height:2.25rem (subject to an explicit leading utility). | [src/components/TandC.tsx:25](src/components/TandC.tsx#L25), [src/components/Title.tsx:21](src/components/Title.tsx#L21) | Establishes hierarchy/readability for the linked text. |
| [`text-4xl`](#utility-text-4xl-d2c47719) | Typography | font-size: var(--text-4xl); line-height: var(--tw-leading, var(--text-4xl--line-height)) | Sets font-size:2.25rem with default line-height:2.5rem (subject to an explicit leading utility). | [src/components/Hero.tsx:17](src/components/Hero.tsx#L17) | Establishes hierarchy/readability for the linked text. |
| [`text-blue-600`](#utility-text-blue-600-74cb385d) | Colors / text color | color: var(--color-blue-600) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/TandC.tsx:21](src/components/TandC.tsx#L21), [src/components/TandC.tsx:36](src/components/TandC.tsx#L36) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`text-center`](#utility-text-center-05ab1244) | Typography | text-align: center | Aligns inline text content centrally inside its block; does not center the block itself. | [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Title.tsx:25](src/components/Title.tsx#L25) | Establishes hierarchy/readability for the linked text. |
| [`text-gray-200`](#utility-text-gray-200-6af4a9ec) | Colors / text color | color: var(--color-gray-200) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`text-gray-500`](#utility-text-gray-500-99e73850) | Colors / text color | color: var(--color-gray-500) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Footer.tsx:137](src/components/Footer.tsx#L137), [src/components/Hero.tsx:31](src/components/Hero.tsx#L31), [src/components/TandC.tsx:29](src/components/TandC.tsx#L29), [src/components/Title.tsx:25](src/components/Title.tsx#L25) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`text-gray-600`](#utility-text-gray-600-c5e0ad18) | Colors / text color | color: var(--color-gray-600) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Footer.tsx:97](src/components/Footer.tsx#L97) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`text-gray-700`](#utility-text-gray-700-5331f102) | Colors / text color | color: var(--color-gray-700) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Footer.tsx:80](src/components/Footer.tsx#L80), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/TandC.tsx:35](src/components/TandC.tsx#L35), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`text-gray-800`](#utility-text-gray-800-cd162dd2) | Colors / text color | color: var(--color-gray-800) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Teams.tsx:10](src/components/Teams.tsx#L10) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`text-gray-900`](#utility-text-gray-900-acee8cdd) | Colors / text color | color: var(--color-gray-900) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/TandC.tsx:25](src/components/TandC.tsx#L25) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`text-sm`](#utility-text-sm-c74ab393) | Typography | font-size: var(--text-sm); line-height: var(--tw-leading, var(--text-sm--line-height)) | Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility). | [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Footer.tsx:102](src/components/Footer.tsx#L102), [src/components/Footer.tsx:109](src/components/Footer.tsx#L109), [src/components/Footer.tsx:124](src/components/Footer.tsx#L124), [src/components/Footer.tsx:137](src/components/Footer.tsx#L137), [src/components/Footer.tsx:80](src/components/Footer.tsx#L80), [src/components/Footer.tsx:99](src/components/Footer.tsx#L99), [src/components/Hero.tsx:31](src/components/Hero.tsx#L31), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/ServiceCard.tsx:39](src/components/ServiceCard.tsx#L39), [src/components/TandC.tsx:21](src/components/TandC.tsx#L21), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45), [src/components/Teams.tsx:22](src/components/Teams.tsx#L22), [src/components/Teams.tsx:31](src/components/Teams.tsx#L31), [src/components/Teams.tsx:40](src/components/Teams.tsx#L40), [src/components/Teams.tsx:49](src/components/Teams.tsx#L49), [src/components/Teams.tsx:58](src/components/Teams.tsx#L58) | Establishes hierarchy/readability for the linked text. |
| [`text-transparent`](#utility-text-transparent-9ca55a41) | Colors / text color | color: transparent | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Hero.tsx:18](src/components/Hero.tsx#L18), [src/components/Hero.tsx:21](src/components/Hero.tsx#L21), [src/components/Hero.tsx:24](src/components/Hero.tsx#L24) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`text-white`](#utility-text-white-5e9a40ae) | Colors / text color | color: var(--color-white) | Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Footer.tsx:117](src/components/Footer.tsx#L117), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`text-xs`](#utility-text-xs-3992de70) | Typography | font-size: var(--text-xs); line-height: var(--tw-leading, var(--text-xs--line-height)) | Sets font-size:0.75rem with default line-height:1rem (subject to an explicit leading utility). | [src/components/Teams.tsx:23](src/components/Teams.tsx#L23), [src/components/Teams.tsx:32](src/components/Teams.tsx#L32), [src/components/Teams.tsx:41](src/components/Teams.tsx#L41), [src/components/Teams.tsx:50](src/components/Teams.tsx#L50), [src/components/Teams.tsx:59](src/components/Teams.tsx#L59) | Establishes hierarchy/readability for the linked text. |
| [`to-[#60A5FA]`](#utility-to-60a5fa-7d680696) | Colors / Gradient | --tw-gradient-to: #60A5FA; --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position)) | Sets the ending gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Hero.tsx:21](src/components/Hero.tsx#L21) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`to-[#818CF8]`](#utility-to-818cf8-60b85a4b) | Colors / Gradient | --tw-gradient-to: #818CF8; --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position)) | Sets the ending gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Hero.tsx:18](src/components/Hero.tsx#L18) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`to-[#D8CEFA]`](#utility-to-d8cefa-554ac5fc) | Colors / Gradient | --tw-gradient-to: #D8CEFA; --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position)) | Sets the ending gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/Hero.tsx:24](src/components/Hero.tsx#L24) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`to-purple-500`](#utility-to-purple-500-fe6d5657) | Colors / Gradient | --tw-gradient-to: var(--color-purple-500); --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position)) | Sets the ending gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`top-0`](#utility-top-0-98599e4e) | Position / Inset | top: calc(var(--spacing) * 0) | Sets top inset to 0rem (0px at 16px root). Negative insets move the positioned decoration beyond that edge. | [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26) | Places navigation or decorative artwork relative to its container. |
| [`transition-all`](#utility-transition-all-9952ed32) | Transitions | transition-property: all; transition-timing-function: var(--tw-ease, var(--default-transition-timing-function)); transition-duration: var(--tw-duration, var(--default-transition-duration)) | Sets transition-property to all animatable properties; this can include expensive layout changes. See emitted CSS for default duration/easing declarations. | [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55) | Animates CSS state changes or respects the reduced-motion preference. |
| [`transition-colors`](#utility-transition-colors-eae17884) | Transitions | transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to; transition-timing-function: var(--tw-ease, var(--default-transition-timing-function)); transition-duration: var(--tw-duration, var(--default-transition-duration)) | Sets transition-property to the generated set of color-related properties, not geometry or opacity. See emitted CSS for default duration/easing declarations. | [src/components/Features.tsx:44](src/components/Features.tsx#L44) | Animates CSS state changes or respects the reduced-motion preference. |
| [`transition-opacity`](#utility-transition-opacity-2cdd0166) | Transitions | transition-property: opacity; transition-timing-function: var(--tw-ease, var(--default-transition-timing-function)); transition-duration: var(--tw-duration, var(--default-transition-duration)) | Sets transition-property to opacity only. See emitted CSS for default duration/easing declarations. | [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92) | Animates CSS state changes or respects the reduced-motion preference. |
| [`translation-opacitiy`](#utility-translation-opacitiy-b6c870dd) | Invalid transition | No rule generated | Misspelled transition-opacity; it generates no transition-property rule. | [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | No styling effect; retained as a documented source issue. |
| [`via-indigo-500`](#utility-via-indigo-500-a0f7e582) | Colors / Gradient | --tw-gradient-via: var(--color-indigo-500); --tw-gradient-via-stops: var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-via) var(--tw-gradient-via-position), var(--tw-gradient-to) var(--tw-gradient-to-position); --tw-gradient-stops: var(--tw-gradient-via-stops) | Sets the middle gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity. | [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | Matches the surface/text/border to light/dark or selected/hover state. |
| [`w-12`](#utility-w-12-387a48bd) | Sizing | width: calc(var(--spacing) * 12) | Sets width to 3rem (48px with 16px root), using 12 spacing units. | [src/components/Teams.tsx:20](src/components/Teams.tsx#L20), [src/components/Teams.tsx:29](src/components/Teams.tsx#L29), [src/components/Teams.tsx:38](src/components/Teams.tsx#L38), [src/components/Teams.tsx:47](src/components/Teams.tsx#L47), [src/components/Teams.tsx:56](src/components/Teams.tsx#L56) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`w-32`](#utility-w-32-e1a2c214) | Sizing | width: calc(var(--spacing) * 32) | Sets width to 8rem (128px with 16px root), using 32 spacing units. | [src/components/Footer.tsx:82](src/components/Footer.tsx#L82), [src/components/Navbar.tsx:24](src/components/Navbar.tsx#L24) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`w-8.5`](#utility-w-8-5-31210e74) | Sizing | width: calc(var(--spacing) * 8.5) | Sets width to 2.125rem (34px with 16px root), using 8.5 spacing units. | [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`w-[300px]`](#utility-w-300px-a4cce786) | Sizing / Arbitrary value | width: 300px | Sets width to exactly 300px; here the glow uses a 300×300px box. | [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`w-fit`](#utility-w-fit-8cfb5a42) | Width | width: fit-content | Uses width:fit-content so the tablist wraps its contents within available constraints. | [src/components/Features.tsx:21](src/components/Features.tsx#L21) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`w-full`](#utility-w-full-58d0413d) | Width | width: 100% | Sets width:100% of the containing block, not the viewport. | [src/components/Features.tsx:17](src/components/Features.tsx#L17), [src/components/Footer.tsx:109](src/components/Footer.tsx#L109), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Hero.tsx:39](src/components/Hero.tsx#L39), [src/components/Title.tsx:12](src/components/Title.tsx#L12), [src/components/TrustedBy.tsx:19](src/components/TrustedBy.tsx#L19), [src/components/TrustedBy.tsx:26](src/components/TrustedBy.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`xl:leading-[95px]`](#utility-xl-leading-95px-f07635f6) | Typography / Arbitrary value | --tw-leading: 95px; line-height: 95px | Sets line-height exactly 95px at the xl breakpoint, matching the large Hero heading. | [src/components/Hero.tsx:17](src/components/Hero.tsx#L17) | Establishes hierarchy/readability for the linked text. |
| [`xl:px-40`](#utility-xl-px-40-9ad6ff86) | Spacing | padding-inline: calc(var(--spacing) * 40) | Sets horizontal/logical inline padding to 10rem (160px with a 16px root). Numeric scale is 40 × --spacing (0.25rem). | [src/components/Features.tsx:16](src/components/Features.tsx#L16), [src/components/Footer.tsx:71](src/components/Footer.tsx#L71), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13) | Controls the spacing of the actual elements at the linked expressions. |
| [`xl:text-[84px]`](#utility-xl-text-84px-e15c8d85) | Typography / Arbitrary value | font-size: 84px | Sets font-size:84px rather than a rem-based theme size. | [src/components/Hero.tsx:17](src/components/Hero.tsx#L17) | Establishes hierarchy/readability for the linked text. |
| [`z-0`](#utility-z-0-3b96a760) | Z-index | z-index: 0 | Sets z-index to 0, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context. | [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`z-10`](#utility-z-10-418e44ad) | Z-index | z-index: 10 | Sets z-index to 10, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context. | [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |
| [`z-20`](#utility-z-20-4e8f0a87) | Z-index | z-index: 20 | Sets z-index to 20, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context. | [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19) | Provides the layout/visual behavior explained in its detailed entry at the actual linked element. |

### 15.5 Every utility explained individually

The example for each entry reuses the source element at the first linked location. Conceptual single-class examples illustrate the class itself; for classes requiring flex/grid/gradient context, retain the companion classes explained in the relationship note and full expression breakdown. Removing a class never guarantees that its property becomes unset: other rules may supply the same value.

<a id="utility-left-70-3008a869"></a>

#### `-left-70`

**Category / plain meaning:** Position / Inset. Sets left inset to -17.5rem (-280px at 16px root). Negative insets move the positioned decoration beyond that edge.

**Actual locations:** [src/components/Services.tsx:34](src/components/Services.tsx#L34).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.-left-70 {
  left: calc(var(--spacing) * -70);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Positioning stays active, but this edge no longer has the explicit offset; the other insets/automatic position determine placement.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="-left-70"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-right-40-fc0bb2ea"></a>

#### `-right-40`

**Category / plain meaning:** Position / Inset. Sets right inset to -10rem (-160px at 16px root). Negative insets move the positioned decoration beyond that edge.

**Actual locations:** [src/components/Hero.tsx:42](src/components/Hero.tsx#L42).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.-right-40 {
  right: calc(var(--spacing) * -40);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Positioning stays active, but this edge no longer has the explicit offset; the other insets/automatic position determine placement.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="-right-40"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-top-0-4fba8fbd"></a>

#### `-top-0`

**Category / plain meaning:** Position / Inset. Sets top inset to -0rem (-0px at 16px root). Negative insets move the positioned decoration beyond that edge.

**Actual locations:** [src/components/Hero.tsx:42](src/components/Hero.tsx#L42).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.-top-0 {
  top: calc(var(--spacing) * -0);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Positioning stays active, but this edge no longer has the explicit offset; the other insets/automatic position determine placement.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="-top-0"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-top-110-1647561f"></a>

#### `-top-110`

**Category / plain meaning:** Position / Inset. Sets top inset to -27.5rem (-440px at 16px root). Negative insets move the positioned decoration beyond that edge.

**Actual locations:** [src/components/Services.tsx:34](src/components/Services.tsx#L34).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.-top-110 {
  top: calc(var(--spacing) * -110);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Positioning stays active, but this edge no longer has the explicit offset; the other insets/automatic position determine placement.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="-top-110"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-z-1-beea3c02"></a>

#### `-z-1`

**Category / plain meaning:** Z-index. Sets z-index to -1, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context.

**Actual locations:** [src/components/Hero.tsx:42](src/components/Hero.tsx#L42), [src/components/Services.tsx:34](src/components/Services.tsx#L34).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.-z-1 {
  z-index: calc(1 * -1);
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The element uses auto or another z-index and may appear behind/in front of different siblings.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="-z-1"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-75-f369cb89"></a>

#### `75`

**Category / plain meaning:** Invalid fragment. This is the detached suffix of dark:text-white/ followed by whitespace in Hero. It is not a utility.

**Actual locations:** [src/components/Hero.tsx:31](src/components/Hero.tsx#L31).

**Generated CSS / computed effect:** None. This token does not produce a utility under src/index.css; it cannot implement its apparent intended style. Remove the whitespace to form dark:text-white/75; do not keep 75 as a class.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Remove the whitespace to form dark:text-white/75; do not keep 75 as a class.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="75"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-mask-image-linear-gradient-to-bottom-black-70-transparent-100-389aaa8b"></a>

#### `[mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]`

**Category / plain meaning:** Masking / Arbitrary property. Sets mask-image:linear-gradient(to bottom,black 70%,transparent 100%); alpha retains the top and fades the bottom.

**Actual locations:** [src/components/Hero.tsx:39](src/components/Hero.tsx#L39).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.\[mask-image\:linear-gradient\(to_bottom\,black_70\%\,transparent_100\%\)\] {
  mask-image: linear-gradient(to bottom,black 70%,transparent 100%);
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Hero image renders fully opaque to its bottom edge instead of fading into the page.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="[mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]"` on the Hero illustration image. This is an isolated demonstration, not a proposed application change.

<a id="utility-absolute-747355bd"></a>

#### `absolute`

**Category / plain meaning:** Position. Removes the element from normal flow and positions it against its containing block, usually the nearest positioned ancestor.

**Actual locations:** [src/components/Hero.tsx:42](src/components/Hero.tsx#L42), [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26), [src/components/Services.tsx:34](src/components/Services.tsx#L34).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.absolute {
  position: absolute;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The decoration participates in normal flow and can displace content.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="absolute"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-backdrop-blur-xl-3da1caa2"></a>

#### `backdrop-blur-xl`

**Category / plain meaning:** Filters. Blurs pixels behind a translucent element using --blur-xl (24px), distinct from blurring its own text.

**Actual locations:** [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.backdrop-blur-xl {
  --tw-backdrop-blur: blur(var(--blur-xl));
  -webkit-backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
  backdrop-filter: var(--tw-backdrop-blur,) var(--tw-backdrop-brightness,) var(--tw-backdrop-contrast,) var(--tw-backdrop-grayscale,) var(--tw-backdrop-hue-rotate,) var(--tw-backdrop-invert,) var(--tw-backdrop-opacity,) var(--tw-backdrop-saturate,) var(--tw-backdrop-sepia,);
}
```

**Configured values:** `--blur-xl: 24px`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Navbar background becomes visually clearer instead of frosted.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="backdrop-blur-xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-bg-clip-text-3a12d38c"></a>

#### `bg-clip-text`

**Category / plain meaning:** Background / Typography. Clips background painting to text glyphs; paired with transparent text to reveal a gradient.

**Actual locations:** [src/components/Hero.tsx:18](src/components/Hero.tsx#L18), [src/components/Hero.tsx:21](src/components/Hero.tsx#L21), [src/components/Hero.tsx:24](src/components/Hero.tsx#L24).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.bg-clip-text {
  background-clip: text;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The gradient paints the element box rather than only letters.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="bg-clip-text"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-bg-gradient-to-r-d29c5b21"></a>

#### `bg-gradient-to-r`

**Category / plain meaning:** Background / Gradient. Builds a rightward linear gradient using Tailwind gradient stop variables and Oklab interpolation.

**Actual locations:** [src/components/Hero.tsx:18](src/components/Hero.tsx#L18), [src/components/Hero.tsx:21](src/components/Hero.tsx#L21), [src/components/Hero.tsx:24](src/components/Hero.tsx#L24), [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.bg-gradient-to-r {
  --tw-gradient-position: to right in oklab;
  background-image: linear-gradient(var(--tw-gradient-stops));
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Stop colors alone no longer establish this gradient background image.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="bg-gradient-to-r"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-bg-gray-100-736d7c58"></a>

#### `bg-gray-100`

**Category / plain meaning:** Colors / background color. Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/ServiceCard.tsx:33](src/components/ServiceCard.tsx#L33).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.bg-gray-100 {
  background-color: var(--color-gray-100);
}
```

**Configured values:** `--color-gray-100: oklch(96.7% 0.003 264.542)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This background color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="bg-gray-100"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-bg-primary-0c2864fb"></a>

#### `bg-primary`

**Category / plain meaning:** Colors / background color. Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Footer.tsx:117](src/components/Footer.tsx#L117), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.bg-primary {
  background-color: var(--color-primary);
}
```

**Configured values:** `--color-primary: #5044E5`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This background color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="bg-primary"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-bg-primary-dark-10-50b0e6ac"></a>

#### `bg-primary-dark/10`

**Category / plain meaning:** Invalid color. No primary-dark color token is defined. The moon SVG includes this token but the compiler emits no rule.

**Actual locations:** [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1).

**Generated CSS / computed effect:** None. This token does not produce a utility under src/index.css; it cannot implement its apparent intended style. Define a matching theme color or select an existing color; do not assume --color-primary defines primary-dark.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Define a matching theme color or select an existing color; do not assume --color-primary defines primary-dark.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="bg-primary-dark/10"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-bg-slate-50-02dc7d20"></a>

#### `bg-slate-50`

**Category / plain meaning:** Colors / background color. Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Footer.tsx:71](src/components/Footer.tsx#L71).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.bg-slate-50 {
  background-color: var(--color-slate-50);
}
```

**Configured values:** `--color-slate-50: oklch(98.4% 0.003 247.858)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This background color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="bg-slate-50"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-bg-transparent-8fca9236"></a>

#### `bg-transparent`

**Category / plain meaning:** Colors / background color. Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Footer.tsx:109](src/components/Footer.tsx#L109).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.bg-transparent {
  background-color: transparent;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This background color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="bg-transparent"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-bg-white-7eea8611"></a>

#### `bg-white`

**Category / plain meaning:** Colors / background color. Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30), [src/components/ServiceCard.tsx:34](src/components/ServiceCard.tsx#L34), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.bg-white {
  background-color: var(--color-white);
}
```

**Configured values:** `--color-white: #fff`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This background color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="bg-white"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-bg-white-50-2601a3fa"></a>

#### `bg-white/50`

**Category / plain meaning:** Colors / background color. Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.bg-white\/50 {
  background-color: color-mix(in oklab, var(--color-white) 50%, transparent);
}
```

**Configured values:** `--color-white: #fff`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This background color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="bg-white/50"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-blur-2xl-126ae199"></a>

#### `blur-2xl`

**Category / plain meaning:** Filters. Blurs the element itself using --blur-2xl (40px), softening the colored glow.

**Actual locations:** [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.blur-2xl {
  --tw-blur: blur(var(--blur-2xl));
  filter: var(--tw-blur,) var(--tw-brightness,) var(--tw-contrast,) var(--tw-grayscale,) var(--tw-hue-rotate,) var(--tw-invert,) var(--tw-saturate,) var(--tw-sepia,) var(--tw-drop-shadow,);
}
```

**Configured values:** `--blur-2xl: 40px`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The glow becomes a sharper shape.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="blur-2xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-border-4f1a55de"></a>

#### `border`

**Category / plain meaning:** Border. Sets a 1px border using the active border style/color; color is supplied separately.

**Actual locations:** [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1), [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/Footer.tsx:109](src/components/Footer.tsx#L109), [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55), [src/components/ThemeToggelBtn.tsx:30](src/components/ThemeToggelBtn.tsx#L30), [src/components/ThemeToggelBtn.tsx:31](src/components/ThemeToggelBtn.tsx#L31).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.border {
  border-style: var(--tw-border-style);
  border-width: 1px;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Border color utilities alone may have no visible width to color.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="border"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-border-gray-100-0b068784"></a>

#### `border-gray-100`

**Category / plain meaning:** Colors / border color. Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.border-gray-100 {
  border-color: var(--color-gray-100);
}
```

**Configured values:** `--color-gray-100: oklch(96.7% 0.003 264.542)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This border color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="border-gray-100"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-border-gray-200-5ec8a83f"></a>

#### `border-gray-200`

**Category / plain meaning:** Colors / border color. Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.border-gray-200 {
  border-color: var(--color-gray-200);
}
```

**Configured values:** `--color-gray-200: oklch(92.8% 0.006 264.531)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This border color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="border-gray-200"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-border-gray-300-dceeb225"></a>

#### `border-gray-300`

**Category / plain meaning:** Colors / border color. Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Footer.tsx:109](src/components/Footer.tsx#L109), [src/components/Footer.tsx:130](src/components/Footer.tsx#L130).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.border-gray-300 {
  border-color: var(--color-gray-300);
}
```

**Configured values:** `--color-gray-300: oklch(87.2% 0.01 258.338)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This border color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="border-gray-300"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-border-gray-500-5ed98f22"></a>

#### `border-gray-500`

**Category / plain meaning:** Colors / border color. Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/ThemeToggelBtn.tsx:30](src/components/ThemeToggelBtn.tsx#L30), [src/components/ThemeToggelBtn.tsx:31](src/components/ThemeToggelBtn.tsx#L31).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.border-gray-500 {
  border-color: var(--color-gray-500);
}
```

**Configured values:** `--color-gray-500: oklch(55.1% 0.027 264.364)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This border color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="border-gray-500"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-border-indigo-500-15-39b521f9"></a>

#### `border-indigo-500/15`

**Category / plain meaning:** Colors / border color. Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.border-indigo-500\/15 {
  border-color: color-mix(in oklab, var(--color-indigo-500) 15%, transparent);
}
```

**Configured values:** `--color-indigo-500: oklch(58.5% 0.233 277.117)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This border color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="border-indigo-500/15"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-border-white-15-07b385a4"></a>

#### `border-white/15`

**Category / plain meaning:** Colors / border color. Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.border-white\/15 {
  border-color: color-mix(in oklab, var(--color-white) 15%, transparent);
}
```

**Configured values:** `--color-white: #fff`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This border color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="border-white/15"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-bottom-0-30150dd0"></a>

#### `bottom-0`

**Category / plain meaning:** Position / Inset. Sets bottom inset to 0rem (0px at 16px root). Negative insets move the positioned decoration beyond that edge.

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.bottom-0 {
  bottom: calc(var(--spacing) * 0);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Positioning stays active, but this edge no longer has the explicit offset; the other insets/automatic position determine placement.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="bottom-0"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-col-start-1-20cb9e4e"></a>

#### `col-start-1`

**Category / plain meaning:** Grid. Starts the grid item at column line 1. With row-start-1, both audience panels share a cell.

**Actual locations:** [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.col-start-1 {
  grid-column-start: 1;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Auto-placement may put panels in separate columns/cells.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="col-start-1"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-cursor-pointer-d2fa8848"></a>

#### `cursor-pointer`

**Category / plain meaning:** Interaction. Requests a pointing-hand pointer over the element. It does not add a click handler or keyboard behavior.

**Actual locations:** [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1), [src/components/Footer.tsx:117](src/components/Footer.tsx#L117), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.cursor-pointer {
  cursor: pointer;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Cursor returns to its inherited/default style even if the element remains clickable.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="cursor-pointer"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-bg-090f1c-fb289554"></a>

#### `dark:bg-[#090F1C]`

**Category / plain meaning:** Colors / background color. Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/App.tsx:18](src/App.tsx#L18).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:bg-\[\#090F1C\] {
  &:where(.dark, .dark *) {
    background-color: #090F1C;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This background color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:bg-[#090F1C]"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-bg-gray-700-adc5972f"></a>

#### `dark:bg-gray-700`

**Category / plain meaning:** Colors / background color. Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/ServiceCard.tsx:33](src/components/ServiceCard.tsx#L33).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:bg-gray-700 {
  &:where(.dark, .dark *) {
    background-color: var(--color-gray-700);
  }
}
```

**Configured values:** `--color-gray-700: oklch(37.3% 0.034 259.733)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This background color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:bg-gray-700"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-bg-gray-900-9aeeca6f"></a>

#### `dark:bg-gray-900`

**Category / plain meaning:** Colors / background color. Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/Footer.tsx:71](src/components/Footer.tsx#L71), [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30), [src/components/ServiceCard.tsx:34](src/components/ServiceCard.tsx#L34), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:bg-gray-900 {
  &:where(.dark, .dark *) {
    background-color: var(--color-gray-900);
  }
}
```

**Configured values:** `--color-gray-900: oklch(21% 0.034 264.665)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This background color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:bg-gray-900"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-bg-gray-900-70-2279f3fb"></a>

#### `dark:bg-gray-900/70`

**Category / plain meaning:** Colors / background color. Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:bg-gray-900\/70 {
  &:where(.dark, .dark *) {
    background-color: color-mix(in oklab, var(--color-gray-900) 70%, transparent);
  }
}
```

**Configured values:** `--color-gray-900: oklch(21% 0.034 264.665)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This background color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:bg-gray-900/70"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-border-gray-500-3ad6e987"></a>

#### `dark:border-gray-500`

**Category / plain meaning:** Colors / border color. Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Footer.tsx:109](src/components/Footer.tsx#L109).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:border-gray-500 {
  &:where(.dark, .dark *) {
    border-color: var(--color-gray-500);
  }
}
```

**Configured values:** `--color-gray-500: oklch(55.1% 0.027 264.364)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This border color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:border-gray-500"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-border-gray-600-09f1b172"></a>

#### `dark:border-gray-600`

**Category / plain meaning:** Colors / border color. Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Footer.tsx:130](src/components/Footer.tsx#L130), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:border-gray-600 {
  &:where(.dark, .dark *) {
    border-color: var(--color-gray-600);
  }
}
```

**Configured values:** `--color-gray-600: oklch(44.6% 0.03 256.802)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This border color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:border-gray-600"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-border-gray-700-51ebc0fe"></a>

#### `dark:border-gray-700`

**Category / plain meaning:** Colors / border color. Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:border-gray-700 {
  &:where(.dark, .dark *) {
    border-color: var(--color-gray-700);
  }
}
```

**Configured values:** `--color-gray-700: oklch(37.3% 0.034 259.733)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This border color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:border-gray-700"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-drop-shadow-xl-d684564d"></a>

#### `dark:drop-shadow-xl`

**Category / plain meaning:** Filters / Shadow. Applies filter drop shadows following image alpha rather than the rectangular element box.

**Actual locations:** [src/components/TrustedBy.tsx:26](src/components/TrustedBy.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:drop-shadow-xl {
  &:where(.dark, .dark *) {
    --tw-drop-shadow-size: drop-shadow(0 9px 7px var(--tw-drop-shadow-color, rgb(0 0 0 / 0.1)));
    --tw-drop-shadow: drop-shadow(var(--drop-shadow-xl));
    filter: var(--tw-blur,) var(--tw-brightness,) var(--tw-contrast,) var(--tw-grayscale,) var(--tw-hue-rotate,) var(--tw-invert,) var(--tw-saturate,) var(--tw-sepia,) var(--tw-drop-shadow,);
  }
}
```

**Configured values:** `--drop-shadow-xl: 0 9px 7px rgb(0 0 0 / 0.1)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** The logo artwork loses this dark-mode shadow depth; see generated values below.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:drop-shadow-xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-hidden-45312221"></a>

#### `dark:hidden`

**Category / plain meaning:** Display. Sets display:none, removing the element box from layout and normal accessibility exposure.

**Actual locations:** [src/components/Services.tsx:34](src/components/Services.tsx#L34).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:hidden {
  &:where(.dark, .dark *) {
    display: none;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** The item participates in layout again unless another hiding mechanism applies.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:hidden"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-hover-text-white-f1442712"></a>

#### `dark:hover:text-white`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:hover\:text-white {
  &:where(.dark, .dark *) {
    &:hover {
      @media (hover: hover) {
        color: var(--color-white);
      }
    }
  }
}
```

**Configured values:** `--color-white: #fff`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark and pointer is hovering and the device supports hover.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:hover:text-white"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-shadow-white-10-fdbc0b65"></a>

#### `dark:shadow-white/10`

**Category / plain meaning:** Colors / box-shadow color. Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:shadow-white\/10 {
  &:where(.dark, .dark *) {
    --tw-shadow-color: color-mix(in oklab, color-mix(in oklab, var(--color-white) 10%, transparent) var(--tw-shadow-alpha), transparent);
  }
}
```

**Configured values:** `--color-white: #fff`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This box-shadow color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:shadow-white/10"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-shadow-white-5-827980f7"></a>

#### `dark:shadow-white/5`

**Category / plain meaning:** Colors / box-shadow color. Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:shadow-white\/5 {
  &:where(.dark, .dark *) {
    --tw-shadow-color: color-mix(in oklab, color-mix(in oklab, var(--color-white) 5%, transparent) var(--tw-shadow-alpha), transparent);
  }
}
```

**Configured values:** `--color-white: #fff`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This box-shadow color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:shadow-white/5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-text-gray-200-dc9703ee"></a>

#### `dark:text-gray-200`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Footer.tsx:109](src/components/Footer.tsx#L109), [src/components/TandC.tsx:35](src/components/TandC.tsx#L35).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:text-gray-200 {
  &:where(.dark, .dark *) {
    color: var(--color-gray-200);
  }
}
```

**Configured values:** `--color-gray-200: oklch(92.8% 0.006 264.531)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:text-gray-200"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-text-gray-400-f7063e19"></a>

#### `dark:text-gray-400`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Footer.tsx:80](src/components/Footer.tsx#L80), [src/components/Footer.tsx:97](src/components/Footer.tsx#L97), [src/components/TandC.tsx:29](src/components/TandC.tsx#L29).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:text-gray-400 {
  &:where(.dark, .dark *) {
    color: var(--color-gray-400);
  }
}
```

**Configured values:** `--color-gray-400: oklch(70.7% 0.022 261.325)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:text-gray-400"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-text-white-11f4aa41"></a>

#### `dark:text-white`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/TandC.tsx:25](src/components/TandC.tsx#L25), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:text-white {
  &:where(.dark, .dark *) {
    color: var(--color-white);
  }
}
```

**Configured values:** `--color-white: #fff`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:text-white"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-text-white-4359529d"></a>

#### `dark:text-white/`

**Category / plain meaning:** Invalid fragment. The opacity suffix is missing because the source line breaks before 75. No dark text-color rule is generated.

**Actual locations:** [src/components/Hero.tsx:31](src/components/Hero.tsx#L31).

**Generated CSS / computed effect:** None. This token does not produce a utility under src/index.css; it cannot implement its apparent intended style. Use the complete dark:text-white/75 token on one uninterrupted class token.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** Use the complete dark:text-white/75 token on one uninterrupted class token.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:text-white/"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-text-white-75-017a0c08"></a>

#### `dark:text-white/75`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Title.tsx:25](src/components/Title.tsx#L25).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:text-white\/75 {
  &:where(.dark, .dark *) {
    color: color-mix(in oklab, var(--color-white) 75%, transparent);
  }
}
```

**Configured values:** `--color-white: #fff`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:text-white/75"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-dark-text-white-80-153e38d7"></a>

#### `dark:text-white/80`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.dark\:text-white\/80 {
  &:where(.dark, .dark *) {
    color: color-mix(in oklab, var(--color-white) 80%, transparent);
  }
}
```

**Configured values:** `--color-white: #fff`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** this element matches .dark or is a descendant of .dark.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="dark:text-white/80"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-disabled-opacity-50-4600b773"></a>

#### `disabled:opacity-50`

**Category / plain meaning:** Opacity. Sets opacity to 0.5 (50%); affects compositing of the whole element/subtree, not DOM presence or layout.

**Actual locations:** [src/components/Footer.tsx:117](src/components/Footer.tsx#L117).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.disabled\:opacity-50 {
  &:disabled {
    opacity: 50%;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** native control matches :disabled.

**Visual impact and removal:** The element falls back to another opacity (normally fully opaque); transparency alone never disables focus or removes accessibility content.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="disabled:opacity-50"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-duration-200-10e9f177"></a>

#### `duration-200`

**Category / plain meaning:** Transitions. Sets transition duration to 200ms (0.2s). This controls CSS transitions, not Motion transition.duration props.

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.duration-200 {
  --tw-duration: 200ms;
  transition-duration: 200ms;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The property can still change, but another/default duration determines whether it animates.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="duration-200"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-duration-400-9a45fe27"></a>

#### `duration-400`

**Category / plain meaning:** Transitions. Sets transition duration to 400ms (0.4s). This controls CSS transitions, not Motion transition.duration props.

**Actual locations:** [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.duration-400 {
  --tw-duration: 400ms;
  transition-duration: 400ms;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The property can still change, but another/default duration determines whether it animates.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="duration-400"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-duration-500-cd4b2249"></a>

#### `duration-500`

**Category / plain meaning:** Transitions. Sets transition duration to 500ms (0.5s). This controls CSS transitions, not Motion transition.duration props.

**Actual locations:** [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.duration-500 {
  --tw-duration: 500ms;
  transition-duration: 500ms;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The property can still change, but another/default duration determines whether it animates.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="duration-500"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-ease-in-out-16c2539d"></a>

#### `ease-in-out`

**Category / plain meaning:** Transitions. Sets the standard in-out cubic-bezier timing function for transitions.

**Actual locations:** [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.ease-in-out {
  --tw-ease: var(--ease-in-out);
  transition-timing-function: var(--ease-in-out);
}
```

**Configured values:** `--ease-in-out: cubic-bezier(0.4, 0, 0.2, 1)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The transition follows another timing rule/default, rather than this curve.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="ease-in-out"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-flex-222f930b"></a>

#### `flex`

**Category / plain meaning:** Display / Flexbox. Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.

**Actual locations:** [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/Footer.tsx:102](src/components/Footer.tsx#L102), [src/components/Footer.tsx:137](src/components/Footer.tsx#L137), [src/components/Footer.tsx:140](src/components/Footer.tsx#L140), [src/components/Footer.tsx:74](src/components/Footer.tsx#L74), [src/components/Footer.tsx:85](src/components/Footer.tsx#L85), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26), [src/components/Navbar.tsx:36](src/components/Navbar.tsx#L36), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/TandC.tsx:35](src/components/TandC.tsx#L35), [src/components/TandC.tsx:42](src/components/TandC.tsx#L42), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55), [src/components/Title.tsx:12](src/components/Title.tsx#L12), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13), [src/components/TrustedBy.tsx:19](src/components/TrustedBy.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.flex {
  display: flex;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Children stop using this container’s flex alignment/gap behavior and return to their otherwise applicable layout.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="flex"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-flex-1-7bd5bab6"></a>

#### `flex-1`

**Category / plain meaning:** Flexbox. Uses flex:1 so the item grows and shrinks to share available main-axis space.

**Actual locations:** [src/components/ServiceCard.tsx:37](src/components/ServiceCard.tsx#L37), [src/components/Teams.tsx:21](src/components/Teams.tsx#L21), [src/components/Teams.tsx:30](src/components/Teams.tsx#L30), [src/components/Teams.tsx:39](src/components/Teams.tsx#L39), [src/components/Teams.tsx:48](src/components/Teams.tsx#L48), [src/components/Teams.tsx:57](src/components/Teams.tsx#L57).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.flex-1 {
  flex: 1;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The text/icon sibling may no longer share available width as intended.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="flex-1"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-flex-col-302c0d12"></a>

#### `flex-col`

**Category / plain meaning:** Flexbox. Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.

**Actual locations:** [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/Title.tsx:12](src/components/Title.tsx#L12), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.flex-col {
  flex-direction: column;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Flex children use the default row direction unless another direction applies.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="flex-col"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-flex-wrap-faa8a23c"></a>

#### `flex-wrap`

**Category / plain meaning:** Flexbox. Allows flex items to continue onto another line when the main-axis space is insufficient.

**Actual locations:** [src/components/Footer.tsx:137](src/components/Footer.tsx#L137), [src/components/TandC.tsx:42](src/components/TandC.tsx#L42).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.flex-wrap {
  flex-wrap: wrap;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Flex defaults to a single line and may overflow or shrink more aggressively.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="flex-wrap"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-focus-visible-outline-2-40e9690f"></a>

#### `focus-visible:outline-2`

**Category / plain meaning:** Focus outline. Sets a 2px outline width and solid style; outlines do not reserve layout space.

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.focus-visible\:outline-2 {
  &:focus-visible {
    outline-style: var(--tw-outline-style);
    outline-width: 2px;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** browser matches :focus-visible.

**Visual impact and removal:** Focused tab may lack this visible outline width unless another rule supplies it.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="focus-visible:outline-2"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-focus-visible-outline-offset-2-3910657f"></a>

#### `focus-visible:outline-offset-2`

**Category / plain meaning:** Focus outline. Offsets the outline 2px away from the border edge.

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.focus-visible\:outline-offset-2 {
  &:focus-visible {
    outline-offset: 2px;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** browser matches :focus-visible.

**Visual impact and removal:** Focus outline sits at the default/other offset, often closer to the tab edge.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="focus-visible:outline-offset-2"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-focus-visible-outline-primary-2b1c7d88"></a>

#### `focus-visible:outline-primary`

**Category / plain meaning:** Colors / outline color. Sets the outline color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.focus-visible\:outline-primary {
  &:focus-visible {
    outline-color: var(--color-primary);
  }
}
```

**Configured values:** `--color-primary: #5044E5`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** browser matches :focus-visible.

**Visual impact and removal:** This outline color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="focus-visible:outline-primary"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-font-blod-365e502d"></a>

#### `font-blod`

**Category / plain meaning:** Invalid typography. Misspelling of font-bold in ServiceCard; no font weight is generated.

**Actual locations:** [src/components/ServiceCard.tsx:38](src/components/ServiceCard.tsx#L38).

**Generated CSS / computed effect:** None. This token does not produce a utility under src/index.css; it cannot implement its apparent intended style. Optional correction: font-bold; also inspect the universal font-weight cascade.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Optional correction: font-bold; also inspect the universal font-weight cascade.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="font-blod"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-font-bold-06707103"></a>

#### `font-bold`

**Category / plain meaning:** Typography. Requests font-weight:700 using --font-weight-bold, subject to the unlayered universal 500 rule.

**Actual locations:** [src/components/TandC.tsx:25](src/components/TandC.tsx#L25), [src/components/Teams.tsx:22](src/components/Teams.tsx#L22), [src/components/Teams.tsx:31](src/components/Teams.tsx#L31), [src/components/Teams.tsx:40](src/components/Teams.tsx#L40), [src/components/Teams.tsx:49](src/components/Teams.tsx#L49), [src/components/Teams.tsx:58](src/components/Teams.tsx#L58).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.font-bold {
  --tw-font-weight: var(--font-weight-bold);
  font-weight: var(--font-weight-bold);
}
```

**Configured values:** `--font-weight-bold: 700`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The requested bold utility disappears; other active font rules still apply.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="font-bold"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-font-medium-daaac3fb"></a>

#### `font-medium`

**Category / plain meaning:** Typography. Requests font-weight:500 using --font-weight-medium. The global universal rule also sets 500.

**Actual locations:** [src/components/Hero.tsx:17](src/components/Hero.tsx#L17), [src/components/Hero.tsx:31](src/components/Hero.tsx#L31), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Title.tsx:21](src/components/Title.tsx#L21).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.font-medium {
  --tw-font-weight: var(--font-weight-medium);
  font-weight: var(--font-weight-medium);
}
```

**Configured values:** `--font-weight-medium: 500`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Other rules/inheritance determine weight; the global 500 still applies here.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="font-medium"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-font-semibold-87e86ce3"></a>

#### `font-semibold`

**Category / plain meaning:** Typography. Requests font-weight:600 using --font-weight-semibold, subject to the unlayered universal 500 rule.

**Actual locations:** [src/components/Footer.tsx:98](src/components/Footer.tsx#L98), [src/components/TandC.tsx:21](src/components/TandC.tsx#L21), [src/components/TrustedBy.tsx:17](src/components/TrustedBy.tsx#L17).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.font-semibold {
  --tw-font-weight: var(--font-weight-semibold);
  font-weight: var(--font-weight-semibold);
}
```

**Configured values:** `--font-weight-semibold: 600`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The requested semibold utility disappears; inspect cascade before assuming a visible difference.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="font-semibold"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-from-2563eb-8c92d137"></a>

#### `from-[#2563EB]`

**Category / plain meaning:** Colors / Gradient. Sets the starting gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Hero.tsx:21](src/components/Hero.tsx#L21).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.from-\[\#2563EB\] {
  --tw-gradient-from: #2563EB;
  --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position));
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This starting gradient stop contribution disappears; another active rule, inherited value or default determines appearance. Gradient stop utilities require a gradient background.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="from-[#2563EB]"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-from-5044e5-a98a1040"></a>

#### `from-[#5044E5]`

**Category / plain meaning:** Colors / Gradient. Sets the starting gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Hero.tsx:18](src/components/Hero.tsx#L18), [src/components/Hero.tsx:24](src/components/Hero.tsx#L24).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.from-\[\#5044E5\] {
  --tw-gradient-from: #5044E5;
  --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position));
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This starting gradient stop contribution disappears; another active rule, inherited value or default determines appearance. Gradient stop utilities require a gradient background.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="from-[#5044E5]"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-from-blur-500-667c81f6"></a>

#### `from-blur-500`

**Category / plain meaning:** Invalid gradient color. blur-500 is not a defined color palette name, so no starting gradient color is generated.

**Actual locations:** [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Generated CSS / computed effect:** None. This token does not produce a utility under src/index.css; it cannot implement its apparent intended style. Choose an actual color such as from-blue-500 if intended.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Choose an actual color such as from-blue-500 if intended.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="from-blur-500"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-gap-10-aacb6183"></a>

#### `gap-10`

**Category / plain meaning:** Spacing. Sets gap between direct flex/grid items to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:74](src/components/Footer.tsx#L74), [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.gap-10 {
  gap: calc(var(--spacing) * 10);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This gap between direct flex/grid items contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="gap-10"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-gap-2-07456948"></a>

#### `gap-2`

**Category / plain meaning:** Spacing. Sets gap between direct flex/grid items to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:102](src/components/Footer.tsx#L102), [src/components/Navbar.tsx:36](src/components/Navbar.tsx#L36), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.gap-2 {
  gap: calc(var(--spacing) * 2);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This gap between direct flex/grid items contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="gap-2"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-gap-3-d7db3451"></a>

#### `gap-3`

**Category / plain meaning:** Spacing. Sets gap between direct flex/grid items to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem).

**Actual locations:** [src/components/TandC.tsx:35](src/components/TandC.tsx#L35), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.gap-3 {
  gap: calc(var(--spacing) * 3);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This gap between direct flex/grid items contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="gap-3"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-gap-4-90fc3ec3"></a>

#### `gap-4`

**Category / plain meaning:** Spacing. Sets gap between direct flex/grid items to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:137](src/components/Footer.tsx#L137), [src/components/Footer.tsx:140](src/components/Footer.tsx#L140), [src/components/Services.tsx:38](src/components/Services.tsx#L38), [src/components/TandC.tsx:42](src/components/TandC.tsx#L42).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.gap-4 {
  gap: calc(var(--spacing) * 4);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This gap between direct flex/grid items contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="gap-4"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-gap-5-9f9763f3"></a>

#### `gap-5`

**Category / plain meaning:** Spacing. Sets gap between direct flex/grid items to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26), [src/components/Teams.tsx:16](src/components/Teams.tsx#L16), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.gap-5 {
  gap: calc(var(--spacing) * 5);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This gap between direct flex/grid items contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="gap-5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-gap-6-8c7e0067"></a>

#### `gap-6`

**Category / plain meaning:** Spacing. Sets gap between direct flex/grid items to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).

**Actual locations:** [src/components/Hero.tsx:10](src/components/Hero.tsx#L10).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.gap-6 {
  gap: calc(var(--spacing) * 6);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This gap between direct flex/grid items contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="gap-6"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-gap-7-cc30d00b"></a>

#### `gap-7`

**Category / plain meaning:** Spacing. Sets gap between direct flex/grid items to 1.75rem (28px with a 16px root). Numeric scale is 7 × --spacing (0.25rem).

**Actual locations:** [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/Title.tsx:12](src/components/Title.tsx#L12).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.gap-7 {
  gap: calc(var(--spacing) * 7);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This gap between direct flex/grid items contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="gap-7"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-gap-8-a4070693"></a>

#### `gap-8`

**Category / plain meaning:** Spacing. Sets gap between direct flex/grid items to 2rem (32px with a 16px root). Numeric scale is 8 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:85](src/components/Footer.tsx#L85).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.gap-8 {
  gap: calc(var(--spacing) * 8);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This gap between direct flex/grid items contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="gap-8"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-grid-0f2a693e"></a>

#### `grid`

**Category / plain meaning:** Display / Grid. Creates a two-dimensional grid; direct children can be placed into columns and rows.

**Actual locations:** [src/components/Features.tsx:56](src/components/Features.tsx#L56), [src/components/Services.tsx:38](src/components/Services.tsx#L38), [src/components/Teams.tsx:16](src/components/Teams.tsx#L16).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.grid {
  display: grid;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Grid tracks and overlapping grid-line placement no longer govern the children.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="grid"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-grid-cols-1-3f2a1f2e"></a>

#### `grid-cols-1`

**Category / plain meaning:** Grid. Defines 1 equal flexible tracks with repeat(1,minmax(0,1fr)); grid display must also be active.

**Actual locations:** [src/components/Services.tsx:38](src/components/Services.tsx#L38).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.grid-cols-1 {
  grid-template-columns: repeat(1, minmax(0, 1fr));
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The grid uses implicit/default column sizing or another responsive column rule.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="grid-cols-1"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-grid-cols-5-310b99a6"></a>

#### `grid-cols-5`

**Category / plain meaning:** Grid. Defines 5 equal flexible tracks with repeat(5,minmax(0,1fr)); grid display must also be active.

**Actual locations:** [src/components/Teams.tsx:16](src/components/Teams.tsx#L16).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.grid-cols-5 {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The grid uses implicit/default column sizing or another responsive column rule.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="grid-cols-5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-h-12-2bf5d58a"></a>

#### `h-12`

**Category / plain meaning:** Sizing. Sets height to 3rem (48px with 16px root), using 12 spacing units.

**Actual locations:** [src/components/Teams.tsx:20](src/components/Teams.tsx#L20), [src/components/Teams.tsx:29](src/components/Teams.tsx#L29), [src/components/Teams.tsx:38](src/components/Teams.tsx#L38), [src/components/Teams.tsx:47](src/components/Teams.tsx#L47), [src/components/Teams.tsx:56](src/components/Teams.tsx#L56).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.h-12 {
  height: calc(var(--spacing) * 12);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The box loses this explicit size/cap; intrinsic content, flex/grid sizing and other utilities take over.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="h-12"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-h-8-5-6b5228d9"></a>

#### `h-8.5`

**Category / plain meaning:** Sizing. Sets height to 2.125rem (34px with 16px root), using 8.5 spacing units.

**Actual locations:** [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.h-8\.5 {
  height: calc(var(--spacing) * 8.5);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The box loses this explicit size/cap; intrinsic content, flex/grid sizing and other utilities take over.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="h-8.5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-h-300px-43c59226"></a>

#### `h-[300px]`

**Category / plain meaning:** Sizing / Arbitrary value. Sets height to exactly 300px; here the glow uses a 300×300px box.

**Actual locations:** [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.h-\[300px\] {
  height: 300px;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The decorative glow no longer has the corresponding explicit dimension.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="h-[300px]"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-h-auto-a66e9985"></a>

#### `h-auto`

**Category / plain meaning:** Height. Lets browser automatic sizing determine height, retaining image ratio when width is constrained.

**Actual locations:** [src/components/TrustedBy.tsx:26](src/components/TrustedBy.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.h-auto {
  height: auto;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Other author or intrinsic sizing rules determine height.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="h-auto"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-h-full-57c930dc"></a>

#### `h-full`

**Category / plain meaning:** Height. Sets height:100%; percentage height resolution depends on the containing block.

**Actual locations:** [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.h-full {
  height: 100%;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The panels no longer explicitly try to fill the parent height.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="h-full"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-hover-m-0-5-90baa335"></a>

#### `hover:m-0.5`

**Category / plain meaning:** Spacing. Sets margin on all sides to 0.125rem (2px with a 16px root). Numeric scale is 0.5 × --spacing (0.25rem).

**Actual locations:** [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.hover\:m-0\.5 {
  &:hover {
    @media (hover: hover) {
      margin: calc(var(--spacing) * 0.5);
    }
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** pointer is hovering and the device supports hover.

**Visual impact and removal:** This margin on all sides contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="hover:m-0.5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-hover-p-7-5-6edd233d"></a>

#### `hover:p-7.5`

**Category / plain meaning:** Spacing. Sets padding on all sides to 1.875rem (30px with a 16px root). Numeric scale is 7.5 × --spacing (0.25rem).

**Actual locations:** [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.hover\:p-7\.5 {
  &:hover {
    @media (hover: hover) {
      padding: calc(var(--spacing) * 7.5);
    }
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** pointer is hovering and the device supports hover.

**Visual impact and removal:** This padding on all sides contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="hover:p-7.5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-hover-scale-103-a62e3b44"></a>

#### `hover:scale-103`

**Category / plain meaning:** Transforms. Scales the painted box to 103% on each axis without reserving extra layout space; neighboring content can be visually overlapped.

**Actual locations:** [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.hover\:scale-103 {
  &:hover {
    @media (hover: hover) {
      --tw-scale-x: 103%;
      --tw-scale-y: 103%;
      --tw-scale-z: 103%;
      scale: var(--tw-scale-x) var(--tw-scale-y);
    }
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** pointer is hovering and the device supports hover.

**Visual impact and removal:** The card/button stays at its unscaled painted size unless another transform applies.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="hover:scale-103"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-hover-text-gray-900-a255a0c4"></a>

#### `hover:text-gray-900`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.hover\:text-gray-900 {
  &:hover {
    @media (hover: hover) {
      color: var(--color-gray-900);
    }
  }
}
```

**Configured values:** `--color-gray-900: oklch(21% 0.034 264.665)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** pointer is hovering and the device supports hover.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="hover:text-gray-900"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-hover-text-primary-b443f387"></a>

#### `hover:text-primary`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Footer.tsx:86](src/components/Footer.tsx#L86), [src/components/Footer.tsx:87](src/components/Footer.tsx#L87), [src/components/Footer.tsx:88](src/components/Footer.tsx#L88), [src/components/Footer.tsx:89](src/components/Footer.tsx#L89).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.hover\:text-primary {
  &:hover {
    @media (hover: hover) {
      color: var(--color-primary);
    }
  }
}
```

**Configured values:** `--color-primary: #5044E5`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** pointer is hovering and the device supports hover.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="hover:text-primary"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-inline-flex-12330685"></a>

#### `inline-flex`

**Category / plain meaning:** Display / Flexbox. Creates a flex container participating as an inline-level box, fitting a compact call-to-action.

**Actual locations:** [src/components/TandC.tsx:45](src/components/TandC.tsx#L45).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.inline-flex {
  display: inline-flex;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The anchor no longer has this inline flex alignment/formatting behavior.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="inline-flex"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-items-center-71556df3"></a>

#### `items-center`

**Category / plain meaning:** Flexbox / Grid alignment. Sets align-items:center on the cross axis of a flex container or block axis of grid items.

**Actual locations:** [src/components/Footer.tsx:140](src/components/Footer.tsx#L140), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Navbar.tsx:36](src/components/Navbar.tsx#L36), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/TandC.tsx:42](src/components/TandC.tsx#L42), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55), [src/components/Title.tsx:12](src/components/Title.tsx#L12), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13), [src/components/TrustedBy.tsx:19](src/components/TrustedBy.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.items-center {
  align-items: center;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Children fall back to another align-items rule, commonly stretch.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="items-center"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-justify-between-32c92bb1"></a>

#### `justify-between`

**Category / plain meaning:** Flexbox / Grid alignment. Distributes remaining main-axis space between items, keeping edge items at opposite ends.

**Actual locations:** [src/components/Footer.tsx:140](src/components/Footer.tsx#L140), [src/components/Footer.tsx:74](src/components/Footer.tsx#L74), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/TandC.tsx:42](src/components/TandC.tsx#L42).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.justify-between {
  justify-content: space-between;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Items no longer spread to opposite edges; no extra space is inserted by this rule.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="justify-between"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-justify-center-a503dd37"></a>

#### `justify-center`

**Category / plain meaning:** Flexbox / Grid alignment. Centers content along the flex main axis (or grid inline axis when extra track-space exists).

**Actual locations:** [src/components/Footer.tsx:137](src/components/Footer.tsx#L137), [src/components/TrustedBy.tsx:19](src/components/TrustedBy.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.justify-center {
  justify-content: center;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Content falls back to its other justification behavior, often starting at the beginning.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="justify-center"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-lg-items-center-0278e38d"></a>

#### `lg:items-center`

**Category / plain meaning:** Flexbox / Grid alignment. Sets align-items:center on the cross axis of a flex container or block axis of grid items.

**Actual locations:** [src/components/Footer.tsx:74](src/components/Footer.tsx#L74).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.lg\:items-center {
  @media (width >= 64rem) {
    align-items: center;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width >=64rem (normally 1024px).

**Visual impact and removal:** Children fall back to another align-items rule, commonly stretch.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="lg:items-center"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-lg-px-24-a76ae3c5"></a>

#### `lg:px-24`

**Category / plain meaning:** Spacing. Sets horizontal/logical inline padding to 6rem (96px with a 16px root). Numeric scale is 24 × --spacing (0.25rem).

**Actual locations:** [src/components/Features.tsx:16](src/components/Features.tsx#L16), [src/components/Footer.tsx:71](src/components/Footer.tsx#L71), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.lg\:px-24 {
  @media (width >= 64rem) {
    padding-inline: calc(var(--spacing) * 24);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=64rem (normally 1024px).

**Visual impact and removal:** This horizontal/logical inline padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="lg:px-24"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-m-2-8ae2a410"></a>

#### `m-2`

**Category / plain meaning:** Spacing. Sets margin on all sides to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).

**Actual locations:** [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/ServiceCard.tsx:34](src/components/ServiceCard.tsx#L34).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.m-2 {
  margin: calc(var(--spacing) * 2);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This margin on all sides contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="m-2"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-lg-flex-col-5f2dd7d8"></a>

#### `max-lg:flex-col`

**Category / plain meaning:** Flexbox. Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.

**Actual locations:** [src/components/Footer.tsx:74](src/components/Footer.tsx#L74).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-lg\:flex-col {
  @media (width < 64rem) {
    flex-direction: column;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width <64rem.

**Visual impact and removal:** Flex children use the default row direction unless another direction applies.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-lg:flex-col"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-sm-bg-primary-0d8e7f1b"></a>

#### `max-sm:bg-primary`

**Category / plain meaning:** Colors / background color. Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-sm\:bg-primary {
  @media (width < 40rem) {
    background-color: var(--color-primary);
  }
}
```

**Configured values:** `--color-primary: #5044E5`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width <40rem.

**Visual impact and removal:** This background color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-sm:bg-primary"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-sm-fixed-7e9b1dad"></a>

#### `max-sm:fixed`

**Category / plain meaning:** Position. Positions outside normal flow, normally relative to the viewport; transformed ancestors can establish another containing block.

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-sm\:fixed {
  @media (width < 40rem) {
    position: fixed;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width <40rem.

**Visual impact and removal:** The mobile navigation no longer has this fixed panel positioning.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-sm:fixed"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-sm-flex-col-22b63eb6"></a>

#### `max-sm:flex-col`

**Category / plain meaning:** Flexbox. Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-sm\:flex-col {
  @media (width < 40rem) {
    flex-direction: column;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width <40rem.

**Visual impact and removal:** Flex children use the default row direction unless another direction applies.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-sm:flex-col"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-sm-h-full-939c3a6d"></a>

#### `max-sm:h-full`

**Category / plain meaning:** Height. Sets height:100%; percentage height resolution depends on the containing block.

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-sm\:h-full {
  @media (width < 40rem) {
    height: 100%;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width <40rem.

**Visual impact and removal:** The panels no longer explicitly try to fill the parent height.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-sm:h-full"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-sm-hidden-98fd763e"></a>

#### `max-sm:hidden`

**Category / plain meaning:** Display. Sets display:none, removing the element box from layout and normal accessibility exposure.

**Actual locations:** [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-sm\:hidden {
  @media (width < 40rem) {
    display: none;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width <40rem.

**Visual impact and removal:** The item participates in layout again unless another hiding mechanism applies.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-sm:hidden"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-sm-min-h-screen-c3888ed1"></a>

#### `max-sm:min-h-screen`

**Category / plain meaning:** Height. Sets min-height:100vh; mobile browser viewport behavior can affect the visible result.

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-sm\:min-h-screen {
  @media (width < 40rem) {
    min-height: 100vh;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width <40rem.

**Visual impact and removal:** The mobile menu no longer has a full-viewport minimum height.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-sm:min-h-screen"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-sm-pl-10-823e76f8"></a>

#### `max-sm:pl-10`

**Category / plain meaning:** Spacing. Sets left padding to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-sm\:pl-10 {
  @media (width < 40rem) {
    padding-left: calc(var(--spacing) * 10);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width <40rem.

**Visual impact and removal:** This left padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-sm:pl-10"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-sm-pt-20-ffc0b771"></a>

#### `max-sm:pt-20`

**Category / plain meaning:** Spacing. Sets top padding to 5rem (80px with a 16px root). Numeric scale is 20 × --spacing (0.25rem).

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-sm\:pt-20 {
  @media (width < 40rem) {
    padding-top: calc(var(--spacing) * 20);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width <40rem.

**Visual impact and removal:** This top padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-sm:pt-20"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-sm-text-white-ddff3a6a"></a>

#### `max-sm:text-white`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-sm\:text-white {
  @media (width < 40rem) {
    color: var(--color-white);
  }
}
```

**Configured values:** `--color-white: #fff`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width <40rem.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-sm:text-white"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-sm-w-60-548e6450"></a>

#### `max-sm:w-60`

**Category / plain meaning:** Sizing. Sets width to 15rem (240px with 16px root), using 60 spacing units.

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-sm\:w-60 {
  @media (width < 40rem) {
    width: calc(var(--spacing) * 60);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width <40rem.

**Visual impact and removal:** The box loses this explicit size/cap; intrinsic content, flex/grid sizing and other utilities take over.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-sm:w-60"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-w-24-c257e4de"></a>

#### `max-w-24`

**Category / plain meaning:** Sizing. Sets maximum width to 6rem (96px with 16px root), using 24 spacing units.

**Actual locations:** [src/components/ServiceCard.tsx:34](src/components/ServiceCard.tsx#L34).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-w-24 {
  max-width: calc(var(--spacing) * 24);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The box loses this explicit size/cap; intrinsic content, flex/grid sizing and other utilities take over.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-w-24"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-w-4-5-3fdaa9b9"></a>

#### `max-w-4/5`

**Category / plain meaning:** Width. Sets max-width:80% of its containing block.

**Actual locations:** [src/components/Hero.tsx:31](src/components/Hero.tsx#L31).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-w-4\/5 {
  max-width: calc(4 / 5 * 100%);
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The Hero paragraph is no longer capped by this percentage rule.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-w-4/5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-w-4xl-0b7e63b9"></a>

#### `max-w-4xl`

**Category / plain meaning:** Width. Caps maximum width using --container-4xl=56rem; works together with w-full rather than forcing the viewport width.

**Actual locations:** [src/components/Features.tsx:17](src/components/Features.tsx#L17), [src/components/TrustedBy.tsx:26](src/components/TrustedBy.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-w-4xl {
  max-width: var(--container-4xl);
}
```

**Configured values:** `--container-4xl: 56rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Content can grow wider unless another maximum or parent constraint applies.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-w-4xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-w-5xl-0a27f7fe"></a>

#### `max-w-5xl`

**Category / plain meaning:** Width. Caps maximum width using --container-5xl=64rem; works together with w-full rather than forcing the viewport width.

**Actual locations:** [src/components/Hero.tsx:17](src/components/Hero.tsx#L17).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-w-5xl {
  max-width: var(--container-5xl);
}
```

**Configured values:** `--container-5xl: 64rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Content can grow wider unless another maximum or parent constraint applies.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-w-5xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-w-6xl-fe408d0f"></a>

#### `max-w-6xl`

**Category / plain meaning:** Width. Caps maximum width using --container-6xl=72rem; works together with w-full rather than forcing the viewport width.

**Actual locations:** [src/components/Hero.tsx:39](src/components/Hero.tsx#L39).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-w-6xl {
  max-width: var(--container-6xl);
}
```

**Configured values:** `--container-6xl: 72rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Content can grow wider unless another maximum or parent constraint applies.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-w-6xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-w-lg-98e808fc"></a>

#### `max-w-lg`

**Category / plain meaning:** Width. Caps maximum width using --container-lg=32rem; works together with w-full rather than forcing the viewport width.

**Actual locations:** [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/Title.tsx:25](src/components/Title.tsx#L25).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-w-lg {
  max-width: var(--container-lg);
}
```

**Configured values:** `--container-lg: 32rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Content can grow wider unless another maximum or parent constraint applies.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-w-lg"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-max-w-md-7b757444"></a>

#### `max-w-md`

**Category / plain meaning:** Width. Caps maximum width using --container-md=28rem; works together with w-full rather than forcing the viewport width.

**Actual locations:** [src/components/Footer.tsx:83](src/components/Footer.tsx#L83).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.max-w-md {
  max-width: var(--container-md);
}
```

**Configured values:** `--container-md: 28rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Content can grow wider unless another maximum or parent constraint applies.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="max-w-md"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-mb-6-33e782a0"></a>

#### `mb-6`

**Category / plain meaning:** Spacing. Sets bottom margin to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).

**Actual locations:** [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/Footer.tsx:99](src/components/Footer.tsx#L99), [src/components/Title.tsx:25](src/components/Title.tsx#L25).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.mb-6 {
  margin-bottom: calc(var(--spacing) * 6);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This bottom margin contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="mb-6"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-md-grid-cols-3-561afbec"></a>

#### `md:grid-cols-3`

**Category / plain meaning:** Grid. Defines 3 equal flexible tracks with repeat(3,minmax(0,1fr)); grid display must also be active.

**Actual locations:** [src/components/Services.tsx:38](src/components/Services.tsx#L38).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.md\:grid-cols-3 {
  @media (width >= 48rem) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width >=48rem (normally 768px).

**Visual impact and removal:** The grid uses implicit/default column sizing or another responsive column rule.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="md:grid-cols-3"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-md-text6x1-df0719ba"></a>

#### `md:text6x1`

**Category / plain meaning:** Invalid typography. There is no text6x1 utility; this cannot set the intended medium-screen heading size.

**Actual locations:** [src/components/Hero.tsx:17](src/components/Hero.tsx#L17).

**Generated CSS / computed effect:** None. This token does not produce a utility under src/index.css; it cannot implement its apparent intended style. An optional intended alternative may be md:text-6xl; confirm design intent.

**Activation:** viewport width >=48rem (normally 768px).

**Visual impact and removal:** An optional intended alternative may be md:text-6xl; confirm design intent.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="md:text6x1"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-mix-blend-lighten-02508c19"></a>

#### `mix-blend-lighten`

**Category / plain meaning:** Compositing. Uses lighten blending against the backdrop, choosing lighter channel results during compositing.

**Actual locations:** [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.mix-blend-lighten {
  mix-blend-mode: lighten;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The glow uses normal compositing instead; opacity and backdrop affect the observed difference.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="mix-blend-lighten"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-motion-reduce-transition-none-b2ed949e"></a>

#### `motion-reduce:transition-none`

**Category / plain meaning:** Transitions. Sets transition-property to none, disabling CSS transitions. See emitted CSS for default duration/easing declarations.

**Actual locations:** [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.motion-reduce\:transition-none {
  @media (prefers-reduced-motion: reduce) {
    transition-property: none;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** user requests reduced motion.

**Visual impact and removal:** Changes use another transition-property rule or jump immediately. Motion animations are a separate mechanism.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="motion-reduce:transition-none"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-mt-2-f28fea81"></a>

#### `mt-2`

**Category / plain meaning:** Spacing. Sets top margin to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:124](src/components/Footer.tsx#L124), [src/components/Footer.tsx:99](src/components/Footer.tsx#L99), [src/components/ServiceCard.tsx:39](src/components/ServiceCard.tsx#L39).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.mt-2 {
  margin-top: calc(var(--spacing) * 2);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This top margin contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="mt-2"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-mt-20-74ff1175"></a>

#### `mt-20`

**Category / plain meaning:** Spacing. Sets top margin to 5rem (80px with a 16px root). Numeric scale is 20 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:71](src/components/Footer.tsx#L71).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.mt-20 {
  margin-top: calc(var(--spacing) * 20);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This top margin contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="mt-20"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-mt-4-dc1d1f5a"></a>

#### `mt-4`

**Category / plain meaning:** Spacing. Sets top margin to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).

**Actual locations:** [src/components/TandC.tsx:25](src/components/TandC.tsx#L25), [src/components/TandC.tsx:29](src/components/TandC.tsx#L29).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.mt-4 {
  margin-top: calc(var(--spacing) * 4);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This top margin contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="mt-4"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-mt-6-356df208"></a>

#### `mt-6`

**Category / plain meaning:** Spacing. Sets top margin to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).

**Actual locations:** [src/components/TandC.tsx:33](src/components/TandC.tsx#L33).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.mt-6 {
  margin-top: calc(var(--spacing) * 6);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This top margin contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="mt-6"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-mt-auto-930e37ac"></a>

#### `mt-auto`

**Category / plain meaning:** Spacing / Flexbox. Uses margin-top:auto, absorbing available vertical flex space above the action row.

**Actual locations:** [src/components/TandC.tsx:42](src/components/TandC.tsx#L42).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.mt-auto {
  margin-top: auto;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The action sits after preceding text rather than being pushed toward the card bottom.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="mt-auto"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-mx-auto-1752f114"></a>

#### `mx-auto`

**Category / plain meaning:** Spacing. Sets horizontal logical margins to auto; with a constrained width this centers a block.

**Actual locations:** [src/components/Features.tsx:17](src/components/Features.tsx#L17), [src/components/Features.tsx:21](src/components/Features.tsx#L21).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.mx-auto {
  margin-inline: auto;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The width-limited Features wrapper/tablist may align to the start instead of center.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="mx-auto"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-my-6-5e36d9e2"></a>

#### `my-6`

**Category / plain meaning:** Spacing. Sets vertical/logical block margins to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:130](src/components/Footer.tsx#L130).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.my-6 {
  margin-block: calc(var(--spacing) * 6);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This vertical/logical block margins contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="my-6"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-object-contain-fa9f409f"></a>

#### `object-contain`

**Category / plain meaning:** Images. Preserves the entire image inside its content box without cropping, potentially leaving spare space.

**Actual locations:** [src/components/TrustedBy.tsx:26](src/components/TrustedBy.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.object-contain {
  object-fit: contain;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Artwork may no longer retain this explicit contain fit under constraints.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="object-contain"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-object-cover-6ed49123"></a>

#### `object-cover`

**Category / plain meaning:** Images. Preserves image ratio while filling the image box, cropping excess edges.

**Actual locations:** [src/components/Teams.tsx:20](src/components/Teams.tsx#L20), [src/components/Teams.tsx:29](src/components/Teams.tsx#L29), [src/components/Teams.tsx:38](src/components/Teams.tsx#L38), [src/components/Teams.tsx:47](src/components/Teams.tsx#L47), [src/components/Teams.tsx:56](src/components/Teams.tsx#L56).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.object-cover {
  object-fit: cover;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Default object sizing can show a different fit in the square portrait box.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="object-cover"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-opacity-0-94f91922"></a>

#### `opacity-0`

**Category / plain meaning:** Opacity. Sets opacity to 0 (0%); affects compositing of the whole element/subtree, not DOM presence or layout.

**Actual locations:** [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92), [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.opacity-0 {
  opacity: 0%;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The element falls back to another opacity (normally fully opaque); transparency alone never disables focus or removes accessibility content.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="opacity-0"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-opacity-100-65694092"></a>

#### `opacity-100`

**Category / plain meaning:** Opacity. Sets opacity to 1 (100%); affects compositing of the whole element/subtree, not DOM presence or layout.

**Actual locations:** [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.opacity-100 {
  opacity: 100%;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The element falls back to another opacity (normally fully opaque); transparency alone never disables focus or removes accessibility content.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="opacity-100"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-opacity-60-5efd07d8"></a>

#### `opacity-60`

**Category / plain meaning:** Opacity. Sets opacity to 0.6 (60%); affects compositing of the whole element/subtree, not DOM presence or layout.

**Actual locations:** [src/components/Teams.tsx:23](src/components/Teams.tsx#L23), [src/components/Teams.tsx:32](src/components/Teams.tsx#L32), [src/components/Teams.tsx:41](src/components/Teams.tsx#L41), [src/components/Teams.tsx:50](src/components/Teams.tsx#L50), [src/components/Teams.tsx:59](src/components/Teams.tsx#L59).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.opacity-60 {
  opacity: 60%;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The element falls back to another opacity (normally fully opaque); transparency alone never disables focus or removes accessibility content.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="opacity-60"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-opacity-70-edf5f892"></a>

#### `opacity-70`

**Category / plain meaning:** Opacity. Sets opacity to 0.7 (70%); affects compositing of the whole element/subtree, not DOM presence or layout.

**Actual locations:** [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.opacity-70 {
  opacity: 70%;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The element falls back to another opacity (normally fully opaque); transparency alone never disables focus or removes accessibility content.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="opacity-70"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-outline-none-b30fc560"></a>

#### `outline-none`

**Category / plain meaning:** Focus / Accessibility. Sets outline-style:none; it suppresses the ordinary outline rather than supplying an accessible replacement.

**Actual locations:** [src/components/Footer.tsx:109](src/components/Footer.tsx#L109).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.outline-none {
  --tw-outline-style: none;
  outline-style: none;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Browser/other focus outlines can appear again; never remove focus indication without a replacement.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="outline-none"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-overflow-hidden-d5111d0e"></a>

#### `overflow-hidden`

**Category / plain meaning:** Overflow. Clips overflow in both axes; unlike clip, hidden can create a programmatically scrollable container.

**Actual locations:** [src/components/Features.tsx:54](src/components/Features.tsx#L54), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.overflow-hidden {
  overflow: hidden;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Decorative artwork can paint beyond its box and may widen scrollable overflow.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="overflow-hidden"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-overflow-x-clip-da69da82"></a>

#### `overflow-x-clip`

**Category / plain meaning:** Overflow. Clips horizontal overflow without establishing a horizontal scroll container.

**Actual locations:** [src/App.tsx:18](src/App.tsx#L18).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.overflow-x-clip {
  overflow-x: clip;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Off-screen decorations can contribute horizontal page overflow.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="overflow-x-clip"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-p-1-1dee6e3e"></a>

#### `p-1`

**Category / plain meaning:** Spacing. Sets padding on all sides to 0.25rem (4px with a 16px root). Numeric scale is 1 × --spacing (0.25rem).

**Actual locations:** [src/components/Features.tsx:21](src/components/Features.tsx#L21).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.p-1 {
  padding: calc(var(--spacing) * 1);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This padding on all sides contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="p-1"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-p-1-5-73d0224d"></a>

#### `p-1.5`

**Category / plain meaning:** Spacing. Sets padding on all sides to 0.375rem (6px with a 16px root). Numeric scale is 1.5 × --spacing (0.25rem).

**Actual locations:** [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1), [src/components/ThemeToggelBtn.tsx:30](src/components/ThemeToggelBtn.tsx#L30), [src/components/ThemeToggelBtn.tsx:31](src/components/ThemeToggelBtn.tsx#L31).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.p-1\.5 {
  padding: calc(var(--spacing) * 1.5);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This padding on all sides contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="p-1.5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-p-3-094f5333"></a>

#### `p-3`

**Category / plain meaning:** Spacing. Sets padding on all sides to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:109](src/components/Footer.tsx#L109).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.p-3 {
  padding: calc(var(--spacing) * 3);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This padding on all sides contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="p-3"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-p-4-99df8659"></a>

#### `p-4`

**Category / plain meaning:** Spacing. Sets padding on all sides to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).

**Actual locations:** [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.p-4 {
  padding: calc(var(--spacing) * 4);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This padding on all sides contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="p-4"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-p-6-c4328367"></a>

#### `p-6`

**Category / plain meaning:** Spacing. Sets padding on all sides to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).

**Actual locations:** [src/components/TandC.tsx:19](src/components/TandC.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.p-6 {
  padding: calc(var(--spacing) * 6);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This padding on all sides contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="p-6"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-p-8-c7902d77"></a>

#### `p-8`

**Category / plain meaning:** Spacing. Sets padding on all sides to 2rem (32px with a 16px root). Numeric scale is 8 × --spacing (0.25rem).

**Actual locations:** [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.p-8 {
  padding: calc(var(--spacing) * 8);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This padding on all sides contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="p-8"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-pb-3-17b03732"></a>

#### `pb-3`

**Category / plain meaning:** Spacing. Sets bottom padding to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem).

**Actual locations:** [src/components/Hero.tsx:31](src/components/Hero.tsx#L31).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.pb-3 {
  padding-bottom: calc(var(--spacing) * 3);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This bottom padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="pb-3"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-pb-6-074cda75"></a>

#### `pb-6`

**Category / plain meaning:** Spacing. Sets bottom padding to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:137](src/components/Footer.tsx#L137).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.pb-6 {
  padding-bottom: calc(var(--spacing) * 6);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This bottom padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="pb-6"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-pointer-events-none-33228ff7"></a>

#### `pointer-events-none`

**Category / plain meaning:** Interaction. Excludes the element from pointer hit testing; it does not by itself remove keyboard focusability or accessibility exposure.

**Actual locations:** [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92), [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.pointer-events-none {
  pointer-events: none;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** A transparent panel/glow can intercept pointer interactions; inactive panels still also rely on inert.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="pointer-events-none"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-pt-10-182d6134"></a>

#### `pt-10`

**Category / plain meaning:** Spacing. Sets top padding to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:71](src/components/Footer.tsx#L71).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.pt-10 {
  padding-top: calc(var(--spacing) * 10);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This top padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="pt-10"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-pt-30-acaaae86"></a>

#### `pt-30`

**Category / plain meaning:** Spacing. Sets top padding to 7.5rem (120px with a 16px root). Numeric scale is 30 × --spacing (0.25rem).

**Actual locations:** [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.pt-30 {
  padding-top: calc(var(--spacing) * 30);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This top padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="pt-30"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-pt-8-2ab30994"></a>

#### `pt-8`

**Category / plain meaning:** Spacing. Sets top padding to 2rem (32px with a 16px root). Numeric scale is 8 × --spacing (0.25rem).

**Actual locations:** [src/components/TandC.tsx:42](src/components/TandC.tsx#L42).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.pt-8 {
  padding-top: calc(var(--spacing) * 8);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This top padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="pt-8"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-px-4-9513b396"></a>

#### `px-4`

**Category / plain meaning:** Spacing. Sets horizontal/logical inline padding to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).

**Actual locations:** [src/components/Features.tsx:16](src/components/Features.tsx#L16), [src/components/Footer.tsx:71](src/components/Footer.tsx#L71), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.px-4 {
  padding-inline: calc(var(--spacing) * 4);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This horizontal/logical inline padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="px-4"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-px-5-220ac1a9"></a>

#### `px-5`

**Category / plain meaning:** Spacing. Sets horizontal/logical inline padding to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.px-5 {
  padding-inline: calc(var(--spacing) * 5);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This horizontal/logical inline padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="px-5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-px-6-25e12400"></a>

#### `px-6`

**Category / plain meaning:** Spacing. Sets horizontal/logical inline padding to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:117](src/components/Footer.tsx#L117), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.px-6 {
  padding-inline: calc(var(--spacing) * 6);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This horizontal/logical inline padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="px-6"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-py-16-b7f39944"></a>

#### `py-16`

**Category / plain meaning:** Spacing. Sets vertical/logical block padding to 4rem (64px with a 16px root). Numeric scale is 16 × --spacing (0.25rem).

**Actual locations:** [src/components/Features.tsx:16](src/components/Features.tsx#L16).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.py-16 {
  padding-block: calc(var(--spacing) * 16);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This vertical/logical block padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="py-16"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-py-2-b5edc3ea"></a>

#### `py-2`

**Category / plain meaning:** Spacing. Sets vertical/logical block padding to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).

**Actual locations:** [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.py-2 {
  padding-block: calc(var(--spacing) * 2);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This vertical/logical block padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="py-2"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-py-2-5-ee09e8f0"></a>

#### `py-2.5`

**Category / plain meaning:** Spacing. Sets vertical/logical block padding to 0.625rem (10px with a 16px root). Numeric scale is 2.5 × --spacing (0.25rem).

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.py-2\.5 {
  padding-block: calc(var(--spacing) * 2.5);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This vertical/logical block padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="py-2.5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-py-20-1209170a"></a>

#### `py-20`

**Category / plain meaning:** Spacing. Sets vertical/logical block padding to 5rem (80px with a 16px root). Numeric scale is 20 × --spacing (0.25rem).

**Actual locations:** [src/components/Hero.tsx:10](src/components/Hero.tsx#L10).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.py-20 {
  padding-block: calc(var(--spacing) * 20);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This vertical/logical block padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="py-20"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-py-4-f33d55d2"></a>

#### `py-4`

**Category / plain meaning:** Spacing. Sets vertical/logical block padding to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).

**Actual locations:** [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.py-4 {
  padding-block: calc(var(--spacing) * 4);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This vertical/logical block padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="py-4"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-relative-d2d9e1f1"></a>

#### `relative`

**Category / plain meaning:** Position. Keeps the element in normal flow and establishes a positioning reference for absolute descendants.

**Actual locations:** [src/App.tsx:18](src/App.tsx#L18), [src/components/Features.tsx:54](src/components/Features.tsx#L54), [src/components/Hero.tsx:38](src/components/Hero.tsx#L38), [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30), [src/components/Services.tsx:31](src/components/Services.tsx#L31).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.relative {
  position: relative;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Absolute descendants may use a more distant positioned ancestor.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="relative"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-right-0-a74c4477"></a>

#### `right-0`

**Category / plain meaning:** Position / Inset. Sets right inset to 0rem (0px at 16px root). Negative insets move the positioned decoration beyond that edge.

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.right-0 {
  right: calc(var(--spacing) * 0);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Positioning stays active, but this edge no longer has the explicit offset; the other insets/automatic position determine placement.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="right-0"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-rounded-01024dee"></a>

#### `rounded`

**Category / plain meaning:** Border radius. Uses the default radius token --radius (with fallback 0.25rem in generated CSS).

**Actual locations:** [src/components/Footer.tsx:109](src/components/Footer.tsx#L109), [src/components/Footer.tsx:117](src/components/Footer.tsx#L117).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.rounded {
  border-radius: 0.25rem;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Input/button corners become square unless another radius is applied.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="rounded"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-rounded-3xl-035dbac9"></a>

#### `rounded-3xl`

**Category / plain meaning:** Border radius. Uses --radius-3xl, 1.5rem (24px at a 16px root).

**Actual locations:** [src/components/Features.tsx:54](src/components/Features.tsx#L54), [src/components/TandC.tsx:19](src/components/TandC.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.rounded-3xl {
  border-radius: var(--radius-3xl);
}
```

**Configured values:** `--radius-3xl: 1.5rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Audience cards/frame lose their larger rounded corners.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="rounded-3xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-rounded-10px-d0450b0c"></a>

#### `rounded-[10px]`

**Category / plain meaning:** Border radius / Arbitrary value. Sets exactly 10px corner radius independently of the theme scale.

**Actual locations:** [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.rounded-\[10px\] {
  border-radius: 10px;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Inner ServiceCard surface loses its explicit 10px rounding.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="rounded-[10px]"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-rounded-full-b005d61d"></a>

#### `rounded-full`

**Category / plain meaning:** Border radius. Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.

**Actual locations:** [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1), [src/components/Features.tsx:21](src/components/Features.tsx#L21), [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26), [src/components/ServiceCard.tsx:33](src/components/ServiceCard.tsx#L33), [src/components/ServiceCard.tsx:34](src/components/ServiceCard.tsx#L34), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45), [src/components/Teams.tsx:20](src/components/Teams.tsx#L20), [src/components/Teams.tsx:29](src/components/Teams.tsx#L29), [src/components/Teams.tsx:38](src/components/Teams.tsx#L38), [src/components/Teams.tsx:47](src/components/Teams.tsx#L47), [src/components/Teams.tsx:56](src/components/Teams.tsx#L56), [src/components/ThemeToggelBtn.tsx:30](src/components/ThemeToggelBtn.tsx#L30), [src/components/ThemeToggelBtn.tsx:31](src/components/ThemeToggelBtn.tsx#L31).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.rounded-full {
  border-radius: calc(infinity * 1px);
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Avatar/button corners revert to another applicable radius.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="rounded-full"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-rounded-xl-6ad537f2"></a>

#### `rounded-xl`

**Category / plain meaning:** Border radius. Uses --radius-xl, 0.75rem (12px at a 16px root).

**Actual locations:** [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.rounded-xl {
  border-radius: var(--radius-xl);
}
```

**Configured values:** `--radius-xl: 0.75rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Cards/icons lose this 12px corner rounding.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="rounded-xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-row-start-1-fadce0e7"></a>

#### `row-start-1`

**Category / plain meaning:** Grid. Starts the grid item at row line 1; together with col-start-1 it overlays panel layouts.

**Actual locations:** [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.row-start-1 {
  grid-row-start: 1;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Auto-placement can create a second row and stack both panels.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="row-start-1"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-scroll-mt-24-e62f9415"></a>

#### `scroll-mt-24`

**Category / plain meaning:** Spacing. Sets top scroll margin used when scrolling an anchor into view to 6rem (96px with a 16px root). Numeric scale is 24 × --spacing (0.25rem).

**Actual locations:** [src/components/Features.tsx:16](src/components/Features.tsx#L16).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.scroll-mt-24 {
  scroll-margin-top: calc(var(--spacing) * 24);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This top scroll margin used when scrolling an anchor into view contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="scroll-mt-24"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-scroll-smooth-3ee2fceb"></a>

#### `scroll-smooth`

**Category / plain meaning:** Scrolling. Uses scroll-behavior:smooth for applicable programmatic/hash scrolling; users still control ordinary scrolling.

**Actual locations:** [index.html:2](index.html#L2).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.scroll-smooth {
  scroll-behavior: smooth;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Hash jumps use the browser default behavior, usually immediate.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="scroll-smooth"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-shadow-2xl-5b90a071"></a>

#### `shadow-2xl`

**Category / plain meaning:** Shadows. Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it.

**Actual locations:** [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.shadow-2xl {
  --tw-shadow: 0 25px 50px -12px var(--tw-shadow-color, rgb(0 0 0 / 0.25));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The box loses this shadow geometry; shadow color alone does not create a visible shadow.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="shadow-2xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-shadow-gray-100-fe42011e"></a>

#### `shadow-gray-100`

**Category / plain meaning:** Colors / box-shadow color. Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.shadow-gray-100 {
  --tw-shadow-color: color-mix(in oklab, var(--color-gray-100) var(--tw-shadow-alpha), transparent);
}
```

**Configured values:** `--color-gray-100: oklch(96.7% 0.003 264.542)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This box-shadow color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="shadow-gray-100"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-shadow-sm-70acc1d5"></a>

#### `shadow-sm`

**Category / plain meaning:** Shadows. Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it.

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.shadow-sm {
  --tw-shadow: 0 1px 3px 0 var(--tw-shadow-color, rgb(0 0 0 / 0.1)), 0 1px 2px -1px var(--tw-shadow-color, rgb(0 0 0 / 0.1));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The box loses this shadow geometry; shadow color alone does not create a visible shadow.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="shadow-sm"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-shadow-xl-dd3cce62"></a>

#### `shadow-xl`

**Category / plain meaning:** Shadows. Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it.

**Actual locations:** [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.shadow-xl {
  --tw-shadow: 0 20px 25px -5px var(--tw-shadow-color, rgb(0 0 0 / 0.1)), 0 8px 10px -6px var(--tw-shadow-color, rgb(0 0 0 / 0.1));
  box-shadow: var(--tw-inset-shadow), var(--tw-inset-ring-shadow), var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow);
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The box loses this shadow geometry; shadow color alone does not create a visible shadow.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="shadow-xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-size-8-5-2209fa7c"></a>

#### `size-8.5`

**Category / plain meaning:** Sizing. Sets both width and height to 2.125rem (34px with 16px root), using 8.5 spacing units.

**Actual locations:** [src/components/ThemeToggelBtn.tsx:30](src/components/ThemeToggelBtn.tsx#L30), [src/components/ThemeToggelBtn.tsx:31](src/components/ThemeToggelBtn.tsx#L31).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.size-8\.5 {
  width: calc(var(--spacing) * 8.5);
  height: calc(var(--spacing) * 8.5);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The box loses this explicit size/cap; intrinsic content, flex/grid sizing and other utilities take over.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="size-8.5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-gap-4-aad2ebb9"></a>

#### `sm:gap-4`

**Category / plain meaning:** Spacing. Sets gap between direct flex/grid items to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).

**Actual locations:** [src/components/Navbar.tsx:36](src/components/Navbar.tsx#L36).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:gap-4 {
  @media (width >= 40rem) {
    gap: calc(var(--spacing) * 4);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** This gap between direct flex/grid items contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:gap-4"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-hover-border-b-990771ad"></a>

#### `sm:hover:border-b`

**Category / plain meaning:** Border. Sets only the bottom border to 1px, used for a hover underline-like border.

**Actual locations:** [src/components/Navbar.tsx:31](src/components/Navbar.tsx#L31), [src/components/Navbar.tsx:32](src/components/Navbar.tsx#L32), [src/components/Navbar.tsx:33](src/components/Navbar.tsx#L33), [src/components/Navbar.tsx:34](src/components/Navbar.tsx#L34).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:hover\:border-b {
  @media (width >= 40rem) {
    &:hover {
      @media (hover: hover) {
        border-bottom-style: var(--tw-border-style);
        border-bottom-width: 1px;
      }
    }
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width >=40rem (normally 640px) and pointer is hovering and the device supports hover.

**Visual impact and removal:** Hover no longer adds this bottom-edge stroke; adding borders can affect geometry.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:hover:border-b"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-items-center-0a545249"></a>

#### `sm:items-center`

**Category / plain meaning:** Flexbox / Grid alignment. Sets align-items:center on the cross axis of a flex container or block axis of grid items.

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:items-center {
  @media (width >= 40rem) {
    align-items: center;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** Children fall back to another align-items rule, commonly stretch.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:items-center"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-justify-between-fc4cd156"></a>

#### `sm:justify-between`

**Category / plain meaning:** Flexbox / Grid alignment. Distributes remaining main-axis space between items, keeping edge items at opposite ends.

**Actual locations:** [src/components/Footer.tsx:137](src/components/Footer.tsx#L137).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:justify-between {
  @media (width >= 40rem) {
    justify-content: space-between;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** Items no longer spread to opposite edges; no extra space is inserted by this rule.

**Why here / relationships:** Alignment and track utilities need a flex/grid formatting context. flex-col changes the flex axes; grid line coordinates permit Features panels to overlap. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:justify-between"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-m-4-89ae7e01"></a>

#### `sm:m-4`

**Category / plain meaning:** Spacing. Sets margin on all sides to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).

**Actual locations:** [src/components/ServiceCard.tsx:22](src/components/ServiceCard.tsx#L22).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:m-4 {
  @media (width >= 40rem) {
    margin: calc(var(--spacing) * 4);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** This margin on all sides contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:m-4"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-max-w-lg-9b16f7b0"></a>

#### `sm:max-w-lg`

**Category / plain meaning:** Width. Caps maximum width using --container-lg=32rem; works together with w-full rather than forcing the viewport width.

**Actual locations:** [src/components/Hero.tsx:31](src/components/Hero.tsx#L31).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:max-w-lg {
  @media (width >= 40rem) {
    max-width: var(--container-lg);
  }
}
```

**Configured values:** `--container-lg: 32rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** Content can grow wider unless another maximum or parent constraint applies.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:max-w-lg"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-mt-40-e0a407ea"></a>

#### `sm:mt-40`

**Category / plain meaning:** Spacing. Sets top margin to 10rem (160px with a 16px root). Numeric scale is 40 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:71](src/components/Footer.tsx#L71).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:mt-40 {
  @media (width >= 40rem) {
    margin-top: calc(var(--spacing) * 40);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** This top margin contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:mt-40"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-p-10-b5743598"></a>

#### `sm:p-10`

**Category / plain meaning:** Spacing. Sets padding on all sides to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).

**Actual locations:** [src/components/TandC.tsx:19](src/components/TandC.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:p-10 {
  @media (width >= 40rem) {
    padding: calc(var(--spacing) * 10);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** This padding on all sides contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:p-10"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-pt-10-b0830b78"></a>

#### `sm:pt-10`

**Category / plain meaning:** Spacing. Sets top padding to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:71](src/components/Footer.tsx#L71).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:pt-10 {
  @media (width >= 40rem) {
    padding-top: calc(var(--spacing) * 10);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** This top padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:pt-10"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-px-10-8107275a"></a>

#### `sm:px-10`

**Category / plain meaning:** Spacing. Sets horizontal/logical inline padding to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:71](src/components/Footer.tsx#L71).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:px-10 {
  @media (width >= 40rem) {
    padding-inline: calc(var(--spacing) * 10);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** This horizontal/logical inline padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:px-10"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-px-12-a3036aa3"></a>

#### `sm:px-12`

**Category / plain meaning:** Spacing. Sets horizontal/logical inline padding to 3rem (48px with a 16px root). Numeric scale is 12 × --spacing (0.25rem).

**Actual locations:** [src/components/Features.tsx:16](src/components/Features.tsx#L16), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:px-12 {
  @media (width >= 40rem) {
    padding-inline: calc(var(--spacing) * 12);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** This horizontal/logical inline padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:px-12"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-text-5xl-9c99a471"></a>

#### `sm:text-5xl`

**Category / plain meaning:** Typography. Sets font-size:3rem with default line-height:1 (subject to an explicit leading utility).

**Actual locations:** [src/components/Hero.tsx:17](src/components/Hero.tsx#L17), [src/components/Title.tsx:21](src/components/Title.tsx#L21).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:text-5xl {
  @media (width >= 40rem) {
    font-size: var(--text-5xl);
    line-height: var(--tw-leading, var(--text-5xl--line-height));
  }
}
```

**Configured values:** `--text-5xl: 3rem`; `--text-5xl--line-height: 1`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** Text uses another responsive or inherited font size/line height.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:text-5xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-text-lg-8726703f"></a>

#### `sm:text-lg`

**Category / plain meaning:** Typography. Sets font-size:1.125rem with default line-height:1.75rem (subject to an explicit leading utility).

**Actual locations:** [src/components/Hero.tsx:31](src/components/Hero.tsx#L31).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:text-lg {
  @media (width >= 40rem) {
    font-size: var(--text-lg);
    line-height: var(--tw-leading, var(--text-lg--line-height));
  }
}
```

**Configured values:** `--text-lg: 1.125rem`; `--text-lg--line-height: calc(1.75 / 1.125)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** Text uses another responsive or inherited font size/line height.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:text-lg"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-text-sm-e7acee1e"></a>

#### `sm:text-sm`

**Category / plain meaning:** Typography. Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:text-sm {
  @media (width >= 40rem) {
    font-size: var(--text-sm);
    line-height: var(--tw-leading, var(--text-sm--line-height));
  }
}
```

**Configured values:** `--text-sm: 0.875rem`; `--text-sm--line-height: calc(1.25 / 0.875)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** Text uses another responsive or inherited font size/line height.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:text-sm"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-w-40-c30f8e75"></a>

#### `sm:w-40`

**Category / plain meaning:** Sizing. Sets width to 10rem (160px with 16px root), using 40 spacing units.

**Actual locations:** [src/components/Navbar.tsx:24](src/components/Navbar.tsx#L24).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:w-40 {
  @media (width >= 40rem) {
    width: calc(var(--spacing) * 40);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** The box loses this explicit size/cap; intrinsic content, flex/grid sizing and other utilities take over.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:w-40"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sm-w-44-433afda6"></a>

#### `sm:w-44`

**Category / plain meaning:** Sizing. Sets width to 11rem (176px with 16px root), using 44 spacing units.

**Actual locations:** [src/components/Footer.tsx:82](src/components/Footer.tsx#L82).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sm\:w-44 {
  @media (width >= 40rem) {
    width: calc(var(--spacing) * 44);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=40rem (normally 640px).

**Visual impact and removal:** The box loses this explicit size/cap; intrinsic content, flex/grid sizing and other utilities take over.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sm:w-44"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-space-y-3-b8ceaab1"></a>

#### `space-y-3`

**Category / plain meaning:** Spacing. Sets vertical spacing between successive non-hidden direct children to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem).

**Actual locations:** [src/components/TandC.tsx:33](src/components/TandC.tsx#L33).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.space-y-3 {
  :where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 3) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 3) * calc(1 - var(--tw-space-y-reverse)));
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This vertical spacing between successive non-hidden direct children contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="space-y-3"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-space-y-5-3d231851"></a>

#### `space-y-5`

**Category / plain meaning:** Spacing. Sets vertical spacing between successive non-hidden direct children to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).

**Actual locations:** [src/components/Footer.tsx:80](src/components/Footer.tsx#L80).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.space-y-5 {
  :where(& > :not(:last-child)) {
    --tw-space-y-reverse: 0;
    margin-block-start: calc(calc(var(--spacing) * 5) * var(--tw-space-y-reverse));
    margin-block-end: calc(calc(var(--spacing) * 5) * calc(1 - var(--tw-space-y-reverse)));
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This vertical spacing between successive non-hidden direct children contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="space-y-5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-sticky-964a9431"></a>

#### `sticky`

**Category / plain meaning:** Position. Participates in normal flow but sticks at its inset threshold inside its scroll/containing constraints.

**Actual locations:** [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.sticky {
  position: sticky;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Navbar scrolls away rather than sticking at the top.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="sticky"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-3xl-08bcbbaf"></a>

#### `text-3xl`

**Category / plain meaning:** Typography. Sets font-size:1.875rem with default line-height:2.25rem (subject to an explicit leading utility).

**Actual locations:** [src/components/TandC.tsx:25](src/components/TandC.tsx#L25), [src/components/Title.tsx:21](src/components/Title.tsx#L21).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-3xl {
  font-size: var(--text-3xl);
  line-height: var(--tw-leading, var(--text-3xl--line-height));
}
```

**Configured values:** `--text-3xl: 1.875rem`; `--text-3xl--line-height: calc(2.25 / 1.875)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Text uses another responsive or inherited font size/line height.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-3xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-4xl-d2c47719"></a>

#### `text-4xl`

**Category / plain meaning:** Typography. Sets font-size:2.25rem with default line-height:2.5rem (subject to an explicit leading utility).

**Actual locations:** [src/components/Hero.tsx:17](src/components/Hero.tsx#L17).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-4xl {
  font-size: var(--text-4xl);
  line-height: var(--tw-leading, var(--text-4xl--line-height));
}
```

**Configured values:** `--text-4xl: 2.25rem`; `--text-4xl--line-height: calc(2.5 / 2.25)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Text uses another responsive or inherited font size/line height.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-4xl"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-blue-600-74cb385d"></a>

#### `text-blue-600`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/TandC.tsx:21](src/components/TandC.tsx#L21), [src/components/TandC.tsx:36](src/components/TandC.tsx#L36).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-blue-600 {
  color: var(--color-blue-600);
}
```

**Configured values:** `--color-blue-600: oklch(54.6% 0.245 262.881)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-blue-600"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-center-05ab1244"></a>

#### `text-center`

**Category / plain meaning:** Typography. Aligns inline text content centrally inside its block; does not center the block itself.

**Actual locations:** [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Title.tsx:25](src/components/Title.tsx#L25).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-center {
  text-align: center;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Text uses another/inherited alignment, usually start.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-center"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-gray-200-6af4a9ec"></a>

#### `text-gray-200`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-gray-200 {
  color: var(--color-gray-200);
}
```

**Configured values:** `--color-gray-200: oklch(92.8% 0.006 264.531)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-gray-200"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-gray-500-99e73850"></a>

#### `text-gray-500`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Footer.tsx:137](src/components/Footer.tsx#L137), [src/components/Hero.tsx:31](src/components/Hero.tsx#L31), [src/components/TandC.tsx:29](src/components/TandC.tsx#L29), [src/components/Title.tsx:25](src/components/Title.tsx#L25).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-gray-500 {
  color: var(--color-gray-500);
}
```

**Configured values:** `--color-gray-500: oklch(55.1% 0.027 264.364)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-gray-500"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-gray-600-c5e0ad18"></a>

#### `text-gray-600`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Footer.tsx:97](src/components/Footer.tsx#L97).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-gray-600 {
  color: var(--color-gray-600);
}
```

**Configured values:** `--color-gray-600: oklch(44.6% 0.03 256.802)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-gray-600"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-gray-700-5331f102"></a>

#### `text-gray-700`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Footer.tsx:80](src/components/Footer.tsx#L80), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/TandC.tsx:35](src/components/TandC.tsx#L35), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-gray-700 {
  color: var(--color-gray-700);
}
```

**Configured values:** `--color-gray-700: oklch(37.3% 0.034 259.733)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-gray-700"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-gray-800-cd162dd2"></a>

#### `text-gray-800`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Teams.tsx:10](src/components/Teams.tsx#L10).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-gray-800 {
  color: var(--color-gray-800);
}
```

**Configured values:** `--color-gray-800: oklch(27.8% 0.033 256.848)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-gray-800"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-gray-900-acee8cdd"></a>

#### `text-gray-900`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/TandC.tsx:25](src/components/TandC.tsx#L25).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-gray-900 {
  color: var(--color-gray-900);
}
```

**Configured values:** `--color-gray-900: oklch(21% 0.034 264.665)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-gray-900"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-sm-c74ab393"></a>

#### `text-sm`

**Category / plain meaning:** Typography. Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Footer.tsx:102](src/components/Footer.tsx#L102), [src/components/Footer.tsx:109](src/components/Footer.tsx#L109), [src/components/Footer.tsx:124](src/components/Footer.tsx#L124), [src/components/Footer.tsx:137](src/components/Footer.tsx#L137), [src/components/Footer.tsx:80](src/components/Footer.tsx#L80), [src/components/Footer.tsx:99](src/components/Footer.tsx#L99), [src/components/Hero.tsx:31](src/components/Hero.tsx#L31), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/ServiceCard.tsx:39](src/components/ServiceCard.tsx#L39), [src/components/TandC.tsx:21](src/components/TandC.tsx#L21), [src/components/TandC.tsx:45](src/components/TandC.tsx#L45), [src/components/Teams.tsx:22](src/components/Teams.tsx#L22), [src/components/Teams.tsx:31](src/components/Teams.tsx#L31), [src/components/Teams.tsx:40](src/components/Teams.tsx#L40), [src/components/Teams.tsx:49](src/components/Teams.tsx#L49), [src/components/Teams.tsx:58](src/components/Teams.tsx#L58).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-sm {
  font-size: var(--text-sm);
  line-height: var(--tw-leading, var(--text-sm--line-height));
}
```

**Configured values:** `--text-sm: 0.875rem`; `--text-sm--line-height: calc(1.25 / 0.875)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Text uses another responsive or inherited font size/line height.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-sm"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-transparent-9ca55a41"></a>

#### `text-transparent`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Hero.tsx:18](src/components/Hero.tsx#L18), [src/components/Hero.tsx:21](src/components/Hero.tsx#L21), [src/components/Hero.tsx:24](src/components/Hero.tsx#L24).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-transparent {
  color: transparent;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-transparent"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-white-5e9a40ae"></a>

#### `text-white`

**Category / plain meaning:** Colors / text color. Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44), [src/components/Footer.tsx:117](src/components/Footer.tsx#L117), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-white {
  color: var(--color-white);
}
```

**Configured values:** `--color-white: #fff`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This text color contribution disappears; another active rule, inherited value or default determines appearance.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-white"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-text-xs-3992de70"></a>

#### `text-xs`

**Category / plain meaning:** Typography. Sets font-size:0.75rem with default line-height:1rem (subject to an explicit leading utility).

**Actual locations:** [src/components/Teams.tsx:23](src/components/Teams.tsx#L23), [src/components/Teams.tsx:32](src/components/Teams.tsx#L32), [src/components/Teams.tsx:41](src/components/Teams.tsx#L41), [src/components/Teams.tsx:50](src/components/Teams.tsx#L50), [src/components/Teams.tsx:59](src/components/Teams.tsx#L59).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.text-xs {
  font-size: var(--text-xs);
  line-height: var(--tw-leading, var(--text-xs--line-height));
}
```

**Configured values:** `--text-xs: 0.75rem`; `--text-xs--line-height: calc(1 / 0.75)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Text uses another responsive or inherited font size/line height.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="text-xs"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-to-60a5fa-7d680696"></a>

#### `to-[#60A5FA]`

**Category / plain meaning:** Colors / Gradient. Sets the ending gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Hero.tsx:21](src/components/Hero.tsx#L21).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.to-\[\#60A5FA\] {
  --tw-gradient-to: #60A5FA;
  --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position));
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This ending gradient stop contribution disappears; another active rule, inherited value or default determines appearance. Gradient stop utilities require a gradient background.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="to-[#60A5FA]"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-to-818cf8-60b85a4b"></a>

#### `to-[#818CF8]`

**Category / plain meaning:** Colors / Gradient. Sets the ending gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Hero.tsx:18](src/components/Hero.tsx#L18).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.to-\[\#818CF8\] {
  --tw-gradient-to: #818CF8;
  --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position));
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This ending gradient stop contribution disappears; another active rule, inherited value or default determines appearance. Gradient stop utilities require a gradient background.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="to-[#818CF8]"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-to-d8cefa-554ac5fc"></a>

#### `to-[#D8CEFA]`

**Category / plain meaning:** Colors / Gradient. Sets the ending gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/Hero.tsx:24](src/components/Hero.tsx#L24).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.to-\[\#D8CEFA\] {
  --tw-gradient-to: #D8CEFA;
  --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position));
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This ending gradient stop contribution disappears; another active rule, inherited value or default determines appearance. Gradient stop utilities require a gradient background.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="to-[#D8CEFA]"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-to-purple-500-fe6d5657"></a>

#### `to-purple-500`

**Category / plain meaning:** Colors / Gradient. Sets the ending gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.to-purple-500 {
  --tw-gradient-to: var(--color-purple-500);
  --tw-gradient-stops: var(--tw-gradient-via-stops, var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-to) var(--tw-gradient-to-position));
}
```

**Configured values:** `--color-purple-500: oklch(62.7% 0.265 303.9)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This ending gradient stop contribution disappears; another active rule, inherited value or default determines appearance. Gradient stop utilities require a gradient background.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="to-purple-500"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-top-0-98599e4e"></a>

#### `top-0`

**Category / plain meaning:** Position / Inset. Sets top inset to 0rem (0px at 16px root). Negative insets move the positioned decoration beyond that edge.

**Actual locations:** [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.top-0 {
  top: calc(var(--spacing) * 0);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Positioning stays active, but this edge no longer has the explicit offset; the other insets/automatic position determine placement.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="top-0"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-transition-all-9952ed32"></a>

#### `transition-all`

**Category / plain meaning:** Transitions. Sets transition-property to all animatable properties; this can include expensive layout changes. See emitted CSS for default duration/easing declarations.

**Actual locations:** [src/components/Navbar.tsx:26](src/components/Navbar.tsx#L26), [src/components/Navbar.tsx:40](src/components/Navbar.tsx#L40), [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30), [src/components/Teams.tsx:19](src/components/Teams.tsx#L19), [src/components/Teams.tsx:28](src/components/Teams.tsx#L28), [src/components/Teams.tsx:37](src/components/Teams.tsx#L37), [src/components/Teams.tsx:46](src/components/Teams.tsx#L46), [src/components/Teams.tsx:55](src/components/Teams.tsx#L55).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.transition-all {
  transition-property: all;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
}
```

**Configured values:** `--default-transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1)`; `--default-transition-duration: 150ms`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Changes use another transition-property rule or jump immediately. Motion animations are a separate mechanism.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="transition-all"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-transition-colors-eae17884"></a>

#### `transition-colors`

**Category / plain meaning:** Transitions. Sets transition-property to the generated set of color-related properties, not geometry or opacity. See emitted CSS for default duration/easing declarations.

**Actual locations:** [src/components/Features.tsx:44](src/components/Features.tsx#L44).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.transition-colors {
  transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
}
```

**Configured values:** `--default-transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1)`; `--default-transition-duration: 150ms`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Changes use another transition-property rule or jump immediately. Motion animations are a separate mechanism.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="transition-colors"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-transition-opacity-2cdd0166"></a>

#### `transition-opacity`

**Category / plain meaning:** Transitions. Sets transition-property to opacity only. See emitted CSS for default duration/easing declarations.

**Actual locations:** [src/components/Features.tsx:64](src/components/Features.tsx#L64), [src/components/Features.tsx:92](src/components/Features.tsx#L92).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.transition-opacity {
  transition-property: opacity;
  transition-timing-function: var(--tw-ease, var(--default-transition-timing-function));
  transition-duration: var(--tw-duration, var(--default-transition-duration));
}
```

**Configured values:** `--default-transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1)`; `--default-transition-duration: 150ms`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Changes use another transition-property rule or jump immediately. Motion animations are a separate mechanism.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="transition-opacity"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-translation-opacitiy-b6c870dd"></a>

#### `translation-opacitiy`

**Category / plain meaning:** Invalid transition. Misspelled transition-opacity; it generates no transition-property rule.

**Actual locations:** [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Generated CSS / computed effect:** None. This token does not produce a utility under src/index.css; it cannot implement its apparent intended style. Optional correction: transition-opacity. duration-500 alone does not choose the intended transition property.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** Optional correction: transition-opacity. duration-500 alone does not choose the intended transition property.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="translation-opacitiy"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-via-indigo-500-a0f7e582"></a>

#### `via-indigo-500`

**Category / plain meaning:** Colors / Gradient. Sets the middle gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**Actual locations:** [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.via-indigo-500 {
  --tw-gradient-via: var(--color-indigo-500);
  --tw-gradient-via-stops: var(--tw-gradient-position), var(--tw-gradient-from) var(--tw-gradient-from-position), var(--tw-gradient-via) var(--tw-gradient-via-position), var(--tw-gradient-to) var(--tw-gradient-to-position);
  --tw-gradient-stops: var(--tw-gradient-via-stops);
}
```

**Configured values:** `--color-indigo-500: oklch(58.5% 0.233 277.117)`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** This middle gradient stop contribution disappears; another active rule, inherited value or default determines appearance. Gradient stop utilities require a gradient background.

**Why here / relationships:** Text color can inherit; background and border generally do not. Border color needs a border width; shadow color needs shadow geometry; gradient colors need a gradient image. Alpha suffixes blend against the actual backdrop. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="via-indigo-500"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-w-12-387a48bd"></a>

#### `w-12`

**Category / plain meaning:** Sizing. Sets width to 3rem (48px with 16px root), using 12 spacing units.

**Actual locations:** [src/components/Teams.tsx:20](src/components/Teams.tsx#L20), [src/components/Teams.tsx:29](src/components/Teams.tsx#L29), [src/components/Teams.tsx:38](src/components/Teams.tsx#L38), [src/components/Teams.tsx:47](src/components/Teams.tsx#L47), [src/components/Teams.tsx:56](src/components/Teams.tsx#L56).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.w-12 {
  width: calc(var(--spacing) * 12);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The box loses this explicit size/cap; intrinsic content, flex/grid sizing and other utilities take over.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="w-12"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-w-32-e1a2c214"></a>

#### `w-32`

**Category / plain meaning:** Sizing. Sets width to 8rem (128px with 16px root), using 32 spacing units.

**Actual locations:** [src/components/Footer.tsx:82](src/components/Footer.tsx#L82), [src/components/Navbar.tsx:24](src/components/Navbar.tsx#L24).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.w-32 {
  width: calc(var(--spacing) * 32);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The box loses this explicit size/cap; intrinsic content, flex/grid sizing and other utilities take over.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="w-32"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-w-8-5-31210e74"></a>

#### `w-8.5`

**Category / plain meaning:** Sizing. Sets width to 2.125rem (34px with 16px root), using 8.5 spacing units.

**Actual locations:** [src/assets/moon_icon.svg:1](src/assets/moon_icon.svg#L1), [src/assets/sun_icon.svg:1](src/assets/sun_icon.svg#L1).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.w-8\.5 {
  width: calc(var(--spacing) * 8.5);
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The box loses this explicit size/cap; intrinsic content, flex/grid sizing and other utilities take over.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="w-8.5"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-w-300px-a4cce786"></a>

#### `w-[300px]`

**Category / plain meaning:** Sizing / Arbitrary value. Sets width to exactly 300px; here the glow uses a 300×300px box.

**Actual locations:** [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.w-\[300px\] {
  width: 300px;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The decorative glow no longer has the corresponding explicit dimension.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="w-[300px]"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-w-fit-8cfb5a42"></a>

#### `w-fit`

**Category / plain meaning:** Width. Uses width:fit-content so the tablist wraps its contents within available constraints.

**Actual locations:** [src/components/Features.tsx:21](src/components/Features.tsx#L21).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.w-fit {
  width: fit-content;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The block can expand to available width instead of hugging tabs.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="w-fit"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-w-full-58d0413d"></a>

#### `w-full`

**Category / plain meaning:** Width. Sets width:100% of the containing block, not the viewport.

**Actual locations:** [src/components/Features.tsx:17](src/components/Features.tsx#L17), [src/components/Footer.tsx:109](src/components/Footer.tsx#L109), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Hero.tsx:39](src/components/Hero.tsx#L39), [src/components/Title.tsx:12](src/components/Title.tsx#L12), [src/components/TrustedBy.tsx:19](src/components/TrustedBy.tsx#L19), [src/components/TrustedBy.tsx:26](src/components/TrustedBy.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.w-full {
  width: 100%;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The image/control can use intrinsic or automatic width instead.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="w-full"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-xl-leading-95px-f07635f6"></a>

#### `xl:leading-[95px]`

**Category / plain meaning:** Typography / Arbitrary value. Sets line-height exactly 95px at the xl breakpoint, matching the large Hero heading.

**Actual locations:** [src/components/Hero.tsx:17](src/components/Hero.tsx#L17).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.xl\:leading-\[95px\] {
  @media (width >= 80rem) {
    --tw-leading: 95px;
    line-height: 95px;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width >=80rem (normally 1280px).

**Visual impact and removal:** The heading uses another or inherited line-height, changing line spacing and height.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="xl:leading-[95px]"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-xl-px-40-9ad6ff86"></a>

#### `xl:px-40`

**Category / plain meaning:** Spacing. Sets horizontal/logical inline padding to 10rem (160px with a 16px root). Numeric scale is 40 × --spacing (0.25rem).

**Actual locations:** [src/components/Features.tsx:16](src/components/Features.tsx#L16), [src/components/Footer.tsx:71](src/components/Footer.tsx#L71), [src/components/Hero.tsx:10](src/components/Hero.tsx#L10), [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19), [src/components/Services.tsx:31](src/components/Services.tsx#L31), [src/components/Teams.tsx:10](src/components/Teams.tsx#L10), [src/components/TrustedBy.tsx:13](src/components/TrustedBy.tsx#L13).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.xl\:px-40 {
  @media (width >= 80rem) {
    padding-inline: calc(var(--spacing) * 40);
  }
}
```

**Configured values:** `--spacing: 0.25rem`. These are compiler/theme values, not a browser-specific final computed-style measurement.

**Activation:** viewport width >=80rem (normally 1280px).

**Visual impact and removal:** This horizontal/logical inline padding contribution disappears; adjacent content becomes closer or falls back to another active spacing rule.

**Why here / relationships:** Padding is inside the border; margin is outside; gap belongs to the parent and separates children. Responsive/state versions change only their own property when active. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="xl:px-40"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-xl-text-84px-e15c8d85"></a>

#### `xl:text-[84px]`

**Category / plain meaning:** Typography / Arbitrary value. Sets font-size:84px rather than a rem-based theme size.

**Actual locations:** [src/components/Hero.tsx:17](src/components/Hero.tsx#L17).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.xl\:text-\[84px\] {
  @media (width >= 80rem) {
    font-size: 84px;
  }
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** viewport width >=80rem (normally 1280px).

**Visual impact and removal:** The Hero heading keeps its smaller responsive font-size instead.

**Why here / relationships:** Font-size, line-height, font weight and color are separate properties. Responsive size utilities override only when active; the universal font-weight rule can win the weight cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="xl:text-[84px]"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-z-0-3b96a760"></a>

#### `z-0`

**Category / plain meaning:** Z-index. Sets z-index to 0, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context.

**Actual locations:** [src/components/ServiceCard.tsx:26](src/components/ServiceCard.tsx#L26).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.z-0 {
  z-index: 0;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The element uses auto or another z-index and may appear behind/in front of different siblings.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="z-0"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-z-10-418e44ad"></a>

#### `z-10`

**Category / plain meaning:** Z-index. Sets z-index to 10, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context.

**Actual locations:** [src/components/ServiceCard.tsx:30](src/components/ServiceCard.tsx#L30).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.z-10 {
  z-index: 10;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The element uses auto or another z-index and may appear behind/in front of different siblings.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="z-10"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

<a id="utility-z-20-4e8f0a87"></a>

#### `z-20`

**Category / plain meaning:** Z-index. Sets z-index to 20, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context.

**Actual locations:** [src/components/Navbar.tsx:19](src/components/Navbar.tsx#L19).

**Equivalent generated CSS** (nested variant selectors/media conditions are preserved):

```css
.z-20 {
  z-index: 20;
}
```

**Value interpretation:** The rule above contains literal values or internal `--tw-*` composition variables. Internal variables are set by companion utilities and Tailwind registrations; the final result depends on those active values and the browser layout. No fixed pixel value is claimed for relative/automatic sizing.

**Activation:** all screen sizes/states, unless another active rule overrides it.

**Visual impact and removal:** The element uses auto or another z-index and may appear behind/in front of different siblings.

**Why here / relationships:** Use it with the exact companion utilities in the class-expression breakdown below; each rule contributes independently to the browser cascade. The linked source locations show the real host element and its content; the component walkthrough explains that element’s purpose.

**Minimal example:** `className="z-20"` on the existing flex/grid/positioned element. This is an isolated demonstration, not a proposed application change.

### 15.6 Complex and arbitrary expressions decoded

- `[mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]`: the brackets enclose an entire property/value pair. `mask-image` uses the gradient as an alpha mask. Underscores become spaces: `to bottom`, `black 70%`, `transparent 100%`. The solid black region has full alpha through 70%; color hue itself is not painting black over the photo. From 70 to 100%, alpha decreases to zero and the page background shows through. The image remains in layout and the DOM. This is different from changing the image's opacity as a whole.
- `dark:bg-[#090F1C]`: dark-mode selector plus an explicit hex surface color, not a theme token. The rule applies to App's root wrapper, not automatically the browser body outside it.
- `from-[#2563EB]` and `from-[#5044E5]`: explicit gradient start colors; paired with bg-gradient-to-r and the corresponding to class.
- `to-[#60A5FA]`, `to-[#818CF8]`, `to-[#D8CEFA]`: explicit gradient endpoint colors on Hero spans. Each span has its own gradient box.
- `xl:text-[84px]` and `xl:leading-[95px]`: only at >=80rem, use a fixed 84px font size and 95px line height. Text size and line-height are different properties; the second allows a deliberately spaced multi-line heading.
- `w-[300px]` / `h-[300px]`: fixed glow dimensions. The inline style subtracts 150 from the x/y coordinate, half the width/height; no pointer movement updates those coordinates currently.
- `rounded-[10px]`: explicit inner-card radius. It does not change the outer rounded-xl border radius, so the nesting can show a separate contour.
- `dark:bg-gray-900/70`, `bg-white/50`, `dark:shadow-white/10`, `dark:shadow-white/5`, `border-indigo-500/15`, `border-white/15`, and white text alpha variants use color alpha, not element-wide opacity. Compare to opacity-60 on team role text, which composites the entire element.
- `sm:hover:border-b` combines viewport width and hover conditions. `dark:hover:text-white` combines root-class dark selection and hover. The base rule must still be valid.

The entries above cover every bracket-based class in the current source. Non-bracket complex expressions in Features combine static classes and one ternary branch, described for every expression next.

### 15.7 Every actual class expression, organized by file

For each expression, the inventory lists every static token and both possible conditional branches. The numbered source line identifies the start of that expression in the inspected snapshot. Each token links to its complete explanation above. Repeated expressions are retained, because they belong to distinct actual elements. Source line numbers can move after edits; the file links remain the primary reference.

#### index.html

**Expression at line 2:** [index.html](index.html#L2)

```tsx
"scroll-smooth"
```

**Class-by-class:**

- [`scroll-smooth`](#utility-scroll-smooth-3ee2fceb) — Uses scroll-behavior:smooth for applicable programmatic/hash scrolling; users still control ordinary scrolling.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

#### src/App.tsx

**Expression at line 18:** [src/App.tsx](src/App.tsx#L18)

```tsx
"dark:bg-[#090F1C] relative overflow-x-clip"
```

**Class-by-class:**

- [`dark:bg-[#090F1C]`](#utility-dark-bg-090f1c-fb289554) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`relative`](#utility-relative-d2d9e1f1) — Keeps the element in normal flow and establishes a positioning reference for absolute descendants.
- [`overflow-x-clip`](#utility-overflow-x-clip-da69da82) — Clips horizontal overflow without establishing a horizontal scroll container.

**How this expression works as a whole:** Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction.

#### src/assets/moon_icon.svg

**Expression at line 1:** [src/assets/moon_icon.svg](src/assets/moon_icon.svg#L1)

```tsx
"h-8.5 w-8.5 p-1.5 rounded-full cursor-pointer text-gray-600 border border-indigo-500/15"
```

**Class-by-class:**

- [`h-8.5`](#utility-h-8-5-6b5228d9) — Sets height to 2.125rem (34px with 16px root), using 8.5 spacing units.
- [`w-8.5`](#utility-w-8-5-31210e74) — Sets width to 2.125rem (34px with 16px root), using 8.5 spacing units.
- [`p-1.5`](#utility-p-1-5-73d0224d) — Sets padding on all sides to 0.375rem (6px with a 16px root). Numeric scale is 1.5 × --spacing (0.25rem).
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`cursor-pointer`](#utility-cursor-pointer-d2fa8848) — Requests a pointing-hand pointer over the element. It does not add a click handler or keyboard behavior.
- [`text-gray-600`](#utility-text-gray-600-c5e0ad18) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-indigo-500/15`](#utility-border-indigo-500-15-39b521f9) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

#### src/assets/sun_icon.svg

**Expression at line 1:** [src/assets/sun_icon.svg](src/assets/sun_icon.svg#L1)

```tsx
"h-8.5 w-8.5 p-1.5 rounded-full bg-primary-dark/10 cursor-pointer text-gray-200 border border-white/15"
```

**Class-by-class:**

- [`h-8.5`](#utility-h-8-5-6b5228d9) — Sets height to 2.125rem (34px with 16px root), using 8.5 spacing units.
- [`w-8.5`](#utility-w-8-5-31210e74) — Sets width to 2.125rem (34px with 16px root), using 8.5 spacing units.
- [`p-1.5`](#utility-p-1-5-73d0224d) — Sets padding on all sides to 0.375rem (6px with a 16px root). Numeric scale is 1.5 × --spacing (0.25rem).
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`bg-primary-dark/10`](#utility-bg-primary-dark-10-50b0e6ac) — No primary-dark color token is defined. The moon SVG includes this token but the compiler emits no rule.
- [`cursor-pointer`](#utility-cursor-pointer-d2fa8848) — Requests a pointing-hand pointer over the element. It does not add a click handler or keyboard behavior.
- [`text-gray-200`](#utility-text-gray-200-6af4a9ec) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-white/15`](#utility-border-white-15-07b385a4) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

#### src/components/Features.tsx

**Expression at line 16:** [src/components/Features.tsx](src/components/Features.tsx#L16)

```tsx
"scroll-mt-24 px-4 py-16 sm:px-12 lg:px-24 xl:px-40"
```

**Class-by-class:**

- [`scroll-mt-24`](#utility-scroll-mt-24-e62f9415) — Sets top scroll margin used when scrolling an anchor into view to 6rem (96px with a 16px root). Numeric scale is 24 × --spacing (0.25rem).
- [`px-4`](#utility-px-4-9513b396) — Sets horizontal/logical inline padding to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`py-16`](#utility-py-16-b7f39944) — Sets vertical/logical block padding to 4rem (64px with a 16px root). Numeric scale is 16 × --spacing (0.25rem).
- [`sm:px-12`](#utility-sm-px-12-a3036aa3) — Sets horizontal/logical inline padding to 3rem (48px with a 16px root). Numeric scale is 12 × --spacing (0.25rem).
- [`lg:px-24`](#utility-lg-px-24-a76ae3c5) — Sets horizontal/logical inline padding to 6rem (96px with a 16px root). Numeric scale is 24 × --spacing (0.25rem).
- [`xl:px-40`](#utility-xl-px-40-9ad6ff86) — Sets horizontal/logical inline padding to 10rem (160px with a 16px root). Numeric scale is 40 × --spacing (0.25rem).

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 17:** [src/components/Features.tsx](src/components/Features.tsx#L17)

```tsx
"mx-auto w-full max-w-4xl"
```

**Class-by-class:**

- [`mx-auto`](#utility-mx-auto-1752f114) — Sets horizontal logical margins to auto; with a constrained width this centers a block.
- [`w-full`](#utility-w-full-58d0413d) — Sets width:100% of the containing block, not the viewport.
- [`max-w-4xl`](#utility-max-w-4xl-0b7e63b9) — Caps maximum width using --container-4xl=56rem; works together with w-full rather than forcing the viewport width.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 21:** [src/components/Features.tsx](src/components/Features.tsx#L21)

```tsx
"mx-auto mb-6 flex w-fit rounded-full border border-gray-200 bg-gray-100 p-1 dark:border-gray-700 dark:bg-gray-900"
```

**Class-by-class:**

- [`mx-auto`](#utility-mx-auto-1752f114) — Sets horizontal logical margins to auto; with a constrained width this centers a block.
- [`mb-6`](#utility-mb-6-33e782a0) — Sets bottom margin to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).
- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`w-fit`](#utility-w-fit-8cfb5a42) — Uses width:fit-content so the tablist wraps its contents within available constraints.
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-gray-200`](#utility-border-gray-200-5ec8a83f) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`bg-gray-100`](#utility-bg-gray-100-736d7c58) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`p-1`](#utility-p-1-1dee6e3e) — Sets padding on all sides to 0.25rem (4px with a 16px root). Numeric scale is 1 × --spacing (0.25rem).
- [`dark:border-gray-700`](#utility-dark-border-gray-700-51ebc0fe) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:bg-gray-900`](#utility-dark-bg-gray-900-9aeeca6f) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction.

**Expression at line 44:** [src/components/Features.tsx](src/components/Features.tsx#L44)

```tsx
{`rounded-full px-5 py-2.5 text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected ? "bg-primary text-white shadow-sm" : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"}`}
```

**Class-by-class:**

- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`px-5`](#utility-px-5-220ac1a9) — Sets horizontal/logical inline padding to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).
- [`py-2.5`](#utility-py-2-5-ee09e8f0) — Sets vertical/logical block padding to 0.625rem (10px with a 16px root). Numeric scale is 2.5 × --spacing (0.25rem).
- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).
- [`transition-colors`](#utility-transition-colors-eae17884) — Sets transition-property to the generated set of color-related properties, not geometry or opacity. See emitted CSS for default duration/easing declarations.
- [`duration-200`](#utility-duration-200-10e9f177) — Sets transition duration to 200ms (0.2s). This controls CSS transitions, not Motion transition.duration props.
- [`focus-visible:outline-2`](#utility-focus-visible-outline-2-40e9690f) — Sets a 2px outline width and solid style; outlines do not reserve layout space.
- [`focus-visible:outline-offset-2`](#utility-focus-visible-outline-offset-2-3910657f) — Offsets the outline 2px away from the border edge.
- [`focus-visible:outline-primary`](#utility-focus-visible-outline-primary-2b1c7d88) — Sets the outline color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`bg-primary`](#utility-bg-primary-0c2864fb) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`text-white`](#utility-text-white-5e9a40ae) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`shadow-sm`](#utility-shadow-sm-70acc1d5) — Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it.
- [`text-gray-600`](#utility-text-gray-600-c5e0ad18) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`hover:text-gray-900`](#utility-hover-text-gray-900-a255a0c4) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-gray-400`](#utility-dark-text-gray-400-f7063e19) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:hover:text-white`](#utility-dark-hover-text-white-f1442712) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width. Transition-property selects what animates and duration/easing choose timing. These CSS classes are distinct from Motion props. Invalid transition spellings contribute no rule.

**All dynamic outcomes:** when selected is true, append `bg-primary text-white shadow-sm`; when false, append `text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white`. The static rounded/padding/type/transition/focus classes remain in both cases. Dark and hover conditions further select which of the unselected text rules is active.

**Expression at line 54:** [src/components/Features.tsx](src/components/Features.tsx#L54)

```tsx
"relative overflow-hidden rounded-3xl"
```

**Class-by-class:**

- [`relative`](#utility-relative-d2d9e1f1) — Keeps the element in normal flow and establishes a positioning reference for absolute descendants.
- [`overflow-hidden`](#utility-overflow-hidden-d5111d0e) — Clips overflow in both axes; unlike clip, hidden can create a programmatically scrollable container.
- [`rounded-3xl`](#utility-rounded-3xl-035dbac9) — Uses --radius-3xl, 1.5rem (24px at a 16px root).

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 56:** [src/components/Features.tsx](src/components/Features.tsx#L56)

```tsx
"grid"
```

**Class-by-class:**

- [`grid`](#utility-grid-0f2a693e) — Creates a two-dimensional grid; direct children can be placed into columns and rows.

**How this expression works as a whole:** The grid display establishes tracks. Column utilities determine track count; grid-line placements overlap Features panels in one cell when present. Responsive column rules only apply at their breakpoint.

**Expression at line 64:** [src/components/Features.tsx](src/components/Features.tsx#L64)

```tsx
{`h-full col-start-1 row-start-1 transition-opacity duration-200 ease-in-out motion-reduce:transition-none ${
                                flipped ? "opacity-0 pointer-events-none" : "opacity-100"
                            }`}
```

**Class-by-class:**

- [`h-full`](#utility-h-full-57c930dc) — Sets height:100%; percentage height resolution depends on the containing block.
- [`col-start-1`](#utility-col-start-1-20cb9e4e) — Starts the grid item at column line 1. With row-start-1, both audience panels share a cell.
- [`row-start-1`](#utility-row-start-1-fadce0e7) — Starts the grid item at row line 1; together with col-start-1 it overlays panel layouts.
- [`transition-opacity`](#utility-transition-opacity-2cdd0166) — Sets transition-property to opacity only. See emitted CSS for default duration/easing declarations.
- [`duration-200`](#utility-duration-200-10e9f177) — Sets transition duration to 200ms (0.2s). This controls CSS transitions, not Motion transition.duration props.
- [`ease-in-out`](#utility-ease-in-out-16c2539d) — Sets the standard in-out cubic-bezier timing function for transitions.
- [`motion-reduce:transition-none`](#utility-motion-reduce-transition-none-b2ed949e) — Sets transition-property to none, disabling CSS transitions. See emitted CSS for default duration/easing declarations.
- [`opacity-0`](#utility-opacity-0-94f91922) — Sets opacity to 0 (0%); affects compositing of the whole element/subtree, not DOM presence or layout.
- [`pointer-events-none`](#utility-pointer-events-none-33228ff7) — Excludes the element from pointer hit testing; it does not by itself remove keyboard focusability or accessibility exposure.
- [`opacity-100`](#utility-opacity-100-65694092) — Sets opacity to 1 (100%); affects compositing of the whole element/subtree, not DOM presence or layout.

**How this expression works as a whole:** Transition-property selects what animates and duration/easing choose timing. These CSS classes are distinct from Motion props. Invalid transition spellings contribute no rule.

**All dynamic outcomes:** audience-panel-0: flipped=true appends opacity-0 pointer-events-none; flipped=false appends opacity-100. Static full height, shared grid cell, transition-opacity, duration and easing stay in both cases. Reduced-motion disables this CSS transition; inert/aria-hidden are separate props, not classes.

**Expression at line 92:** [src/components/Features.tsx](src/components/Features.tsx#L92)

```tsx
{`h-full col-start-1 row-start-1 transition-opacity duration-200 ease-in-out motion-reduce:transition-none ${
                                flipped ? "opacity-100" : "opacity-0 pointer-events-none"
                            }`}
```

**Class-by-class:**

- [`h-full`](#utility-h-full-57c930dc) — Sets height:100%; percentage height resolution depends on the containing block.
- [`col-start-1`](#utility-col-start-1-20cb9e4e) — Starts the grid item at column line 1. With row-start-1, both audience panels share a cell.
- [`row-start-1`](#utility-row-start-1-fadce0e7) — Starts the grid item at row line 1; together with col-start-1 it overlays panel layouts.
- [`transition-opacity`](#utility-transition-opacity-2cdd0166) — Sets transition-property to opacity only. See emitted CSS for default duration/easing declarations.
- [`duration-200`](#utility-duration-200-10e9f177) — Sets transition duration to 200ms (0.2s). This controls CSS transitions, not Motion transition.duration props.
- [`ease-in-out`](#utility-ease-in-out-16c2539d) — Sets the standard in-out cubic-bezier timing function for transitions.
- [`motion-reduce:transition-none`](#utility-motion-reduce-transition-none-b2ed949e) — Sets transition-property to none, disabling CSS transitions. See emitted CSS for default duration/easing declarations.
- [`opacity-100`](#utility-opacity-100-65694092) — Sets opacity to 1 (100%); affects compositing of the whole element/subtree, not DOM presence or layout.
- [`opacity-0`](#utility-opacity-0-94f91922) — Sets opacity to 0 (0%); affects compositing of the whole element/subtree, not DOM presence or layout.
- [`pointer-events-none`](#utility-pointer-events-none-33228ff7) — Excludes the element from pointer hit testing; it does not by itself remove keyboard focusability or accessibility exposure.

**How this expression works as a whole:** Transition-property selects what animates and duration/easing choose timing. These CSS classes are distinct from Motion props. Invalid transition spellings contribute no rule.

**All dynamic outcomes:** audience-panel-1: flipped=true appends opacity-100; flipped=false appends opacity-0 pointer-events-none. Static full height, shared grid cell, transition-opacity, duration and easing stay in both cases. Reduced-motion disables this CSS transition; inert/aria-hidden are separate props, not classes.

#### src/components/ServiceCard.tsx

**Expression at line 22:** [src/components/ServiceCard.tsx](src/components/ServiceCard.tsx#L22)

```tsx
"relative overflow-hidden max-w-lg m-2 sm:m-4 rounded-xl border
        border-gray-200 dark:border-gray-700 shadow-2xl shadow-gray-100
        dark:shadow-white/10"
```

**Class-by-class:**

- [`relative`](#utility-relative-d2d9e1f1) — Keeps the element in normal flow and establishes a positioning reference for absolute descendants.
- [`overflow-hidden`](#utility-overflow-hidden-d5111d0e) — Clips overflow in both axes; unlike clip, hidden can create a programmatically scrollable container.
- [`max-w-lg`](#utility-max-w-lg-98e808fc) — Caps maximum width using --container-lg=32rem; works together with w-full rather than forcing the viewport width.
- [`m-2`](#utility-m-2-8ae2a410) — Sets margin on all sides to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).
- [`sm:m-4`](#utility-sm-m-4-89ae7e01) — Sets margin on all sides to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`rounded-xl`](#utility-rounded-xl-6ad537f2) — Uses --radius-xl, 0.75rem (12px at a 16px root).
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-gray-200`](#utility-border-gray-200-5ec8a83f) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:border-gray-700`](#utility-dark-border-gray-700-51ebc0fe) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`shadow-2xl`](#utility-shadow-2xl-5b90a071) — Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it.
- [`shadow-gray-100`](#utility-shadow-gray-100-fe42011e) — Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:shadow-white/10`](#utility-dark-shadow-white-10-fdbc0b65) — Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 26:** [src/components/ServiceCard.tsx](src/components/ServiceCard.tsx#L26)

```tsx
{`pointer-events-none blur-2xl rounded-full bg-gradient-to-r
            from-blur-500 via-indigo-500 to-purple-500 w-[300px] h-[300px] absolute z-0 
            translation-opacitiy duration-500 mix-blend-lighten ${visible ? 'opacity-70' : 'opacity-0'}`}
```

**Class-by-class:**

- [`pointer-events-none`](#utility-pointer-events-none-33228ff7) — Excludes the element from pointer hit testing; it does not by itself remove keyboard focusability or accessibility exposure.
- [`blur-2xl`](#utility-blur-2xl-126ae199) — Blurs the element itself using --blur-2xl (40px), softening the colored glow.
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`bg-gradient-to-r`](#utility-bg-gradient-to-r-d29c5b21) — Builds a rightward linear gradient using Tailwind gradient stop variables and Oklab interpolation.
- [`from-blur-500`](#utility-from-blur-500-667c81f6) — blur-500 is not a defined color palette name, so no starting gradient color is generated.
- [`via-indigo-500`](#utility-via-indigo-500-a0f7e582) — Sets the middle gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`to-purple-500`](#utility-to-purple-500-fe6d5657) — Sets the ending gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`w-[300px]`](#utility-w-300px-a4cce786) — Sets width to exactly 300px; here the glow uses a 300×300px box.
- [`h-[300px]`](#utility-h-300px-43c59226) — Sets height to exactly 300px; here the glow uses a 300×300px box.
- [`absolute`](#utility-absolute-747355bd) — Removes the element from normal flow and positions it against its containing block, usually the nearest positioned ancestor.
- [`z-0`](#utility-z-0-3b96a760) — Sets z-index to 0, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context.
- [`translation-opacitiy`](#utility-translation-opacitiy-b6c870dd) — Misspelled transition-opacity; it generates no transition-property rule.
- [`duration-500`](#utility-duration-500-cd4b2249) — Sets transition duration to 500ms (0.5s). This controls CSS transitions, not Motion transition.duration props.
- [`mix-blend-lighten`](#utility-mix-blend-lighten-02508c19) — Uses lighten blending against the backdrop, choosing lighter channel results during compositing.
- [`opacity-70`](#utility-opacity-70-edf5f892) — Sets opacity to 0.7 (70%); affects compositing of the whole element/subtree, not DOM presence or layout.
- [`opacity-0`](#utility-opacity-0-94f91922) — Sets opacity to 0 (0%); affects compositing of the whole element/subtree, not DOM presence or layout.

**How this expression works as a whole:** The absolutely positioned box leaves normal flow. Insets locate it relative to its containing block; size and z-index determine its extent and layering. Check the nearest positioned ancestor in the component walkthrough. Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Transition-property selects what animates and duration/easing choose timing. These CSS classes are distinct from Motion props. Invalid transition spellings contribute no rule. The gradient background uses from/via/to stop variables; transparent text plus bg-clip-text shows a gradient in letters where those companion classes are present. The invalid from-blur-500 supplies no starting color.

**All dynamic outcomes:** visible=true appends opacity-70; visible=false appends opacity-0. All positioning/filter/size/blending classes stay present. The transparent glow stays in DOM and remains pointer-events-none.

**Expression at line 30:** [src/components/ServiceCard.tsx](src/components/ServiceCard.tsx#L30)

```tsx
"flex items-center gap-10 p-8 hover:p-7.5 hover:m-0.5
                transition-all rounded-[10px] bg-white dark:bg-gray-900 z-10 relative"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-10`](#utility-gap-10-aacb6183) — Sets gap between direct flex/grid items to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).
- [`p-8`](#utility-p-8-c7902d77) — Sets padding on all sides to 2rem (32px with a 16px root). Numeric scale is 8 × --spacing (0.25rem).
- [`hover:p-7.5`](#utility-hover-p-7-5-6edd233d) — Sets padding on all sides to 1.875rem (30px with a 16px root). Numeric scale is 7.5 × --spacing (0.25rem).
- [`hover:m-0.5`](#utility-hover-m-0-5-90baa335) — Sets margin on all sides to 0.125rem (2px with a 16px root). Numeric scale is 0.5 × --spacing (0.25rem).
- [`transition-all`](#utility-transition-all-9952ed32) — Sets transition-property to all animatable properties; this can include expensive layout changes. See emitted CSS for default duration/easing declarations.
- [`rounded-[10px]`](#utility-rounded-10px-d0450b0c) — Sets exactly 10px corner radius independently of the theme scale.
- [`bg-white`](#utility-bg-white-7eea8611) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:bg-gray-900`](#utility-dark-bg-gray-900-9aeeca6f) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`z-10`](#utility-z-10-418e44ad) — Sets z-index to 10, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context.
- [`relative`](#utility-relative-d2d9e1f1) — Keeps the element in normal flow and establishes a positioning reference for absolute descendants.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Transition-property selects what animates and duration/easing choose timing. These CSS classes are distinct from Motion props. Invalid transition spellings contribute no rule.

**Expression at line 33:** [src/components/ServiceCard.tsx](src/components/ServiceCard.tsx#L33)

```tsx
"bg-gray-100 dark:bg-gray-700 rounded-full"
```

**Class-by-class:**

- [`bg-gray-100`](#utility-bg-gray-100-736d7c58) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:bg-gray-700`](#utility-dark-bg-gray-700-adc5972f) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.

**How this expression works as a whole:** Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction.

**Expression at line 34:** [src/components/ServiceCard.tsx](src/components/ServiceCard.tsx#L34)

```tsx
"max-w-24 bg-white 
                        dark:bg-gray-900 rounded-full m-2"
```

**Class-by-class:**

- [`max-w-24`](#utility-max-w-24-c257e4de) — Sets maximum width to 6rem (96px with 16px root), using 24 spacing units.
- [`bg-white`](#utility-bg-white-7eea8611) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:bg-gray-900`](#utility-dark-bg-gray-900-9aeeca6f) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`m-2`](#utility-m-2-8ae2a410) — Sets margin on all sides to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).

**How this expression works as a whole:** Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction.

**Expression at line 37:** [src/components/ServiceCard.tsx](src/components/ServiceCard.tsx#L37)

```tsx
"flex-1"
```

**Class-by-class:**

- [`flex-1`](#utility-flex-1-7bd5bab6) — Uses flex:1 so the item grows and shrinks to share available main-axis space.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 38:** [src/components/ServiceCard.tsx](src/components/ServiceCard.tsx#L38)

```tsx
"font-blod"
```

**Class-by-class:**

- [`font-blod`](#utility-font-blod-365e502d) — Misspelling of font-bold in ServiceCard; no font weight is generated.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 39:** [src/components/ServiceCard.tsx](src/components/ServiceCard.tsx#L39)

```tsx
"text-sm mt-2"
```

**Class-by-class:**

- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).
- [`mt-2`](#utility-mt-2-f28fea81) — Sets top margin to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

#### src/components/Services.tsx

**Expression at line 31:** [src/components/Services.tsx](src/components/Services.tsx#L31)

```tsx
"relative flex flex-col items-center gap-7 px-4
        sm:px-12 lg:px-24 xl:px-40 pt-30 text-gray-700 dark:text-white"
```

**Class-by-class:**

- [`relative`](#utility-relative-d2d9e1f1) — Keeps the element in normal flow and establishes a positioning reference for absolute descendants.
- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`flex-col`](#utility-flex-col-302c0d12) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-7`](#utility-gap-7-cc30d00b) — Sets gap between direct flex/grid items to 1.75rem (28px with a 16px root). Numeric scale is 7 × --spacing (0.25rem).
- [`px-4`](#utility-px-4-9513b396) — Sets horizontal/logical inline padding to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`sm:px-12`](#utility-sm-px-12-a3036aa3) — Sets horizontal/logical inline padding to 3rem (48px with a 16px root). Numeric scale is 12 × --spacing (0.25rem).
- [`lg:px-24`](#utility-lg-px-24-a76ae3c5) — Sets horizontal/logical inline padding to 6rem (96px with a 16px root). Numeric scale is 24 × --spacing (0.25rem).
- [`xl:px-40`](#utility-xl-px-40-9ad6ff86) — Sets horizontal/logical inline padding to 10rem (160px with a 16px root). Numeric scale is 40 × --spacing (0.25rem).
- [`pt-30`](#utility-pt-30-acaaae86) — Sets top padding to 7.5rem (120px with a 16px root). Numeric scale is 30 × --spacing (0.25rem).
- [`text-gray-700`](#utility-text-gray-700-5331f102) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-white`](#utility-dark-text-white-11f4aa41) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 34:** [src/components/Services.tsx](src/components/Services.tsx#L34)

```tsx
"absolute -top-110 -left-70 -z-1 dark:hidden"
```

**Class-by-class:**

- [`absolute`](#utility-absolute-747355bd) — Removes the element from normal flow and positions it against its containing block, usually the nearest positioned ancestor.
- [`-top-110`](#utility-top-110-1647561f) — Sets top inset to -27.5rem (-440px at 16px root). Negative insets move the positioned decoration beyond that edge.
- [`-left-70`](#utility-left-70-3008a869) — Sets left inset to -17.5rem (-280px at 16px root). Negative insets move the positioned decoration beyond that edge.
- [`-z-1`](#utility-z-1-beea3c02) — Sets z-index to -1, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context.
- [`dark:hidden`](#utility-dark-hidden-45312221) — Sets display:none, removing the element box from layout and normal accessibility exposure.

**How this expression works as a whole:** The absolutely positioned box leaves normal flow. Insets locate it relative to its containing block; size and z-index determine its extent and layering. Check the nearest positioned ancestor in the component walkthrough.

**Expression at line 38:** [src/components/Services.tsx](src/components/Services.tsx#L38)

```tsx
"grid grid-cols-1 md:grid-cols-3 gap-4"
```

**Class-by-class:**

- [`grid`](#utility-grid-0f2a693e) — Creates a two-dimensional grid; direct children can be placed into columns and rows.
- [`grid-cols-1`](#utility-grid-cols-1-3f2a1f2e) — Defines 1 equal flexible tracks with repeat(1,minmax(0,1fr)); grid display must also be active.
- [`md:grid-cols-3`](#utility-md-grid-cols-3-561afbec) — Defines 3 equal flexible tracks with repeat(3,minmax(0,1fr)); grid display must also be active.
- [`gap-4`](#utility-gap-4-90fc3ec3) — Sets gap between direct flex/grid items to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).

**How this expression works as a whole:** The grid display establishes tracks. Column utilities determine track count; grid-line placements overlap Features panels in one cell when present. Responsive column rules only apply at their breakpoint.

#### src/components/TandC.tsx

**Expression at line 19:** [src/components/TandC.tsx](src/components/TandC.tsx#L19)

```tsx
"flex h-full flex-col rounded-3xl border border-gray-200 bg-white p-6 sm:p-10 dark:border-gray-700 dark:bg-gray-900"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`h-full`](#utility-h-full-57c930dc) — Sets height:100%; percentage height resolution depends on the containing block.
- [`flex-col`](#utility-flex-col-302c0d12) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`rounded-3xl`](#utility-rounded-3xl-035dbac9) — Uses --radius-3xl, 1.5rem (24px at a 16px root).
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-gray-200`](#utility-border-gray-200-5ec8a83f) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`bg-white`](#utility-bg-white-7eea8611) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`p-6`](#utility-p-6-c4328367) — Sets padding on all sides to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).
- [`sm:p-10`](#utility-sm-p-10-b5743598) — Sets padding on all sides to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).
- [`dark:border-gray-700`](#utility-dark-border-gray-700-51ebc0fe) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:bg-gray-900`](#utility-dark-bg-gray-900-9aeeca6f) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction.

**Expression at line 21:** [src/components/TandC.tsx](src/components/TandC.tsx#L21)

```tsx
"text-sm font-semibold text-blue-600"
```

**Class-by-class:**

- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).
- [`font-semibold`](#utility-font-semibold-87e86ce3) — Requests font-weight:600 using --font-weight-semibold, subject to the unlayered universal 500 rule.
- [`text-blue-600`](#utility-text-blue-600-74cb385d) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 25:** [src/components/TandC.tsx](src/components/TandC.tsx#L25)

```tsx
"mt-4 text-3xl font-bold text-gray-900 dark:text-white"
```

**Class-by-class:**

- [`mt-4`](#utility-mt-4-dc1d1f5a) — Sets top margin to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`text-3xl`](#utility-text-3xl-08bcbbaf) — Sets font-size:1.875rem with default line-height:2.25rem (subject to an explicit leading utility).
- [`font-bold`](#utility-font-bold-06707103) — Requests font-weight:700 using --font-weight-bold, subject to the unlayered universal 500 rule.
- [`text-gray-900`](#utility-text-gray-900-acee8cdd) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-white`](#utility-dark-text-white-11f4aa41) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 29:** [src/components/TandC.tsx](src/components/TandC.tsx#L29)

```tsx
"mt-4 text-gray-500 dark:text-gray-400"
```

**Class-by-class:**

- [`mt-4`](#utility-mt-4-dc1d1f5a) — Sets top margin to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`text-gray-500`](#utility-text-gray-500-99e73850) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-gray-400`](#utility-dark-text-gray-400-f7063e19) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 33:** [src/components/TandC.tsx](src/components/TandC.tsx#L33)

```tsx
"mt-6 space-y-3"
```

**Class-by-class:**

- [`mt-6`](#utility-mt-6-356df208) — Sets top margin to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).
- [`space-y-3`](#utility-space-y-3-b8ceaab1) — Sets vertical spacing between successive non-hidden direct children to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem).

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 35:** [src/components/TandC.tsx](src/components/TandC.tsx#L35)

```tsx
"flex gap-3 text-gray-700 dark:text-gray-200"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`gap-3`](#utility-gap-3-d7db3451) — Sets gap between direct flex/grid items to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem).
- [`text-gray-700`](#utility-text-gray-700-5331f102) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-gray-200`](#utility-dark-text-gray-200-dc9703ee) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 36:** [src/components/TandC.tsx](src/components/TandC.tsx#L36)

```tsx
"text-blue-600"
```

**Class-by-class:**

- [`text-blue-600`](#utility-text-blue-600-74cb385d) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 42:** [src/components/TandC.tsx](src/components/TandC.tsx#L42)

```tsx
"mt-auto flex flex-wrap items-center justify-between gap-4 pt-8"
```

**Class-by-class:**

- [`mt-auto`](#utility-mt-auto-930e37ac) — Uses margin-top:auto, absorbing available vertical flex space above the action row.
- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`flex-wrap`](#utility-flex-wrap-faa8a23c) — Allows flex items to continue onto another line when the main-axis space is insufficient.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`justify-between`](#utility-justify-between-32c92bb1) — Distributes remaining main-axis space between items, keeping edge items at opposite ends.
- [`gap-4`](#utility-gap-4-90fc3ec3) — Sets gap between direct flex/grid items to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`pt-8`](#utility-pt-8-2ab30994) — Sets top padding to 2rem (32px with a 16px root). Numeric scale is 8 × --spacing (0.25rem).

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border.

**Expression at line 45:** [src/components/TandC.tsx](src/components/TandC.tsx#L45)

```tsx
"inline-flex rounded-full border border-gray-200 px-5 py-2 text-sm dark:border-gray-600 dark:text-white"
```

**Class-by-class:**

- [`inline-flex`](#utility-inline-flex-12330685) — Creates a flex container participating as an inline-level box, fitting a compact call-to-action.
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-gray-200`](#utility-border-gray-200-5ec8a83f) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`px-5`](#utility-px-5-220ac1a9) — Sets horizontal/logical inline padding to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).
- [`py-2`](#utility-py-2-b5edc3ea) — Sets vertical/logical block padding to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).
- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).
- [`dark:border-gray-600`](#utility-dark-border-gray-600-09f1b172) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-white`](#utility-dark-text-white-11f4aa41) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

#### src/components/ThemeToggelBtn.tsx

**Expression at line 30:** [src/components/ThemeToggelBtn.tsx](src/components/ThemeToggelBtn.tsx#L30)

```tsx
"size-8.5 p-1.5 border border-gray-500 rounded-full"
```

**Class-by-class:**

- [`size-8.5`](#utility-size-8-5-2209fa7c) — Sets both width and height to 2.125rem (34px with 16px root), using 8.5 spacing units.
- [`p-1.5`](#utility-p-1-5-73d0224d) — Sets padding on all sides to 0.375rem (6px with a 16px root). Numeric scale is 1.5 × --spacing (0.25rem).
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-gray-500`](#utility-border-gray-500-5ed98f22) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 31:** [src/components/ThemeToggelBtn.tsx](src/components/ThemeToggelBtn.tsx#L31)

```tsx
"size-8.5 p-1.5 border border-gray-500 rounded-full"
```

**Class-by-class:**

- [`size-8.5`](#utility-size-8-5-2209fa7c) — Sets both width and height to 2.125rem (34px with 16px root), using 8.5 spacing units.
- [`p-1.5`](#utility-p-1-5-73d0224d) — Sets padding on all sides to 0.375rem (6px with a 16px root). Numeric scale is 1.5 × --spacing (0.25rem).
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-gray-500`](#utility-border-gray-500-5ed98f22) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

#### src/components/Title.tsx

**Expression at line 12:** [src/components/Title.tsx](src/components/Title.tsx#L12)

```tsx
"flex flex-col items-center gap-7 w-full"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`flex-col`](#utility-flex-col-302c0d12) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-7`](#utility-gap-7-cc30d00b) — Sets gap between direct flex/grid items to 1.75rem (28px with a 16px root). Numeric scale is 7 × --spacing (0.25rem).
- [`w-full`](#utility-w-full-58d0413d) — Sets width:100% of the containing block, not the viewport.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border.

**Expression at line 21:** [src/components/Title.tsx](src/components/Title.tsx#L21)

```tsx
"text-3xl sm:text-5xl font-medium"
```

**Class-by-class:**

- [`text-3xl`](#utility-text-3xl-08bcbbaf) — Sets font-size:1.875rem with default line-height:2.25rem (subject to an explicit leading utility).
- [`sm:text-5xl`](#utility-sm-text-5xl-9c99a471) — Sets font-size:3rem with default line-height:1 (subject to an explicit leading utility).
- [`font-medium`](#utility-font-medium-daaac3fb) — Requests font-weight:500 using --font-weight-medium. The global universal rule also sets 500.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 25:** [src/components/Title.tsx](src/components/Title.tsx#L25)

```tsx
"max-w-lg text-center text-gray-500
            dark:text-white/75 mb-6"
```

**Class-by-class:**

- [`max-w-lg`](#utility-max-w-lg-98e808fc) — Caps maximum width using --container-lg=32rem; works together with w-full rather than forcing the viewport width.
- [`text-center`](#utility-text-center-05ab1244) — Aligns inline text content centrally inside its block; does not center the block itself.
- [`text-gray-500`](#utility-text-gray-500-99e73850) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-white/75`](#utility-dark-text-white-75-017a0c08) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`mb-6`](#utility-mb-6-33e782a0) — Sets bottom margin to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

#### src/components/TrustedBy.tsx

**Expression at line 13:** [src/components/TrustedBy.tsx](src/components/TrustedBy.tsx#L13)

```tsx
"flex flex-col items-center px-4 sm:px-12 lg:px-24 xl:px-40 gap-3 text-gray-700 dark:text-white/80"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`flex-col`](#utility-flex-col-302c0d12) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`px-4`](#utility-px-4-9513b396) — Sets horizontal/logical inline padding to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`sm:px-12`](#utility-sm-px-12-a3036aa3) — Sets horizontal/logical inline padding to 3rem (48px with a 16px root). Numeric scale is 12 × --spacing (0.25rem).
- [`lg:px-24`](#utility-lg-px-24-a76ae3c5) — Sets horizontal/logical inline padding to 6rem (96px with a 16px root). Numeric scale is 24 × --spacing (0.25rem).
- [`xl:px-40`](#utility-xl-px-40-9ad6ff86) — Sets horizontal/logical inline padding to 10rem (160px with a 16px root). Numeric scale is 40 × --spacing (0.25rem).
- [`gap-3`](#utility-gap-3-d7db3451) — Sets gap between direct flex/grid items to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem).
- [`text-gray-700`](#utility-text-gray-700-5331f102) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-white/80`](#utility-dark-text-white-80-153e38d7) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 17:** [src/components/TrustedBy.tsx](src/components/TrustedBy.tsx#L17)

```tsx
"font-semibold"
```

**Class-by-class:**

- [`font-semibold`](#utility-font-semibold-87e86ce3) — Requests font-weight:600 using --font-weight-semibold, subject to the unlayered universal 500 rule.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 19:** [src/components/TrustedBy.tsx](src/components/TrustedBy.tsx#L19)

```tsx
"flex w-full items-center justify-center"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`w-full`](#utility-w-full-58d0413d) — Sets width:100% of the containing block, not the viewport.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`justify-center`](#utility-justify-center-a503dd37) — Centers content along the flex main axis (or grid inline axis when extra track-space exists).

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border.

**Expression at line 26:** [src/components/TrustedBy.tsx](src/components/TrustedBy.tsx#L26)

```tsx
"w-full max-w-4xl h-auto object-contain dark:drop-shadow-xl"
```

**Class-by-class:**

- [`w-full`](#utility-w-full-58d0413d) — Sets width:100% of the containing block, not the viewport.
- [`max-w-4xl`](#utility-max-w-4xl-0b7e63b9) — Caps maximum width using --container-4xl=56rem; works together with w-full rather than forcing the viewport width.
- [`h-auto`](#utility-h-auto-a66e9985) — Lets browser automatic sizing determine height, retaining image ratio when width is constrained.
- [`object-contain`](#utility-object-contain-fa9f409f) — Preserves the entire image inside its content box without cropping, potentially leaving spare space.
- [`dark:drop-shadow-xl`](#utility-dark-drop-shadow-xl-d684564d) — Applies filter drop shadows following image alpha rather than the rectangular element box.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

#### src/components/Footer.tsx

**Expression at line 71:** [src/components/Footer.tsx](src/components/Footer.tsx#L71)

```tsx
"bg-slate-50 dark:bg-gray-900 pt-10 sm:pt-10 mt-20 sm:mt-40 px-4
        sm:px-10 lg:px-24 xl:px-40"
```

**Class-by-class:**

- [`bg-slate-50`](#utility-bg-slate-50-02dc7d20) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:bg-gray-900`](#utility-dark-bg-gray-900-9aeeca6f) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`pt-10`](#utility-pt-10-182d6134) — Sets top padding to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).
- [`sm:pt-10`](#utility-sm-pt-10-b0830b78) — Sets top padding to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).
- [`mt-20`](#utility-mt-20-74ff1175) — Sets top margin to 5rem (80px with a 16px root). Numeric scale is 20 × --spacing (0.25rem).
- [`sm:mt-40`](#utility-sm-mt-40-e0a407ea) — Sets top margin to 10rem (160px with a 16px root). Numeric scale is 40 × --spacing (0.25rem).
- [`px-4`](#utility-px-4-9513b396) — Sets horizontal/logical inline padding to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`sm:px-10`](#utility-sm-px-10-8107275a) — Sets horizontal/logical inline padding to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).
- [`lg:px-24`](#utility-lg-px-24-a76ae3c5) — Sets horizontal/logical inline padding to 6rem (96px with a 16px root). Numeric scale is 24 × --spacing (0.25rem).
- [`xl:px-40`](#utility-xl-px-40-9ad6ff86) — Sets horizontal/logical inline padding to 10rem (160px with a 16px root). Numeric scale is 40 × --spacing (0.25rem).

**How this expression works as a whole:** Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction.

**Expression at line 74:** [src/components/Footer.tsx](src/components/Footer.tsx#L74)

```tsx
"flex justify-between lg:items-center max-lg:flex-col gap-10"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`justify-between`](#utility-justify-between-32c92bb1) — Distributes remaining main-axis space between items, keeping edge items at opposite ends.
- [`lg:items-center`](#utility-lg-items-center-0278e38d) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`max-lg:flex-col`](#utility-max-lg-flex-col-5f2dd7d8) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`gap-10`](#utility-gap-10-aacb6183) — Sets gap between direct flex/grid items to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border.

**Expression at line 80:** [src/components/Footer.tsx](src/components/Footer.tsx#L80)

```tsx
"space-y-5 text-sm text-gray-700
                dark:text-gray-400"
```

**Class-by-class:**

- [`space-y-5`](#utility-space-y-5-3d231851) — Sets vertical spacing between successive non-hidden direct children to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).
- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).
- [`text-gray-700`](#utility-text-gray-700-5331f102) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-gray-400`](#utility-dark-text-gray-400-f7063e19) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 82:** [src/components/Footer.tsx](src/components/Footer.tsx#L82)

```tsx
"w-32 sm:w-44"
```

**Class-by-class:**

- [`w-32`](#utility-w-32-e1a2c214) — Sets width to 8rem (128px with 16px root), using 32 spacing units.
- [`sm:w-44`](#utility-sm-w-44-433afda6) — Sets width to 11rem (176px with 16px root), using 44 spacing units.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 83:** [src/components/Footer.tsx](src/components/Footer.tsx#L83)

```tsx
"max-w-md"
```

**Class-by-class:**

- [`max-w-md`](#utility-max-w-md-7b757444) — Caps maximum width using --container-md=28rem; works together with w-full rather than forcing the viewport width.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 85:** [src/components/Footer.tsx](src/components/Footer.tsx#L85)

```tsx
'flex gap-8'
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`gap-8`](#utility-gap-8-a4070693) — Sets gap between direct flex/grid items to 2rem (32px with a 16px root). Numeric scale is 8 × --spacing (0.25rem).

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border.

**Expression at line 86:** [src/components/Footer.tsx](src/components/Footer.tsx#L86)

```tsx
"hover:text-primary"
```

**Class-by-class:**

- [`hover:text-primary`](#utility-hover-text-primary-b443f387) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 87:** [src/components/Footer.tsx](src/components/Footer.tsx#L87)

```tsx
"hover:text-primary"
```

**Class-by-class:**

- [`hover:text-primary`](#utility-hover-text-primary-b443f387) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 88:** [src/components/Footer.tsx](src/components/Footer.tsx#L88)

```tsx
"hover:text-primary"
```

**Class-by-class:**

- [`hover:text-primary`](#utility-hover-text-primary-b443f387) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 89:** [src/components/Footer.tsx](src/components/Footer.tsx#L89)

```tsx
"hover:text-primary"
```

**Class-by-class:**

- [`hover:text-primary`](#utility-hover-text-primary-b443f387) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 97:** [src/components/Footer.tsx](src/components/Footer.tsx#L97)

```tsx
"text-gray-600 dark:text-gray-400"
```

**Class-by-class:**

- [`text-gray-600`](#utility-text-gray-600-c5e0ad18) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-gray-400`](#utility-dark-text-gray-400-f7063e19) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 98:** [src/components/Footer.tsx](src/components/Footer.tsx#L98)

```tsx
"font-semibold"
```

**Class-by-class:**

- [`font-semibold`](#utility-font-semibold-87e86ce3) — Requests font-weight:600 using --font-weight-semibold, subject to the unlayered universal 500 rule.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 99:** [src/components/Footer.tsx](src/components/Footer.tsx#L99)

```tsx
"text-sm mt-2 mb-6"
```

**Class-by-class:**

- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).
- [`mt-2`](#utility-mt-2-f28fea81) — Sets top margin to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).
- [`mb-6`](#utility-mb-6-33e782a0) — Sets bottom margin to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 102:** [src/components/Footer.tsx](src/components/Footer.tsx#L102)

```tsx
"flex gap-2 text-sm"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`gap-2`](#utility-gap-2-07456948) — Sets gap between direct flex/grid items to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).
- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 109:** [src/components/Footer.tsx](src/components/Footer.tsx#L109)

```tsx
"w-full p-3 text-sm outline-none rounded
               dark:text-gray-200 bg-transparent border
               border-gray-300 dark:border-gray-500"
```

**Class-by-class:**

- [`w-full`](#utility-w-full-58d0413d) — Sets width:100% of the containing block, not the viewport.
- [`p-3`](#utility-p-3-094f5333) — Sets padding on all sides to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem).
- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).
- [`outline-none`](#utility-outline-none-b30fc560) — Sets outline-style:none; it suppresses the ordinary outline rather than supplying an accessible replacement.
- [`rounded`](#utility-rounded-01024dee) — Uses the default radius token --radius (with fallback 0.25rem in generated CSS).
- [`dark:text-gray-200`](#utility-dark-text-gray-200-dc9703ee) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`bg-transparent`](#utility-bg-transparent-8fca9236) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-gray-300`](#utility-border-gray-300-dceeb225) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:border-gray-500`](#utility-dark-border-gray-500-3ad6e987) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 117:** [src/components/Footer.tsx](src/components/Footer.tsx#L117)

```tsx
"bg-primary text-white rounded px-6
               disabled:opacity-50 cursor-pointer"
```

**Class-by-class:**

- [`bg-primary`](#utility-bg-primary-0c2864fb) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`text-white`](#utility-text-white-5e9a40ae) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`rounded`](#utility-rounded-01024dee) — Uses the default radius token --radius (with fallback 0.25rem in generated CSS).
- [`px-6`](#utility-px-6-25e12400) — Sets horizontal/logical inline padding to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).
- [`disabled:opacity-50`](#utility-disabled-opacity-50-4600b773) — Sets opacity to 0.5 (50%); affects compositing of the whole element/subtree, not DOM presence or layout.
- [`cursor-pointer`](#utility-cursor-pointer-d2fa8848) — Requests a pointing-hand pointer over the element. It does not add a click handler or keyboard behavior.

**How this expression works as a whole:** Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 124:** [src/components/Footer.tsx](src/components/Footer.tsx#L124)

```tsx
"mt-2 text-sm"
```

**Class-by-class:**

- [`mt-2`](#utility-mt-2-f28fea81) — Sets top margin to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).
- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 130:** [src/components/Footer.tsx](src/components/Footer.tsx#L130)

```tsx
"border-gray-300 dark:border-gray-600 my-6"
```

**Class-by-class:**

- [`border-gray-300`](#utility-border-gray-300-dceeb225) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:border-gray-600`](#utility-dark-border-gray-600-09f1b172) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`my-6`](#utility-my-6-5e36d9e2) — Sets vertical/logical block margins to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 137:** [src/components/Footer.tsx](src/components/Footer.tsx#L137)

```tsx
"pb-6 text-sm text-gray-500 flex
            justify-center sm:justify-between gap-4 flex-wrap"
```

**Class-by-class:**

- [`pb-6`](#utility-pb-6-074cda75) — Sets bottom padding to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).
- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).
- [`text-gray-500`](#utility-text-gray-500-99e73850) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`justify-center`](#utility-justify-center-a503dd37) — Centers content along the flex main axis (or grid inline axis when extra track-space exists).
- [`sm:justify-between`](#utility-sm-justify-between-fc4cd156) — Distributes remaining main-axis space between items, keeping edge items at opposite ends.
- [`gap-4`](#utility-gap-4-90fc3ec3) — Sets gap between direct flex/grid items to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`flex-wrap`](#utility-flex-wrap-faa8a23c) — Allows flex items to continue onto another line when the main-axis space is insufficient.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 140:** [src/components/Footer.tsx](src/components/Footer.tsx#L140)

```tsx
"flex items-center justify-between gap-4"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`justify-between`](#utility-justify-between-32c92bb1) — Distributes remaining main-axis space between items, keeping edge items at opposite ends.
- [`gap-4`](#utility-gap-4-90fc3ec3) — Sets gap between direct flex/grid items to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border.

#### src/components/Hero.tsx

**Expression at line 10:** [src/components/Hero.tsx](src/components/Hero.tsx#L10)

```tsx
"flex flex-col items-center gap-6 py-20 px-4 sm:px-12 
        lg:px-24 xl:px-40 text-center w-full overflow-hidden text-gray-700 
        dark:text-white"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`flex-col`](#utility-flex-col-302c0d12) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-6`](#utility-gap-6-8c7e0067) — Sets gap between direct flex/grid items to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).
- [`py-20`](#utility-py-20-1209170a) — Sets vertical/logical block padding to 5rem (80px with a 16px root). Numeric scale is 20 × --spacing (0.25rem).
- [`px-4`](#utility-px-4-9513b396) — Sets horizontal/logical inline padding to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`sm:px-12`](#utility-sm-px-12-a3036aa3) — Sets horizontal/logical inline padding to 3rem (48px with a 16px root). Numeric scale is 12 × --spacing (0.25rem).
- [`lg:px-24`](#utility-lg-px-24-a76ae3c5) — Sets horizontal/logical inline padding to 6rem (96px with a 16px root). Numeric scale is 24 × --spacing (0.25rem).
- [`xl:px-40`](#utility-xl-px-40-9ad6ff86) — Sets horizontal/logical inline padding to 10rem (160px with a 16px root). Numeric scale is 40 × --spacing (0.25rem).
- [`text-center`](#utility-text-center-05ab1244) — Aligns inline text content centrally inside its block; does not center the block itself.
- [`w-full`](#utility-w-full-58d0413d) — Sets width:100% of the containing block, not the viewport.
- [`overflow-hidden`](#utility-overflow-hidden-d5111d0e) — Clips overflow in both axes; unlike clip, hidden can create a programmatically scrollable container.
- [`text-gray-700`](#utility-text-gray-700-5331f102) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-white`](#utility-dark-text-white-11f4aa41) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 17:** [src/components/Hero.tsx](src/components/Hero.tsx#L17)

```tsx
"text-4xl sm:text-5xl md:text6x1 xl:text-[84px] font-medium
            xl:leading-[95px] max-w-5xl"
```

**Class-by-class:**

- [`text-4xl`](#utility-text-4xl-d2c47719) — Sets font-size:2.25rem with default line-height:2.5rem (subject to an explicit leading utility).
- [`sm:text-5xl`](#utility-sm-text-5xl-9c99a471) — Sets font-size:3rem with default line-height:1 (subject to an explicit leading utility).
- [`md:text6x1`](#utility-md-text6x1-df0719ba) — There is no text6x1 utility; this cannot set the intended medium-screen heading size.
- [`xl:text-[84px]`](#utility-xl-text-84px-e15c8d85) — Sets font-size:84px rather than a rem-based theme size.
- [`font-medium`](#utility-font-medium-daaac3fb) — Requests font-weight:500 using --font-weight-medium. The global universal rule also sets 500.
- [`xl:leading-[95px]`](#utility-xl-leading-95px-f07635f6) — Sets line-height exactly 95px at the xl breakpoint, matching the large Hero heading.
- [`max-w-5xl`](#utility-max-w-5xl-0a27f7fe) — Caps maximum width using --container-5xl=64rem; works together with w-full rather than forcing the viewport width.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 18:** [src/components/Hero.tsx](src/components/Hero.tsx#L18)

```tsx
"bg-gradient-to-r from-[#5044E5] to-[#818CF8] bg-clip-text text-transparent"
```

**Class-by-class:**

- [`bg-gradient-to-r`](#utility-bg-gradient-to-r-d29c5b21) — Builds a rightward linear gradient using Tailwind gradient stop variables and Oklab interpolation.
- [`from-[#5044E5]`](#utility-from-5044e5-a98a1040) — Sets the starting gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`to-[#818CF8]`](#utility-to-818cf8-60b85a4b) — Sets the ending gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`bg-clip-text`](#utility-bg-clip-text-3a12d38c) — Clips background painting to text glyphs; paired with transparent text to reveal a gradient.
- [`text-transparent`](#utility-text-transparent-9ca55a41) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width. The gradient background uses from/via/to stop variables; transparent text plus bg-clip-text shows a gradient in letters where those companion classes are present. The invalid from-blur-500 supplies no starting color.

**Expression at line 21:** [src/components/Hero.tsx](src/components/Hero.tsx#L21)

```tsx
"bg-gradient-to-r from-[#2563EB] to-[#60A5FA] bg-clip-text text-transparent"
```

**Class-by-class:**

- [`bg-gradient-to-r`](#utility-bg-gradient-to-r-d29c5b21) — Builds a rightward linear gradient using Tailwind gradient stop variables and Oklab interpolation.
- [`from-[#2563EB]`](#utility-from-2563eb-8c92d137) — Sets the starting gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`to-[#60A5FA]`](#utility-to-60a5fa-7d680696) — Sets the ending gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`bg-clip-text`](#utility-bg-clip-text-3a12d38c) — Clips background painting to text glyphs; paired with transparent text to reveal a gradient.
- [`text-transparent`](#utility-text-transparent-9ca55a41) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width. The gradient background uses from/via/to stop variables; transparent text plus bg-clip-text shows a gradient in letters where those companion classes are present. The invalid from-blur-500 supplies no starting color.

**Expression at line 24:** [src/components/Hero.tsx](src/components/Hero.tsx#L24)

```tsx
"bg-gradient-to-r from-[#5044E5] to-[#D8CEFA] bg-clip-text text-transparent"
```

**Class-by-class:**

- [`bg-gradient-to-r`](#utility-bg-gradient-to-r-d29c5b21) — Builds a rightward linear gradient using Tailwind gradient stop variables and Oklab interpolation.
- [`from-[#5044E5]`](#utility-from-5044e5-a98a1040) — Sets the starting gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`to-[#D8CEFA]`](#utility-to-d8cefa-554ac5fc) — Sets the ending gradient stop to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`bg-clip-text`](#utility-bg-clip-text-3a12d38c) — Clips background painting to text glyphs; paired with transparent text to reveal a gradient.
- [`text-transparent`](#utility-text-transparent-9ca55a41) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width. The gradient background uses from/via/to stop variables; transparent text plus bg-clip-text shows a gradient in letters where those companion classes are present. The invalid from-blur-500 supplies no starting color.

**Expression at line 31:** [src/components/Hero.tsx](src/components/Hero.tsx#L31)

```tsx
"text-sm sm:text-lg font-medium text-gray-500 dark:text-white/
                75 max-w-4/5 sm:max-w-lg pb-3"
```

**Class-by-class:**

- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).
- [`sm:text-lg`](#utility-sm-text-lg-8726703f) — Sets font-size:1.125rem with default line-height:1.75rem (subject to an explicit leading utility).
- [`font-medium`](#utility-font-medium-daaac3fb) — Requests font-weight:500 using --font-weight-medium. The global universal rule also sets 500.
- [`text-gray-500`](#utility-text-gray-500-99e73850) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-white/`](#utility-dark-text-white-4359529d) — The opacity suffix is missing because the source line breaks before 75. No dark text-color rule is generated.
- [`75`](#utility-75-f369cb89) — This is the detached suffix of dark:text-white/ followed by whitespace in Hero. It is not a utility.
- [`max-w-4/5`](#utility-max-w-4-5-3fdaa9b9) — Sets max-width:80% of its containing block.
- [`sm:max-w-lg`](#utility-sm-max-w-lg-9b16f7b0) — Caps maximum width using --container-lg=32rem; works together with w-full rather than forcing the viewport width.
- [`pb-3`](#utility-pb-3-17b03732) — Sets bottom padding to 0.75rem (12px with a 16px root). Numeric scale is 3 × --spacing (0.25rem).

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 38:** [src/components/Hero.tsx](src/components/Hero.tsx#L38)

```tsx
"relative"
```

**Class-by-class:**

- [`relative`](#utility-relative-d2d9e1f1) — Keeps the element in normal flow and establishes a positioning reference for absolute descendants.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 39:** [src/components/Hero.tsx](src/components/Hero.tsx#L39)

```tsx
"w-full max-w-6xl 
                    [mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]"
```

**Class-by-class:**

- [`w-full`](#utility-w-full-58d0413d) — Sets width:100% of the containing block, not the viewport.
- [`max-w-6xl`](#utility-max-w-6xl-fe408d0f) — Caps maximum width using --container-6xl=72rem; works together with w-full rather than forcing the viewport width.
- [`[mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]`](#utility-mask-image-linear-gradient-to-bottom-black-70-transparent-100-389aaa8b) — Sets mask-image:linear-gradient(to bottom,black 70%,transparent 100%); alpha retains the top and fades the bottom.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 42:** [src/components/Hero.tsx](src/components/Hero.tsx#L42)

```tsx
"absolute -top-0 -right-40 -z-1 "
```

**Class-by-class:**

- [`absolute`](#utility-absolute-747355bd) — Removes the element from normal flow and positions it against its containing block, usually the nearest positioned ancestor.
- [`-top-0`](#utility-top-0-4fba8fbd) — Sets top inset to -0rem (-0px at 16px root). Negative insets move the positioned decoration beyond that edge.
- [`-right-40`](#utility-right-40-fc0bb2ea) — Sets right inset to -10rem (-160px at 16px root). Negative insets move the positioned decoration beyond that edge.
- [`-z-1`](#utility-z-1-beea3c02) — Sets z-index to -1, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context.

**How this expression works as a whole:** The absolutely positioned box leaves normal flow. Insets locate it relative to its containing block; size and z-index determine its extent and layering. Check the nearest positioned ancestor in the component walkthrough.

#### src/components/Navbar.tsx

**Expression at line 19:** [src/components/Navbar.tsx](src/components/Navbar.tsx#L19)

```tsx
"sticky top-0 z-20 flex items-center justify-between
                 bg-white/50 px-4 py-4 font-medium backdrop-blur-xl
                 sm:px-12 lg:px-24 xl:px-40
                 dark:bg-gray-900/70"
```

**Class-by-class:**

- [`sticky`](#utility-sticky-964a9431) — Participates in normal flow but sticks at its inset threshold inside its scroll/containing constraints.
- [`top-0`](#utility-top-0-98599e4e) — Sets top inset to 0rem (0px at 16px root). Negative insets move the positioned decoration beyond that edge.
- [`z-20`](#utility-z-20-4e8f0a87) — Sets z-index to 20, ordering eligible boxes inside their stacking context. It cannot escape an ancestor stacking context.
- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`justify-between`](#utility-justify-between-32c92bb1) — Distributes remaining main-axis space between items, keeping edge items at opposite ends.
- [`bg-white/50`](#utility-bg-white-50-2601a3fa) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`px-4`](#utility-px-4-9513b396) — Sets horizontal/logical inline padding to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`py-4`](#utility-py-4-f33d55d2) — Sets vertical/logical block padding to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`font-medium`](#utility-font-medium-daaac3fb) — Requests font-weight:500 using --font-weight-medium. The global universal rule also sets 500.
- [`backdrop-blur-xl`](#utility-backdrop-blur-xl-3da1caa2) — Blurs pixels behind a translucent element using --blur-xl (24px), distinct from blurring its own text.
- [`sm:px-12`](#utility-sm-px-12-a3036aa3) — Sets horizontal/logical inline padding to 3rem (48px with a 16px root). Numeric scale is 12 × --spacing (0.25rem).
- [`lg:px-24`](#utility-lg-px-24-a76ae3c5) — Sets horizontal/logical inline padding to 6rem (96px with a 16px root). Numeric scale is 24 × --spacing (0.25rem).
- [`xl:px-40`](#utility-xl-px-40-9ad6ff86) — Sets horizontal/logical inline padding to 10rem (160px with a 16px root). Numeric scale is 40 × --spacing (0.25rem).
- [`dark:bg-gray-900/70`](#utility-dark-bg-gray-900-70-2279f3fb) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction.

**Expression at line 24:** [src/components/Navbar.tsx](src/components/Navbar.tsx#L24)

```tsx
"w-32 sm:w-40"
```

**Class-by-class:**

- [`w-32`](#utility-w-32-e1a2c214) — Sets width to 8rem (128px with 16px root), using 32 spacing units.
- [`sm:w-40`](#utility-sm-w-40-c30f8e75) — Sets width to 10rem (160px with 16px root), using 40 spacing units.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 26:** [src/components/Navbar.tsx](src/components/Navbar.tsx#L26)

```tsx
"text-gray-700 dark:text-white sm:text-sm max-sm:w-60
      max-sm:pl-10 max-sm:fixed top-0 bottom-0 right-0 max-sm:min-h-screen
      max-sm:h-full max-sm:flex-col max-sm:bg-primary max-sm:text-white
      max-sm:pt-20 flex sm:items-center gap-5 transition-all"
```

**Class-by-class:**

- [`text-gray-700`](#utility-text-gray-700-5331f102) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-white`](#utility-dark-text-white-11f4aa41) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`sm:text-sm`](#utility-sm-text-sm-e7acee1e) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).
- [`max-sm:w-60`](#utility-max-sm-w-60-548e6450) — Sets width to 15rem (240px with 16px root), using 60 spacing units.
- [`max-sm:pl-10`](#utility-max-sm-pl-10-823e76f8) — Sets left padding to 2.5rem (40px with a 16px root). Numeric scale is 10 × --spacing (0.25rem).
- [`max-sm:fixed`](#utility-max-sm-fixed-7e9b1dad) — Positions outside normal flow, normally relative to the viewport; transformed ancestors can establish another containing block.
- [`top-0`](#utility-top-0-98599e4e) — Sets top inset to 0rem (0px at 16px root). Negative insets move the positioned decoration beyond that edge.
- [`bottom-0`](#utility-bottom-0-30150dd0) — Sets bottom inset to 0rem (0px at 16px root). Negative insets move the positioned decoration beyond that edge.
- [`right-0`](#utility-right-0-a74c4477) — Sets right inset to 0rem (0px at 16px root). Negative insets move the positioned decoration beyond that edge.
- [`max-sm:min-h-screen`](#utility-max-sm-min-h-screen-c3888ed1) — Sets min-height:100vh; mobile browser viewport behavior can affect the visible result.
- [`max-sm:h-full`](#utility-max-sm-h-full-939c3a6d) — Sets height:100%; percentage height resolution depends on the containing block.
- [`max-sm:flex-col`](#utility-max-sm-flex-col-22b63eb6) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`max-sm:bg-primary`](#utility-max-sm-bg-primary-0d8e7f1b) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`max-sm:text-white`](#utility-max-sm-text-white-ddff3a6a) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`max-sm:pt-20`](#utility-max-sm-pt-20-ffc0b771) — Sets top padding to 5rem (80px with a 16px root). Numeric scale is 20 × --spacing (0.25rem).
- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`sm:items-center`](#utility-sm-items-center-0a545249) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-5`](#utility-gap-5-9f9763f3) — Sets gap between direct flex/grid items to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).
- [`transition-all`](#utility-transition-all-9952ed32) — Sets transition-property to all animatable properties; this can include expensive layout changes. See emitted CSS for default duration/easing declarations.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width. Transition-property selects what animates and duration/easing choose timing. These CSS classes are distinct from Motion props. Invalid transition spellings contribute no rule.

**Expression at line 31:** [src/components/Navbar.tsx](src/components/Navbar.tsx#L31)

```tsx
"sm:hover:border-b"
```

**Class-by-class:**

- [`sm:hover:border-b`](#utility-sm-hover-border-b-990771ad) — Sets only the bottom border to 1px, used for a hover underline-like border.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 32:** [src/components/Navbar.tsx](src/components/Navbar.tsx#L32)

```tsx
"sm:hover:border-b"
```

**Class-by-class:**

- [`sm:hover:border-b`](#utility-sm-hover-border-b-990771ad) — Sets only the bottom border to 1px, used for a hover underline-like border.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 33:** [src/components/Navbar.tsx](src/components/Navbar.tsx#L33)

```tsx
"sm:hover:border-b"
```

**Class-by-class:**

- [`sm:hover:border-b`](#utility-sm-hover-border-b-990771ad) — Sets only the bottom border to 1px, used for a hover underline-like border.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 34:** [src/components/Navbar.tsx](src/components/Navbar.tsx#L34)

```tsx
"sm:hover:border-b"
```

**Class-by-class:**

- [`sm:hover:border-b`](#utility-sm-hover-border-b-990771ad) — Sets only the bottom border to 1px, used for a hover underline-like border.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 36:** [src/components/Navbar.tsx](src/components/Navbar.tsx#L36)

```tsx
"flex items-center gap-2 sm:gap-4"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-2`](#utility-gap-2-07456948) — Sets gap between direct flex/grid items to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).
- [`sm:gap-4`](#utility-sm-gap-4-aad2ebb9) — Sets gap between direct flex/grid items to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border.

**Expression at line 40:** [src/components/Navbar.tsx](src/components/Navbar.tsx#L40)

```tsx
"text-sm max-sm:hidden flex
        items-center gap-2 bg-primary text-white px-6 py-2 rounded-full
        cursor-pointer hover:scale-103 transition-all"
```

**Class-by-class:**

- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).
- [`max-sm:hidden`](#utility-max-sm-hidden-98fd763e) — Sets display:none, removing the element box from layout and normal accessibility exposure.
- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-2`](#utility-gap-2-07456948) — Sets gap between direct flex/grid items to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).
- [`bg-primary`](#utility-bg-primary-0c2864fb) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`text-white`](#utility-text-white-5e9a40ae) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`px-6`](#utility-px-6-25e12400) — Sets horizontal/logical inline padding to 1.5rem (24px with a 16px root). Numeric scale is 6 × --spacing (0.25rem).
- [`py-2`](#utility-py-2-b5edc3ea) — Sets vertical/logical block padding to 0.5rem (8px with a 16px root). Numeric scale is 2 × --spacing (0.25rem).
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`cursor-pointer`](#utility-cursor-pointer-d2fa8848) — Requests a pointing-hand pointer over the element. It does not add a click handler or keyboard behavior.
- [`hover:scale-103`](#utility-hover-scale-103-a62e3b44) — Scales the painted box to 103% on each axis without reserving extra layout space; neighboring content can be visually overlapped.
- [`transition-all`](#utility-transition-all-9952ed32) — Sets transition-property to all animatable properties; this can include expensive layout changes. See emitted CSS for default duration/easing declarations.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width. Transition-property selects what animates and duration/easing choose timing. These CSS classes are distinct from Motion props. Invalid transition spellings contribute no rule.

#### src/components/Teams.tsx

**Expression at line 10:** [src/components/Teams.tsx](src/components/Teams.tsx#L10)

```tsx
"flex flex-col items-center gap-7 px-4 sm:px-12 lg:px-24
        xl:px-40 pt-30 text-gray-800 dark:text-white"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`flex-col`](#utility-flex-col-302c0d12) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-7`](#utility-gap-7-cc30d00b) — Sets gap between direct flex/grid items to 1.75rem (28px with a 16px root). Numeric scale is 7 × --spacing (0.25rem).
- [`px-4`](#utility-px-4-9513b396) — Sets horizontal/logical inline padding to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`sm:px-12`](#utility-sm-px-12-a3036aa3) — Sets horizontal/logical inline padding to 3rem (48px with a 16px root). Numeric scale is 12 × --spacing (0.25rem).
- [`lg:px-24`](#utility-lg-px-24-a76ae3c5) — Sets horizontal/logical inline padding to 6rem (96px with a 16px root). Numeric scale is 24 × --spacing (0.25rem).
- [`xl:px-40`](#utility-xl-px-40-9ad6ff86) — Sets horizontal/logical inline padding to 10rem (160px with a 16px root). Numeric scale is 40 × --spacing (0.25rem).
- [`pt-30`](#utility-pt-30-acaaae86) — Sets top padding to 7.5rem (120px with a 16px root). Numeric scale is 30 × --spacing (0.25rem).
- [`text-gray-800`](#utility-text-gray-800-cd162dd2) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:text-white`](#utility-dark-text-white-11f4aa41) — Sets the text color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 16:** [src/components/Teams.tsx](src/components/Teams.tsx#L16)

```tsx
"grid grid-cols-5 gap-5"
```

**Class-by-class:**

- [`grid`](#utility-grid-0f2a693e) — Creates a two-dimensional grid; direct children can be placed into columns and rows.
- [`grid-cols-5`](#utility-grid-cols-5-310b99a6) — Defines 5 equal flexible tracks with repeat(5,minmax(0,1fr)); grid display must also be active.
- [`gap-5`](#utility-gap-5-9f9763f3) — Sets gap between direct flex/grid items to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).

**How this expression works as a whole:** The grid display establishes tracks. Column utilities determine track count; grid-line placements overlap Features panels in one cell when present. Responsive column rules only apply at their breakpoint.

**Expression at line 19:** [src/components/Teams.tsx](src/components/Teams.tsx#L19)

```tsx
"flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`max-sm:flex-col`](#utility-max-sm-flex-col-22b63eb6) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-5`](#utility-gap-5-9f9763f3) — Sets gap between direct flex/grid items to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).
- [`p-4`](#utility-p-4-99df8659) — Sets padding on all sides to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`rounded-xl`](#utility-rounded-xl-6ad537f2) — Uses --radius-xl, 0.75rem (12px at a 16px root).
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-gray-100`](#utility-border-gray-100-0b068784) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:border-gray-700`](#utility-dark-border-gray-700-51ebc0fe) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`bg-white`](#utility-bg-white-7eea8611) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:bg-gray-900`](#utility-dark-bg-gray-900-9aeeca6f) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`shadow-xl`](#utility-shadow-xl-dd3cce62) — Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it.
- [`shadow-gray-100`](#utility-shadow-gray-100-fe42011e) — Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:shadow-white/5`](#utility-dark-shadow-white-5-827980f7) — Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`hover:scale-103`](#utility-hover-scale-103-a62e3b44) — Scales the painted box to 103% on each axis without reserving extra layout space; neighboring content can be visually overlapped.
- [`transition-all`](#utility-transition-all-9952ed32) — Sets transition-property to all animatable properties; this can include expensive layout changes. See emitted CSS for default duration/easing declarations.
- [`duration-400`](#utility-duration-400-9a45fe27) — Sets transition duration to 400ms (0.4s). This controls CSS transitions, not Motion transition.duration props.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Transition-property selects what animates and duration/easing choose timing. These CSS classes are distinct from Motion props. Invalid transition spellings contribute no rule.

**Expression at line 20:** [src/components/Teams.tsx](src/components/Teams.tsx#L20)

```tsx
"w-12 h-12 rounded-full object-cover"
```

**Class-by-class:**

- [`w-12`](#utility-w-12-387a48bd) — Sets width to 3rem (48px with 16px root), using 12 spacing units.
- [`h-12`](#utility-h-12-2bf5d58a) — Sets height to 3rem (48px with 16px root), using 12 spacing units.
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`object-cover`](#utility-object-cover-6ed49123) — Preserves image ratio while filling the image box, cropping excess edges.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 21:** [src/components/Teams.tsx](src/components/Teams.tsx#L21)

```tsx
"flex-1"
```

**Class-by-class:**

- [`flex-1`](#utility-flex-1-7bd5bab6) — Uses flex:1 so the item grows and shrinks to share available main-axis space.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 22:** [src/components/Teams.tsx](src/components/Teams.tsx#L22)

```tsx
"font-bold text-sm"
```

**Class-by-class:**

- [`font-bold`](#utility-font-bold-06707103) — Requests font-weight:700 using --font-weight-bold, subject to the unlayered universal 500 rule.
- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 23:** [src/components/Teams.tsx](src/components/Teams.tsx#L23)

```tsx
"text-xs opacity-60"
```

**Class-by-class:**

- [`text-xs`](#utility-text-xs-3992de70) — Sets font-size:0.75rem with default line-height:1rem (subject to an explicit leading utility).
- [`opacity-60`](#utility-opacity-60-5efd07d8) — Sets opacity to 0.6 (60%); affects compositing of the whole element/subtree, not DOM presence or layout.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 28:** [src/components/Teams.tsx](src/components/Teams.tsx#L28)

```tsx
"flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`max-sm:flex-col`](#utility-max-sm-flex-col-22b63eb6) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-5`](#utility-gap-5-9f9763f3) — Sets gap between direct flex/grid items to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).
- [`p-4`](#utility-p-4-99df8659) — Sets padding on all sides to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`rounded-xl`](#utility-rounded-xl-6ad537f2) — Uses --radius-xl, 0.75rem (12px at a 16px root).
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-gray-100`](#utility-border-gray-100-0b068784) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:border-gray-700`](#utility-dark-border-gray-700-51ebc0fe) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`bg-white`](#utility-bg-white-7eea8611) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:bg-gray-900`](#utility-dark-bg-gray-900-9aeeca6f) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`shadow-xl`](#utility-shadow-xl-dd3cce62) — Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it.
- [`shadow-gray-100`](#utility-shadow-gray-100-fe42011e) — Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:shadow-white/5`](#utility-dark-shadow-white-5-827980f7) — Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`hover:scale-103`](#utility-hover-scale-103-a62e3b44) — Scales the painted box to 103% on each axis without reserving extra layout space; neighboring content can be visually overlapped.
- [`transition-all`](#utility-transition-all-9952ed32) — Sets transition-property to all animatable properties; this can include expensive layout changes. See emitted CSS for default duration/easing declarations.
- [`duration-400`](#utility-duration-400-9a45fe27) — Sets transition duration to 400ms (0.4s). This controls CSS transitions, not Motion transition.duration props.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Transition-property selects what animates and duration/easing choose timing. These CSS classes are distinct from Motion props. Invalid transition spellings contribute no rule.

**Expression at line 29:** [src/components/Teams.tsx](src/components/Teams.tsx#L29)

```tsx
"w-12 h-12 rounded-full object-cover"
```

**Class-by-class:**

- [`w-12`](#utility-w-12-387a48bd) — Sets width to 3rem (48px with 16px root), using 12 spacing units.
- [`h-12`](#utility-h-12-2bf5d58a) — Sets height to 3rem (48px with 16px root), using 12 spacing units.
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`object-cover`](#utility-object-cover-6ed49123) — Preserves image ratio while filling the image box, cropping excess edges.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 30:** [src/components/Teams.tsx](src/components/Teams.tsx#L30)

```tsx
"flex-1"
```

**Class-by-class:**

- [`flex-1`](#utility-flex-1-7bd5bab6) — Uses flex:1 so the item grows and shrinks to share available main-axis space.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 31:** [src/components/Teams.tsx](src/components/Teams.tsx#L31)

```tsx
"font-bold text-sm"
```

**Class-by-class:**

- [`font-bold`](#utility-font-bold-06707103) — Requests font-weight:700 using --font-weight-bold, subject to the unlayered universal 500 rule.
- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 32:** [src/components/Teams.tsx](src/components/Teams.tsx#L32)

```tsx
"text-xs opacity-60"
```

**Class-by-class:**

- [`text-xs`](#utility-text-xs-3992de70) — Sets font-size:0.75rem with default line-height:1rem (subject to an explicit leading utility).
- [`opacity-60`](#utility-opacity-60-5efd07d8) — Sets opacity to 0.6 (60%); affects compositing of the whole element/subtree, not DOM presence or layout.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 37:** [src/components/Teams.tsx](src/components/Teams.tsx#L37)

```tsx
"flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`max-sm:flex-col`](#utility-max-sm-flex-col-22b63eb6) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-5`](#utility-gap-5-9f9763f3) — Sets gap between direct flex/grid items to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).
- [`p-4`](#utility-p-4-99df8659) — Sets padding on all sides to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`rounded-xl`](#utility-rounded-xl-6ad537f2) — Uses --radius-xl, 0.75rem (12px at a 16px root).
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-gray-100`](#utility-border-gray-100-0b068784) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:border-gray-700`](#utility-dark-border-gray-700-51ebc0fe) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`bg-white`](#utility-bg-white-7eea8611) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:bg-gray-900`](#utility-dark-bg-gray-900-9aeeca6f) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`shadow-xl`](#utility-shadow-xl-dd3cce62) — Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it.
- [`shadow-gray-100`](#utility-shadow-gray-100-fe42011e) — Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:shadow-white/5`](#utility-dark-shadow-white-5-827980f7) — Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`hover:scale-103`](#utility-hover-scale-103-a62e3b44) — Scales the painted box to 103% on each axis without reserving extra layout space; neighboring content can be visually overlapped.
- [`transition-all`](#utility-transition-all-9952ed32) — Sets transition-property to all animatable properties; this can include expensive layout changes. See emitted CSS for default duration/easing declarations.
- [`duration-400`](#utility-duration-400-9a45fe27) — Sets transition duration to 400ms (0.4s). This controls CSS transitions, not Motion transition.duration props.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Transition-property selects what animates and duration/easing choose timing. These CSS classes are distinct from Motion props. Invalid transition spellings contribute no rule.

**Expression at line 38:** [src/components/Teams.tsx](src/components/Teams.tsx#L38)

```tsx
"w-12 h-12 rounded-full object-cover"
```

**Class-by-class:**

- [`w-12`](#utility-w-12-387a48bd) — Sets width to 3rem (48px with 16px root), using 12 spacing units.
- [`h-12`](#utility-h-12-2bf5d58a) — Sets height to 3rem (48px with 16px root), using 12 spacing units.
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`object-cover`](#utility-object-cover-6ed49123) — Preserves image ratio while filling the image box, cropping excess edges.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 39:** [src/components/Teams.tsx](src/components/Teams.tsx#L39)

```tsx
"flex-1"
```

**Class-by-class:**

- [`flex-1`](#utility-flex-1-7bd5bab6) — Uses flex:1 so the item grows and shrinks to share available main-axis space.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 40:** [src/components/Teams.tsx](src/components/Teams.tsx#L40)

```tsx
"font-bold text-sm"
```

**Class-by-class:**

- [`font-bold`](#utility-font-bold-06707103) — Requests font-weight:700 using --font-weight-bold, subject to the unlayered universal 500 rule.
- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 41:** [src/components/Teams.tsx](src/components/Teams.tsx#L41)

```tsx
"text-xs opacity-60"
```

**Class-by-class:**

- [`text-xs`](#utility-text-xs-3992de70) — Sets font-size:0.75rem with default line-height:1rem (subject to an explicit leading utility).
- [`opacity-60`](#utility-opacity-60-5efd07d8) — Sets opacity to 0.6 (60%); affects compositing of the whole element/subtree, not DOM presence or layout.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 46:** [src/components/Teams.tsx](src/components/Teams.tsx#L46)

```tsx
"flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`max-sm:flex-col`](#utility-max-sm-flex-col-22b63eb6) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-5`](#utility-gap-5-9f9763f3) — Sets gap between direct flex/grid items to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).
- [`p-4`](#utility-p-4-99df8659) — Sets padding on all sides to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`rounded-xl`](#utility-rounded-xl-6ad537f2) — Uses --radius-xl, 0.75rem (12px at a 16px root).
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-gray-100`](#utility-border-gray-100-0b068784) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:border-gray-700`](#utility-dark-border-gray-700-51ebc0fe) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`bg-white`](#utility-bg-white-7eea8611) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:bg-gray-900`](#utility-dark-bg-gray-900-9aeeca6f) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`shadow-xl`](#utility-shadow-xl-dd3cce62) — Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it.
- [`shadow-gray-100`](#utility-shadow-gray-100-fe42011e) — Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:shadow-white/5`](#utility-dark-shadow-white-5-827980f7) — Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`hover:scale-103`](#utility-hover-scale-103-a62e3b44) — Scales the painted box to 103% on each axis without reserving extra layout space; neighboring content can be visually overlapped.
- [`transition-all`](#utility-transition-all-9952ed32) — Sets transition-property to all animatable properties; this can include expensive layout changes. See emitted CSS for default duration/easing declarations.
- [`duration-400`](#utility-duration-400-9a45fe27) — Sets transition duration to 400ms (0.4s). This controls CSS transitions, not Motion transition.duration props.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Transition-property selects what animates and duration/easing choose timing. These CSS classes are distinct from Motion props. Invalid transition spellings contribute no rule.

**Expression at line 47:** [src/components/Teams.tsx](src/components/Teams.tsx#L47)

```tsx
"w-12 h-12 rounded-full object-cover"
```

**Class-by-class:**

- [`w-12`](#utility-w-12-387a48bd) — Sets width to 3rem (48px with 16px root), using 12 spacing units.
- [`h-12`](#utility-h-12-2bf5d58a) — Sets height to 3rem (48px with 16px root), using 12 spacing units.
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`object-cover`](#utility-object-cover-6ed49123) — Preserves image ratio while filling the image box, cropping excess edges.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 48:** [src/components/Teams.tsx](src/components/Teams.tsx#L48)

```tsx
"flex-1"
```

**Class-by-class:**

- [`flex-1`](#utility-flex-1-7bd5bab6) — Uses flex:1 so the item grows and shrinks to share available main-axis space.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 49:** [src/components/Teams.tsx](src/components/Teams.tsx#L49)

```tsx
"font-bold text-sm"
```

**Class-by-class:**

- [`font-bold`](#utility-font-bold-06707103) — Requests font-weight:700 using --font-weight-bold, subject to the unlayered universal 500 rule.
- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 50:** [src/components/Teams.tsx](src/components/Teams.tsx#L50)

```tsx
"text-xs opacity-60"
```

**Class-by-class:**

- [`text-xs`](#utility-text-xs-3992de70) — Sets font-size:0.75rem with default line-height:1rem (subject to an explicit leading utility).
- [`opacity-60`](#utility-opacity-60-5efd07d8) — Sets opacity to 0.6 (60%); affects compositing of the whole element/subtree, not DOM presence or layout.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 55:** [src/components/Teams.tsx](src/components/Teams.tsx#L55)

```tsx
"flex max-sm:flex-col items-center gap-5 p-4 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl shadow-gray-100 dark:shadow-white/5 hover:scale-103 transition-all duration-400"
```

**Class-by-class:**

- [`flex`](#utility-flex-222f930b) — Creates a flex formatting context for direct children. The main axis is horizontal unless flex-col changes it.
- [`max-sm:flex-col`](#utility-max-sm-flex-col-22b63eb6) — Changes the flex main axis to vertical; items-center then centers across the horizontal cross axis.
- [`items-center`](#utility-items-center-71556df3) — Sets align-items:center on the cross axis of a flex container or block axis of grid items.
- [`gap-5`](#utility-gap-5-9f9763f3) — Sets gap between direct flex/grid items to 1.25rem (20px with a 16px root). Numeric scale is 5 × --spacing (0.25rem).
- [`p-4`](#utility-p-4-99df8659) — Sets padding on all sides to 1rem (16px with a 16px root). Numeric scale is 4 × --spacing (0.25rem).
- [`rounded-xl`](#utility-rounded-xl-6ad537f2) — Uses --radius-xl, 0.75rem (12px at a 16px root).
- [`border`](#utility-border-4f1a55de) — Sets a 1px border using the active border style/color; color is supplied separately.
- [`border-gray-100`](#utility-border-gray-100-0b068784) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:border-gray-700`](#utility-dark-border-gray-700-51ebc0fe) — Sets the border color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`bg-white`](#utility-bg-white-7eea8611) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:bg-gray-900`](#utility-dark-bg-gray-900-9aeeca6f) — Sets the background color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`shadow-xl`](#utility-shadow-xl-dd3cce62) — Builds the corresponding multi-part box-shadow using Tailwind shadow variables; exact offsets and alpha are in emitted CSS. Color utilities can recolor it.
- [`shadow-gray-100`](#utility-shadow-gray-100-fe42011e) — Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`dark:shadow-white/5`](#utility-dark-shadow-white-5-827980f7) — Sets the box-shadow color to the named/explicit value in emitted CSS. Slash suffixes multiply color alpha; they do not set whole-element opacity.
- [`hover:scale-103`](#utility-hover-scale-103-a62e3b44) — Scales the painted box to 103% on each axis without reserving extra layout space; neighboring content can be visually overlapped.
- [`transition-all`](#utility-transition-all-9952ed32) — Sets transition-property to all animatable properties; this can include expensive layout changes. See emitted CSS for default duration/easing declarations.
- [`duration-400`](#utility-duration-400-9a45fe27) — Sets transition duration to 400ms (0.4s). This controls CSS transitions, not Motion transition.duration props.

**How this expression works as a whole:** The flex display establishes the layout; direction sets the main axis, alignment positions children, gap separates them, and padding keeps content off the border. Background utilities paint the surface; dark/hover/selected alternatives apply only when active. Color utilities do not by themselves create layout or an interaction. Transition-property selects what animates and duration/easing choose timing. These CSS classes are distinct from Motion props. Invalid transition spellings contribute no rule.

**Expression at line 56:** [src/components/Teams.tsx](src/components/Teams.tsx#L56)

```tsx
"w-12 h-12 rounded-full object-cover"
```

**Class-by-class:**

- [`w-12`](#utility-w-12-387a48bd) — Sets width to 3rem (48px with 16px root), using 12 spacing units.
- [`h-12`](#utility-h-12-2bf5d58a) — Sets height to 3rem (48px with 16px root), using 12 spacing units.
- [`rounded-full`](#utility-rounded-full-b005d61d) — Uses a very large radius, producing a circle for equal width/height or a pill for a wide element.
- [`object-cover`](#utility-object-cover-6ed49123) — Preserves image ratio while filling the image box, cropping excess edges.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 57:** [src/components/Teams.tsx](src/components/Teams.tsx#L57)

```tsx
"flex-1"
```

**Class-by-class:**

- [`flex-1`](#utility-flex-1-7bd5bab6) — Uses flex:1 so the item grows and shrinks to share available main-axis space.

**How this expression works as a whole:** These rules apply independently to this element. Its enclosing component supplies the layout context; size, spacing and visual utilities combine through the ordinary CSS cascade rather than class-string order.

**Expression at line 58:** [src/components/Teams.tsx](src/components/Teams.tsx#L58)

```tsx
"font-bold text-sm"
```

**Class-by-class:**

- [`font-bold`](#utility-font-bold-06707103) — Requests font-weight:700 using --font-weight-bold, subject to the unlayered universal 500 rule.
- [`text-sm`](#utility-text-sm-c74ab393) — Sets font-size:0.875rem with default line-height:1.25rem (subject to an explicit leading utility).

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

**Expression at line 59:** [src/components/Teams.tsx](src/components/Teams.tsx#L59)

```tsx
"text-xs opacity-60"
```

**Class-by-class:**

- [`text-xs`](#utility-text-xs-3992de70) — Sets font-size:0.75rem with default line-height:1rem (subject to an explicit leading utility).
- [`opacity-60`](#utility-opacity-60-5efd07d8) — Sets opacity to 0.6 (60%); affects compositing of the whole element/subtree, not DOM presence or layout.

**How this expression works as a whole:** Text size, color, alignment and weight compose separately; inherited text rules remain relevant. A prefixed rule changes appearance only in its matching state/width.

### 15.8 Comparison tables

These comparisons include some alternatives that are not used; use the exhaustive inventory to determine actual project usage.

| Pair | Difference | TalentFit implication |
|---|---|---|
| Margin vs padding | Margin separates the box from others; padding separates content from its border | Footer mt-20 creates outside space; p-6 creates inside card space |
| Gap vs space-y | Gap belongs to flex/grid layout; space-y uses margins between eligible children | Section gap-7 versus feature-list space-y-3 |
| Flex vs grid | Flex arranges a primarily one-dimensional flow; grid defines rows/columns and explicit placement | Navbar is flex; Services and overlapping audience panels use grid |
| items-center vs justify-center | Cross-axis alignment versus main-axis content distribution in flex | With flex-col, items-center is horizontal while justify-center is vertical |
| relative / absolute / fixed / sticky | Flow reference / out-of-flow contained position / viewport-like anchoring / scroll-threshold anchoring | Decoration uses absolute; mobile menu fixed; Navbar sticky |
| hidden / invisible / opacity-0 | No display box / retains box but not visible / transparent composited box | invisible is not used; audience panels need opacity plus inert/aria-hidden |
| w-full / w-screen / max-w | Parent-relative 100% / viewport width / upper bound | w-screen is not used; w-full plus max-w-4xl constrains content safely |
| object-cover / object-contain | Fill and crop / preserve whole image within box | Portrait circles versus company logo artwork |
| rounded-lg / rounded-xl / rounded-full | 0.5rem default-lg / 0.75rem xl / fully rounded cap | rounded-lg is not currently used; cards use xl, avatar/button shapes use full |
| transition-all / transition-colors / transition-opacity | Broad property set / color set / only opacity | Geometry hover can move layout; tabs target colors and panel visibility |
| duration classes / Motion duration | CSS timing in milliseconds / library transition prop in seconds | duration-200 means 0.2s; Motion duration 0.45 means 450ms |
| Responsive / default utilities | Conditional media query / unprefixed base | px-4 applies first; sm:px-12 changes padding only from sm onward |
| Class dark mode / system dark mode | Explicit selector under app control / browser preference query | This CSS uses the .dark class; matchMedia is a separate JS read with an ineffective fallback |
| Color alpha / opacity | Changes a color channel's transparency / composites entire element including descendants | bg-white/50 leaves child text independently opaque; opacity-60 fades the entire role element |

### 15.9 Troubleshooting using this repository

1. **Class has no effect:** search the exact token in the inventory and check whether the compiler emitted CSS. `font-blod`, `md:text6x1`, `from-blur-500`, `translation-opacitiy`, `bg-primary-dark/10`, split `dark:text-white/`, and standalone `75` emit no rule. Typechecking does not detect these strings. Suggested spellings in this guide are optional corrections, not applied changes.
2. **bg-primary missing:** verify main.tsx imports index.css, Tailwind's Vite plugin is active, and @theme defines --color-primary. --color-primary does not implicitly create a primary-dark palette.
3. **CSS parsing error:** inspect @import/@theme/@custom-variant syntax and balanced braces. Arbitrary values must stay inside a single unbroken token. Do not add spaces into a bracket class; underscores represent intended spaces.
4. **Wrong responsive layout:** inspect the viewport and active media queries. max-sm stops at 40rem; sm starts there. Teams grid-cols-5 has no responsive alternative, so changing only its card flex direction cannot reduce the column count.
5. **Dark content invisible or wrong:** inspect HTML's dark class, then each dark: utility and contrast. Remember the Hero paragraph's dark color is broken; image logo selection is controlled by React state, while surfaces are controlled by CSS selectors.
6. **Unexpected font weight:** the unlayered universal font-weight:500 can override normal layered utilities. Valid font-bold CSS does not alone prove a computed weight of 700. Inspect the winning declaration in browser tools.
7. **Horizontal overflow:** compare document scroll width to viewport width, inspect negative image offsets, fixed menu width, nonwrapping team/footer rows, and min-content sizing. Hero/App clipping contains decoration but can also hide over-wide content instead of fixing layout.
8. **Wrong z-index:** inspect stacking contexts created by transforms, filters, positioning and opacity. Negative-z decoration can fall behind an ancestor's surface; z-20 cannot escape a lower ancestor context. Motion transforms and backdrop filters are relevant here.
9. **Unexpected spacing:** padding, margins, gap and space-y can accumulate. Title now has its own gap-7 wrapper and its parent section also has gap-7. mt-auto distributes available flex space rather than adding a fixed amount.
10. **Utilities conflict:** inspect generated CSS and computed styles. The last class in the string is not a general winner rule. Media conditions, selector specificity, layers, inherited rules and inline Motion styles must all be considered.
11. **Dynamic class not detected:** Tailwind scans recognizable complete candidates; it does not execute arbitrary JavaScript to guess `bg-${color}`. This source uses full literal alternatives in ternaries, which remain detectable. No class-builder helper or safelist is currently present.
12. **Gradient missing:** verify bg-gradient-to-r, valid from/via/to colors, and clipping/transparent text only when intended. from-blur-500 is invalid. The glow's unusual look also depends on blur, blend mode, opacity and the backdrop.
13. **Mask missing:** keep the entire bracket token intact, inspect mask-image support and computed property, and check whether the image is visible without the mask. The mask controls alpha rather than painting a visible black gradient.
14. **Hover shifts content:** hover:p-7.5 and hover:m-0.5 alter ServiceCard layout, unlike transform scale alone. transition-all can animate geometry and create perceived timing differences.
15. **Animations feel out of order:** inspect Motion variants, shared initial/whileInView, viewport amount, and staggerChildren. Stagger offsets start times and permits overlap; it is not a global page timeline. Footer currently uses independent viewport triggers. CSS duration-* classes do not alter Motion duration props.
16. **Keyboard cannot use theme toggle:** this is an event-placement issue, not a Tailwind issue. The handler is on the child image and the button has no name; move behavior/name to the semantic control in a separate application change.
17. **Transparent panel captures keyboard focus:** pointer-events-none only affects pointers. Preserve inactive panel inert plus aria-hidden; opacity-0 by itself is insufficient.

### 15.10 Coverage and interpretation notes

This reference documents 12 custom React components, all current component props and explicit application state declarations, the bootstrap/configuration/data modules, 21 assets, 106 class expressions, and 223 distinct class tokens (216 compiler-recognized utilities and 7 invalid tokens/fragments). No ContactUs, active pages, React Router, authentication integration, or mailing-list backend was inferred from filenames in earlier history. Environment values and real webhook credentials were not included.

Class effects are compiler-derived; final pixels depend on browser root font size, containing blocks, CSS cascade, inherited/custom property values, animation state and user settings. A live browser and external service were not used to confirm appearance or delivery. Application files were checked against their pre-documentation content hashes; this task changes documentation only.

