import { USER_COLLECTION } from '@/constants/collections'
import { DEFAULT_PLAN, isPlan, type Plan } from '@/constants/plans'
import { adminDb } from '@/lib/firebase/admin'
import type { IUser } from './IUsers'

export const User = {
  async getById(userId: string): Promise<IUser | null> {
    const doc = await adminDb().collection(USER_COLLECTION).doc(userId).get()
    return doc.exists ? ({ userId: doc.id, ...doc.data() } as IUser) : null
  },

  async getPlan(userId: string): Promise<Plan> {
    const user = await User.getById(userId)
    return isPlan(user?.plan) ? user.plan : DEFAULT_PLAN
  },
}
