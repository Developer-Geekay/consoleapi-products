# Deployment Notes — ConsoleAPI Products

## Architecture

In **production this is a single Node/Express process** (`server/index.js`) that does three jobs:

1. **REST API** under `/api/*` (products CRUD, seed, admin auth) backed by MongoDB (Mongoose).
2. **Static extension pages** — `/extensions/:slug`, `/app/:slug`, `/tools/:slug`, `/spec/:slug` are served from `public/extensions/<slug>/index.html` if that folder exists.
3. **The Angular SPA** — the built app in `dist/consoleapi-products/browser`, with an `*` catch-all that returns `index.html` for client-side routing.

The two-process `npm run dev` (Express **+** `ng serve` with `proxy.conf.json`) is **development only**. `proxy.conf.json` is not used in production.

## Prerequisites

- **Node.js** `^20.19` / `^22.12` / `^24` (Angular 21 requirement). Verified on Node 22.
- **MongoDB** reachable from the server.
- No `engines` field or lockfile pin for Node — set it in your platform/runtime.

## Build & run

```bash
npm ci                 # reproducible install (needs zone.js + dompurify from package.json)
npm run build          # -> dist/consoleapi-products/browser  (production config by default)
npm start              # = node server/index.js  (serves API + static + SPA)
```

> **Build order matters.** The server only serves the SPA if `dist/consoleapi-products/browser/index.html` exists. If you start the server without building first, it falls back to a bare "ConsoleAPI Server API Active" placeholder page. Always `npm run build` **before** `npm start` (and rebuild on every deploy).

## Environment variables

| Variable | Default (in code) | Notes |
|---|---|---|
| `PORT` | `3000` | Listen port. |
| `MONGODB_URI` | hardcoded connection string in `server/lib/mongodb.js` | **Override in prod.** The in-source fallback contains real-looking credentials — do not rely on it and consider scrubbing it from the repo. |
| `ADMIN_USERNAME` | `admin` | Admin login. |
| `ADMIN_PASSWORD` | `***REMOVED***` | **Must override in prod.** |

The admin session cookie name (`consoleapi_admin_session`) and its value are hardcoded in `server/index.js`.

On first request, if the `products` collection is empty the server **auto-seeds** from `server/seedData.js`. `POST /api/seed` wipes and re-seeds.

## Reverse proxy / TLS (recommended)

Run the Node process behind Nginx/Caddy for TLS termination and forward to `PORT`. Example Nginx:

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Keep the process alive with **PM2** (`pm2 start server/index.js --name consoleapi-products`) or a **systemd** unit.

## ⚠️ Security items to resolve before a public deploy

These are pre-existing and **not fixed by the app-level changes in this session** — they need attention:

1. **Unauthenticated write API.** `POST` / `PUT` / `DELETE /api/products` and `POST /api/seed` have **no auth check** — anyone who can reach the API can create/modify/delete products or wipe the DB. Gate these routes on the `consoleapi_admin_session` cookie (middleware) before exposing them.
2. **Default admin credentials.** Override `ADMIN_USERNAME` / `ADMIN_PASSWORD`; never ship `admin/***REMOVED***`.
3. **Cookie flags.** The auth cookie is set with `secure: false`. Behind HTTPS set `secure: true` (and confirm `sameSite`).
4. **Open CORS.** `app.use(cors())` allows all origins. Restrict to your domain(s) in prod.
5. **Secrets in source.** The MongoDB URI fallback embeds credentials in `server/lib/mongodb.js`. Move to env-only and rotate anything committed.

Stored-XSS via product `iconSvg` **has been mitigated** at the client (DOMPurify SVG sanitization in the product-card / principles components), but item #1 is the root cause and should still be closed server-side (validate/sanitize on write + auth).

## This session's changes (must be committed & rebuilt to deploy)

Uncommitted at time of writing — the app **will not run without these**:

- `angular.json` — added `"polyfills": ["zone.js"]` (fixes blank-page **NG0908**).
- `package.json` / lockfile — added **`zone.js`** (required by `provideZoneChangeDetection`) and **`dompurify`** (SVG sanitization).
- `src/styles.css` — wrapped the global reset in `@layer base` so Tailwind spacing/centering utilities apply.
- `product-card` / `principles-section` — DOMPurify-based icon rendering; product card links use a real `href` (server-served extension pages) instead of `routerLink`.
- `src/app/core/services/svg-sanitizer.service.ts` — new shared sanitizer.
- `src/app/app.spec.ts` — added `detectChanges()`.

Run `npm ci && npm run build` on the deploy target after committing.

## Post-deploy smoke check

```bash
curl -fsS http://<host>:<port>/api/products | head -c 200          # API + DB OK (JSON, success:true)
curl -fsS -o /dev/null -w "%{http_code}\n" http://<host>:<port>/    # SPA index -> 200
curl -fsSL -o /dev/null -w "%{http_code}\n" \
  http://<host>:<port>/extensions/outsystems-devtool/               # static extension page -> 200
```

Then in a browser: home page renders product cards with icons, category filter + search work, and **Explore DevTools** loads `/extensions/outsystems-devtool/`.
