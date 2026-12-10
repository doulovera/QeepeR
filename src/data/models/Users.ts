import type { IQRs } from './IQRs'
import type { IUser } from './IUsers'

import { _db } from '@/lib/firebase/admin'
import { QR_COLLECTION, USER_COLLECTION } from '@/constants/collections'
import { DEFAULT_PLAN, isPlan, type Plan } from '@/constants/plans'

const PLAN_CACHE_TTL_MS = 60_000
const PLAN_CACHE_MAX = 2048

const planCache = new Map<string, { plan: Plan; expiresAt: number }>()
const planInFlight = new Map<string, Promise<Plan>>()

export class User implements IUser {
  userId: string

  constructor(userId: string) {
    this.userId = userId
  }

  static collection() {
    return _db.collection(USER_COLLECTION)
  }

  static async getById(userId: string): Promise<IUser | null> {
    const doc = await User.collection().doc(userId).get()
    return doc.exists ? ({ userId: doc.id, ...doc.data() } as IUser) : null
  }

  static getCachedPlan(userId: string): Plan | undefined {
    const cached = planCache.get(userId)
    if (!cached) return undefined
    if (Date.now() >= cached.expiresAt) {
      planCache.delete(userId)
      return undefined
    }
    return cached.plan
  }

  static async getPlan(userId: string): Promise<Plan> {
    const cached = User.getCachedPlan(userId)
    if (cached !== undefined) return cached

    const pending = planInFlight.get(userId)
    if (pending) return pending

    const promise = User.getById(userId)
      .then((user) => {
        const plan = isPlan(user?.plan) ? user.plan : DEFAULT_PLAN
        if (planCache.size >= PLAN_CACHE_MAX) {
          const oldest = planCache.keys().next().value
          if (oldest !== undefined) planCache.delete(oldest)
        }
        planCache.set(userId, { plan, expiresAt: Date.now() + PLAN_CACHE_TTL_MS })
        return plan
      })
      .finally(() => {
        planInFlight.delete(userId)
      })

    planInFlight.set(userId, promise)
    return promise
  }

  async getLinks(): Promise<IQRs[]> {
    const qrsSnapshot = await User.collection()
      .doc(this.userId)
      .collection(QR_COLLECTION)
      .get()
    return qrsSnapshot.docs.map(
      (doc) => ({ alias: doc.id, ...doc.data() }) as IQRs,
    )
  }
}
