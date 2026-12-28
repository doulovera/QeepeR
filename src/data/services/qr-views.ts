import '@tanstack/react-start/server-only'

import { timingSafeEqual } from 'node:crypto'
import { z } from 'zod'

import { QRs } from '@/data/models/QRs'
import { workerEnv } from '@/lib/env'
import { adminDb } from '@/lib/firebase/admin'
import { aliasPattern } from '@/utils/short-link'

const viewRequest = z.object({
  key: z.string().regex(aliasPattern),
  version: z.string().regex(aliasPattern).optional(),
  record: z.boolean(),
  legacyViews: z.number().int().nonnegative().nullable(),
})

async function getViews({
  key,
  record,
  legacyViews,
  version,
}: z.infer<typeof viewRequest>) {
  const ref = QRs.collection().doc(key)
  return adminDb().runTransaction(async (tx) => {
    const qr = (await tx.get(ref)).data()
    if (!qr) return null

    // Older links used a numeric counter (including zero) as the opt-in.
    // Once configured in Firestore, a stale KV value must never re-enable it.
    const total = qr.views ?? (qr.version ? null : legacyViews)
    const enabled = qr.viewsEnabled ?? total != null
    if (!enabled) return null
    const views = total ?? 0
    if (
      !record ||
      qr.disabled ||
      (version ?? 'legacy') !== (qr.version ?? 'legacy')
    )
      return views
    tx.update(ref, { views: views + 1 })
    return views + 1
  })
}

export async function handleViewRequest(request: Request) {
  const expected = Buffer.from(`Bearer ${workerEnv().token}`)
  const auth = Buffer.from(request.headers.get('authorization') ?? '')
  if (auth.length !== expected.length || !timingSafeEqual(auth, expected)) {
    return new Response(null, { status: 401 })
  }

  const input = viewRequest.safeParse(await request.json().catch(() => null))
  if (!input.success) return new Response(null, { status: 400 })
  return Response.json(
    { views: await getViews(input.data) },
    {
      headers: { 'Cache-Control': 'no-store' },
    },
  )
}
