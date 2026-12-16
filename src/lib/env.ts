import '@tanstack/react-start/server-only'

function required(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable ${name}`)
  return value
}

export const firebaseAdminEnv = () => ({
  projectId: required('FIREBASE_PROJECT_ID'),
  clientEmail: required('FIREBASE_CLIENT_EMAIL'),
  privateKey: required('FIREBASE_PRIVATE_KEY').replaceAll('\\n', '\n'),
})

export const workerEnv = () => ({
  url: required('WORKER_URL'),
  token: required('WORKER_TOKEN'),
})

export const isProduction = () => process.env.NODE_ENV === 'production'
