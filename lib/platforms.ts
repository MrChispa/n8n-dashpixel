export function getPlatformDisplayName(name: string): string {
  const names: Record<string, string> = {
    webhook: 'Webhook',
    schedule: 'Schedule',
    manual: 'Manual',
    form: 'Form',
    chat: 'Chat',
    email: 'Email',
  }
  return names[name] || name
}
