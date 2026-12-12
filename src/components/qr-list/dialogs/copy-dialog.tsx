import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useTranslations } from '@/i18n/provider'

/** Shown when the browser does not allow writing to the clipboard. */
export function CopyDialog({
  url,
  onClose,
}: { url: string; onClose: () => void }) {
  const t = useTranslations()
  return (
    <Dialog title={t('copyLink')} onClose={onClose}>
      <label htmlFor="short-link" className="block text-[15px]">
        {t('copyManually')}
        <Input
          id="short-link"
          data-autofocus
          readOnly
          value={url}
          onFocus={(event) => event.target.select()}
          className="mt-2"
        />
      </label>
    </Dialog>
  )
}
