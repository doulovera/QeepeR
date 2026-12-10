'use client'

import { useCallback, useEffect, useState } from 'react'
import { Generate } from '@/components/landing/hero/generate'
import type { ClientIQRS } from '@/data/models/IQRs'
import { List } from './list'

type Props = {
  initialList: ClientIQRS[]
  activeLimit: number | null
  isUserLogged: boolean
}

export function QrDashboard({ initialList, activeLimit, isUserLogged }: Props) {
  const [items, setItems] = useState<ClientIQRS[]>(initialList)

  useEffect(() => {
    setItems(initialList)
  }, [initialList])

  const handleCreatedDynamic = useCallback((item: ClientIQRS) => {
    setItems((prev) => [item, ...prev])
  }, [])

  const handleUpdateUrl = useCallback((id: string, url: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.alias === id ? { ...item, destinationUrl: url } : item,
      ),
    )
  }, [])

  const handleToggleDisabled = useCallback((id: string, disabled: boolean) => {
    setItems((prev) =>
      prev.map((item) => (item.alias === id ? { ...item, disabled } : item)),
    )
  }, [])

  const handleDelete = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.alias !== id))
  }, [])

  return (
    <>
      <Generate
        isUserLogged={isUserLogged}
        defaultDynamicSwitch
        hideable
        onCreatedDynamic={handleCreatedDynamic}
      />
      <List
        list={items}
        activeLimit={activeLimit}
        onUpdateUrl={handleUpdateUrl}
        onToggleDisabled={handleToggleDisabled}
        onDelete={handleDelete}
      />
    </>
  )
}
