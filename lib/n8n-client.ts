const N8N_API_URL = process.env.N8N_API_URL || 'https://n8n-brainiac-n8n.cglfwq.easypanel.host'
const N8N_API_KEY = process.env.N8N_API_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIyZDc4ZjY2YS0wYWM3LTQ3ZWItOTFiNS1hNGVjMGZmMjUwYmEiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiMmZjZGE0MDQtZWQzNi00ZjZmLWExOWQtMmY0NmJjYzUyM2QxIiwiaWF0IjoxNzc5NjA5NDU1fQ.4jwa8Ko4neYf6Vi9e4jtWncvikhtCWHpjdVddkFt9vM'
const BASE = `${N8N_API_URL}/api/v1`
const CACHE_TTL = 30_000

let cache: Record<string, { data: any; ts: number }> = {}

function cacheGet<T>(key: string): T | null {
  const entry = cache[key]
  if (entry && Date.now() - entry.ts < CACHE_TTL) return entry.data as T
  return null
}

function cacheSet(key: string, data: any) {
  cache[key] = { data, ts: Date.now() }
}

export function invalidateCache() {
  cache = {}
}

async function n8nFetch<T>(path: string, options?: RequestInit, cacheKey?: string): Promise<T> {
  if (cacheKey) {
    const cached = cacheGet<T>(cacheKey)
    if (cached) return cached
  }

  const url = `${BASE}${path}`
  const res = await fetch(url, {
    ...options,
    headers: {
      'X-N8N-API-KEY': N8N_API_KEY,
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  if (!res.ok) {
    const text = await res.text().catch(() => 'Unknown error')
    throw new Error(`n8n API ${res.status}: ${text.slice(0, 200)}`)
  }

  const data = await res.json()
  if (cacheKey) cacheSet(cacheKey, data)
  return data as T
}

export interface Workflow {
  id: string
  name: string
  active: boolean
  createdAt: string
  updatedAt: string
  nodes?: Array<{ type: string; name: string; position?: [number, number] }>
  connections?: Record<string, any>
  tags?: Array<{ id: string; name: string }>
}

export interface Execution {
  id: string
  workflowId: string
  workflowName?: string
  status: 'success' | 'error' | 'waiting' | 'running' | 'crashed'
  startedAt: string
  stoppedAt?: string
  finished?: boolean
  mode: 'trigger' | 'manual' | 'test' | 'webhook' | 'cli'
  retryOf?: string
  retrySuccessId?: string
  data?: any
}

export interface Credential {
  id: string
  name: string
  type: string
  createdAt: string
  updatedAt: string
}

export interface HealthStatus {
  status?: string
}

export interface Tag {
  id: string
  name: string
}

export async function fetchWorkflows(): Promise<Workflow[]> {
  const params = new URLSearchParams()
  const workflows = await n8nFetch<{ data: Workflow[] }>(`/workflows?${params}`, undefined, 'workflows')
  return workflows.data || []
}

export async function fetchWorkflow(id: string): Promise<Workflow> {
  const wf = await n8nFetch<{ data: Workflow }>(`/workflows/${id}`)
  return wf.data
}

export async function fetchExecutions(workflowId?: string, limit = 50): Promise<Execution[]> {
  const params = new URLSearchParams()
  if (workflowId) params.set('workflowId', workflowId)
  params.set('limit', String(limit))
  const execs = await n8nFetch<{ data: Execution[] }>(`/executions?${params}`, undefined, `execs-${workflowId || 'all'}`)
  return execs.data || []
}

export async function fetchCredentials(): Promise<Credential[]> {
  const creds = await n8nFetch<{ data: Credential[] }>('/credentials', undefined, 'credentials')
  return creds.data || []
}

export async function fetchHealth(): Promise<HealthStatus | null> {
  try {
    const res = await fetch(`${N8N_API_URL}/healthz`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function fetchTags(): Promise<Tag[]> {
  const tags = await n8nFetch<{ data: Tag[] }>('/tags', undefined, 'tags')
  return tags.data || []
}
