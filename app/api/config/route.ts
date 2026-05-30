import { NextResponse } from 'next/server'
import { fetchWorkflows, fetchExecutions } from '@/lib/n8n-client'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  try {
    const workflows = await fetchWorkflows()
    const recentExecs = await fetchExecutions(undefined, 200)

    const workflowsWithStats = workflows.map((wf: any) => {
      const wfExecs = recentExecs.filter((e: any) => e.workflowId === wf.id)
      const total = wfExecs.length
      const success = wfExecs.filter((e: any) => e.status === 'success').length
      const error = wfExecs.filter((e: any) => e.status === 'error').length
      const lastExec = wfExecs[0] || null

      return {
        id: wf.id,
        name: wf.name,
        emoji: getEmoji(wf.name),
        active: wf.active,
        tags: wf.tags || [],
        createdAt: wf.createdAt,
        updatedAt: wf.updatedAt,
        triggerTypes: getTriggerTypes(wf.nodes),
        executionCount: total,
        successCount: success,
        errorCount: error,
        successRate: total > 0 ? Math.round((success / total) * 100) : 0,
        lastExecution: lastExec ? {
          id: lastExec.id,
          status: lastExec.status,
          startedAt: lastExec.startedAt,
          mode: lastExec.mode,
          duration: lastExec.startedAt && lastExec.stoppedAt
            ? new Date(lastExec.stoppedAt).getTime() - new Date(lastExec.startedAt).getTime()
            : null,
        } : null,
        weeklyDuration: [] as number[],
      }
    })

    return NextResponse.json({
      workflows: workflowsWithStats,
      totalWorkflows: workflows.length,
      activeWorkflows: workflows.filter((w: any) => w.active).length,
      n8nUrl: process.env.NEXT_PUBLIC_N8N_URL || null,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message, workflows: [] })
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

function getTriggerTypes(nodes?: Array<{ type: string }>): string[] {
  if (!nodes) return []
  const triggers = new Set<string>()
  for (const node of nodes) {
    if (node.type.includes('webhook')) triggers.add('webhook')
    else if (node.type.includes('scheduleTrigger') || node.type.includes('cron')) triggers.add('schedule')
    else if (node.type.includes('manualTrigger')) triggers.add('manual')
    else if (node.type.includes('form') && node.type.includes('Trigger')) triggers.add('form')
    else if (node.type.includes('chatTrigger')) triggers.add('chat')
    else if (node.type.includes('emailTrigger') || node.type.includes('emailImap')) triggers.add('email')
    else if (node.type.includes('executeWorkflowTrigger')) triggers.add('subworkflow')
  }
  return Array.from(triggers)
}
