import { NextResponse } from 'next/server'
import { fetchExecutions, fetchWorkflows } from '@/lib/n8n-client'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  try {
    const [workflows, execs] = await Promise.all([
      fetchWorkflows(),
      fetchExecutions(undefined, 200),
    ])

    const failed = execs.filter(e => e.status === 'error' || e.status === 'crashed')
    const recentFailures = failed.slice(0, 20)

    const failuresByWorkflow = new Map<string, number>()
    for (const exec of failed) {
      failuresByWorkflow.set(exec.workflowId, (failuresByWorkflow.get(exec.workflowId) || 0) + 1)
    }

    const wfMap = new Map(workflows.map(w => [w.id, w]))

    const workflowFailureRates = Array.from(failuresByWorkflow.entries())
      .map(([wfId, count]) => ({
        workflowId: wfId,
        workflowName: wfMap.get(wfId)?.name || wfId,
        failureCount: count,
        active: wfMap.get(wfId)?.active ?? false,
      }))
      .sort((a, b) => b.failureCount - a.failureCount)

    return NextResponse.json({
      enabled: true,
      receiveAgent: 'n8n instance',
      checkInterval: 5,
      rules: [
        { id: 'execution_failure', name: 'Execution Failure', enabled: true, threshold: undefined },
        { id: 'workflow_inactive', name: 'Workflow Inactive', enabled: true, threshold: undefined },
      ],
      triggeredAlerts: recentFailures.map(e => ({
        id: e.id,
        workflowId: e.workflowId,
        workflowName: wfMap.get(e.workflowId)?.name || e.workflowId,
        status: e.status,
        startedAt: e.startedAt,
        mode: e.mode,
      })),
      workflowFailureRates,
      totalExecutions: execs.length,
      failedExecutions: failed.length,
      failureRate: execs.length > 0 ? Math.round((failed.length / execs.length) * 100) : 0,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message })
  }
}
