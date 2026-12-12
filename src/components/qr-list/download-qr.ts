import type { ClientIQRS } from '@/data/models/IQRs'
import { downloadPng } from '@/utils/download-image'

export const downloadQr = ({ alias, svg }: ClientIQRS) =>
  downloadPng(`qeeper-${alias}`, svg)
