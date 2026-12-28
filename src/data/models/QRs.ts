import { FieldPath } from 'firebase-admin/firestore'

import { QR_COLLECTION, USER_COLLECTION } from '@/constants/collections'
import { adminDb } from '@/lib/firebase/admin'
import type { IQRs } from './IQRs'

const IN_QUERY_LIMIT = 30

export const QRs = {
  collection() {
    return adminDb().collection(QR_COLLECTION)
  },

  userLinksCollection(userId: string) {
    return adminDb()
      .collection(USER_COLLECTION)
      .doc(userId)
      .collection(QR_COLLECTION)
  },

  async getByAlias(alias: string): Promise<IQRs | null> {
    const doc = await QRs.collection().doc(alias).get()
    return doc.exists ? ({ ...doc.data(), alias: doc.id } as IQRs) : null
  },

  async getLinksByUser(userId: string): Promise<IQRs[]> {
    const userLinks = await QRs.userLinksCollection(userId).get()
    const aliases = userLinks.docs.map((doc) => doc.id)

    const chunks: string[][] = []
    for (let i = 0; i < aliases.length; i += IN_QUERY_LIMIT) {
      chunks.push(aliases.slice(i, i + IN_QUERY_LIMIT))
    }

    const snapshots = await Promise.all(
      chunks.map((chunk) =>
        QRs.collection().where(FieldPath.documentId(), 'in', chunk).get(),
      ),
    )
    return snapshots.flatMap((snapshot) =>
      snapshot.docs.map((doc) => ({ ...doc.data(), alias: doc.id }) as IQRs),
    )
  },

  async countByUser(
    userId: string,
  ): Promise<{ enabled: number; total: number }> {
    const links = await QRs.getLinksByUser(userId)
    const enabled = links.filter((link) => !link.disabled).length
    return { enabled, total: links.length }
  },
}
