# Codephoria

A student engineering, systems, and security collective platform featuring real-time interactive visuals, event registration & digital passes, a team topology explorer, and an interactive command shell.

## Local Development

Run the entire frontend, REST API, and local SQLite persistence completely locally with a single command:

```bash
npm install
npm run dev
```

### Typecheck & Build

```bash
npm run typecheck
npm run build
```

## Deployment

Connect this repository directly from the Cloudflare dashboard (`npm run build` with `wrangler.jsonc`). No local Cloudflare CLI setup is required to run or develop locally.
