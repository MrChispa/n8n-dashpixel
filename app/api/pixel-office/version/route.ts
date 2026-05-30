import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json({
    tag: 'n8n-dashpixel',
    name: 'N8N BrainMatic',
    publishedAt: new Date().toISOString(),
    body: 'N8N instance dashboard',
    htmlUrl: null,
  })
}
