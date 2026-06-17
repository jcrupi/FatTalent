# FatTalent

AI-native talent platform built on the BREEZ architecture.

**Products:**
- Talent Listing (hosted + embedded job sites)
- Talent Assessment (Geni-powered fit scoring, evidence, gaps, interview questions)
- Talent Management (lightweight built-in SoR — the "mini Bullhorn")

**Key architectural rule:** Listing and Assessment talk only to `TalentManagementPort`. FatTalent Management, Bullhorn, and Workday are interchangeable implementations.

## Quick Start (Bun only)

```bash
bun install
bun dev
```

- **UI** (three giant cards + full demo flows): http://localhost:5173
- **API / FatApp** (Listing + Management, Swagger): http://localhost:3000 / http://localhost:3000/docs

### Running FatApp + GeniAI Assessment as two separate services (widget handoff)

This is the intended architecture (matches the AgentX playbooks):

- **FatApp** = Listing (+ Management) — the "FatTalent" side that owns jobs, applications, and the system of record (via `TalentManagementPort`).
- **Geni** = Separate assessment service (pure GeniAI evaluation).

```bash
# Terminal 1 — FatApp (Listing + attach endpoint)
bun run dev:fatapp

# Terminal 2 — Geni Assessment service (the thing the widget talks to)
bun run dev:geni
```

Set the Geni URL for the UI widget in `apps/ui/.env` (see `.env.example`):

```
VITE_GENI_BASE_URL=http://localhost:4100
```

Then in the browser:

1. Go to http://localhost:5173 → Talent Listing
2. Pick a job and submit an application (this happens in FatApp).
3. Click **"Launch Geni Assessment Widget"**.
4. This opens an embedded iframe to the Geni service (`http://localhost:4100/widget`).
5. Inside the widget: paste resume → "Run Geni Assessment" (executes in Geni).
6. When done, click **"Save result back to FatApp listing"** inside the widget.
7. The result is attached to the application record in FatApp (through the port).
8. Close the widget modal — you'll see confirmation, and you can view the attached result in the Management view.

This matches the playbook widget contract:
- The widget lives in the FatApp listing.
- It hands off the actual assessment execution to the independent GeniAI service.
- The result comes back and is persisted in FatApp's system of record.

The old "quick local stub" button is still available under the widget launcher for when you only want to run one service.

---

The demo home has three giant cards. Click through **Talent Listing** for the complete vertical slice (including the real widget handoff to the separate Geni service).

---

## Fly.io Deployment (the official BREEZ / Fly.io UX)

FatTalent follows the same Fly.io patterns as the original geni-v2 / BREEZ apps:

- Each logical service is its own Fly app.
- Production uses a single Docker image per Fly app (API + static UI served together for the FatApp side).
- `fly deploy` from the relevant directory (or with `--config` / `--dockerfile`).

### 1. FatApp (the main platform with Listing + widget host + Management)

This is the customer-facing experience.

```bash
cd apps/api

# First time
fly apps create fattalent --org your-org
fly secrets set ...   # any secrets you need

# Deploy (uses the multi-stage Dockerfile that builds the UI and serves it from Elysia)
fly deploy
```

The `fly.toml` in `apps/api/fly.toml` is already set up for this.

After deploy your FatApp will be at `https://fattalent.fly.dev` (or your custom domain). The UI and API are on the same origin.

### 2. Geni Assessment (separate service)

```bash
cd apps/geni-assessment

fly apps create geni-assessment --org your-org
fly secrets set ...   # e.g. any LLM keys if you wire real models here

fly deploy
```

Geni will be at something like `https://geni-assessment.fly.dev`.

### 3. Wire the widget in production

In the FatApp UI (after building for Fly), set:

```
VITE_GENI_BASE_URL=https://geni-assessment.fly.dev
```

Re-deploy FatApp. Now when users click "Launch Geni Assessment Widget" inside the FatApp listing, it will iframe the real Geni Fly app, run the assessment there, and save the result back into the FatApp's system of record (via the attach endpoint on the FatApp Fly app).

This is exactly the "widget in the listing hands off to Geni, result comes back" model described in the playbooks.

### Local vs Fly parity

- Local: separate processes (`dev:fatapp` + `dev:geni`) for fast iteration (Vite HMR + fast restarts).
- Fly: each service is its own Fly app with its own single Docker image (the classic BREEZ/Fly "one deploy" experience).

All data access in FatApp still goes exclusively through `TalentManagementPort`. Swapping the backing store (or moving Geni) does not require changes in the Listing or widget code.

1. View the seeded "Healthcare Cloud Architect" job
2. Submit an application (creates Candidate + Application via the port)
3. Run Geni Assessment (returns the canonical 86% strong_match result with evidence & gaps)
4. Attach the result to the application record

Everything goes through `TalentManagementPort`. The default FatTalent Management implementation is used today.

## Architecture Fidelity

This implementation strictly follows the AgentX playbooks in `agentx/`.

The master rule is enforced in code:
- `packages/core-ports` defines the only interface higher layers may use
- `packages/management` is the reference SoR implementation
- `packages/assessment-engine` produces the exact output shape required by the domain
- Listing and Assessment code never import concrete management or adapter classes

Future adapters (Bullhorn, Workday) will be drop-in replacements at the port boundary.

See `agentx/` for the full set of binding playbooks.

## Tech (BREEZ)

- Runtime: Bun
- Frontend: React + Vite + TypeScript + Tailwind
- API: Elysia + Eden Treaty
- Domain: Zod-first (@fattalent/domain)
- Ports: Hexagonal (`@fattalent/core-ports`)
- Default SoR: packages/management (in-memory for speed; Drizzle + Postgres ready)
- AI: packages/assessment-engine (Geni contract; stub returns the canonical 86% result today)

## Seeding the Demo

The "Healthcare Cloud Architect" job for tenant `demo` is seeded automatically on startup.

## Next

- Swap in real LLM calls in assessment-engine (prompt contract lives in agentx/geni.assessment.service.agentx.md)
- Add Bullhorn / Workday adapters that implement the same port
- Production persistence (Drizzle + Postgres)
- BetterAuth + AuthZen governance
