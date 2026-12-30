# ChispaHome + modular visualizer system

Feature branch work for `dashn8n`. Specs are verbatim quotes from `docs/agent-prompt-chispahome.md`
(the user prompt file, removed after delivery). Large task: tracked with `todo` + work-unit commits.

## Specs

- **S1 — normalized data model**
  > Modelo normalizado de agente/entidad visual: `id` externo opcional (solo para links/debug), `name`, `status` (`working | idle | waiting | error | offline`), `role`, `emoji`, `currentTool`, `message`, `executionCount`, `errorCount`, `lastActive`, `metadata`.
- **S2 — adapter layer, no fetch inside visual components**
  > Un `VisualizerDataSource` / adapter que transforme los datos reales disponibles (`/api/config`, `/api/alerts`, `/api/agent-activity`, `/api/stats-all`, `/api/gateway-health`) a ese modelo.
  > Crear el adapter de n8n (`n8n` adapter) usando los endpoints existentes. **No hagas fetch directo dentro de los componentes visuales**: los visualizadores reciben datos normalizados por props/context/hook común.
  > Dejar documentado el contrato para un futuro adapter `mastra` (CRM): explicar en `docs/` o en un README del módulo cómo se mapearía un agente/sesión de Mastra al mismo modelo. No implementar backend Mastra ahora.
- **S3 — registry + switcher**
  > Crear un registro de visualizadores (`lib/visualizers/registry.ts` o similar) con metadata: `slug`, `name`, `description`, `icon`, componente lazy.
  > Agregar un **switcher de modo** visible y usable en desktop y mobile (barra superior o sidebar) para alternar entre:
  > - `Pixel Office` (`/pixel-office`, actual)
  > - `ChispaHome` (nuevo, ruta `/chispa-home`)
  > Persistir la preferencia en `localStorage`.
  > Cargar el visualizador nuevo con `next/dynamic`/lazy para no engordar el bundle inicial del resto del dashboard.
  > Mantener navegación, estilos y comportamiento del sidebar existente; respetar i18n si agregás textos visibles (es/en/otros locales existentes).
- **S4 — ChispaHome module**
  > Crear `ChispaHome` como módulo autocontenido y portable (por ejemplo `components/visualizers/chispahome/`): ... escena: una casa/refugio Chispa con zonas diferenciadas, por ejemplo: escritorio de trabajo, cafetera/cocina, rincón de servidores, jardín/patio y rincón de errores. Los agentes (workflows reales de n8n) se mueven entre zonas según su estado normalizado.
  > Cada agente: muestra **solo el nombre del flujo** encima (sin ID); tiene burbuja/indicador de estado y tool actual cuando aplique; al hacer clic muestra un panel/detalle con estado, últimas ejecuciones, errores, link al workflow si existe y métricas disponibles.
  > Mostrar datos reales y útiles: contador de workflows activos, ejecuciones recientes/errores, estado de n8n/Coolify si ya está disponible en los endpoints existentes.
  > Responsive (desktop y mobile), accesible por teclado en controles básicos, 60fps razonables con decenas/cientos de agentes simulados; evitar dependencias pesadas nuevas salvo justificación clara.
  > NO copies ni uses los assets gráficos de Star-Office-UI ... Generá arte original con canvas/SVG/CSS/procedural o assets propios creados por vos.
- **S5 — portable module contract + README**
  > El módulo `chispahome` debe ser **data-driven y desacoplado**: props `agents`, `metrics`, callbacks opcionales (`onSelectAgent`), tokens de tema configurables; nada de URLs ni lógica de n8n dentro.
  > Crear un README corto en el módulo explicando: contrato de datos, cómo montarlo en otro proyecto React/Next, y ejemplo conceptual de adapter `mastra` (agentes/sesiones de chat -> `VisualizerAgent`).
- **S6 — no regression on Pixel Office**
  > No romper Pixel Office; si compartís utilidades, hacelo sin cambiar su comportamiento visible. Los labels ya corregidos (solo nombre de flujo, sin ID) deben quedar iguales.
- **S7 — quality, docs, commits**
  > **`pnpm build`** al final; el build debe pasar sin errores de TypeScript/Next.
  > Verificar que `/pixel-office` y `/chispa-home` carguen (idealmente con smoke test local con `pnpm start` + curl o Playwright si está disponible...)
  > No hardcodear credenciales, URLs de producción de n8n ni tokens en componentes; usar la capa de datos existente.
  > Actualizar `AGENTS.md` y `docs/visual-modules.md` si cambia la arquitectura o se agrega un visualizador.
  > Hacer commits claros en el repo (por ejemplo `feat: add modular visualizer registry`, `feat: add ChispaHome visualizer`) sin hacer push ni deploy a producción salvo que el usuario lo pida explícitamente.
