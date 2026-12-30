# Prompt para agente — ChispaHome + sistema de visualizadores modulares

Sos un agente de desarrollo trabajando dentro del repositorio `/home/chispa/Projects/dashn8n` (proyecto `n8n-dashpixel` / `dashn8n`).

## Contexto obligatorio (leer antes de tocar código)
Leé en este orden:
1. `AGENTS.md`
2. `docs/visual-modules.md`
3. `app/sidebar.tsx`, `lib/i18n.tsx`
4. `app/pixel-office/page.tsx` y `lib/pixel-office/*`
5. `lib/n8n-client.ts` y `app/api/*`

Estado actual:
- App Next.js 16.5 App Router, React 19, Tailwind 4, TypeScript 7, pnpm 12.31, Node 22.
- Deploy en Coolify Chispa con Railpack (`pnpm install --frozen-lockfile`, `pnpm build`, `pnpm start`).
- n8n real: `https://n8n.brainmatic.co` (variables `N8N_API_URL`, `NEXT_PUBLIC_N8N_URL`, `N8N_API_KEY`).
- `app/pixel-office/page.tsx` es un visualizador pixel-art funcional con motor canvas propio (`lib/pixel-office/engine`, `editor`, `layout`, `sprites`), editor de oficina, sonido y datos reales de n8n.
- Los labels sobre cada agente ya muestran **solo el nombre del flujo, sin el ID**. Mantené esa convención en todos los visualizadores.
- Existe un experimento aislado `/lab/blood` (Blood 0.0.26 -> WASM). No lo toques ni lo acoples a datos de producción; es solo un lab.

## Objetivo
Implementar un **sistema de visualizadores modulares** y el primer módulo nuevo: **ChispaHome**, manteniendo `/pixel-office` funcionando sin regresiones. La arquitectura debe quedar preparada para:
1. agregar después otros visualizadores (CyberSOC/Hacker, Jungle, Mission Control espacial);
2. **reutilizar/clonar la oficina y los estilos** en un futuro CRM que usa agentes de **Mastra** para responder chats, sin copiar ni acoplar el dashboard de n8n.

## Requisitos funcionales

### 1. Modelo y adaptadores de datos (independiente de n8n)
Creá una capa de datos normalizada, por ejemplo `lib/visualizers/types.ts` y `lib/visualizers/adapters/`:
- Modelo normalizado de agente/entidad visual: `id` externo opcional (solo para links/debug), `name`, `status` (`working | idle | waiting | error | offline`), `role`, `emoji`, `currentTool`, `message`, `executionCount`, `errorCount`, `lastActive`, `metadata`.
- Un `VisualizerDataSource` / adapter que transforme los datos reales disponibles (`/api/config`, `/api/alerts`, `/api/agent-activity`, `/api/stats-all`, `/api/gateway-health`) a ese modelo.
- Crear el adapter de n8n (`n8n` adapter) usando los endpoints existentes. **No hagas fetch directo dentro de los componentes visuales**: los visualizadores reciben datos normalizados por props/context/hook común.
- Dejar documentado el contrato para un futuro adapter `mastra` (CRM): explicar en `docs/` o en un README del módulo cómo se mapearía un agente/sesión de Mastra al mismo modelo. No implementar backend Mastra ahora.

### 2. Registro de visualizadores y switcher
- Crear un registro de visualizadores (`lib/visualizers/registry.ts` o similar) con metadata: `slug`, `name`, `description`, `icon`, componente lazy.
- Agregar un **switcher de modo** visible y usable en desktop y mobile (barra superior o sidebar) para alternar entre:
  - `Pixel Office` (`/pixel-office`, actual)
  - `ChispaHome` (nuevo, ruta `/chispa-home`)
- Persistir la preferencia en `localStorage`.
- Cargar el visualizador nuevo con `next/dynamic`/lazy para no engordar el bundle inicial del resto del dashboard.
- Mantener navegación, estilos y comportamiento del sidebar existente; respetar i18n si agregás textos visibles (es/en/otros locales existentes).

