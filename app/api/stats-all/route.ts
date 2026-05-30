import { NextResponse } from 'next/server'
import { fetchExecutions, fetchWorkflows } from '@/lib/n8n-client'

export const dynamic = 'force-dynamic'
export const revalidate = 0

let cache: { data: any; ts: number } | null = null
const CACHE_TTL = 60000

export async function GET() {
  try {
    if (cache && Date.now() - cache.ts < CACHE_TTL) {
      return NextResponse.json(cache.data)
    }

    const [execs, workflows] = await Promise.all([
      fetchExecutions(undefined, 250),
      fetchWorkflows(),
    ])

    const days = 30
    const dayBuckets: Record<string, {
      date: string
      executions: number
      successCount: number
      errorCount: number
      totalDuration: number
      durationCount: number
    }> = {}

    for (let i = 0; i < days; i++) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      dayBuckets[key] = { date: key, executions: 0, successCount: 0, errorCount: 0, totalDuration: 0, durationCount: 0 }
    }

    for (const exec of execs) {
      const key = exec.startedAt?.slice(0, 10)
      if (!key || !dayBuckets[key]) continue
      dayBuckets[key].executions++
      if (exec.status === 'success') dayBuckets[key].successCount++
      if (exec.status === 'error' || exec.status === 'crashed') dayBuckets[key].errorCount++
      if (exec.startedAt && exec.stoppedAt) {
        dayBuckets[key].totalDuration += new Date(exec.stoppedAt).getTime() - new Date(exec.startedAt).getTime()
        dayBuckets[key].durationCount++
      }
    }

    const rawDaily = Object.values(dayBuckets)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(d => ({
        date: d.date,
        executions: d.executions,
        successCount: d.successCount,
        errorCount: d.errorCount,
        successRate: d.executions > 0 ? Math.round((d.successCount / d.executions) * 100) : 0,
        avgDurationMs: d.durationCount > 0 ? Math.round(d.totalDuration / d.durationCount) : 0,
      }))

    const daily = rawDaily.filter(d => d.executions > 0)

    const weekly: typeof daily = []
    const monthly: typeof daily = []

    const totalExecs = execs.length
    const totalSuccess = execs.filter(e => e.status === 'success').length
    const totalError = execs.filter(e => e.status === 'error' || e.status === 'crashed').length

    const result = {
      daily,
      weekly: weekly.length ? weekly : daily.filter((_, i) => i % 7 === 0),
      monthly: monthly.length ? monthly : daily.filter((_, i) => i % 30 === 0),
      totals: {
        executions: totalExecs,
        successCount: totalSuccess,
        errorCount: totalError,
        successRate: totalExecs > 0 ? Math.round((totalSuccess / totalExecs) * 100) : 0,
        workflowCount: workflows.length,
        activeCount: workflows.filter(w => w.active).length,
      },
    }

    cache = { data: result, ts: Date.now() }
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ error: error.message })
  }
}
