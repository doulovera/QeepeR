import 'server-only'

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import {
  type CallToolResult,
  SUPPORTED_PROTOCOL_VERSIONS,
} from '@modelcontextprotocol/sdk/types.js'
import { z } from 'zod'
import {
  createDynamicQRForUser,
  deleteDynamicQRForUser,
  disableDynamicQRForUser,
  enableDynamicQRForUser,
  getOwnedQR,
  getPlanUsageForUser,
  listDynamicQRsForUser,
  QRQuotaError,
  QRUserError,
  qrDetails,
  updateDynamicQRUrlForUser,
} from '@/data/services/dynamic-qr-core'
import { generateQrPngBase64, generateQrSync } from '@/utils/generate-qr'

const SERVER_INFO = { name: 'qeeper', version: '1.0.0' } as const
const DEFAULT_PROTOCOL_VERSION =
  SUPPORTED_PROTOCOL_VERSIONS[0] ?? '2025-11-25'
const SUPPORTED_VERSIONS = new Set<string>(SUPPORTED_PROTOCOL_VERSIONS)

const keySchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,128}$/)
  .describe('The dynamic QR key returned by create or list.')
const urlSchema = z
  .string()
  .min(1)
  .max(8192)
  .describe('An absolute HTTP or HTTPS destination URL.')
const formatSchema = z.enum(['svg', 'png']).default('svg')
const colorSchema = z
  .string()
  .regex(/^#(?:[\da-fA-F]{3}|[\da-fA-F]{4}|[\da-fA-F]{6}|[\da-fA-F]{8})$/)
const readOnly = {
  readOnlyHint: true,
  destructiveHint: false,
  openWorldHint: false,
}
const writes = {
  readOnlyHint: false,
  destructiveHint: false,
  openWorldHint: false,
}
const destructive = { ...writes, destructiveHint: true }

function jsonResult(data: Record<string, unknown>): CallToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(data) }],
    structuredContent: data,
  }
}

async function toolResult(
  action: () => Promise<CallToolResult> | CallToolResult,
): Promise<CallToolResult> {
  try {
    return await action()
  } catch (error) {
    // Only expected errors reach the client; backend details stay in logs.
    const message =
      error instanceof QRUserError
        ? error.message
        : 'QR operation failed. Please try again.'
    if (!(error instanceof QRUserError)) console.error(error)
    return {
      isError: true,
      content: [{ type: 'text', text: message }],
      structuredContent:
        error instanceof QRQuotaError
          ? { error: message, code: error.code, limit: error.limit }
          : { error: message },
    }
  }
}

type ToolDefinition<TShape extends z.ZodRawShape = z.ZodRawShape> = {
  name: string
  description: string
  inputShape: TShape
  schema: z.ZodObject<TShape>
  annotations: typeof readOnly
  run: (
    uid: string,
    input: z.infer<z.ZodObject<TShape>>,
  ) => Promise<CallToolResult>
}

function defineTool<TShape extends z.ZodRawShape>(config: {
  name: string
  description: string
  inputShape: TShape
  annotations: typeof readOnly
  run: (
    uid: string,
    input: z.infer<z.ZodObject<TShape>>,
  ) => Promise<CallToolResult>
}): ToolDefinition<TShape> {
  return {
    ...config,
    schema: z.object(config.inputShape),
  }
}

