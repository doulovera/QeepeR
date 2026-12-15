import { Delete } from '@/components/icons/delete'
import { Key } from '@/components/icons/key'
import { Button } from '@/components/ui/button'
import type { ClientApiKey } from '@/data/models/IApiKey'
import { useTranslations } from '@/i18n/provider'
import { cn } from '@/lib'

type Props = {
  item: ClientApiKey
  disabled: boolean
  onRevoke: () => void
  /** Offered only once a key is revoked */
  onRemove: () => void
}

const actionPlacement =
  'justify-self-end max-[930px]:col-start-4 max-[930px]:row-span-2 max-[930px]:row-start-1 max-[700px]:col-start-3 max-[700px]:row-span-1 max-[700px]:row-start-3 max-[700px]:mt-1 max-[380px]:px-3'

export function KeyItem({ item, disabled, onRevoke, onRemove }: Props) {
  const t = useTranslations()
  const isRevoked = !!item.revokedAt

  return (
    // One row on large screens. Below 930px the dates tuck under the name, and
    // below 700px the status and the action get a row of their own.
    <li
      className={cn(
        'group grid grid-cols-[62px_minmax(0,1fr)_264px_112px_124px] items-center gap-x-[26px] rounded-[15px] border-[3px] border-black px-[23px] py-[19px] font-semibold max-[1160px]:gap-x-5 max-[930px]:grid-cols-[62px_minmax(0,1fr)_110px_124px] max-[930px]:gap-y-2.5 max-[700px]:grid-cols-[50px_minmax(0,1fr)_auto] max-[700px]:gap-x-3.5 max-[700px]:rounded-xl max-[700px]:border-[2.5px] max-[700px]:p-[15px]',
        isRevoked
          ? 'bg-[#f3efff] text-[#575260]'
          : 'bg-white shadow-[5px_5px_0_#000] max-[700px]:shadow-[4px_4px_0_#000]',
      )}
    >
      <span
        className={cn(
          'grid size-[54px] place-items-center rounded-[10px] border-2 border-black max-[930px]:col-start-1 max-[930px]:row-span-2 max-[930px]:row-start-1 max-[700px]:size-11 max-[700px]:self-start',
          isRevoked
            ? 'bg-white'
            : 'rotate-[-7deg] bg-main text-black shadow-[2px_2px_0_#000] group-even:rotate-6 group-even:bg-[#ffdf57]',
        )}
      >
        <Key className="size-[30px] max-[700px]:size-[25px]" />
      </span>

      <div className="min-w-0 max-[930px]:col-start-2 max-[930px]:row-start-1 max-[700px]:col-span-2">
        <h3 className="text-2xl leading-tight [overflow-wrap:anywhere] max-[1160px]:text-[21px] max-[700px]:text-[19px]">
          {item.name}
        </h3>
        <code className="mt-1 block text-sm text-[#575260] max-[700px]:text-[13px]">
          {item.prefix}…
        </code>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-1 text-[15px] leading-tight tracking-[-0.01em] max-[930px]:col-start-2 max-[930px]:row-start-2 max-[700px]:col-span-2 max-[700px]:text-sm [&>dt]:text-[#575260]">
        <dt>{t('apiKeyCreated')}</dt>
        <dd>
          <time dateTime={item.createdAt}>{item.createdAt.slice(0, 10)}</time>
        </dd>
        <dt>{t('apiKeyLastUsed')}</dt>
        <dd>
          {item.lastUsedAt ? (
            <time dateTime={item.lastUsedAt}>
              {item.lastUsedAt.replace('T', ' ').slice(0, 16)} UTC
            </time>
          ) : (
            t('apiKeyNever')
          )}
        </dd>
      </dl>

      <span
        className={cn(
          'inline-flex items-center gap-[7px] justify-self-start rounded-[22px] border-2 border-black px-3 py-[5px] text-sm font-extrabold leading-[1.2] text-black max-[930px]:col-start-3 max-[930px]:row-span-2 max-[930px]:row-start-1 max-[930px]:px-2.5 max-[930px]:py-1 max-[930px]:text-[13px] max-[700px]:col-start-2 max-[700px]:row-span-1 max-[700px]:row-start-3 max-[700px]:mt-1',
          isRevoked ? 'bg-[#ffc1d9]' : 'bg-mint',
        )}
      >
        <span
          className={
            isRevoked
              ? 'h-[3px] w-2.5 rounded-sm bg-black'
              : 'size-2 rounded-full bg-black'
          }
        />
        {t(isRevoked ? 'apiKeyRevoked' : 'apiKeyActive')}
      </span>

      {isRevoked ? (
        // White with a bin, unlike the coral Revoke on active keys. The action
        // column fits it; the bin goes on the narrowest phones.
        <Button
          variant="neutral"
          size="sm"
          aria-label={`${t('apiKeyRemove')}: ${item.name}`}
          disabled={disabled}
          onClick={onRemove}
          className={actionPlacement}
        >
          <Delete className="max-[380px]:hidden" />
          {t('apiKeyRemove')}
        </Button>
      ) : (
        <Button
          variant="destructive"
          size="sm"
          aria-label={`${t('apiKeyRevoke')}: ${item.name}`}
          disabled={disabled}
          onClick={onRevoke}
          className={actionPlacement}
        >
          {t('apiKeyRevoke')}
        </Button>
      )}
    </li>
  )
}
