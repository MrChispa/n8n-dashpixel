# N8N BrainMatic — Agent Summary

## State: COMPLETED ✅

### What is it

Fork of [OpenClaw Bot Review](https://github.com/xmanrui/OpenClaw-bot-review.git) adapted as a full-featured monitoring dashboard for any n8n instance. Connects via the n8n Public REST API (`/api/v1`).

### Architecture

```
Browser ←→ Next.js BFF (API Routes) ←→ n8n REST API (/api/v1)
```

Dashboard has no database — all data comes from the n8n API in real-time. Module-level caching (30s) for performance.

### Concept Mapping

| OpenClaw | N8N BrainMatic |
|---|---|
| Agent | Workflow |
| Session | Execution |
| LLM Model | Credential type (AI providers) |
| Platform (Feishu/Discord) | Trigger type (Webhook/Schedule) |
| Gateway health | n8n instance health (`/healthz`) |
| Skill | Removed (no n8n equivalent) |
| Pixel Office Agents | Workflows as pixel characters |
| Pixel Office Executions | Execution states drive animations |

### Pages

| Route | Description |
|---|---|
| `/` | Workflow cards with filter (Active/Inactive/All), status, triggers, sparklines, execution trends |
| `/credentials` | AI providers detection + all credentials grouped by type |
| `/executions?workflow=X` | Execution history (status, duration, mode) |
| `/stats?workflow=X` | SVG bar/line charts (success vs error over 30 days, duration trends) |
| `/alerts` | Failed execution monitor + top failures by workflow |
| `/health` | Instance health (status, workflow count, uptime, CPU, RAM, DB) |
| `/pixel-office` | Pixel art office with workflow characters, editor, interactive furniture |

### Design

- **Theme**: Glassmorphism + soft skeuomorphism
- **Palette**: Dark navy (`#080c18`) background, burnt orange (`#d9741e`) accent, bone-white text
- **Light mode**: Beige background, warm orange accent, adapted glass/skeuo for light

### API Routes (17 total, all functional)

| Route | Data Source | Caching |
|---|---|---|
| `/api/config` | 31 workflows, execution count per workflow | 30s |
| `/api/gateway-health` | `/healthz` root endpoint | 10s |
| `/api/credentials` | `/api/v1/credentials` | 30s |
| `/api/stats-all` | Last 250 executions, 30-day rolling window | 60s |
| `/api/stats/[workflowId]` | Per-workflow 30-day stats | 60s |
| `/api/sessions/[workflowId]` | Execution history per workflow | 30s |
| `/api/agent-activity` | Live workflow states (for Pixel Office) | 30s |
| `/api/agent-status` | Online/idle/offline per workflow | 30s |
| `/api/activity-heatmap` | 7x24 execution heatmap | 5min |
| `/api/alerts` | Failure monitoring + top failures | 30s |
| `/api/pixel-office/*` | Stubs (layout, idle-rank, version, contributions, tracks) | varies |

### Key Features

- **Workflow card click** → opens n8n editor in new tab
- **Filter tabs** on home, executions, and stats pages (Active / Inactive / All)
- **Recent Workflow Activity** panel — last 10 workflows with executions
- **Language**: English only ("Espanglish" label)
- **Theme toggle**: Dark/Light with full glassmorphism adaptation
- **Pixel Office**: Workflows as characters, execution states as animations, interactive furniture

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `N8N_API_URL` | ✅ | n8n instance URL |
| `N8N_API_KEY` | ✅ | n8n Public API Key |
| `NEXT_PUBLIC_N8N_URL` | ❌ | Public URL for editor links (defaults to N8N_API_URL) |

### Deploy

See `DEPLOY.md` for:
- Docker Compose
- Coolify (Docker Compose or Native Next.js)
- Clean VPS (Docker or Bare Metal)
- Traefik reverse proxy configuration
- Switching to a different n8n instance

### Run Locally

```bash
cd ~/Projects/N8N\ DashPixel
cp .env.example .env   # Fill in N8N_API_URL + N8N_API_KEY
npm install
npm run dev
# Open http://localhost:3000
```
