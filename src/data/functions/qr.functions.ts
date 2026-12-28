import { redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import {
  createDynamicQR as createDynamicQRAction,
  deleteDynamicQR as deleteDynamicQRAction,
  disableDynamicQR as disableDynamicQRAction,
  enableDynamicQR as enableDynamicQRAction,
  getQrDashboard as getQrDashboardAction,
  setViewTracking as setViewTrackingAction,
  updateUrlDynamicQR as updateUrlDynamicQRAction,
} from '@/data/actions/dynamic-code-actions'

const qrKey = z.string().min(1)

export const getQrDashboard = createServerFn().handler(async () => {
  const dashboard = await getQrDashboardAction()
  if (!dashboard) throw redirect({ to: '/' })
  return dashboard
})

export const createDynamicQR = createServerFn({ method: 'POST' })
  .validator(z.string())
  .handler(({ data }) => createDynamicQRAction(data))

export const updateUrlDynamicQR = createServerFn({ method: 'POST' })
  .validator(z.object({ key: qrKey, url: z.string() }))
  .handler(({ data }) => updateUrlDynamicQRAction(data.key, data.url))

export const deleteDynamicQR = createServerFn({ method: 'POST' })
  .validator(qrKey)
  .handler(({ data }) => deleteDynamicQRAction(data))

export const disableDynamicQR = createServerFn({ method: 'POST' })
  .validator(qrKey)
  .handler(({ data }) => disableDynamicQRAction(data))

export const enableDynamicQR = createServerFn({ method: 'POST' })
  .validator(qrKey)
  .handler(({ data }) => enableDynamicQRAction(data))

export const setViewTracking = createServerFn({ method: 'POST' })
  .validator(z.object({ key: qrKey, enabled: z.boolean() }))
  .handler(({ data }) => setViewTrackingAction(data.key, data.enabled))