const TOOLS: ReadonlyArray<ToolDefinition<z.ZodRawShape>> = [
  defineTool({
    name: 'generate_static_qr',
    description:
      'Generate a QR for text or a URL without storing it or using dynamic QR quota. SVG returns text; PNG returns an image.',
    inputShape: {
      content: z.string().min(1).max(8192),
      format: formatSchema,
      size: z
        .number()
        .int()
        .min(64)
        .max(2048)
        .optional()
        .describe('Output width in pixels.'),
      margin: z
        .number()
        .min(0)
        .max(20)
        .optional()
        .describe('Quiet-zone width in QR modules.'),
      darkColor: colorSchema
        .optional()
        .describe('Dark module color as hex, e.g. #000000.'),
      lightColor: colorSchema
        .optional()
        .describe('Background color as hex, e.g. #ffffff.'),
      errorCorrectionLevel: z.enum(['L', 'M', 'Q', 'H']).optional(),
    },
    annotations: readOnly,
    run: (_uid, input) =>
      toolResult(() => {
        const options = {
          size: input.size,
          margin: input.margin,
          dark: input.darkColor,
          light: input.lightColor,
          errorCorrectionLevel: input.errorCorrectionLevel,
        }
        if (input.format === 'png') {
          const encoded = generateQrPngBase64(input.content, options, true)
          if (!encoded.ok) {
            throw new QRUserError(
              `size must be at least ${encoded.minSize}px for this content and margin.`,
            )
          }
          const result = jsonResult({ format: 'png', mimeType: 'image/png' })
          result.content.push({
            type: 'image',
            mimeType: 'image/png',
            data: encoded.base64,
          })
          return result
        }
        return jsonResult({
          format: 'svg',
          svg: generateQrSync(input.content, options),
        })
      }),
  }),

  defineTool({
    name: 'create_dynamic_qr',
    description:
      'Create an enabled, editable short-link QR in your account. Uses both active and total plan quota. Returns its key, short URL, destination URL and SVG.',
    inputShape: { url: urlSchema },
    annotations: writes,
    run: (uid, { url }) =>
      toolResult(async () =>
        jsonResult(await createDynamicQRForUser(uid, url)),
      ),
  }),

  defineTool({
    name: 'list_dynamic_qrs',
    description:
      'List your dynamic QRs without images. Optionally search by destination URL, short URL or key and filter by disabled status.',
    inputShape: {
      search: z.string().max(1024).optional(),
      disabled: z.boolean().optional(),
    },
    annotations: readOnly,
    run: (uid, { search, disabled }) =>
      toolResult(async () => {
        const query = search?.trim().toLowerCase() ?? ''
        const raw = await listDynamicQRsForUser(uid)
        const qrs = []
        for (const item of raw) {
          if (disabled !== undefined && item.disabled !== disabled) continue
          if (query) {
            const details = qrDetails(item)
            if (
              !details.destinationUrl.toLowerCase().includes(query) &&
              !details.shortUrl.toLowerCase().includes(query) &&
              !details.key.toLowerCase().includes(query)
            ) {
              continue
            }
            qrs.push(details)
          } else {
            qrs.push(qrDetails(item))
          }
        }
        return jsonResult({ qrs })
      }),
  }),

  defineTool({
    name: 'get_dynamic_qr',
    description:
      'Get details and a QR image for a QR owned by your account. Defaults to SVG text; PNG returns an image content block.',
    inputShape: { key: keySchema, format: formatSchema },
    annotations: readOnly,
    run: (uid, { key, format }) =>
      toolResult(async () => {
        const details = qrDetails(await getOwnedQR(key, uid))
        if (format === 'png') {
          const encoded = generateQrPngBase64(details.shortUrl)
          if (!encoded.ok) {
            throw new QRUserError('Failed to encode QR PNG.')
          }
          const result = jsonResult({
            ...details,
            format,
            mimeType: 'image/png',
          })
          result.content.push({
            type: 'image',
            mimeType: 'image/png',
            data: encoded.base64,
          })
          return result
        }
        return jsonResult({
          ...details,
          format,
          svg: generateQrSync(details.shortUrl),
        })
      }),
  }),

  defineTool({
    name: 'update_dynamic_qr_url',
    description:
      'Change the destination URL of one of your dynamic QRs. Disabled QRs remain disabled.',
    inputShape: { key: keySchema, url: urlSchema },
    annotations: destructive,
    run: (uid, { key, url }) =>
      toolResult(async () => {
        await updateDynamicQRUrlForUser(uid, key, url)
        return jsonResult({ key, destinationUrl: url })
      }),
  }),

  defineTool({
    name: 'enable_dynamic_qr',
    description:
      'Enable one of your dynamic QR redirects, subject to the active QR limit for your plan.',
    inputShape: { key: keySchema },
    annotations: writes,
    run: (uid, { key }) =>
      toolResult(async () => {
        await enableDynamicQRForUser(uid, key)
        return jsonResult({ key, disabled: false })
      }),
  }),

  defineTool({
    name: 'disable_dynamic_qr',
    description:
      'Disable one of your dynamic QR redirects and free its active slot. The QR remains stored and can be enabled again.',
    inputShape: { key: keySchema },
    annotations: destructive,
    run: (uid, { key }) =>
      toolResult(async () => {
        await disableDynamicQRForUser(uid, key)
        return jsonResult({ key, disabled: true })
      }),
  }),

  defineTool({
    name: 'delete_dynamic_qr',
    description:
      'Permanently delete one of your dynamic QRs and its redirect. This cannot be undone.',
    inputShape: { key: keySchema },
    annotations: destructive,
    run: (uid, { key }) =>
      toolResult(async () => {
        await deleteDynamicQRForUser(uid, key)
        return jsonResult({ key, deleted: true })
      }),
  }),

  defineTool({
    name: 'get_plan_usage',
    description:
      'Get your plan name, enabled and total dynamic QR counts, and limits. A null limit means unlimited.',
    inputShape: {},
    annotations: readOnly,
    run: (uid) =>
      toolResult(async () => jsonResult(await getPlanUsageForUser(uid))),
  }),
] as unknown as ReadonlyArray<ToolDefinition<z.ZodRawShape>>

