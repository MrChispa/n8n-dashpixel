import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const weeks = Array.from({ length: 52 }, () => ({
    days: Array.from({ length: 7 }, () => ({ count: 0, date: '' })),
  }))
  return NextResponse.json({ weeks, username: 'n8n' })
}
