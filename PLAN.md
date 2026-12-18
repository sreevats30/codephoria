# Codephoria — Architecture, Design System & Engineering Plan

> **Signature Direction:** *Obsidian-Editorial Cyber-HUD* — combining the spatial 3D precision of **Igloo Inc.**, custom GLSL responsiveness of **Lusion**, tactile micro-interactions of **Active Theory**, security telemetry of **ProjectDiscovery**, and industrial restraint of **Teenage Engineering / Nothing**, built natively for **Cloudflare's edge stack**.

---

## 1. Visual Language & Balanced Color Architecture

Rather than flooding the UI with harsh neon glows, Codephoria uses a **90 / 8 / 2 hierarchy** grounded in the brand's deep obsidian-violet & orchid-cyan spectrum:

- **90% Architectural Dark Canvas**
  - `--bg-void`: `#07050D` (primary canvas — calm, high-contrast nocturnal obsidian)
  - `--bg-elevated`: `#0D0A17` (matte surface panels and cards)
  - `--bg-glass`: `rgba(15, 11, 26, 0.74)` with `backdrop-filter: blur(18px)`
- **8% Structural Surfaces, Hairlines & Typographic Hierarchy**
  - `--border-subtle`: `rgba(167, 139, 250, 0.14)` (`1px` architectural grids & `┌ ┐ └ ┘` registration ticks)
  - `--border-active`: `rgba(192, 132, 252, 0.36)`
  - `--text-primary`: `#F4F2FA` (alabaster foreground)
  - `--text-secondary`: `#9E97B5` (calm lavender-slate)
  - `--text-muted`: `#635C7A` (coordinate labels & timestamps)
- **2% Precision Codephoria Gradient Accents**
  - `--accent-violet`: `#7C3AED` → `#A855F7` (primary focal edges & interactive state)
  - `--accent-orchid`: `#D946EF` (subtle edge sheen & active shader energy — used sparingly)
  - `--accent-cyan`: `#22D3EE` (telemetry dots, CLI prompts, active coordinates, circuit traces)
  - `--brand-gradient`: `linear-gradient(135deg, #22D3EE 0%, #8B5CF6 52%, #D946EF 100%)`

### Typography
- **Display:** `Space Grotesk` (tight `-0.03em` architectural tracking)
- **Body:** `Inter` (clean legibility across briefings & admin forms)
- **Telemetry / CLI / IDs:** `JetBrains Mono` (tabular numerals for millisecond countdowns, hex ciphers, coordinates, and serial passes)

---

## 2. Cloudflare-Native Full-Stack Architecture

Deployed as a **single unified Cloudflare Worker** with Static Assets, REST API, D1 SQLite Database, and WebSocket Durable Objects (`wrangler deploy`).

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Frontend UI** | React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7 | Multi-route SPA (`/` `/events` `/events/:slug` `/team` `/admin`) |
| **3D & Shaders** | Three.js, `@react-three/fiber`, `@react-three/drei`, Custom GLSL | 3D Isometric "Impossible C" monolith, per-event shader canvases |
| **Motion & Scroll** | `lenis` + `gsap` | Smooth weighted scrolling + scroll-driven 3D disassembly |
| **Graph & QR** | `d3-force` + `qrcode` | 60 FPS interactive Team Neural Network & scannable pass QRs |
| **Edge API** | Cloudflare Workers + `Hono` | REST API, HTTP challenge headers, RBAC auth, webhook triggers |
| **Database** | Cloudflare **D1** (SQLite) | Events, Registrations, Team, Broadcasts, Hall of Fame, Webhooks, Click Telemetry |
| **Real-Time** | Cloudflare **Durable Objects** (`CodephoriaPresenceDO`) | WebSocket Hibernation API for live visitor counts, multiplayer cursors, and instant DEFCON push alerts |
| **Security** | Web Crypto API (PBKDF2 + HMAC-SHA256) | Signed HttpOnly session cookies + role checks (`COMMANDER`, `OPERATOR`, `OBSERVER`) |

### Worker Request Flow
1. Browser requests `/` or `/events` → Cloudflare Worker intercepts HTML document responses to attach authentic CTF challenge headers (`X-Codephoria-Directive`, `X-Codephoria-Cipher-Part1`) and serves the Vite-built Static Assets.
2. `/api/*` routes directly to Hono handlers backed by `env.DB` (Cloudflare D1), auto-initializing schema & curated Codephoria seed data if empty.
3. `/ws/live` upgrades to `env.PRESENCE.get(id)` (Cloudflare Durable Object), maintaining low-overhead hibernated WebSockets for live node presence, multiplayer coordinates, and immediate Admin-to-Public broadcast pushes.

---

## 3. Route & Feature Specification