const TOOL_MAP = new Map<string, ToolDefinition<z.ZodRawShape>>(
  TOOLS.map((tool) => [tool.name, tool]),
)

/** A fresh server per request binds every tool to this key's owner. */
export function createMcpServer(uid: string) {
  const server = new McpServer(SERVER_INFO)

  for (const tool of TOOLS) {
    server.registerTool(
      tool.name,
      {
        description: tool.description,
        inputSchema: tool.inputShape,
        annotations: tool.annotations,
      },
      (input) => tool.run(uid, input),
    )
  }

  return server
}

// Compute the SDK's exact `tools/list` result payload once and reuse forever.
let cachedToolsListJson: string | null = null
let cachedToolsListJsonPromise: Promise<string> | null = null

function getToolsListResultJson(): Promise<string> {
  if (!cachedToolsListJsonPromise) {
    cachedToolsListJsonPromise = (async () => {
      const server = createMcpServer('')
      const transport = new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      })
      try {
        await server.connect(transport)
        const response = await transport.handleRequest(
          new Request('http://localhost/mcp', {
            method: 'POST',
            headers: {
              accept: 'application/json, text/event-stream',
              'content-type': 'application/json',
            },
            body: '{"jsonrpc":"2.0","id":0,"method":"tools/list","params":{}}',
          }),
        )
        const body = (await response.json()) as { result: unknown }
        cachedToolsListJson = JSON.stringify(body.result)
        return cachedToolsListJson
      } finally {
        await server.close()
      }
    })()
  }
  return cachedToolsListJsonPromise
}

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
} as const

type JsonRpcRequest = {
  jsonrpc?: unknown
  id?: string | number | null
  method?: unknown
  params?: Record<string, unknown>
}

function jsonRpcResponse(
  id: string | number | null,
  result: unknown,
): Response {
  return new Response(
    JSON.stringify({ jsonrpc: '2.0', id, result }),
    { status: 200, headers: JSON_HEADERS },
  )
}

/**
 * Fast stateless JSON-RPC dispatcher for common MCP methods (`initialize`,
 * `ping`, `notifications/*`, `tools/list`, `tools/call`). Avoids instantiating
 * McpServer, WebStandardStreamableHTTPServerTransport, and converting Zod
 * schemas on every request. Falls back to the full SDK transport for anything
 * outside this fast path.
 */
