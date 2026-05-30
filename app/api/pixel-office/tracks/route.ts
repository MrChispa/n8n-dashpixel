import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json({
    tracks: [{ name: 'Pixel Adventure', file: '/assets/pixel-office/pixel-adventure.mp3' }],
    current: 0,
  })
}
