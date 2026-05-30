import { NextResponse } from 'next/server'
import { fetchWorkflows, fetchExecutions } from '@/lib/n8n-client'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  try {
    const [workflows, execs] = await Promise.all([
      fetchWorkflows(),
      fetchExecutions(undefined, 200),
    ])

    const latestPerWf = new Map<string, typeof execs[0]>()
    for (const exec of execs) {
      if (!latestPerWf.has(exec.workflowId)) {
        latestPerWf.set(exec.workflowId, exec)
      }
    }

    const statuses = workflows.map(wf => {
      const lastExec = latestPerWf.get(wf.id)
      const lastActive = lastExec?.startedAt ? new Date(lastExec.startedAt).getTime() : 0
      const now = Date.now()
      const timeDiff = lastActive ? now - lastActive : 999999

      let state: string
      if (wf.active && timeDiff < 5 * 60 * 1000 && lastExec?.status === 'running') state = 'working'
      else if (wf.active && timeDiff < 30 * 60 * 1000) state = 'online'
      else if (wf.active) state = 'idle'
      else state = 'offline'

      return { agentId: wf.id, name: wf.name, state, lastActive }
    })

    return NextResponse.json({ statuses })
  } catch (error: any) {
    return NextResponse.json({ statuses: [], error: error.message })
  }
}