export async function handleMcpRequest(
  request: Request,
  uid: string,
): Promise<Response> {
  const accept = request.headers.get('accept') ?? ''
  const acceptsJson =
    accept.includes('application/json') || accept.includes('*/*')
  const contentType = request.headers.get('content-type') ?? ''

  if (acceptsJson && contentType.includes('application/json')) {
    let rawText: string
    try {
      rawText = await request.text()
    } catch {
      return new Response(
        JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Parse error' },
        }),
        { status: 400, headers: JSON_HEADERS },
      )
    }

    let message: JsonRpcRequest
    try {
      message = JSON.parse(rawText) as JsonRpcRequest
    } catch {
      return new Response(
        JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Parse error' },
        }),
        { status: 400, headers: JSON_HEADERS },
      )
    }

    if (
      message &&
      typeof message === 'object' &&
      !Array.isArray(message) &&
      message.jsonrpc === '2.0' &&
      typeof message.method === 'string'
    ) {
      const hasId = Object.hasOwn(message, 'id')
      const id = hasId ? (message.id ?? null) : null
      const method = message.method

      if (!hasId && method.startsWith('notifications/')) {
        return new Response(null, {
          status: 202,
          headers: { 'Cache-Control': 'no-store' },
        })
      }

      if (hasId && method === 'ping') {
        return jsonRpcResponse(id, {})
      }

      if (hasId && method === 'initialize') {
        const requested =
          typeof message.params?.protocolVersion === 'string'
            ? message.params.protocolVersion
            : DEFAULT_PROTOCOL_VERSION
        const protocolVersion = SUPPORTED_VERSIONS.has(requested)
          ? requested
          : DEFAULT_PROTOCOL_VERSION
        return jsonRpcResponse(id, {
          protocolVersion,
          capabilities: { tools: { listChanged: true } },
          serverInfo: SERVER_INFO,
        })
      }

      if (hasId && method === 'tools/list') {
        const resultJson = cachedToolsListJson ?? (await getToolsListResultJson())
        return new Response(
          `{"jsonrpc":"2.0","id":${JSON.stringify(id)},"result":${resultJson}}`,
          { status: 200, headers: JSON_HEADERS },
        )
      }

      if (hasId && method === 'tools/call') {
        const params = message.params
        const toolName = typeof params?.name === 'string' ? params.name : ''
        const tool = TOOL_MAP.get(toolName)
        if (!tool) {
          return jsonRpcResponse(id, {
            content: [
              {
                type: 'text',
                text: `MCP error -32602: Tool ${toolName} not found`,
              },
            ],
            isError: true,
          })
        }

        const parsed = tool.schema.safeParse(params?.arguments ?? {})
        if (!parsed.success) {
          const detail = parsed.error.issues
            .map((issue) =>
              issue.path.length
                ? `${issue.message} at ${issue.path.join('.')}`
                : issue.message,
            )
            .join('; ')
          return jsonRpcResponse(id, {
            content: [
              {
                type: 'text',
                text: `MCP error -32602: Input validation error: Invalid arguments for tool ${toolName}: ${detail}`,
              },
            ],
            isError: true,
          })
        }

        const result = await tool.run(uid, parsed.data)
        return jsonRpcResponse(id, result)
      }
    }

    // Reconstruct Request for SDK fallback since we already consumed the body.
    const fallbackRequest = new Request(request.url, {
      method: request.method,
      headers: request.headers,
      body: rawText,
    })
    return handleViaSdk(fallbackRequest, uid)
  }

  return handleViaSdk(request, uid)
}

async function handleViaSdk(request: Request, uid: string): Promise<Response> {
  const server = createMcpServer(uid)
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  })

  try {
    await server.connect(transport)
    const response = await transport.handleRequest(request)
    response.headers.set('Cache-Control', 'no-store')
    return response
  } finally {
    // JSON mode finishes tool execution before handleRequest resolves.
    await server.close()
  }
}
