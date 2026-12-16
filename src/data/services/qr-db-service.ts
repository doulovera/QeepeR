import '@tanstack/react-start/server-only'

import type { IQRs } from '../models/IQRs'
import { QRs } from '../models/QRs'

export async function addQR(
  key: string,
  { url, uid }: { url: string; uid: string },
) {
  try {
    if (!uid) throw new Error('Unauthorized')
    const link = new QRs(key, url, uid)
    await link.save()
    return link
  } catch (error) {
    console.error('Error adding QR:', error)
  }
}

export async function getOneQRInDB(key: string) {
  try {
    return (await QRs.getByAlias(key)) ?? undefined
  } catch (error) {
    console.error('Error getting QR:', error)
  }
}

export async function listUserQrs(uid: string) {
  try {
    return await QRs.getLinksByUser(uid)
  } catch (error) {
    console.error('Error listing QRs:', error)
  }
}

async function changeExistingQR(
  key: string,
  label: string,
  change: (qr: IQRs) => Promise<void>,
) {
  try {
    const qr = await QRs.getByAlias(key)
    if (!qr) throw new Error('QR code not found')
    await change(qr)
    return true
  } catch (error) {
    console.error(`Error ${label}:`, error)
    return false
  }
}

export const updateQRUrlInDB = (key: string, url: string) =>
  changeExistingQR(key, 'updating QR URL', (qr) =>
    new QRs(key, url, qr.userId).update({ destinationUrl: url }),
  )

export const deleteQRInDB = (key: string) =>
  changeExistingQR(key, 'deleting QR', (qr) =>
    QRs.deleteByAlias(key, qr.userId),
  )

export const updateDisableQRInDB = (key: string, value: boolean) =>
  changeExistingQR(key, 'disabling QR', () =>
    QRs.updateDisabledByAlias(key, value),
  )
