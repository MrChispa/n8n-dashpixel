# N8N DashPixel

Un dashboard de monitoreo completo para tu instancia de n8n, con una oficina pixel-art animada donde los workflows cobran vida como personajes.

> **Creador:** [MrChispa](https://github.com/xmanrui)

![Dashboard Preview](docs/bot_dashboard.png)
![Pixel Office](docs/pixel-office.png)

## Descripción

N8N DashPixel es un fork de [OpenClaw Bot Review](https://github.com/xmanrui/OpenClaw-bot-review.git) adaptado como un dashboard de monitoreo con todas las funciones para una instancia de automatización n8n. Mantiene el ADN visual original (barra lateral pixel-art, tema oscuro/claro, gráficos SVG) mientras reemplaza todas las fuentes de datos del sistema de archivos de OpenClaw a la API REST de n8n.

## Arquitectura de Datos

```
Navegador ←→ Rutas API de Next.js (capa BFF) ←→ API REST de n8n
```

Todas las llamadas a la API de n8n pasan por un `lib/n8n-client.ts` compartido que maneja:
- Autenticación Bearer token
- Análisis de respuestas y normalización de errores
- Caché del lado del servidor (TTL de 5 min para endpoints costosos)

## Características

- **Dashboard de Workflows** — Tarjetas con nombre, estado (activo/inactivo/ejecutando), triggers, estadísticas de ejecución y salud de la instancia n8n
- **Navegador de Credenciales** — Explora todos los proveedores y credenciales configuradas (AI providers, APIs, etc.)
- **Lista de Ejecuciones** — Historial de ejecuciones por workflow con datos detallados
- **Estadísticas de Ejecución** — Tasa de éxito/fallo, duración promedio, vistas por período con gráficos SVG
- **Monitor de Errores** — Seguimiento de ejecuciones fallidas con detalles de error
- **Oficina Pixel** — Los workflows aparecen como personajes pixel-art animados que caminan, se sientan e interactúan con muebles en tiempo real
  - Workflow activo → personaje aparece en la oficina
  - Ejecución en curso → personaje "trabajando" (camina/anima)
  - Ejecución reciente (últimos 5 min) → personaje "inactivo" (sentado en el escritorio)
  - Sin ejecución reciente → personaje "offline" (oculto)
  - Click en PC → abre el editor de n8n para ese workflow
  - Rack de servidores → datos de salud de n8n
  - Reloj → mapa de calor de ejecuciones (24h x 7d)
- **Página de Salud** — Versión, uptime, cola y estado completo de la instancia n8n
- **Tema Oscuro/Claro** — Selector de tema en la barra lateral
- **Auto Refresh** — Intervalo de actualización configurable (10s para salud, 30s para actividad, configurable para estadísticas)
- **Sin Base de Datos** — Todos los datos provienen de la API REST de n8n en tiempo real

## Páginas

| Ruta | Descripción |
|---|---|
| `/` | Dashboard de workflows (tarjetas de workflows) |
| `/models` | Navegador de credenciales (proveedores AI) |
| `/sessions?workflow=X` | Lista de ejecuciones por workflow |
| `/stats?workflow=X` | Estadísticas de ejecución (éxito/fallo/duración) |
| `/alerts` | Monitor de errores (ejecuciones fallidas) |
| `/pixel-office` | Oficina pixel-art con workflows como personajes |
| `/health` | Página completa de salud (versión, uptime, cola) |

## Mapeo de Conceptos

| OpenClaw Original | N8N DashPixel |
|---|---|
| Agent (bot) | Workflow |
| Session (chat) | Ejecución |
| Model/provider | Tipo de credencial (proveedores AI) |
| Platform (Feishu/Discord) | Tipo de trigger (Webhook/Schedule/Form) |
| Gateway health | Salud de la instancia n8n |
| Skill | Tipo de nodo / integración |
| Agent status | Estado del workflow |
| Session transcript | Datos de ejecución |

## Tech Stack

- **Framework**: Next.js 16 + React 19 (App Router)
- **Lenguaje**: TypeScript (strict)
- **Estilos**: Tailwind CSS v4 + CSS custom properties (dark/light)
- **Estado**: React useState/useEffect, caché a nivel de módulo, localStorage

## Requisitos

- **Node.js 22+**
- **n8n API Key** — Generarla en tu instancia n8n: `Settings → API → Create API Key`
- **n8n URL** — La URL base de tu instancia n8n (ej. `https://n8n.example.com`)

## Variables de Entorno

| Variable | Requerida | Descripción |
|---|---|---|
| `N8N_API_URL` | ✅ | URL de la instancia n8n |
| `N8N_API_KEY` | ✅ | API Key pública de n8n |
| `NEXT_PUBLIC_N8N_URL` | ❌ | URL pública para links al editor n8n. Por defecto usa `N8N_API_URL` |

### Cómo obtener una API Key de n8n

1. Ve a tu instancia n8n: `Settings → API`
2. Click en **"Create API Key"**
3. Dale un nombre (ej. "dashpixel-dashboard")
4. Copia la key generada
5. La key debe tener los scopes de solo lectura: `workflow:list`, `workflow:read`, `execution:list`, `credential:list`, `tag:list`

## Inicio Rápido

```bash
# Clonar el repo
git clone <tu-repo-url> n8n-dashpixel
cd n8n-dashpixel

# Copiar y configurar variables de entorno
cp .env.example .env
nano .env   # Completar N8N_API_URL y N8N_API_KEY

# Instalar dependencias
pnpm install

# Iniciar servidor de desarrollo
ppnpm start
```

Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

## Despliegue

### Deploy con Coolify

Coolify detecta automáticamente proyectos Next.js. Dos opciones:

**Opción A: Docker Compose (recomendado)**

1. En el dashboard de Coolify, crear un recurso **"Docker Compose"**
2. Apuntar al repo git
3. Coolify usará el `docker-compose.yml`
4. Configurar variables de entorno en la UI de Coolify:
   - `N8N_API_URL`
   - `N8N_API_KEY`
5. Deploy

**Opción B: Next.js Nativo**

1. Crear un recurso **"Next.js"** en Coolify
2. Configurar:
   - **Build Command**: `pnpm build`
   - **Start Command**: `ppnpm start`
   - **Port**: `3000`
3. Agregar variables de entorno (`N8N_API_URL`, `N8N_API_KEY`)
4. Deploy

### Deploy en VPS (Docker)

```bash
# Clonar el repo
git clone <tu-repo-url> n8n-dashpixel
cd n8n-dashpixel

# Crear archivo .env
cp .env.example .env
nano .env   # Completar N8N_API_URL y N8N_API_KEY

# Build y start
docker compose up -d --build

# Ver logs
docker compose logs -f
```

El dashboard estará disponible en `http://tu-vps-ip:3000`.

**Con Traefik / reverse proxy:**

```yaml
services:
  dashboard:
    build: .
    container_name: n8n-dashpixel
    restart: unless-stopped
    expose:
      - "3000"
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.dashpixel.rule=Host(`dashboard.tudominio.com`)"
      - "traefik.http.services.dashpixel.loadbalancer.server.port=3000"
    environment:
      - N8N_API_URL=${N8N_API_URL}
      - N8N_API_KEY=${N8N_API_KEY}
      - NODE_ENV=production
```

### Deploy en VPS (Bare Metal)

```bash
# Clonar repo
git clone <tu-repo-url> n8n-dashpixel
cd n8n-dashpixel

# Instalar Node.js 22+
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# Copiar env e instalar
cp .env.example .env
nano .env   # Completar valores
pnpm install

# Build
pnpm build

# Iniciar con PM2 (recomendado para producción)
pnpm add -g pm2
pm2 start pnpm --name "dashpixel" -- start
pm2 save
pm2 startup

# O probar directamente
pnpm start
```

### Usar con otra instancia de n8n

El dashboard funciona con CUALQUIER instancia de n8n (self-hosted, n8n.cloud, etc.):

```env
N8N_API_URL=https://tu-instancia-n8n.com
N8N_API_KEY=tu_api_key_aqui
```

Solo genera una nueva API key en **esa** instancia (Settings → API) y actualiza el `.env`. El dashboard reflejará automáticamente:
- Todos los workflows de esa instancia
- Historial de ejecuciones
- Resumen de credenciales
- Estado de salud

### Compatibilidad con versiones de n8n

Probado con n8n 1.x (API v1). Requiere:
- `GET /api/v1/workflows`
- `GET /api/v1/executions`
- `GET /api/v1/credentials`
- `GET /api/v1/tags`
- `GET /healthz` (nivel root, sin auth)

## Notas de Producción

- El dashboard **no tiene autenticación** — está diseñado para ejecutarse como herramienta interna detrás de una VPN o firewall
- Para acceso público, agregar un reverse proxy con Basic Auth o OAuth (Traefik, Nginx, Caddy, Authelia)
- El output standalone de Next.js es ~200MB (incluye respuestas de la API n8n cacheadas en memoria)
- No se requiere base de datos — todos los datos provienen de la API REST de n8n en tiempo real

## Autenticación

API key desde `opencode.jsonc` MCP env `N8N_API_KEY`. Se configura como token `Bearer` en todas las requests a través de la capa BFF. El dashboard en sí no tiene auth (corre en localhost).

## Gestión de Estado

- Caché a nivel de módulo para datos de workflow/ejecución (navegación instantánea)
- localStorage para resultados de tests y preferencias
- HTTP polling (30s para actividad, 10s para salud, configurable para estadísticas)

---

**Creado con ❤️ por MrChispa**
