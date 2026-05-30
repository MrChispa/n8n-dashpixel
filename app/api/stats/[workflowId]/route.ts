import { NextResponse } from 'next/server'
import { fetchExecutions, fetchWorkflow } from '@/lib/n8n-client'

export const dynamic = 'force-dynamic'
export const revalidate = 0

let cache: { key: string; data: any; ts: number } | null = null
const CACHE_TTL = 60000

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ workflowId: string }> }
) {
  try {
    const { workflowId } = await params

    const wf = await fetchWorkflow(workflowId).catch(() => null)
    const execs = await fetchExecutions(workflowId, 250)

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

    const daily = Object.values(dayBuckets)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(d => ({
        date: d.date,
        executions: d.executions,
        successCount: d.successCount,
        errorCount: d.errorCount,
        successRate: d.executions > 0 ? Math.round((d.successCount / d.executions) * 100) : 0,
        avgDurationMs: d.durationCount > 0 ? Math.round(d.totalDuration / d.durationCount) : 0,
      }))

    return NextResponse.json({
      workflow: wf ? { id: wf.id, name: wf.name, active: wf.active } : null,
      daily,
      totals: {
        executions: execs.length,
        successCount: execs.filter(e => e.status === 'success').length,
        errorCount: execs.filter(e => e.status === 'error' || e.status === 'crashed').length,
        successRate: execs.length > 0
          ? Math.round((execs.filter(e => e.status === 'success').length / execs.length) * 100)
          : 0,
      },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message })
  }
}
