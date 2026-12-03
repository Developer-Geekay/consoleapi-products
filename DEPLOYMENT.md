# Deployment Notes — ConsoleAPI Products

## Architecture

In **production this is a single Node/Express process** (`server/index.js`) that does three jobs:

1. **REST API** under `/api/*` (products CRUD, admin auth) backed by MongoDB (Mongoose).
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
| `MONGODB_URI` | `mongodb://localhost:27017/consoleapi_products` | Set this in production. Credentials belong in the environment only, never in the source. |
| `ADMIN_USERNAME` | `admin` | Backoffice login name. |
| `ADMIN_PASSWORD` | _none_ | **Required.** There is no default: without it the backoffice login is disabled (the public site still runs). |
| `SESSION_SECRET` | random per start | Signs the admin session cookie. Set a long random value so sessions survive restarts; without it admins log in again after each restart. |
| `TRUST_PROXY` | _unset_ | Set to `1` behind Nginx/Caddy so the real client address and HTTPS are detected (used for the login throttle, the secure cookie flag and visitor counting). |

The admin session is a signed, expiring token (7 days) in the `consoleapi_admin_session` cookie. Product writes (`POST`/`PUT`/`DELETE /api/products`) and the analytics endpoints require it.

## Site analytics

Analytics are first-party and live in the backoffice (Analytics view). The browser posts the page path to `POST /api/analytics/visit`; nothing is sent to a third party. No cookies are set and no IP address or full user agent is stored. Unique visitors are counted with a salted hash that changes every day. Browsers that send Do Not Track are not counted, bots are ignored, and raw page views expire after about 13 months.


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

1. **Open CORS.** `app.use(cors())` allows all origins. Restrict to your domain(s) in prod.
2. **Rotate anything that was ever committed.** Earlier commits contained a MongoDB connection string with credentials and a default admin password. Removing them from the current code does not remove them from git history: change those passwords, and rewrite history if the repository is or was public.
3. **Close the database port.** MongoDB should not be reachable from the internet; bind it to localhost or a private network.

Already handled: the write API requires the admin session, there are no default credentials, the session is signed and expiring, the cookie is `secure` behind HTTPS (with `TRUST_PROXY`), and login attempts are throttled.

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
