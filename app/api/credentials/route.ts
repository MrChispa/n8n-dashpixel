import { NextResponse } from 'next/server'
import { fetchCredentials } from '@/lib/n8n-client'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  try {
    const creds = await fetchCredentials()

    const aiProviderTypes = ['openAiApi', 'anthropicApi', 'groqApi', 'ollamaApi', 'mistralApi', 'cohereApi', 'huggingFaceApi', 'googleAiApi', 'azureOpenAiApi', 'togetherAiApi', 'deepSeekApi', 'xAiApi']

    const grouped = new Map<string, typeof creds>()
    for (const cred of creds) {
      const list = grouped.get(cred.type) || []
      list.push(cred)
      grouped.set(cred.type, list)
    }

    const aiProviders = aiProviderTypes.map(type => ({
      name: type,
      displayName: type.replace(/Api$/, '').replace(/([A-Z])/g, ' $1').trim(),
      configured: grouped.has(type) ? grouped.get(type)!.length : 0,
    }))

    const result = {
      credentials: creds,
      aiProviders,
      byType: Array.from(grouped.entries()).map(([type, list]) => ({
        type,
        displayName: type,
        count: list.length,
        items: list,
      })),
    }

    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ error: error.message, credentials: [], aiProviders: [], byType: [] })
  }
}
