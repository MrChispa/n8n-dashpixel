import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

let layoutCache: any = null

export async function GET() {
  if (layoutCache) return NextResponse.json(layoutCache)
  return NextResponse.json({
    layout: null,
    message: 'No saved layout. Editor will create default.',
  })
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    layoutCache = body
    return NextResponse.json({ ok: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
