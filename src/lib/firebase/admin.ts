import '@tanstack/react-start/server-only'

import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

import { firebaseAdminEnv } from '@/lib/env'

const APP_NAME = 'qeeper-firebase'

function adminApp() {
  if (getApps().some((app) => app.name === APP_NAME)) return getApp(APP_NAME)
  return initializeApp({ credential: cert(firebaseAdminEnv()) }, APP_NAME)
}

export const adminAuth = () => getAuth(adminApp())
export const adminDb = () => getFirestore(adminApp())
