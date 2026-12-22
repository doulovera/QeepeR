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
| `pnpm typecheck` | TypeScript check                      |
| `pnpm test`      | Auth, rollback and MCP protocol tests |
| `pnpm lint`      | Biome lint                            |

## Environment variables

Server-only, read per request through `src/lib/env.ts`:

- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
- `WORKER_URL`, `WORKER_TOKEN` (the short-link Worker in `functions/`)

Public Firebase web config, inlined into the browser bundle at build time:

- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
  `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`,
  `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`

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
