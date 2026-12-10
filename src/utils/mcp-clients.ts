import type { MessageKey } from '@/i18n/messages'

export type McpClientId = 'claude-code' | 'codex' | 'hermes'

export type McpClientCommand = {
  id: McpClientId
  title: string
  command: string
  hint?: MessageKey
}

export const MCP_TOOLS = [
  'generate_static_qr',
  'create_dynamic_qr',
  'list_dynamic_qrs',
  'get_dynamic_qr',
  'update_dynamic_qr_url',
  'enable_dynamic_qr',
  'disable_dynamic_qr',
  'delete_dynamic_qr',
  'get_plan_usage',
] as const

export function getMcpClientCommands(
  origin: string,
  apiKey: string,
): McpClientCommand[] {
  const url = `${origin.replace(/\/$/, '')}/api/mcp`
  return [
    {
      id: 'claude-code',
      title: 'Claude Code',
      command: `claude mcp add --transport http qeeper ${url} --header "Authorization: Bearer ${apiKey}"`,
    },
    {
      id: 'codex',
      title: 'Codex',
      command: `export QEEPER_API_KEY="${apiKey}"\ncodex mcp add qeeper --url ${url} --bearer-token-env-var QEEPER_API_KEY`,
      hint: 'apiKeyCodexHint',
    },
    {
      // Hermes only takes the key interactively and stores it in ~/.hermes/.env.
      id: 'hermes',
      title: 'Hermes',
      command: `hermes mcp add qeeper --url ${url} --auth header`,
      hint: 'apiKeyHermesHint',
    },
  ]
}
