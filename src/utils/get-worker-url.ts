import { workerEnv } from '@/lib/env'

export const getWorkerUrl = (key: string) => `${workerEnv().url}/${key}`
