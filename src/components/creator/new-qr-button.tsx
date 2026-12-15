'use client'

import { useState } from 'react'

import { Plus } from '@/components/icons/plus'
import { Button } from '@/components/ui/button'
import { useTranslations } from '@/i18n/provider'
import { CreatorDialog } from './creator-dialog'

/** Opens the creator over any screen, without leaving it. */
export function NewQrButton({ className }: { className?: string }) {
  const t = useTranslations()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button
        variant="cta"
        size="xl"
        onClick={() => setIsOpen(true)}
        className={className}
      >
        <Plus />
        {t('newQr')}
      </Button>
      {isOpen && <CreatorDialog onClose={() => setIsOpen(false)} />}
    </>
  )
}
