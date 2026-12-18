---
title: Frontend Build Tooling
topic: build-tooling
role: frontend
license_note: Original engineering handbook material.
---

# Frontend Build Tooling (Vite, Webpack, Babel) — A Complete Guide

> **Author's note:** This document is a self-contained reference on frontend build tooling for frontend engineers. It covers the purpose of build tools, module bundling, transpilation with Babel, Vite and webpack architecture, configuration patterns, optimization strategies (code splitting, tree-shaking, minification, caching), asset handling, environment variables, development vs production builds, CI integration, performance profiling, and migration. It assumes familiarity with JavaScript and npm but goes deep enough to be useful for configuring, debugging, and optimizing modern frontend build pipelines. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Build Tooling](#1-introduction-to-build-tooling)
2. [Why Build Tools Are Needed](#2-why-build-tools-are-needed)
3. [Module Systems: CommonJS, ESM, UMD](#3-module-systems-commonjs-esm-umd)
4. [Transpilation with Babel](#4-transpilation-with-babel)
5. [Module Bundlers: Concepts](#5-module-bundlers-concepts)
6. [webpack Fundamentals](#6-webpack-fundamentals)
7. [webpack Configuration Patterns](#7-webpack-configuration-patterns)
8. [Vite Fundamentals](#8-vite-fundamentals)
9. [Vite vs webpack](#9-vite-vs-webpack)
10. [Asset Handling](#10-asset-handling)
11. [Environment Variables](#11-environment-variables)
12. [Code Splitting and Lazy Loading](#12-code-splitting-and-lazy-loading)
13. [Tree-Shaking](#13-tree-shaking)
14. [Minification and Compression](#14-minification-and-compression)
15. [Caching and Long-Term Caching](#15-caching-and-long-term-caching)
16. [Development vs Production Builds](#16-development-vs-production-builds)
17. [Build Performance and Profiling](#17-build-performance-and-profiling)
18. [CI/CD Integration](#18-ci-cd-integration)
19. [Migration and Upgrades](#19-migration-and-upgrades)
20. [Practical Examples](#20-practical-examples)
21. [Questions & Answers](#21-questions--answers)
22. [Glossary](#22-glossary)
23. [Further Reading](#23-further-reading)

---

## 1. Introduction to Build Tooling

**Frontend build tooling** refers to the tools that transform, bundle, and optimize source code written by developers into assets that browsers can load and execute efficiently. Modern frontend code is rarely shipped as-is; it is processed by a pipeline before reaching users.

### Typical build pipeline

```
Source files (JS, TS, JSX, Vue, Svelte, CSS, images)
        │
        ▼
┌───────────────┐
│   Transpile   │  ← Babel: new JS → old JS, JSX → JS, TS → JS
└───────────────┘
        │
        ▼
┌───────────────┐
│   Bundle      │  ← webpack / Rollup / esbuild: module graph → bundles
└───────────────┘
        │
        ▼
┌───────────────┐
│   Optimize    │  ← minify, tree-shake, compress, split code
└───────────────┘
        │
        ▼
Output assets (index.html, bundle.js, styles.css, images)
```

### Goals of build tooling

| Goal | Description |
|------|-------------|
| **Compatibility** | Transform modern JS/TS so it runs in older browsers |
| **Modularity** | Let developers write code in modules (ESM/CommonJS) |
| **Performance** | Reduce load time via bundling, minification, code splitting |
| **Asset management** | Process and finger-print images, fonts, CSS |
| **Environment handling** | Inject different config for dev/staging/production |
| **Developer experience** | Fast reload, source maps, error overlays in dev |

---

## 2. Why Build Tools Are Needed

### The problems build tools solve

| Problem | Without build tool | With build tool |
|---------|-------------------|-----------------|
| Browsers don't understand JSX/TS | Must write plain JS | Write JSX/TS, transpile |
| No native module system (legacy browsers) | Script tags in order | Bundle into one file or ESM |
| Many small files = slow loading | 50+ HTTP requests | Bundled + code-split |
| Unused code shipped | Full library included | Tree-shaken |
| No minification | Large source shipped | Minified + compressed |
| Different env config | Manual find/replace | Env variable injection |

### Historical context

- **Early 2010s:** Concatenation + minification (Grunt, Gulp task runners).
- **Mid 2010s:** Module bundlers (webpack, Browserify, Rollup).
- **Late 2010s/2020s:** Fast native tools (esbuild, Vite, SWC) and unbundled dev (Vite).

> **Principle:** Build tools add complexity. Adopt them when the benefit (compatibility, performance, DX) outweighs the cost (configuration, build time, debugging indirection).

---

## 3. Module Systems: CommonJS, ESM, UMD

### CommonJS (CJS)

Node.js default. Synchronous `require`/`module.exports`.

```javascript
// math.js
module.exports = { add: (a, b) => a + b };

// app.js
const { add } = require('./math');
console.log(add(2, 3));
```

### ECMAScript Modules (ESM)

The standard JS module system. Static `import`/`export`, asynchronous by default.

```javascript
// math.js
export const add = (a, b) => a + b;
export default function multiply(a, b) { return a * b; }

// app.js
import { add } from './math.js';
import multiply from './math.js';
```

### UMD (Universal Module Definition)

Works as CJS in Node, AMD in browsers with loaders, or global fallback. Rarely needed today but still seen in legacy libraries.

```javascript
(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define(['exports'], factory);
  } else if (typeof exports === 'object') {
    factory(exports);
  } else {
    factory((root.myLib = {}));
  }
}(this, function (exports) {
  exports.add = (a, b) => a + b;
}));
```

### Module interop

Bundlers and Babel transform between systems. `esModuleInterop` in TypeScript/Babel allows `import x from 'y'` where `y` exports `module.exports = x`.

| `esModuleInterop` | `import` style | `require` style |
|-------------------|----------------|-----------------|
| false | `import * as x from 'y'` | `const x = require('y')` |
| true | `import x from 'y'` | `const x = require('y')` |

> **Recommendation:** Use ESM (`import`/`export`) in new code. Enable `"module": "ESNext"` and `"moduleResolution": "bundler"` in TypeScript. Set `"type": "module"` in `package.json` for Node ESM.

---

## 4. Transpilation with Babel

**Babel** is a JavaScript compiler that transforms modern JavaScript into backwards-compatible versions.

### Why transpile

- New syntax (optional chaining, nullish coalescing, class fields) not supported in older browsers.
- JSX/TSX not understood by browsers.
- TypeScript type annotations must be stripped.

### Babel pipeline

```
Source code ──► Parser (AST) ──► Transform (plugins) ──► Generator ──► Output code
```

### Common Babel presets

| Preset | Includes |
|--------|----------|
| `@babel/preset-env` | Smart defaults based on browser targets (auto-adds polyfills via core-js) |
| `@babel/preset-react` | JSX → JS |
| `@babel/preset-typescript` | TypeScript type stripping |
| `@babel/preset-flow` | Flow type stripping |

### Babel config example

```json
// babel.config.json
{
  "presets": [
    ["@babel/preset-env", {
      "targets": {
        "browsers": ["> 1%", "last 2 versions", "not IE 11"]
      },
      "corejs": "3",
      "useBuiltIns": "usage"
    }],
    "@babel/preset-react",
    "@babel/preset-typescript"
  ],
  "plugins": [
    "@babel/plugin-proposal-class-properties"
  ]
}
```

### `useBuiltIns` options

| Value | Behavior |
|-------|----------|
| `entry` | Add `import 'core-js/stable';` at entry point |
| `usage` | Add polyfills only for features actually used (per-file) |
| `false` | No polyfills added |

### Babel vs SWC/esbuild

| Tool | Speed | Maturity | Config | Best for |
|------|-------|----------|--------|----------|
| Babel | Moderate | High | Rich plugin ecosystem | Complex transforms, wide browser support |
| SWC | Very fast (Rust) | High | Growing | Next.js, fast builds |
| esbuild | Extremely fast (Go) | High | Minimal | Vite dev, extremely fast builds |

> **Recommendation:** Use Babel for production transpilation when you need fine-grained browser targeting and polyfills. Use esbuild/SWC when build speed is paramount.

---

## 5. Module Bundlers: Concepts

### What a bundler does

1. **Entry point:** Starts from `main.js` or `index.js`.
2. **Module graph:** Follows `import`/`require` statements to build a dependency graph.
3. **Transform:** Runs loaders/plugins (Babel, CSS processors, image optimizers).
4. **Bundle:** Packs modules into one or more output files.
5. **Runtime:** Injects a small runtime that resolves modules in the browser.

### Module graph example

```
entry.js
├── components/Header.jsx
│   └── utils/formatDate.js
├── services/api.js
│   └── config.js
└── styles/main.css
    └── variables.css
```

### Bundle output

```
dist/
├── index.html
├── main.a1b2c3.js        (bundle with content hash)
├── vendor.d4e5f6.js      (third-party code, split out)
├── styles.a1b2c3.css
└── assets/
    └── logo.x7y8z9.svg   (fingerprinted asset)
```

### Key bundler concepts

| Concept | Meaning |
|---------|---------|
| **Entry** | Starting file(s) for the dependency graph |
| **Output** | Where bundles are written |
| **Loader** | Transforms non-JS files (CSS, images) into modules |
| **Plugin** | Extends bundler behavior (minification, env injection, HTML generation) |
| **Chunk** | A portion of the bundle (entry chunk, shared chunk) |
| **Code splitting** | Splitting bundle into multiple files loaded on demand |
| **Tree-shaking** | Removing unused exports |
| **Hot Module Replacement (HMR)** | Updating modules in the running app without reload |

---

## 6. webpack Fundamentals

**webpack** is a powerful, highly configurable module bundler. It treats every file as a module.

### webpack config anatomy

```javascript
// webpack.config.js
const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = {
  entry: './src/index.js',                    // entry point
  output: {
    path: path.resolve(__dirname, 'dist'),    // output directory
    filename: '[name].[contenthash].js',      // filename with hash
    clean: true,                              // clear dist before build
  },
  module: {
    rules: [
      {
        test: /\.jsx?$/,                      // match JS/JSX
        exclude: /node_modules/,
        use: 'babel-loader',                  // transpile with Babel
      },
      {
        test: /\.css$/,
        use: [MiniCssExtractPlugin.loader, 'css-loader', 'postcss-loader'],
      },
      {
        test: /\.(png|svg|jpg|jpeg|gif)$/i,
        type: 'asset/resource',               // emit as file
      },
    ],
  },
  plugins: [
    new HtmlWebpackPlugin({                 // generate index.html
      template: './src/index.html',
      minify: true,
    }),
    new MiniCssExtractPlugin({              // extract CSS to file
      filename: '[name].[contenthash].css',
    }),
    new webpack.DefinePlugin({              // env constants
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
    }),
  ],
  optimization: {
    splitChunks: { chunks: 'all' },         // code splitting
    minimize: true,                          // minification (Terser)
  },
  devtool: 'source-map',                     // source maps
  devServer: {                               // dev server
    port: 3000,
    hot: true,
    historyApiFallback: true,
  },
  resolve: {
    extensions: ['.js', '.jsx', '.ts', '.tsx'],
    alias: {
      '@components': path.resolve(__dirname, 'src/components'),
    },
  },
};
```

### Key webpack concepts

- **Loaders:** Transform files (e.g., `babel-loader`, `css-loader`, `sass-loader`, `file-loader`).
- **Plugins:** Broader build steps (e.g., `HtmlWebpackPlugin`, `MiniCssExtractPlugin`, `DefinePlugin`, `ProvidePlugin`).
- **Mode:** `development` (fast, unminified, helpful errors) or `production` (optimized, minified).
- **Resolve:** How modules are located (extensions, aliases).
- **DevServer:** Local dev server with HMR.

> **webpack complexity:** webpack is powerful but config-heavy. For simpler projects, Vite is often preferable.

---

## 7. webpack Configuration Patterns

### Environment-based config

```javascript
// webpack.config.js
const common = { /* ... */ };
const dev = { mode: 'development', devtool: 'eval-source-map' };
const prod = { mode: 'production', devtool: 'source-map' };

module.exports = (env, argv) => {
  const config = argv.mode === 'production' ? prod : dev;
  return { ...common, ...config };
};
```

### Multiple entry points

```javascript
entry: {
  main: './src/index.js',
  admin: './src/admin.js',
  vendor: ['react', 'react-dom', 'react-router-dom'],
},
output: {
  filename: '[name].[contenthash].js',
},
optimization: {
  splitChunks: {
    chunks: 'all',
    name: 'vendor',
  },
}
```

### Lazy loading with webpack

```javascript
// Dynamic import creates a separate chunk
const LazyComponent = React.lazy(() => import('./LazyComponent'));

// With webpack chunk name comment
import(/* webpackChunkName: "LazyComponent" */ './LazyComponent');
```

### Source maps

| devtool value | Use | Build speed | Accuracy |
|---------------|-----|-------------|----------|
| `eval` | Fast dev | Fast | Low |
| `cheap-module-source-map` | Dev | Moderate | Medium |
| `source-map` | Production debugging | Slow | High |
| `hidden-source-map` | Production (no expose) | Slow | High |

> **Production:** Use `source-map` or `hidden-source-map` and upload source maps to your error tracking (Sentry). Never expose source maps publicly unless you want source code readable.

---

## 8. Vite Fundamentals

**Vite** (French for "fast") is a modern frontend build tool by the Vue.js author. It uses esbuild for transpilation and Rollup for production bundling.

### Vite architecture

- **Dev:** Native ESM served via esbuild (no bundling). Near-instant server start and HMR.
- **Build:** Rollup bundles production output with code splitting and minification.

```
Dev:  Source → esbuild (transpile) → native ESM → browser
Build: Source → Rollup → bundled + minified assets
```

### Vite config example

```javascript
// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  root: 'src',
  base: '/app/',
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': '/src/components',
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify('1.0.0'),
  },
});
```

### Vite features

| Feature | Description |
|---------|-------------|
| **Native ESM dev** | Browser imports ES modules directly; no bundling step in dev |
| **esbuild transpilation** | Extremely fast TS/JSX transformation |
| **Rollup production** | Production bundling with tree-shaking and code splitting |
| **HMR** | Fast hot module replacement (near-instant) |
| **CSS on-demand** | CSS is processed and injected on demand |
| **Pre-bundling** | Dependencies pre-bundled with esbuild on first start |

### Vite CLI

```bash
npm create vite@latest my-app -- --template react
npm run dev        # start dev server
npm run build      # production build
npm run preview    # preview production build locally
```

> **Recommendation:** Vite is the default choice for new frontend projects (React, Vue, Svelte, vanilla). Use webpack only when you need its specific plugin ecosystem or complex legacy config.

---

## 9. Vite vs webpack

| Aspect | Vite | webpack |
|--------|------|---------|
| Dev server | Native ESM + esbuild (instant) | Bundled dev (slower start) |
| HMR | Very fast, near-instant | Fast but slower than Vite |
| Production build | Rollup | webpack |
| Config complexity | Simple, opinionated | Complex, highly flexible |
| Plugin ecosystem | Growing, compatible with Rollup plugins | Massive, mature |
| Library mode | Supported | Excellent |
| Code splitting | Automatic (Rollup) | Configurable (splitChunks) |
| Best for | SPAs, new projects | Complex apps, legacy migration, libraries |

### When to choose webpack

- Complex multi-page applications with shared chunks.
- Heavy reliance on webpack-specific plugins/loaders.
- Library authoring with complex output requirements.
- Existing webpack codebase where migration cost is high.

### When to choose Vite

- New SPAs (React, Vue, Svelte, Preact, Solid).
- Fast dev startup and HMR matter.
- Simple configuration preferred.
- Modern browser targets (native ESM support).

---

## 10. Asset Handling

### Asset types

| Type | Handling | Example |
|------|----------|---------|
| CSS | Processed, minified, extracted to file | `import './styles.css'` |
| Images | Copied to output with hash, or inlined | `import logo from './logo.png'` |
| Fonts | Copied with hash | `@font-face` with hashed URL |
| SVGs | Inlined as component or URL | Vite: `import { ReactComponent as Logo } from './logo.svg'` |
| JSON | Imported as module | `import data from './data.json'` |

### Asset size limits

Bundlers often inline small assets as data URLs and emit larger ones as files:

```javascript
// webpack
{
  test: /\.(png|jpg)$/i,
  type: 'asset',
  parser: {
    dataUrlCondition: {
      maxSize: 8 * 1024, // 8KB inline, above = file
    },
  },
}
```

### Fingerprinting / content hashing

```javascript
// Output: main.a1b2c3d4.js
filename: '[name].[contenthash].js',
```

Content hashing ensures browsers cache assets indefinitely; when content changes, the hash changes and the URL changes.

---

## 11. Environment Variables

### Convention

| Variable | Availability |
|----------|--------------|
| `VITE_APP_API_URL` (Vite) | Client-side |
| `REACT_APP_API_URL` (CRA) | Client-side |
| `NODE_ENV` | All tools ('development'/'production') |

Variables are **statically replaced at build time**. They are NOT available at runtime unless prefixed/configured.

### Vite example

```javascript
// vite.config.js
define: {
  __API_URL__: JSON.stringify('https://api.example.com'),
}

// Code
fetch(`${__API_URL__}/users`)
```

```bash
# .env
VITE_API_URL=https://api.example.com
VITE_APP_TITLE=My App

# Code (Vite automatically exposes VITE_* variables)
import.meta.env.VITE_API_URL
import.meta.env.MODE  // 'development' | 'production'
```

### webpack DefinePlugin

```javascript
new webpack.DefinePlugin({
  'process.env.API_URL': JSON.stringify(process.env.API_URL),
}),
```

> **Security:** Never put secrets (API keys, secrets, tokens) in client-side env variables. They are bundled into the code and visible to users. Use backend endpoints for secrets.

---

## 12. Code Splitting and Lazy Loading

### What is code splitting?

Splitting the bundle into multiple chunks so the browser only downloads code needed for the current route/view.

### Route-based splitting (React + React.lazy)

```javascript
import { lazy, Suspense } from 'react';

const Home = lazy(() => import('./pages/Home'));
const About = lazy(() => import('./pages/About'));
const Dashboard = lazy(() => import('./pages/Dashboard'));

function App() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </Suspense>
  );
}
```

### Vite manual chunks

```javascript
// vite.config.js
build: {
  rollupOptions: {
    output: {
      manualChunks: {
        vendor: ['react', 'react-dom', 'react-router-dom'],
        charts: ['chart.js', 'd3'],
      },
    },
  },
},
```

### webpack splitChunks

```javascript
optimization: {
  splitChunks: {
    chunks: 'all',
    minSize: 20000,
    maxSize: 70000,
    cacheGroups: {
      vendor: {
        test: /[\\/]node_modules[\\/]/,
        name: 'vendors',
        chunks: 'all',
      },
    },
  },
},
```

### Benefits

| Benefit | Explanation |
|---------|-------------|
| Faster initial load | Only entry chunk downloaded |
| Parallel loading | Chunks load in parallel |
| Cache efficiency | Vendor chunk cached separately, unaffected by app changes |

> **Rule:** Split by route and by large third-party libraries. Don't over-split (too many small chunks hurt HTTP/2 performance).

---

## 13. Tree-Shaking

**Tree-shaking** removes unused exports from the final bundle. Requires ES modules (static `import`/`export`).

### Example

```javascript
// utils.js
export function used() { return 1; }
export function unused() { return 2; }

// app.js
import { used } from './utils';
console.log(used());
```

After tree-shaking, `unused` is removed from the bundle.

### Conditions for tree-shaking

- ES module syntax (`import`/`export`, not `require`).
- No side effects, or `sideEffects: false` in `package.json`.
- Production mode with minification (Terser).

### `sideEffects` in package.json

```json
{
  "name": "my-lib",
  "sideEffects": false,
  // or specific files:
  "sideEffects": ["./src/polyfill.js", "*.css"]
}
```

`sideEffects: false` tells bundlers no code in the package has side effects, so unused exports can be safely removed.

### Common tree-shaking blockers

| Blocker | Fix |
|---------|-----|
| CommonJS (`require`) | Use ESM |
| `sideEffects: true` or missing | Set `sideEffects: false` |
| Global side effects (polyfills) | List them explicitly in `sideEffects` |
| Dynamic imports | Can't be tree-shaken easily |
| Named re-exports without usage analysis | Bundler may keep them |

---

## 14. Minification and Compression

### Minification

Removes whitespace, comments, shortens variable names, and simplifies code.

| Tool | Used by | Notes |
|------|---------|-------|
| Terser | webpack | JS minification (default) |
| esbuild | Vite | Extremely fast JS/TS minification |
| cssnano | webpack/Vite | CSS minification |
| html-minifier | webpack | HTML minification |

### Compression (server-side)

| Algorithm | Browser support | Compression ratio | CPU cost |
|-----------|----------------|-------------------|----------|
| gzip | Universal | Good | Low |
| Brotli (br) | Modern browsers | Better than gzip | Moderate |

Serve pre-compressed files (`.gz`, `.br`) or compress at the edge/CDN.

```javascript
// vite-plugin-compression or compression-webpack-plugin
// generates .js.gz and .js.br alongside
```

### Example output

```
dist/
├── main.a1b2c3.js          (60 KB)
├── main.a1b2c3.js.gz       (18 KB)
├── main.a1b2c3.js.br       (15 KB)
└── styles.a1b2c3.css
```

Server (Nginx) serves `.br` to supporting browsers, falls back to `.gz` or plain.

---

## 15. Caching and Long-Term Caching

### Strategy: immutable assets with content hashes

```
<script src="/_app/chunks/index.a1b2c3.js"></script>
```

When content changes, hash changes, URL changes → browser fetches new version. Old URLs stay cached forever.

### Cache-Control headers

| Asset | Header |
|-------|--------|
| Versioned assets (hash in name) | `Cache-Control: public, max-age=31536000, immutable` |
| HTML (index.html) | `Cache-Control: no-cache` (always revalidate) |
| Non-versioned assets | `Cache-Control: public, max-age=600` |

### Service Worker caching

```javascript
// Simplified
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open('v1').then(cache => cache.addAll([
      '/',
      '/index.html',
      '/_app/chunks/index.a1b2c3.js',
    ]))
  );
});
```

---

## 16. Development vs Production Builds

| Aspect | Development | Production |
|--------|-------------|------------|
| Mode | `development` | `production` |
| Minification | Disabled | Enabled |
| Source maps | Enabled (`eval` or cheap) | Enabled (`source-map`/`hidden`) |
| Code splitting | Disabled/minimal | Enabled |
| Tree-shaking | Disabled | Enabled |
| HMR | Enabled | N/A |
| Error messages | Verbose | Minimal |
| Build speed | Fast | Slower (optimizations) |
| Output size | Large | Small |

### Dev vs prod config

```javascript
const isProd = process.env.NODE_ENV === 'production';

module.exports = {
  mode: isProd ? 'production' : 'development',
  devtool: isProd ? 'source-map' : 'eval-cheap-module-source-map',
  optimization: {
    minimize: isProd,
    splitChunks: isProd ? { chunks: 'all' } : false,
  },
};
```

> **Rule:** Test production builds locally (`npm run preview` in Vite) before deploying — dev and prod builds can behave differently.

---

## 17. Build Performance and Profiling

### Common build performance problems

| Problem | Symptom | Fix |
|---------|---------|-----|
| Slow cold start | Dev server takes minutes | Switch to Vite/esbuild |
| Large bundle | Slow page load | Code split, tree-shake, remove deps |
| Slow HMR | Editing takes seconds to reflect | Vite, or smaller modules |
| OOM during build | Build crashes | Increase Node memory (`NODE_OPTIONS=--max-old-space-size=4096`) |

### Profiling tools

| Tool | Purpose |
|------|---------|
| `speed-measure-webpack-plugin` | Per-plugin build time |
| `webpack-bundle-analyzer` | Visualize bundle contents |
| `rollup-plugin-visualizer` | Rollup bundle visualization |
| `source-map-explorer` | Analyze source map |
| Chrome DevTools Performance | Runtime profiling |

### Bundle analysis example

```bash
npx webpack-bundle-analyzer dist/stats.json
```

Or Vite:
```bash
npm install -D rollup-plugin-visualizer
# add to vite.config.js build.rollupOptions.plugins
```

---

## 18. CI/CD Integration

### CI pipeline example (GitHub Actions)

```yaml
name: Build and Deploy

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npm run test
      - run: npm run build
      - uses: actions/upload-artifact@v4
        with:
          name: dist
          path: dist/
```

### Best practices

- Cache `node_modules` via `cache: 'npm'`/`cache: 'yarn'`.
- Run lint and tests before build.
- Build once, deploy the same artifact to all environments (promote, don't rebuild).
- Inject env vars at deploy time (CI secrets), not build time for secrets.
- Fail build on bundle size regressions (size-limit).

```javascript
// size-limit config
// size-limit.config.js
module.exports = [
  {
    name: 'Main bundle',
    path: 'dist/*.js',
    limit: '150 KB',
  },
];
```

---

## 19. Migration and Upgrades

### Migrating webpack → Vite

1. Replace `webpack.config.js` with `vite.config.js`.
2. Replace loaders with Vite plugins (most work out of the box).
3. Replace `DefinePlugin` with `define`.
4. Replace `HtmlWebpackPlugin` with `index.html` in root.
5. Test HMR and production build.

### Upgrading dependencies

- Use `npm outdated` or `npm-check-updates`.
- Update major versions one at a time with regression testing.
- Check breaking changes in Babel/webpack/Vite release notes.
- Update browser targets in Babel config when dropping old browsers.

---

## 20. Practical Examples

### 20.1 Complete Vite config (React)

```javascript
// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig(({ mode }) => {
  const isProd = mode === 'production';
  
  return {
    plugins: [
      react(),
      isProd && visualizer({ open: true }),
    ].filter(Boolean),
    base: isProd ? '/app/' : '/',
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: isProd,
      minify: 'esbuild',
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
          },
        },
      },
    },
    define: {
      __DEV__: JSON.stringify(!isProd),
    },
  };
});
```

### 20.2 Complete webpack config

```javascript
// webpack.config.js
const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const { DefinePlugin } = require('webpack');
const TerserPlugin = require('terser-webpack-plugin');

const isProd = process.env.NODE_ENV === 'production';

module.exports = {
  mode: isProd ? 'production' : 'development',
  entry: './src/index.js',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: isProd ? '[name].[contenthash].js' : '[name].js',
    clean: true,
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx|ts|tsx)$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
          options: {
            presets: [
              ['@babel/preset-env', { targets: '> 0.25%, not dead' }],
              '@babel/preset-react',
              '@babel/preset-typescript',
            ],
          },
        },
      },
      {
        test: /\.css$/,
        use: [
          isProd ? MiniCssExtractPlugin.loader : 'style-loader',
          'css-loader',
          'postcss-loader',
        ],
      },
      {
        test: /\.(png|svg|jpg|jpeg|gif)$/i,
        type: 'asset',
        parser: { dataUrlCondition: { maxSize: 8 * 1024 } },
      },
    ],
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './src/index.html',
      minify: isProd,
    }),
    new MiniCssExtractPlugin({
      filename: isProd ? '[name].[contenthash].css' : '[name].css',
    }),
    new DefinePlugin({
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development'),
    }),
  ],
  optimization: {
    minimize: isProd,
    minimizer: [new TerserPlugin()],
    splitChunks: { chunks: 'all' },
  },
  devtool: isProd ? 'source-map' : 'eval-cheap-module-source-map',
  devServer: {
    port: 3000,
    hot: true,
    historyApiFallback: true,
  },
  resolve: {
    extensions: ['.js', '.jsx', '.ts', '.tsx'],
    alias: {
      '@components': path.resolve(__dirname, 'src/components'),
    },
  },
};
```

### 20.3 Babel config (JSON)

```json
{
  "presets": [
    ["@babel/preset-env", {
      "targets": { "browsers": ["> 0.5%", "last 2 versions", "not dead"] },
      "corejs": "3",
      "useBuiltIns": "usage"
    }],
    "@babel/preset-react",
    "@babel/preset-typescript"
  ],
  "plugins": [
    ["@babel/plugin-proposal-decorators", { "legacy": true }],
    ["@babel/plugin-proposal-class-properties", { "loose": true }]
  ]
}
```

### 20.4 Lazy loading with error boundary

```javascript
import { lazy, Suspense, useState } from 'react';

const LazyDashboard = lazy(() => 
  import('./pages/Dashboard').catch(() => import('./pages/Error'))
);

function ErrorBoundary({ children }) {
  const [error, setError] = useState(null);
  if (error) return <div>Failed to load: {error.message}</div>;
  return children;
}

export function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<div>Loading module...</div>}>
        <LazyDashboard />
      </Suspense>
    </ErrorBoundary>
  );
}
```

---

## 21. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is frontend build tooling?**
**A:** Build tooling transforms, bundles, and optimizes source code (JS, TS, CSS, assets) into production-ready files that browsers can load efficiently.

---

**Q2. Why do we need build tools?**
**A:** Browsers don't understand JSX/TypeScript, legacy browsers lack modern JS features, many small files load slowly, and unused code should be removed. Build tools handle transpilation, bundling, minification, and optimization.

---

**Q3. What is a module bundler?**
**A:** A bundler (webpack, Rollup, esbuild) takes an entry file, follows import/require statements to build a dependency graph, and packs modules into output files.

---

**Q4. What is Babel?**
**A:** Babel is a JavaScript compiler that transpiles modern JavaScript (and JSX/TypeScript) into older, widely-compatible JavaScript.

---

**Q5. What is the difference between CommonJS and ESM?**
**A:** CommonJS uses synchronous `require`/`module.exports` (Node.js default). ESM uses static `import`/`export` (the JS standard, works in browsers and modern Node).

---

**Q6. What is tree-shaking?**
**A:** Tree-shaking removes unused exports from the final bundle. It requires ES modules and production minification.

---

**Q7. What is code splitting?**
**A:** Code splitting divides the bundle into multiple chunks loaded on demand (e.g., per route), so the initial load downloads less code.

---

**Q8. What is Vite?**
**A:** Vite is a modern frontend build tool that uses native ESM and esbuild for fast development, and Rollup for production bundling.

---

**Q9. What is webpack?**
**A:** webpack is a highly configurable module bundler with a rich ecosystem of loaders and plugins, used for bundling and optimizing frontend assets.

---

**Q10. What is `contenthash`?**
**A:** `contenthash` is a hash of file contents used in output filenames (e.g., `main.a1b2c3.js`). When content changes, the hash changes, busting browser caches.

---

**Q11. What is tree-shaking's requirement?**
**A:** Tree-shaking requires ES module syntax (`import`/`export`) so the bundler can statically analyze which exports are used.

---

**Q12. What is HMR?**
**A:** Hot Module Replacement updates modules in the running application without a full page reload, preserving application state during development.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between Vite dev and Vite build?**
**A:** Vite dev serves native ESM via esbuild (no bundling, instant start). Vite build uses Rollup to bundle, minify, and code-split for production.

---

**Q14. What is `sideEffects` in package.json?**
**A:** `sideEffects: false` tells bundlers that no code in the package has side effects, enabling safer tree-shaking of unused exports.

---

**Q15. What is code splitting vs. tree-shaking?**
**A:** Code splitting divides code into multiple files loaded on demand. Tree-shaking removes unused code from files. Both reduce bundle size but work differently.

---

**Q16. What is a loader in webpack?**
**A:** A loader transforms a file type into a module (e.g., `babel-loader` transpiles JS, `css-loader` processes CSS imports).

---

**Q17. What is a plugin in webpack?**
**A:** A plugin performs broader build tasks (generate HTML, extract CSS, inject env vars, minify) that loaders cannot.

---

**Q18. What is `mode` in webpack?**
**A:** `mode` is `development` (fast builds, helpful errors, no minification) or `production` (optimized, minified, tree-shaken). webpack sets defaults based on mode.

---

**Q19. What are environment variables in frontend builds?**
**A:** Build-time variables (e.g., `VITE_API_URL`, `REACT_APP_API_URL`) statically replaced in code at build time. They are visible in the bundle—never store secrets.

---

**Q20. What is sourcemap?**
**A:** A source map maps minified/compiled code back to original source, enabling debugging of production code in DevTools.

---

**Q21. What is the difference between `eval` and `source-map` devtool?**
**A:** `eval` is fast but low accuracy (dev only). `source-map` is slow but highly accurate (production debugging).

---

**Q22. What is manual chunking?**
**A:** Manually defining which modules go into shared chunks (e.g., a `vendor` chunk for `react`, `react-dom`) to improve caching and splitting control.

---

**Q23. What is lazy loading with `React.lazy`?**
**A:** `React.lazy` renders a dynamic import as a component, loading the module only when first rendered, usually wrapped in `<Suspense>`.

---

**Q24. What is `import.meta.env` in Vite?**
**A:** `import.meta.env` exposes Vite environment variables (those prefixed with `VITE_`) and `MODE` at runtime.

---

**Q25. What is `DefinePlugin`?**
**A:** webpack's `DefinePlugin` replaces global constants (e.g., `process.env.NODE_ENV`) with values at compile time.

---

**Q26. What is `babel-loader`?**
**A:** `babel-loader` is a webpack loader that transpiles JavaScript/TypeScript/JSX files using Babel.

---

**Q27. What is `css-loader`?**
**A:** `css-loader` resolves CSS imports and URLs, turning CSS into a JavaScript module. Usually paired with `style-loader` (injects into DOM) or `MiniCssExtractPlugin` (extracts to file).

---

**Q28. What is `style-loader` vs `MiniCssExtractPlugin`?**
**A:** `style-loader` injects CSS into the DOM via `<style>` tags (dev-friendly). `MiniCssExtractPlugin` extracts CSS into separate files (production).

---

**Q29. What is `html-webpack-plugin`?**
**A:** It generates an `index.html` that automatically includes your bundled scripts, with optional minification and template support.

---

**Q30. What is `size-limit`?**
**A:** `size-limit` is a CLI tool that enforces bundle size budgets and fails CI if bundles exceed configured limits.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How does Vite achieve near-instant dev startup?**
**A:** Vite serves source files as native ES modules over HTTP, transpiling on demand with esbuild. It avoids bundling the entire app upfront, so startup is independent of app size.

---

**Q32. How does webpack's chunk graph work?**
**A:** webpack builds a chunk graph from the module dependency graph, then splits it into chunks based on entry points, `splitChunks` rules, and dynamic imports. Each chunk is a separate output file.

---

**Q33. What is scope hoisting in webpack/Rollup?**
**A:** Scope hoisting (concatenation) inlines multiple modules into a single function scope, reducing function call overhead and bundle size. webpack calls it "ModuleConcatenationPlugin" in production.

---

**Q34. What are the limits of tree-shaking?**
**A:** Tree-shaking only removes unused top-level exports. It cannot remove unused parts of a used export (e.g., unused properties of an imported object), and side-effectful code is conservatively kept.

---

**Q35. How do you reduce webpack build time?**
**A:** Exclude `node_modules` from loaders, use `cache` in `babel-loader`, limit `include/exclude` in rules, use `cacheGroups` wisely, avoid unnecessary plugins, and upgrade to webpack 5 (persistent caching).

---

**Q36. What is `module.preload` / `modulepreload` in Vite?**
**A:** Vite injects `<link rel="modulepreload">` for JS imports in dev, so the browser preloads modules in parallel, reducing waterfall delays.

---

**Q37. How do you handle CSS modules in Vite/webpack?**
**A:** Name files `*.module.css`. Import returns an object mapping class names to hashed names: `import styles from './Button.module.css'; <button className={styles.root}>`.

---

**Q38. What is `resolve.alias` and when use it?**
**A:** `resolve.alias` maps import paths to directories (e.g., `@components` → `src/components`), simplifying imports and avoiding deep relative paths (`../../../components`).

---

**Q39. What is persistent caching in webpack 5?**
**A:** webpack 5 caches build results to disk (`cache: { type: 'filesystem' }`), speeding up rebuilds by reusing unchanged module transformations.

---

**Q40. How do you choose minification target?**
**A:** Set Babel `targets` and webpack `target` to your supported browsers. Don't over-transpile (e.g., dropping IE11 saves significant code). Use `browserslist` config shared across tools.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. Your Vite dev server starts slowly after adding many dependencies. What do you do?**
**A:**
1. Vite pre-bundles dependencies on first start; subsequent starts are cached. A slow first start is expected.
2. Check if a dependency has many ESM entry points causing slow pre-bundling; add it to `optimizeDeps.exclude` if it's problematic.
3. Ensure you're not importing a massive library (e.g., full `moment.js`) where a smaller alternative exists.
4. Run `npm install` again if `node_modules` changed; Vite re-pre-bundles.
5. Profile with `--debug` flag to see pre-bundling time.

---

**Q42. Your production bundle is 2 MB and loads slowly on mobile. How do you reduce it?**
**A:**
1. Analyze the bundle with `rollup-plugin-visualizer` or `webpack-bundle-analyzer` to find large dependencies.
2. Code-split routes and lazy-load heavy pages.
3. Replace heavy libraries (e.g., `moment.js` → `date-fns`, `lodash` → specific imports).
4. Enable tree-shaking and check `sideEffects: false` where applicable.
5. Set a size budget with `size-limit` and enforce in CI.
6. Enable Brotli/gzip compression on the server/CDN.

---

**Q43. A dependency works in dev but breaks in production build. What's likely wrong?**
**A:**
1. The dependency may rely on `process.env.NODE_ENV` being set differently; ensure `DefinePlugin`/`define` is consistent.
2. Tree-shaking may have removed a side-effect the dependency needs; mark it in `sideEffects` or import it explicitly.
3. Minification may break code relying on exact variable names; check for `eval` or reflection usage.
4. Test production build locally (`npm run preview`) before deploying.
5. Compare dev vs prod configs for loader/plugin differences.

---

**Q44. CSS changes aren't reflected after deploy because users have old CSS cached. How do you fix it?**
**A:**
1. Use content hashing in output filenames (`[name].[contenthash].css`) so changed CSS gets a new URL.
2. Ensure your HTML references the hashed CSS file (handled by `HtmlWebpackPlugin`/Vite automatically).
3. Set `Cache-Control: public, max-age=31536000, immutable` for versioned assets.
4. Keep `index.html` uncached (`no-cache`) so it always references the latest asset hashes.

---

**Q45. Your team wants to migrate from webpack to Vite. How do you approach it?**
**A:**
1. Create a Vite config alongside webpack and migrate one app/module at a time.
2. Replace webpack loaders with Vite-native handling (CSS, images work out of the box).
3. Replace `HtmlWebpackPlugin` with `index.html` at project root.
4. Replace `DefinePlugin` constants with Vite `define`.
5. Test HMR, production build, and sourcemaps.
6. Run both in parallel during transition, then remove webpack config.

---

## 22. Glossary

| Term | Meaning |
|------|---------|
| **Build tool** | Tool that transforms, bundles, and optimizes frontend source code |
| **Bundler** | Tool that packs modules into output files (webpack, Rollup, esbuild) |
| **Babel** | JavaScript transpiler for modern/JSX/TypeScript syntax |
| **Loader** | webpack transformer for non-JS file types |
| **Plugin** | webpack build-step extension |
| **Chunk** | A portion of the bundle (entry, shared, dynamic) |
| **Code splitting** | Splitting bundle into multiple on-demand files |
| **Tree-shaking** | Removing unused exports from bundle |
| **Minification** | Removing whitespace/comments, shortening names |
| **Content hash** | Hash in filename for cache busting |
| **HMR** | Hot Module Replacement (dev-only live updates) |
| **ESM** | ECMAScript Modules (`import`/`export`) |
| **CommonJS** | `require`/`module.exports` (Node.js default) |
| **Vite** | Modern build tool (esbuild dev, Rollup build) |
| **Source map** | Maps compiled code back to source for debugging |
| **sideEffects** | package.json field marking whether code has side effects |
| **size-limit** | Bundle size budget enforcement tool |

---

## 23. Further Reading

- *Webpack: The Definitive Guide* (webpack.js.org docs)
- [Vite Documentation](https://vitejs.dev/)
- [Babel Documentation](https://babeljs.io/docs/)
- [Rollup Documentation](https://rollupjs.org/)
- [esbuild](https://esbuild.github.io/)
- [browserslist](https://github.com/browserslist/browserslist)
- [size-limit](https://github.com/ai/size-limit)
- [webpack-bundle-analyzer](https://github.com/webpack-contrib/webpack-bundle-analyzer)
- [rollup-plugin-visualizer](https://github.com/btd/rollup-plugin-visualizer)

---

### ✅ Summary

> **Frontend build tooling** turns developer source into browser-ready assets. Transpile modern JS/TS/JSX with Babel, bundle with webpack (complex/flexible) or Vite (fast/modern), code-split by route, tree-shake unused code, minify, fingerprint with content hashes, and cache aggressively. Use `VITE_*` env variables for public config only—never secrets. Test production builds locally, profile bundle size, enforce budgets in CI, and prefer Vite for new projects unless webpack's ecosystem is required.

*End of document.*
