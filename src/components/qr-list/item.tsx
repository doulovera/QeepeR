import { Copy } from '@/components/icons/copy'
import { Download } from '@/components/icons/download'
import { Eye } from '@/components/icons/eye'
import { Link } from '@/components/icons/link'
import { More } from '@/components/icons/more'
import { Pencil } from '@/components/icons/pencil'
import { Button } from '@/components/ui/button'
import type { ClientIQRS } from '@/data/models/IQRs'
import { useLocale, useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'
import { displayUrl } from '@/utils/display-url'
import { downloadQr } from './download-qr'
import type { Layout } from './toolbar'

export type ItemAction = 'preview' | 'copy' | 'edit' | 'manage'

const PAPERS = ['bg-[#ffb8de]', 'bg-[#ffdf57]', 'bg-main', 'bg-[#87e9d1]']

// The compact list is one row of five columns. Below 930px status and views
// tuck under the link, and below 700px the actions get a row of their own.
const STYLES: Record<
  Layout,
  Record<
    'article' | 'qr' | 'stats' | 'actions' | 'download' | 'downloadText',
    string
  >
> = {
  list: {
    article:
      'grid grid-cols-[88px_minmax(0,1fr)_134px_126px_auto] items-center gap-[22px] px-[23px] py-[19px] max-[1160px]:grid-cols-[81px_minmax(0,1fr)_134px_122px_auto] max-[1160px]:gap-3.5 max-[1160px]:p-4 max-[930px]:grid-cols-[84px_minmax(0,1fr)_auto] max-[930px]:gap-x-[17px] max-[930px]:gap-y-[9px] max-[700px]:grid-cols-[70px_minmax(0,1fr)] max-[700px]:gap-x-3.5 max-[700px]:gap-y-2.5 max-[700px]:p-[15px] max-[380px]:grid-cols-[53px_minmax(0,1fr)] max-[380px]:gap-x-3 max-[380px]:p-[13px]',
    qr: 'ml-0.5 size-20 max-[1160px]:size-[70px] max-[930px]:row-span-2 max-[930px]:size-[79px] max-[700px]:size-[62px] max-[380px]:size-[49px]',
    stats:
      'contents max-[930px]:col-start-2 max-[930px]:flex max-[930px]:flex-wrap max-[930px]:items-center max-[930px]:gap-x-6 max-[930px]:gap-y-1.5 max-[380px]:gap-x-4',
    actions:
      'max-[930px]:col-start-3 max-[930px]:row-span-2 max-[930px]:row-start-1 max-[700px]:col-span-full max-[700px]:col-start-1 max-[700px]:row-span-1 max-[700px]:row-start-3 max-[700px]:pt-1',
    download: 'w-11 !px-0 max-[700px]:w-auto max-[700px]:flex-auto',
    downloadText: 'hidden max-[700px]:inline',
  },
  grid: {
    article:
      'flex flex-col gap-[19px] px-[22px] pb-[21px] pt-[27px] max-[380px]:px-3.5 max-[380px]:py-5',
    qr: 'mx-auto mb-3.5 mt-1.5 size-36',
    stats: 'flex flex-wrap items-center justify-between gap-2',
    actions: 'border-t-2 border-dashed border-[#c4bfcc] pt-4',
    download: 'flex-auto !px-2',
    downloadText: '',
  },
}

type Props = {
  item: ClientIQRS
  layout: Layout
  /** Picks the color of the paper behind the code */
  paper: number
  onAction: (action: ItemAction) => void
}

export function Item({ item, layout, paper, onAction }: Props) {
  const t = useTranslations()
  const locale = useLocale()
  const { destinationUrl, disabled, shortUrl, svg, views } = item
  const styles = STYLES[layout]
  const url = displayUrl(destinationUrl)
  const label = (key: 'previewOf' | 'editOf' | 'downloadOf' | 'manageOf') =>
    // A function, so `$` in the URL is not read as a replacement pattern.
    t(key).replace('{url}', () => url)

  return (
    <article
      className={cn(
        'group min-w-0 rounded-[15px] border-[3px] border-black bg-white font-semibold shadow-[5px_5px_0_#000] max-[700px]:rounded-xl max-[700px]:border-[2.5px] max-[700px]:shadow-[4px_4px_0_#000]',
        styles.article,
      )}
    >
      <button
        type="button"
        aria-label={label('previewOf')}
        onClick={() => onAction('preview')}
        className={cn('relative isolate focus-visible:outline-none', styles.qr)}
      >
        <span
          className={cn(
            'absolute inset-[-2px_-5px_1px_1px] -z-10 rotate-[11deg] rounded-[7px] border-2 border-black shadow-[2px_2px_0_#000] group-even:-rotate-[10deg]',
            PAPERS[paper % PAPERS.length],
          )}
        />
        <span
          className="block size-full rounded-[7px] border-2 border-black bg-white outline-2 outline-[#8152ff] hover:outline [&>svg]:size-full [&>svg]:rounded-[5px] [:focus-visible>&]:outline [:focus-visible>&]:outline-[3px] [:focus-visible>&]:outline-ring"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: our own QR SVG
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </button>

      <div className="min-w-0">
        <h2
          title={destinationUrl}
          className="truncate text-2xl leading-tight max-[1160px]:text-[21px] max-[700px]:text-[19px]"
        >
          <a
            href={destinationUrl}
            target="_blank"
            rel="noreferrer"
            className="hover:underline hover:decoration-2 hover:underline-offset-4 focus-visible:outline-offset-[-3px]"
          >
            {url}
          </a>
        </h2>
        <button
          type="button"
          title={`${t('copyLink')}: ${shortUrl}`}
          onClick={() => onAction('copy')}
          className="mt-[7px] flex max-w-full items-center gap-[7px] text-[15px] tracking-[-0.01em] text-[#575260] hover:text-[#5732cd] max-[930px]:mt-[3px] max-[700px]:gap-[5px] max-[700px]:text-[13px] [&>svg]:size-4 [&>svg]:shrink-0 max-[700px]:[&>svg]:size-3.5"
        >
          <Link />
          <span className="sr-only">{t('copyLink')}: </span>
          <span className="truncate">{displayUrl(shortUrl)}</span>
          <Copy />
        </button>
      </div>

      <div className={styles.stats}>
        <span
          className={cn(
            'inline-flex items-center gap-[7px] justify-self-start rounded-[22px] border-2 border-black px-3 py-[5px] text-sm font-extrabold leading-[1.2] max-[930px]:px-2.5 max-[930px]:py-1 max-[930px]:text-[13px] max-[700px]:px-2 max-[700px]:text-xs',
            disabled ? 'bg-[#ffc1d9]' : 'bg-mint',
          )}
        >
          <span
            className={
              disabled
                ? 'h-2.5 w-2 border-x-[3px] border-black'
                : 'size-2 rounded-full bg-black'
            }
          />
          {t(disabled ? 'disabled' : 'active')}
        </span>
        <span className="flex items-center gap-[5px] whitespace-nowrap text-[15px] tracking-[-0.025em] max-[700px]:text-[13px]">
          <Eye className="mr-[3px] size-[21px] shrink-0 max-[700px]:mr-px max-[700px]:size-[17px]" />
          {views === null ? (
            <span className="text-[#575260]">{t('viewsOff')}</span>
          ) : (
            <>
              <strong className="text-lg font-[850] max-[700px]:text-sm">
                {views.toLocaleString(locale)}
              </strong>
              {t(views === 1 ? 'viewCountOne' : 'viewCount')}
            </>
          )}
        </span>
      </div>

      <div
        className={cn(
          'flex items-center justify-end gap-[13px] max-[380px]:gap-[9px]',
          styles.actions,
        )}
      >
        <Button
          size="sm"
          variant="neutral"
          aria-label={label('editOf')}
          onClick={() => onAction('edit')}
          className={layout === 'grid' ? 'flex-auto' : 'max-[700px]:flex-auto'}
        >
          <Pencil />
          {t('edit')}
        </Button>
        <Button
          size="sm"
          variant="soft"
          aria-label={label('downloadOf')}
          title={t('downloadPng')}
          disabled={disabled}
          onClick={() => downloadQr(item)}
          className={styles.download}
        >
          <Download />
          <span className={styles.downloadText}>{t('download')}</span>
        </Button>
        <button
          type="button"
          aria-label={label('manageOf')}
          title={t('manageQr')}
          onClick={() => onAction('manage')}
          className="grid h-[42px] w-8 shrink-0 place-items-center rounded-[5px] hover:bg-[#ffec9d] max-[700px]:h-[38px]"
        >
          <More className="size-[27px]" />
        </button>
      </div>
    </article>
  )
}
