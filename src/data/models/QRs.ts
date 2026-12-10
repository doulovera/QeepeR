import type { IQRs } from './IQRs'

import { firestore } from 'firebase-admin'
import { _db } from '@/lib/firebase/admin'
import { QR_COLLECTION, USER_COLLECTION } from '@/constants/collections'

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
    this.createdAt = firestore.Timestamp.now()
  }

  static collection() {
    return _db.collection(QR_COLLECTION)
  }

  async save(): Promise<void> {
    const batch = _db.batch()

    const linkRef = QRs.collection().doc(this.alias)
    batch.set(linkRef, {
      destinationUrl: this.destinationUrl,
      userId: this.userId,
      disabled: this.disabled,
      views: this.views,
      createdAt: this.createdAt,
    })

    const userLinkRef = QRs.userLinksCollection(this.userId).doc(this.alias)
    batch.set(userLinkRef, { alias: this.alias })

    await batch.commit()
  }

  async update(
    fields: Partial<Pick<IQRs, 'destinationUrl' | 'disabled' | 'views'>>,
  ): Promise<void> {
    const linkRef = QRs.collection().doc(this.alias)
    await linkRef.update(fields)
  }

  static userLinksCollection(userId: string) {
    return _db.collection(USER_COLLECTION).doc(userId).collection(QR_COLLECTION)
  }

  static async getByAlias(alias: string): Promise<IQRs | null> {
    const doc = await QRs.collection().doc(alias).get()
    return doc.exists ? ({ alias: doc.id, ...doc.data() } as IQRs) : null
  }

  /**
   * Single-query lookup using Firestore's automatic single-field `userId` index.
   * Replaces the 2-phase subcollection + chunked `IN` query pattern.
   */
  static async getLinksByUser(userId: string): Promise<IQRs[]> {
    const snapshot = await QRs.collection().where('userId', '==', userId).get()
    return snapshot.docs.map(
      (doc) => ({ alias: doc.id, ...doc.data() }) as IQRs,
    )
  }

  /**
   * Field-projected query transfers only `disabled` in a single round-trip.
   */
  static async countByUser(
    userId: string,
  ): Promise<{ enabled: number; total: number }> {
    const snapshot = await QRs.collection()
      .where('userId', '==', userId)
      .select('disabled')
      .get()
    let enabled = 0
    for (const doc of snapshot.docs) {
      if (!doc.data().disabled) enabled++
    }
    return { enabled, total: snapshot.docs.length }
  }

  static async deleteByAlias(alias: string, userId: string): Promise<void> {
    const batch = _db.batch()

    const linkRef = QRs.collection().doc(alias)
    batch.delete(linkRef)

    const userLinkRef = QRs.userLinksCollection(userId).doc(alias)
    batch.delete(userLinkRef)

    await batch.commit()
  }

  static async updateUrlByAlias(
    alias: string,
    destinationUrl: string,
  ): Promise<void> {
    await QRs.collection().doc(alias).update({ destinationUrl })
  }

  static async updateDisabledByAlias(
    alias: string,
    value: boolean,
  ): Promise<void> {
    await QRs.collection().doc(alias).update({ disabled: value })
  }
}
