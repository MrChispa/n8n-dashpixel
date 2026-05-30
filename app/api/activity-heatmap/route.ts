import { NextResponse } from 'next/server'
import { fetchExecutions, fetchWorkflows } from '@/lib/n8n-client'

export const dynamic = 'force-dynamic'
export const revalidate = 0

let cache: { data: any; ts: number } | null = null
const CACHE_TTL = 5 * 60 * 1000

export async function GET() {
  try {
    if (cache && Date.now() - cache.ts < CACHE_TTL) {
      return NextResponse.json(cache.data)
    }

    const [workflows, execs] = await Promise.all([
      fetchWorkflows(),
      fetchExecutions(undefined, 250),
    ])

    const result = workflows.map(wf => {
      const grid: number[][] = Array.from({ length: 7 }, () => new Array(24).fill(0))
      const wfExecs = execs.filter(e => e.workflowId === wf.id)

      for (const exec of wfExecs) {
        if (!exec.startedAt) continue
        const dt = new Date(exec.startedAt)
        const hour = dt.getHours()
        const jsDay = dt.getDay()
        const dayOfWeek = jsDay === 0 ? 6 : jsDay - 1
        grid[dayOfWeek][hour]++
      }

      return { agentId: wf.id, name: wf.name, grid }
    })

    const data = { agents: result }
    cache = { data, ts: Date.now() }
    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message })
  }
}