### Global Persistent Systems
- **Persistent Telemetry HUD Bar:** Minimalist top bar with Codephoria geometric mark, navigation links (`HOME`, `EVENTS`, `TEAM`, `ADMIN`), live node count (`NN NODES`), `[AUDIO: ON/OFF]`, `[NODES: ON/OFF]`, and `[>_ CLI]` button.
- **Procedural Web Audio Engine (`src/lib/audio.ts`):** Zero-asset Web Audio API synthesizer generating subtle 12ms hover ticks, mechanical switch clicks, harmonic cipher lock chimes, and resonant DEFCON sweeps.
- **Hex-Cipher Text Reveal (`src/components/ui/CipherText.tsx`):** Smoothly scrambles glyphs through restrained hex/ASCII states before locking cleanly on scroll or hover.
- **Quake-Style Drop-Down Terminal (`` ` `` / `~`):** Real client/server interactive shell (`help`, `whoami`, `ls events`, `cat team/core`, `open <route>`, `status`, `audio on|off`, `presence on|off`, `theme default|cryo|root`, `sudo unlock <flag>`, `cat /etc/hof`).
- **Authentic Multi-Layer CTF Easter Egg:**
  - Part 1 resides in the Cloudflare Worker's HTTP response header (`X-Codephoria-Cipher-Part1`).
  - Part 2 logs quietly in the browser DevTools `console.info` trace.
  - Part 3 lives in a hidden `<meta name="cph-key-fragment">` tag + `/api/challenge/hint` endpoint.
  - Assembling and verifying via `sudo unlock <flag>` hits `/api/challenge/verify`, unlocks the elevated **Root Access** architectural theme, and lets the user sign the persistent D1 **Hall of Fame**.

### 1. Home (`/`)
- **Interactive 3D Isometric "C" Monolith Hero:**
  - Inspired directly by Codephoria's isometric Escher-C logo geometry: built procedurally in Three.js from stepped architectural blocks, internal core crystals, wireframe edge traces, floating `>_` terminal satellite, and a custom GLSL circuit-pulse fragment shader.
  - Cursor velocity drives shader ripple energy and subtle damped tilt; scrolling smoothly **disassembles** the monolith's layers along isometric axes to reveal internal coordinates; interactive mode pills let visitors switch between **`CIRCUIT`**, **`CAD WIREFRAME`**, and **`HALFTONE`** render modes in real time.
- **4-Pillar Engineering Index:** Systems & Kernels, Offensive Security, Creative WebGL & Graphics, Edge & Applied AI — with crisp micro-schematics.
- **Featured Live Drops Strip:** Live-synced from D1 with millisecond `DD:HH:MM:SS:MS` countdowns.
- **Hall of Fame & Node Telemetry Strip:** Live Root solvers from D1 + keyboard navigation legend.

### 2. Events (`/events` and `/events/[slug]`)
- **View Mode Toggle (`[HUD_GRID]` ↔ `[CLI_LOG]`):**
  - `HUD_GRID`: Tiltable 3D holographic metallic event passes with pointer-tracked specular foil tint matched to each event's balanced accent color, serial ID (`CPH-001`), capacity meter, millisecond telemetry, and scannable SVG QR code.
  - `CLI_LOG`: Dense terminal-grade sortable table with keyboard navigation (`↑`/`↓` + `Enter`).
- **Mission Boot Page (`/events/[slug]`):**
  - Dedicated per-event WebGL GLSL shader canvas (`wireframe`, `crt`, `particle_grid`, or `fluid`), event telemetry, timeline, click-through beacon tracking, and live **D1 Registration Modal** generating an instant verified **Digital Pass** (`CPH-PASS-XXXX`) with unique QR code.

### 3. Team (`/team`)
- **View Mode Toggle (`[DOSSIER_GRID]` ↔ `[NODE_GRAPH]`):**
  - `DOSSIER_GRID`: Real-time **HTML5 Canvas Bayer-dither / ASCII monochrome procedural portraits** that sweep smoothly via a CRT scanline into full Codephoria color on hover while decrypting role, stack, and commit telemetry. Clicking opens an interactive dossier drawer.
  - `NODE_GRAPH`: 60 FPS **`d3-force` interactive neural network** linking team members across engineering domains (`SECURITY`, `SYSTEMS`, `WEBGL`, `AI/ML`, `INFRA`), supporting pointer drag, pan/zoom, domain filtering, and `"PULSE SIGNAL"` propagation.

### 4. Admin Portal (`/admin` — "Mission Control")
- **RBAC Login Gate:** Real server-verified credentials (`COMMANDER`, `OPERATOR`, `OBSERVER` roles) with signed HttpOnly cookies (plus a toggleable dev-friendly Demo Access helper).
- **Live DEFCON / Broadcast Switch:** Safety-guarded hardware switch that persists to D1 and broadcasts immediately over Cloudflare Durable Objects to every active public visitor without page refresh.
- **Event Forge + Side-by-Side Live Previewer:** Edit title, domain, status, capacity, accent hex, glitch intensity, and GLSL shader preset while previewing both the **3D Holographic Pass** and **live WebGL shader** in real time before publishing.
- **One-Click Webhook Dispatcher & Log:** Configure Discord/Slack/Custom webhooks, auto-dispatch on publish, test-fire payloads, and inspect delivery status logs in D1.
- **Telemetry & Roster Console:** Live connected node count, event click-through & conversion heat table, registrant table, and team roster controls.

---

## 4. Verification & Deployment Checklist
1. **D1 Database Setup:** Automatic schema bootstrap + local `wrangler d1` / production `wrangler d1 create codephoria-db`.
2. **Quality & Performance Guardrails:**
   - Automatic `prefers-reduced-motion` support + offscreen WebGL pausing + crisp non-WebGL fallback.
   - Zero uncaught runtime errors, responsive layout across mobile (`390px`) and desktop (`1440px`).
3. **End-to-End Verification:**
   - TypeScript typecheck + production Vite/Cloudflare Worker build (`npm run build`).
   - Live dev server smoke tests (`/` `/events` `/events/:slug` `/team` `/admin`), API CRUD & auth tests, CTF puzzle verification, WebSocket live broadcast + cursor sync verification across two live browser sessions.
