import { Download } from '@/components/icons/download'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import type { ClientIQRS } from '@/data/models/IQRs'
import { useTranslations } from '@/i18n/provider'
import { displayUrl } from '@/utils/display-url'
import { downloadQr } from '../download-qr'

export function PreviewDialog({
  item,
  onClose,
}: { item: ClientIQRS; onClose: () => void }) {
  const t = useTranslations()
  const shortUrl = displayUrl(item.shortUrl)
  return (
    <Dialog title={t('qrPreview')} onClose={onClose}>
      <div
        className="mx-auto w-3/4"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: our own QR SVG
        dangerouslySetInnerHTML={{ __html: item.svg }}
      />
      {item.disabled ? (
        <p className="text-center text-[15px]">
          {shortUrl} · {t('disabled')}
        </p>
      ) : (
        <>
          <p className="text-center text-[15px]">
            <a
              href={item.shortUrl}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-[#5732cd]"
            >
              {shortUrl}
            </a>
          </p>
          <Button
            variant="cta"
            onClick={() => downloadQr(item)}
            className="mt-4 w-full"
          >
            <Download />
            {t('downloadPng')}
          </Button>
        </>
      )}
    </Dialog>
  )
}
