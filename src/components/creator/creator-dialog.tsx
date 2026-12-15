import { Dialog } from '@/components/ui/dialog'
import { useTranslations } from '@/i18n/provider'
import { CreatorForm } from './creator-form'
import { QrSheet } from './qr-sheet'
import { useCreator } from './use-creator'

type Props = {
  /** The plan's active limit, when there are no free slots for a new code */
  reachedLimit?: number | null
  onClose: () => void
  onCreated?: () => void
}

/** The creator for screens other than the landing. */
export function CreatorDialog({ reachedLimit, onClose, onCreated }: Props) {
  const t = useTranslations()
  const creator = useCreator({
    initialMode: 'dynamic',
    reachedLimit,
    onCreated,
  })
  const sheet = 'rounded-[14px] border-[3px] shadow-[4px_4px_0_#000]'

  return (
    <Dialog
      wide
      title={t('newQr')}
      onClose={onClose}
      busy={creator.isCreating}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_212px] items-center gap-11 pr-3 max-[700px]:grid-cols-1 max-[700px]:gap-7 max-[700px]:pr-0">
        <CreatorForm isDialog creator={creator} />
        <div className="relative isolate mx-auto mb-4 w-full max-w-[200px]">
          <div
            className={`absolute inset-[-3%_-3%_2%_1%] -z-10 rotate-[8deg] border-black bg-[#9975ff] ${sheet}`}
          />
          <QrSheet
            svg={creator.svg}
            label={t(creator.shortUrl ? 'shortLinkQr' : 'contentQr')}
            className={sheet}
          />
        </div>
      </div>
    </Dialog>
  )
}
