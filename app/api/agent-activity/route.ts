import { NextResponse } from 'next/server'
import { fetchExecutions, fetchWorkflows } from '@/lib/n8n-client'

export const dynamic = 'force-dynamic'
export const revalidate = 0

/** A finished run still counts as "working" for this window (fast workflows). */
const WORKING_WINDOW_MS = 60 * 1000

export async function GET() {
  try {
    const [workflows, execs] = await Promise.all([
      fetchWorkflows(),
      fetchExecutions(undefined, 250),
    ])

    const execMap = new Map<string, typeof execs>()
    for (const exec of execs) {
      const list = execMap.get(exec.workflowId) || []
      list.push(exec)
      execMap.set(exec.workflowId, list)
    }
    // Do not trust API order: newest startedAt first per workflow.
    for (const list of execMap.values()) {
      list.sort((a, b) => executionTime(b) - executionTime(a))
    }

    const agents = workflows.map(wf => {
      const wfExecs = execMap.get(wf.id) || []
      const lastExec = wfExecs[0]
      const now = Date.now()
      const lastActive = lastExec?.startedAt ? new Date(lastExec.startedAt).getTime() : 0

      // A flow is "working" while it has a run in flight OR when its last run
      // just finished (n8n executions are often too fast to catch as running).
      // Inactive workflows are the only ones reported as offline: an active
      // flow that ran an hour ago is idle, not offline.
      const endedAt = lastExec?.stoppedAt ? new Date(lastExec.stoppedAt).getTime() : 0
      const lastRunEnd = endedAt || lastActive
      const inFlight = lastExec?.status === 'running' || lastExec?.status === 'waiting'
      const recentlyRan = lastRunEnd > 0 && now - lastRunEnd < WORKING_WINDOW_MS

      let state: 'working' | 'waiting' | 'idle' | 'offline'
      if (!wf.active) state = 'offline'
      else if (lastExec?.status === 'waiting') state = 'waiting'
      else if (inFlight || recentlyRan) state = 'working'
      else state = 'idle'

      // Only in-flight runs become "workers": finished executions are history
      // and should not spawn characters in the visualizers.
      const inFlightExecs = wfExecs
        .filter(e => e.status === 'running' || e.status === 'waiting')
        .slice(0, 3)
      const subagents = inFlightExecs.map(e => ({
        toolId: e.id,
        label: `${e.mode} · ${e.status}`,
        status: e.status,
        mode: e.mode,
        startedAt: e.startedAt ?? null,
        activityEvents: e.startedAt ? [{ key: e.id, text: `${e.status} in ${e.mode} mode`, at: new Date(e.startedAt).getTime() }] : [],
      }))

      return {
        agentId: wf.id,
        name: wf.name,
        emoji: getEmoji(wf.name),
        state,
        lastActive,
        subagents: subagents.length > 0 ? subagents : undefined,
        cronJobs: undefined,
      }
    })

    return NextResponse.json({ agents })
  } catch (error: any) {
    return NextResponse.json({ agents: [], error: error.message })
  }
}

function executionTime(exec: { startedAt?: string | null }): number {
  if (!exec.startedAt) return 0
  const time = new Date(exec.startedAt).getTime()
  return Number.isNaN(time) ? 0 : time
}

function getEmoji(name: string): string {
  const lower = name.toLowerCase()
  if (lower.includes('medico') || lower.includes('medical')) return '🏥'
  if (lower.includes('car') || lower.includes('auto')) return '🚗'
  if (lower.includes('crm') || lower.includes('lead')) return '👥'
  if (lower.includes('notion')) return '📝'
  if (lower.includes('chat') || lower.includes('whatsapp')) return '💬'
  if (lower.includes('mcp') || lower.includes('tool')) return '🔧'
  if (lower.includes('admin') || lower.includes('bot')) return '🤖'
  if (lower.includes('search')) return '🔍'
  if (lower.includes('archivo') || lower.includes('file')) return '📄'
  if (lower.includes('schedule') || lower.includes('cron')) return '⏰'
  if (lower.includes('rag') || lower.includes('ingest')) return '📚'
  if (lower.includes('register') || lower.includes('user')) return '📋'
  if (lower.includes('triage') || lower.includes('qa')) return '🔬'
  if (lower.includes('tienda') || lower.includes('shop')) return '🛒'
  if (lower.includes('brain') || lower.includes('ai') || lower.includes('nova')) return '🧠'
  return '⚡'
}
