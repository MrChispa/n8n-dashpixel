import { NextResponse } from 'next/server'
import { fetchHealth, fetchWorkflows } from '@/lib/n8n-client'

export const dynamic = 'force-dynamic'
export const revalidate = 0

let cache: { data: any; ts: number } | null = null
const CACHE_TTL = 10000

export async function GET() {
  try {
    if (cache && Date.now() - cache.ts < CACHE_TTL) {
      return NextResponse.json(cache.data)
    }

    const health = await fetchHealth()
    let wfCount = 0
    try {
      const wfs = await fetchWorkflows()
      wfCount = wfs.length
    } catch {}

    const ok = health?.status === 'ok'
    const result = {
      ok,
      status: health?.status || 'unknown',
      n8nVersion: '',
      workflowCount: wfCount,
      webUrl: process.env.N8N_API_URL || null,
      error: ok ? null : 'Instance health check failed',
    }

    cache = { data: result, ts: Date.now() }
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message })
  }
}
