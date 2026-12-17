export interface IQRs {
  alias: string
  destinationUrl: string
  userId: string
  disabled: boolean
  views: number | null
  viewsEnabled?: boolean
  version?: string
  createdAt: FirebaseFirestore.Timestamp
}

export interface ClientIQRS extends Omit<IQRs, 'createdAt'> {
  createdAt: string
  shortUrl: string
  svg: string
}

export function visibleViews(qr: Pick<IQRs, 'views' | 'viewsEnabled'>) {
  return qr.viewsEnabled === false ? null : qr.views ?? null
}
