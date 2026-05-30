import { NextResponse } from 'next/server'
import { fetchExecutions, fetchWorkflow } from '@/lib/n8n-client'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ workflowId: string }> }
) {
  try {
    const { workflowId } = await params
    const [wf, execs] = await Promise.all([
      fetchWorkflow(workflowId).catch(() => null),
      fetchExecutions(workflowId, 200),
    ])

    const sessions = execs.map(e => ({
      key: e.id,
      type: e.mode,
      target: e.workflowName || wf?.name || workflowId,
      sessionId: e.id,
      updatedAt: e.startedAt ? new Date(e.startedAt).getTime() : 0,
      totalTokens: 0,
      contextTokens: 0,
      systemSent: true,
      status: e.status,
      duration: e.startedAt && e.stoppedAt
        ? new Date(e.stoppedAt).getTime() - new Date(e.startedAt).getTime()
        : null,
      data: e.data?.length || 0,
    }))

    return NextResponse.json({
      sessions,
      workflow: wf ? {
        id: wf.id,
        name: wf.name,
        active: wf.active,
      } : { id: workflowId, name: workflowId, active: false },
      gateway: null,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message, sessions: [] })
  }
}
