import { NextResponse } from 'next/server'
import { fetchExecutions, fetchWorkflows } from '@/lib/n8n-client'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  try {
    const [workflows, execs] = await Promise.all([
      fetchWorkflows(),
      fetchExecutions(undefined, 100),
    ])

    const execMap = new Map<string, typeof execs>()
    for (const exec of execs) {
      const list = execMap.get(exec.workflowId) || []
      if (list.length < 5) list.push(exec)
      execMap.set(exec.workflowId, list)
    }

    const agents = workflows.map(wf => {
      const wfExecs = execMap.get(wf.id) || []
      const lastExec = wfExecs[0]
      const now = Date.now()
      const lastActive = lastExec?.startedAt ? new Date(lastExec.startedAt).getTime() : 0
      const timeDiff = lastActive ? now - lastActive : 999999

      let state: 'working' | 'idle' | 'offline'
      if (wf.active && timeDiff < 5 * 60 * 1000 && lastExec?.status === 'running') state = 'working'
      else if (wf.active && timeDiff < 30 * 60 * 1000) state = 'idle'
      else state = 'offline'

      // Only in-flight runs become "workers": finished executions are history
      // and should not spawn characters in the visualizers.
      const inFlight = wfExecs
        .filter(e => e.status === 'running' || e.status === 'waiting')
        .slice(0, 3)
      const subagents = inFlight.map(e => ({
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