- **S8 — remove the prompt file**
  > luego borra ese archivo de ese prompt
- **S9 — Star-Office-UI art (user decision, L4)**
  > luego de tener todo eso funcionando correctametne cambiamos asset por asset hasta tener los nuestros
  Assets de Star-Office-UI commiteados en `public/visualizers/chispahome/` (fondo compuesto `room.webp`, `guest-1..6.webp`, `star.webp`), renderer híbrido con fallback procedural, y NOTICE con atribución. Cada asset debe poder reemplazarse por uno propio tocando un solo archivo del manifiesto.

## Tasks

- T1 — S1,S2: `lib/visualizers/types.ts` + `lib/visualizers/adapters/n8n.ts` + `lib/visualizers/adapters/index.ts` + `lib/visualizers/useVisualizerData.ts` (n8n data layer, no fetch in components). — done, `06e3875`
- T2 — S3: `lib/visualizers/registry.ts` + `VisualizerSwitcher` + sidebar/topbar wiring + i18n keys + localStorage persistence + lazy loading. — done, `4bc7cac`
- T3 — S4,S5: `components/visualizers/chispahome/*` (scene, zones, agents, bubbles, detail panel, metrics, responsive, a11y) + module README. — done, `e4304a0`, `8545909`, `1eb071d`, `c6280da`
- T4 — S4,S7: `app/chispa-home/page.tsx` route + docs (mastra contract) + `AGENTS.md` + `docs/visual-modules.md`. — done, `c6280da`
- T5 — S7: `pnpm build` + local smoke test of `/pixel-office` and `/chispa-home`. — done (evidence in L3)
- T6 — S7: work-unit commits on feature branch (no push). — done, 7 commits on `feat/chispahome-visualizers`
- T7 — S8: delete `docs/agent-prompt-chispahome.md`. — done, `530914a`
- T10 — S9: hybrid canvas art (image background + guest sprites) with procedural fallback, new 1280x720 zone layout, NOTICE + attribution docs.

## Log

- **L1** (user, verbatim): "revisa en docs/agent-prompt-chispahome.md ahi te deje un prompt leelo y haz todo correctamente y luego borra ese archivo de ese prompt"
- **L2** (evidence): feature branch required because repo is on `master`; work split in work-unit commits per S7 examples.
- **L3** (evidence, slice boundaries): commit slices — `06e3875` (552 lines, data layer + contract doc, over the ~400 target), `4bc7cac` (registry + switcher + i18n), `e4304a0` (palette/zones/labels), `8545909` (renderer), `1eb071d` (component), `c6280da` (route + READMEs + AGENTS/docs), `530914a` (prompt removal + gitignore + tracking).
  Checks: `pnpm build` green (TypeScript + 14 routes, incl. `/chispa-home`, `/pixel-office`); `pnpm start` smoke: `/pixel-office` 200, `/chispa-home` 200, `/` 200; lightpanda on `/chispa-home` renders canvas 1920x1080 + metrics + switcher, no console errors (only real API `n8n API 401` banner because no local `N8N_API_KEY`); lightpanda on `/pixel-office` loads 2 canvases and switches localStorage `visualizer-mode` `pixel-office` → `chispa-home`; node strip-types check of `mapN8nToSnapshot` + `placeAgents`: working→desk, waiting→servers, error→errors, offline→garden, unique placements.
  Not verified: visual pixel rendering was not screenshot-checked (Playwright chromium is not installed; lightpanda does not render pixels).
- **L4** (user, verbatim): "revisa q ya quedo mergeado y desplegado, pero ahora necesito q revises y dejes los asset almenos iguales o parecidos en chispahome a lo q se usa aqui en https://github.com/ringhyacinth/Star-Office-UI , me gusta mucho su estetica y todo y podemos usar los assets ya q es para uso personal, y me parece q esta mas lindo y mejor q como se ve actualmente, revisa y dime q piensas"
- **L5** (user, verbatim): "luego de tener todo eso funcionando correctametne cambiamos asset por asset hasta tener los nuestros" — user picked option 4 (commit Star-Office-UI assets) accepting the non-commercial license conflict (public MIT repo + BrainMatic deployment).
