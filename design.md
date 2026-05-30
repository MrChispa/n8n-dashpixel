# N8N DashPixel - Architecture Design

## Overview
Fork of [OpenClaw Bot Review](https://github.com/xmanrui/OpenClaw-bot-review.git) adapted as a full-featured monitoring dashboard for an n8n automation instance. Keeps the original visual DNA (pixel-art sidebar, dark/light theme, SVG charts) while replacing all data sources from OpenClaw filesystem to n8n REST API.

## Tech Stack
- **Framework**: Next.js 16 + React 19 (App Router)
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS v4 + CSS custom properties (dark/light)
- **State**: React useState/useEffect, module-level caching, localStorage

## Data Flow
```
Browser ←→ Next.js API Routes (BFF layer) ←→ n8n REST API (https://n8n-brainiac-n8n.cglfwq.easypanel.host/api/v1)
```

All n8n API calls go through a shared `lib/n8n-client.ts` that handles:
- Bearer token auth (from opencode.jsonc)
- Response parsing and error normalization
- Server-side caching (5-min TTL for expensive endpoints)

## Concept Mapping

| OpenClaw | n8n DashPixel |
|---|---|
| Agent (bot) | Workflow |
| Session (chat) | Execution |
| Model/provider | Credential type (AI providers) |
| Platform (Feishu/Discord) | Trigger type (Webhook/Schedule/Form) |
| Gateway health | n8n instance health |
| Skill | Node type / integration |
| Agent status (working/idle/offline) | Workflow state (running/active/inactive) |
| Session transcript | Execution data |
| Gateway | n8n instance itself |

## Pages

| Route | OpenClaw Original | n8n DashPixel |
|---|---|---|
| `/` | Bot dashboard (agent cards) | Workflow dashboard (workflow cards) |
| `/models` | LLM model list | **Credentials browser** (AI providers) |
| `/sessions?workflow=X` | Agent sessions | **Executions list** per workflow |
| `/stats?workflow=X` | Token statistics | **Execution statistics** (success/fail/duration) |
| `/alerts` | Alert rules | **Error monitoring** (failed executions) |
| `/skills` | OpenClaw skills | Removed (no n8n equivalent) |
| `/pixel-office` | Pixel art office + agents | **Same engine**, workflows as characters, executions drive states |
| `/health` | (gateway-status component) | **Full health page** (version, uptime, queue) |

## Key Libraries

### `lib/n8n-client.ts`
Central API client. Exports typed functions:
- `fetchWorkflows()` → `Workflow[]`
- `fetchExecutions(workflowId?, limit?)` → `Execution[]`
- `fetchExecutionStats(workflowId, period)` → `ExecutionStats`
- `fetchCredentials()` → `Credential[]`
- `fetchCredentialTypes()` → `CredentialType[]`
- `fetchHealth()` → `HealthStatus`
- `fetchMe()` → `UserInfo`
- `fetchNodeTypes()` → `NodeType[]`

### Pixel Office Adaptation
- Character spawn/poll cycle reads from `fetchWorkflows()` + `fetchExecutions()`
- Active workflow → character appears in office (emoji from name)
- Running execution → character state = "working" (walks/animates)
- Recent execution (last 5min) → character state = "idle" (sits at desk)
- No recent execution → character is "offline" (hidden/transparent)
- PC furniture click → open n8n editor for that workflow
- Server rack furniture → n8n health data
- Clock furniture → execution heatmap (24h x 7d)

## Authentication
API key from `opencode.jsonc` MCP env `N8N_API_KEY`. Set as `Bearer` token on all requests via the BFF layer. The dashboard itself has no auth (runs on localhost).

## State Management
- Module-level caching for workflow/execution data (instant nav)
- localStorage for test results and preferences
- HTTP polling (30s for activity, 10s for health, configurable for stats)