### 3. Módulo ChispaHome (visualizador nuevo)
Crear `ChispaHome` como módulo autocontenido y portable (por ejemplo `components/visualizers/chispahome/`):
- Inspiración visual: la calidez y el detalle de **Star-Office-UI** (oficina pixel-art cozy, personajes con estados y burbujas, zonas temáticas, día/noche) y la claridad de layout de **Agent Office** (stage visual + roster/panel lateral), pero con **identidad Chispa/BrainMatic propia**.
- **Importante licencias**: NO copies ni uses los assets gráficos de Star-Office-UI (su código es MIT pero sus assets son no comerciales). Generá arte original con canvas/SVG/CSS/procedural o assets propios creados por vos. Si agregás assets binarios, deben ser originales o de licencia compatible y quedar documentados.
- Escena: una casa/refugio Chispa con zonas diferenciadas, por ejemplo: escritorio de trabajo, cafetera/cocina, rincón de servidores, jardín/patio y rincón de errores. Los agentes (workflows reales de n8n) se mueven entre zonas según su estado normalizado.
- Cada agente:
  - muestra **solo el nombre del flujo** encima (sin ID);
  - tiene burbuja/indicador de estado y tool actual cuando aplique;
  - al hacer clic muestra un panel/detalle con estado, últimas ejecuciones, errores, link al workflow si existe y métricas disponibles.
- Mostrar datos reales y útiles: contador de workflows activos, ejecuciones recientes/errores, estado de n8n/Coolify si ya está disponible en los endpoints existentes.
- Responsive (desktop y mobile), accesible por teclado en controles básicos, 60fps razonables con decenas/cientos de agentes simulados; evitar dependencias pesadas nuevas salvo justificación clara.
- Mantener el look & feel del dashboard (temas/dark/light vía variables CSS existentes o un theming limpio propio) y permitir que el módulo se pueda reutilizar fuera de dashn8n pasando datos normalizados, sin importar `lib/n8n-client.ts` ni APIs de n8n.

### 4. Preparación para clonar en CRM con Mastra
- El módulo `chispahome` debe ser **data-driven y desacoplado**: props `agents`, `metrics`, callbacks opcionales (`onSelectAgent`), tokens de tema configurables; nada de URLs ni lógica de n8n dentro.
- Crear un README corto en el módulo explicando: contrato de datos, cómo montarlo en otro proyecto React/Next, y ejemplo conceptual de adapter `mastra` (agentes/sesiones de chat -> `VisualizerAgent`).
- No romper Pixel Office; si compartís utilidades, hacelo sin cambiar su comportamiento visible. Los labels ya corregidos (solo nombre de flujo, sin ID) deben quedar iguales.

### 5. Calidad y verificación
- Correr `pnpm install --frozen-lockfile` solo si hace falta y **`pnpm build`** al final; el build debe pasar sin errores de TypeScript/Next.
- Verificar que `/pixel-office` y `/chispa-home` carguen (idealmente con smoke test local con `pnpm start` + curl o Playwright si está disponible; si no, dejar evidencia del build y de las rutas compiladas).
- Si agregás assets o dependencias, documentar por qué y su licencia.
- No hardcodear credenciales, URLs de producción de n8n ni tokens en componentes; usar la capa de datos existente.
- Actualizar `AGENTS.md` y `docs/visual-modules.md` si cambia la arquitectura o se agrega un visualizador.
- Hacer commits claros en el repo (por ejemplo `feat: add modular visualizer registry`, `feat: add ChispaHome visualizer`) sin hacer push ni deploy a producción salvo que el usuario lo pida explícitamente. Dejar resumen final con archivos tocados, decisiones, checks ejecutados y próximos pasos.

## Criterios de aceptación
- Existe un registro/seleccionador de visualizadores y se puede alternar `Pixel Office` ↔ `ChispaHome` con persistencia.
- `/chispa-home` muestra datos reales normalizados, agentes con solo nombre de flujo encima, burbujas/estados, zonas temáticas, detalle al click y buen rendimiento.
- El adapter n8n y el contrato para Mastra quedan documentados y desacoplados del visualizador.
- `/pixel-office` sigue funcionando y sin mostrar IDs sobre los agentes.
- `pnpm build` pasa limpio y no se agregaron secretos ni assets con licencia incompatible.
