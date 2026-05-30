# Deploy Guide — N8N BrainMatic

## Requirements

- **Node.js 22+** (for bare-metal/VPS deploy)
- **Docker + Docker Compose** (for container deploy)
- **n8n Public API Key** — generate it in your n8n instance:
  `Settings → API → Create API Key`
- **n8n URL** — your n8n instance base URL (e.g. `https://n8n.example.com`)

---

## 1. Environment Variables

| Variable | Required | Description |
|---|---|---|
| `N8N_API_URL` | ✅ | n8n instance URL (e.g. `https://n8n.example.com`) |
| `N8N_API_KEY` | ✅ | n8n Public API Key |
| `NEXT_PUBLIC_N8N_URL` | ❌ | Public URL for n8n editor links. Defaults to `N8N_API_URL` |

Copy `.env.example` to `.env` and fill in:

```bash
cp .env.example .env
# Edit .env with your n8n URL and API key
```

### How to get an n8n API Key

1. Go to your n8n instance: `Settings → API`
2. Click **"Create API Key"**
3. Give it a name (e.g. "brainmatic-dashboard")
4. Copy the generated key
5. The key has access to: workflows, executions, credentials, tags

---

## 2. Deploy with Coolify

Coolify auto-detects Next.js projects. Two options:

### Option A: Docker Compose (recommended)

1. In Coolify dashboard, create a new **"Docker Compose"** resource
2. Point it to your git repo
3. Coolify will use the `docker-compose.yml`
4. Set the environment variables in Coolify's UI:
   - `N8N_API_URL`
   - `N8N_API_KEY`
5. Deploy

### Option B: Native Next.js

1. Create a new **"Next.js"** resource in Coolify
2. Set:
   - **Build Command**: `npm run build`
   - **Start Command**: `npm run start`
   - **Port**: `3000`
3. Add environment variables (`N8N_API_URL`, `N8N_API_KEY`)
4. Deploy

---

## 3. Deploy on a Clean VPS (Docker)

```bash
# Clone the repo
git clone <your-repo-url> n8n-brainmatic
cd n8n-brainmatic

# Create .env file
cp .env.example .env
nano .env   # Fill in N8N_API_URL and N8N_API_KEY

# Build and start
docker compose up -d --build

# Check logs
docker compose logs -f
```

The dashboard will be available at `http://your-vps-ip:3000`.

### With Traefik / reverse proxy

```yaml
# docker-compose.yml with Traefik labels
services:
  dashboard:
    build: .
    container_name: n8n-brainmatic
    restart: unless-stopped
    expose:
      - "3000"
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.brainmatic.rule=Host(`dashboard.yourdomain.com`)"
      - "traefik.http.services.brainmatic.loadbalancer.server.port=3000"
    environment:
      - N8N_API_URL=${N8N_API_URL}
      - N8N_API_KEY=${N8N_API_KEY}
      - NODE_ENV=production
```

---

## 4. Deploy on a Clean VPS (Bare Metal)

```bash
# Clone repo
git clone <your-repo-url> n8n-brainmatic
cd n8n-brainmatic

# Install Node.js 22+
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# Copy env and install
cp .env.example .env
nano .env   # Fill in your values
npm install

# Build
npm run build

# Start with PM2 (recommended for production)
npm install -g pm2
pm2 start npm --name "brainmatic" -- start
pm2 save
pm2 startup

# Or test directly
npm start
```

---

## 5. Using with a Different n8n Instance

The dashboard works with ANY n8n instance (self-hosted, n8n.cloud, etc.):

```env
N8N_API_URL=https://your-n8n-instance.com
N8N_API_KEY=your_api_key_here
```

Just generate a new API key in **that** instance's Settings → API, and update the `.env` file. The dashboard will automatically reflect:
- All workflows in that instance
- Execution history
- Credentials overview
- Health status

### n8n Version Compatibility

Tested with n8n 1.x (API v1). Requires:
- `GET /api/v1/workflows`
- `GET /api/v1/executions`
- `GET /api/v1/credentials`
- `GET /api/v1/tags`
- `GET /healthz` (root level, no auth needed)

---

## 6. Production Notes

- The dashboard has **no authentication** — it's designed to run as an internal tool behind a VPN or firewall
- For public access, add a reverse proxy with Basic Auth or OAuth (Traefik, Nginx, Caddy, Authelia)
- The Next.js standalone output is ~200MB (includes n8n API responses cached in memory)
- No database required — all data comes from the n8n REST API in real-time
