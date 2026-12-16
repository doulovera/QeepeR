import { FieldPath, Timestamp } from 'firebase-admin/firestore'

import { QR_COLLECTION, USER_COLLECTION } from '@/constants/collections'
import { adminDb } from '@/lib/firebase/admin'
import type { IQRs } from './IQRs'

const IN_QUERY_LIMIT = 30

export class QRs implements IQRs {
  alias: string
  destinationUrl: string
  userId: string
  disabled: boolean
  views: number | null
  createdAt: FirebaseFirestore.Timestamp

  constructor(alias: string, destinationUrl: string, userId: string) {
    this.alias = alias
    this.destinationUrl = destinationUrl
    this.userId = userId
    this.disabled = false
    this.views = null
    this.createdAt = Timestamp.now()
  }

  static collection() {
    return adminDb().collection(QR_COLLECTION)
  }

  static userLinksCollection(userId: string) {
    return adminDb()
      .collection(USER_COLLECTION)
      .doc(userId)
      .collection(QR_COLLECTION)
  }

  async save(): Promise<void> {
    const batch = adminDb().batch()
    batch.set(QRs.collection().doc(this.alias), {
      destinationUrl: this.destinationUrl,
      userId: this.userId,
      disabled: this.disabled,
      views: this.views,
      viewsEnabled: false,
      createdAt: this.createdAt,
    })
    batch.set(QRs.userLinksCollection(this.userId).doc(this.alias), {
      alias: this.alias,
    })
    await batch.commit()
  }

  async update(
    fields: Partial<Pick<IQRs, 'destinationUrl' | 'disabled' | 'views'>>,
  ): Promise<void> {
    await QRs.collection().doc(this.alias).update(fields)
  }

  static async getByAlias(alias: string): Promise<IQRs | null> {
    const doc = await QRs.collection().doc(alias).get()
    return doc.exists ? ({ alias: doc.id, ...doc.data() } as IQRs) : null
  }

  static async getLinksByUser(userId: string): Promise<IQRs[]> {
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
      snapshot.docs.map((doc) => ({ alias: doc.id, ...doc.data() }) as IQRs),
    )
  }

  static async countByUser(
    userId: string,
  ): Promise<{ enabled: number; total: number }> {
    const links = await QRs.getLinksByUser(userId)
    const enabled = links.filter((link) => !link.disabled).length
    return { enabled, total: links.length }
  }

  static async deleteByAlias(alias: string, userId: string): Promise<void> {
    const batch = adminDb().batch()
    batch.delete(QRs.collection().doc(alias))
    batch.delete(QRs.userLinksCollection(userId).doc(alias))
    await batch.commit()
  }

  static async updateDisabledByAlias(
    alias: string,
    value: boolean,
  ): Promise<void> {
    const qr = await QRs.getByAlias(alias)
    if (!qr) throw new Error('QR code not found')
    await new QRs(alias, qr.destinationUrl, qr.userId).update({
      disabled: value,
    })
  }
}
