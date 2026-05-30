export function buildGatewayUrl(baseUrl: string | number, path: string, params?: Record<string, any>, host?: string): string {
  const base = typeof baseUrl === 'number' ? `http://localhost:${baseUrl}` : (baseUrl || '')
  const url = new URL(path, base)
  if (params) {
    for (const [key, val] of Object.entries(params)) {
      if (val) url.searchParams.set(key, String(val))
    }
  }
  return url.toString()
}
