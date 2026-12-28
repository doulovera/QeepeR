# QeepeR

QR code keeper built with [TanStack Start](https://tanstack.com/start), React
and Firebase. UI components follow [Neobrutalism](https://www.neobrutalism.dev/).

[![QeepeR's home page, with the free QR code generator](https://res.cloudinary.com/dyonw3lkf/image/upload/f_auto,q_auto,w_1600/v1797902527/portfolio_images/83add076-887a-4462-92b0-aa95e150fdb0.png)](https://qr.doulo.dev/)

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

| Command          | What it does                          |
| ---------------- | ------------------------------------- |
| `pnpm dev`       | Dev server with SSR                   |
| `pnpm build`     | Production build into `.output/`      |
| `pnpm start`     | Serve the production build with Node  |
| `pnpm typecheck` | App and Worker TypeScript check       |
| `pnpm test`      | App, MCP and local Worker tests       |
| `pnpm lint`      | Biome lint                            |

## Environment variables

Server-only, read per request through `src/lib/env.ts`:

- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
- `WORKER_URL`, `WORKER_TOKEN` (the short-link Worker in `functions/`)

Public Firebase web config, inlined into the browser bundle at build time:

- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
  `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`,
  `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`

## Short-link views

In **My QR codes → Manage QR code**, turn on **Count views** for each link
you want to track. New links start with counting off. A view is an eligible
GET redirect, including repeat visits. HEAD, prefetch and known preview agents
are filtered on a best-effort basis. Scripts and clients without a user agent
can still count. Opening the dashboard preview is free of
side effects. Following its short link counts. Pausing a code or turning off
counting preserves its total. Refresh to see new visits. Both MCP and the
dashboard return `views: null` while counting is off.

### Deploying the short-link service

Use the same environment for the app, Worker, KV namespace and Firestore.
Give staging its own data and secrets. Keep `qrSync` and `qrs` server-only in
Firestore rules. The app uses the default single-field index on `qrSync.uid`.

The private Worker API changed. Coordinate both deployments in one release.
Pause administrative edits while switching versions. Set the Worker's
`VIEWS_URL` to the trusted HTTPS URL of the app's `/api/views` endpoint,
bind the existing `KV` namespace, and set the Worker secret `TOKEN_KEY` to
match the app's `WORKER_TOKEN`. Deploy the Worker, then the app. A Worker
with missing callback configuration rejects enabling tracking. Set
`WORKER_URL` to the short-link origin without a trailing slash.
If a rollback is necessary, keep edits paused and roll back both services
together. The previous Worker cannot reliably count migrated links. Check
redirects and totals on a migrated link before reopening edits.

The app reserves cryptographically random aliases and publishes the complete
destination and tracking configuration via authenticated `PUT /code/:key/config`.
This replaces the separate private create, URL and views writes. The Worker
also provides `DELETE /code/:key`, `GET /code/:key/info` and an internal legacy
counter lookup. Public URLs and existing printed codes stay the same.
Redirects retain the destination's own query string and ignore parameters
appended to the short URL. The dashboard and MCP reject new destinations
that point to another alias on the configured short-link hostname. Existing
chains and redirects through other hostnames can still loop.

The Worker reads the destination and metadata together in one KV lookup.
Existing plain URL entries still redirect. On the first owner list, detail read
or edit, the app upgrades legacy entries and imports numeric `views:<key>`
values if Firestore has no count or explicit setting. Firestore wins on
disagreement. Keep legacy keys during migration. Old destinations that are not
HTTP or HTTPS URLs stop redirecting, but owners can still edit, pause or delete
them.

Firestore holds the last committed state. A temporary `qrSync/<alias>`
reservation prevents overlapping edits. If publishing or committing fails,
the app tries to restore that state. After a crash or failed restore, the
next owner list request retries reservations older than one minute. Opening
or editing an existing link also retries recovery for that link.
KV can serve old redirects or cached misses during propagation. View updates
run in the background. A failed callback or a stale configuration version can
miss a visit. Redirects remain available during a counting outage.

Cloudflare Workers Builds deploys the Worker from `wrangler.toml` on pushes to
`main` that change it. Vercel deploys the app separately, so the two can be
briefly out of step. Keep `keep_vars = true`: variables and secrets are managed
in the Cloudflare dashboard, and never belong in this file.

### Testing redirects without production credentials

Run `pnpm check` for lint, type checks, tests and a production build.
`pnpm test:worker` runs the focused suite in Miniflare using the Worker
compatibility date, isolated KV, the app callback, and in-memory Firestore.
It intercepts outbound requests locally and decodes a generated PNG to verify
that one QR still works after editing the destination.

For the additional transaction test, use Java 25 and point
`FIRESTORE_EMULATOR_JAR` at the Google Firestore emulator JAR. Run
`pnpm test:firestore`. This starts a private emulator on loopback with a
demo project, then stops it. The pull request workflow contains the pinned
download URL and checksum and runs both suites.

On staging, scan a previously printed code with a phone and confirm the
intended destination. Check one new code with tracking off, enable counting,
scan twice and refresh the dashboard. Confirm the total survives a destination
change, pause and resume. Try Wi-Fi and cellular after KV has propagated.
Share the link in a messaging app and verify the automatic preview alone
doesn't add a view. Try two edits within one second and check the final
destination after propagation. Test the first dashboard load for an account
with many legacy links and rehearse the coordinated rollback.

## Project layout

- `src/routes`: pages and the `/api/mcp` server route
- `src/data/functions`: server functions the UI calls
- `src/data/actions`: session-aware server logic behind those functions
- `src/data/services`, `src/data/models`: Firestore, Worker and quota logic
- `src/data/mcp`: MCP server and its HTTP handler

## Deploy

Builds go through [Nitro](https://nitro.build), which detects Vercel on its
own. For a plain Node server set `NITRO_PRESET=node_server`. Cloudflare
Workers use `@cloudflare/vite-plugin` in place of Nitro; see the
[TanStack Start hosting guide](https://tanstack.com/start/latest/docs/framework/react/guide/hosting).

## App language

QeepeR defaults to English and automatically uses Spanish when the browser's
preferred language is Spanish, including all `es-*` dialects such as `es-PE`,
`es-MX`, and `es-ES`. The server uses `Accept-Language` for the initial render;
the browser then checks its preferred language. The document language and page
description follow the selected language too.

To force Spanish, paste this into the browser's developer console:

```js
document.cookie = 'qeeper-locale=es; path=/; max-age=31536000; SameSite=Lax';
location.reload();
```

Use `qeeper-locale=en` in the same command to force English. The override persists
for one year in that browser. To restore automatic detection:

```js
document.cookie = 'qeeper-locale=; path=/; max-age=0; SameSite=Lax';
location.reload();
```

## MCP access

Log in, open `/qr`, expand **API keys**, and create a named key. Copy the key
immediately: plaintext is shown only once. Each account can have ten active keys;
list or revoke them in the same panel. Keys grant access only to their owner's QRs.

The MCP endpoint is `https://<host>/api/mcp`, using stateless Streamable HTTP
(JSON responses). Every request requires `Authorization: Bearer qk_live_...`.
For example, connect Claude Code with:

```bash
claude mcp add --transport http qeeper https://<host>/api/mcp --header "Authorization: Bearer qk_live_..."
```

Tools generate static SVG/PNG images, create/list/read/update/enable/disable/delete
dynamic QRs, and report plan usage. Dynamic QR tools share the web UI's ownership,
quota, and Worker/Firestore rollback logic. Unlimited limits are returned as `null`.
Existing Firebase Admin and Worker environment variables are required.

Keys are stored in Firestore `apiKeys/{sha256}` with metadata only. No composite
Firestore index is needed: account listing and the transactional active-key cap
use the default single-field `apiKeys.uid` index, then filter/sort in memory.
Keep that single-field index enabled. API-key authentication uses a direct document
lookup. `lastUsedAt` writes are scheduled after the response and throttled to once
per minute per key. Keep `apiKeys` inaccessible to client SDKs via Firestore rules;
key management goes through authenticated server functions using Firebase Admin.

Run the isolated auth, rollback, and MCP protocol checks with `pnpm test`
(no service credentials required).
