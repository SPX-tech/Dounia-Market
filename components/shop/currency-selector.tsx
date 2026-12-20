'use client'

import { useCart } from '@/stores/cart'
import { CURRENCY_META, SUPPORTED_CURRENCIES } from '@/lib/v2/money'
import type { CurrencyCode } from '@/lib/v2/types'
import {
  Select as RadixSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export function CurrencySelector({ className }: { className?: string }) {
  const currency = useCart((s) => s.currency)
  const setCurrency = useCart((s) => s.setCurrency)

  return (
    <RadixSelect value={currency} onValueChange={(v) => setCurrency(v as CurrencyCode)}>
      <SelectTrigger
        className={`border-transparent bg-transparent shadow-none hover:border-border hover:bg-secondary/60 ${className ?? ''}`}
        size="sm"
        aria-label="Changer de devise"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {SUPPORTED_CURRENCIES.map((code) => (
          <SelectItem key={code} value={code}>
            {CURRENCY_META[code].label}
          </SelectItem>
        ))}
      </SelectContent>
    </RadixSelect>
  )
}
