'use client'

import Link from 'next/link'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ALL_FULFILLMENT_MODES, FULFILLMENT_LABELS } from '@/components/merchant/merchant-kit'
import { CURRENCY_META, isZeroDecimalCurrency, parseMajorToMinor } from '@/lib/v2/money'
import type { CurrencyCode, FulfillmentMode } from '@/lib/v2/types'
import { cn } from '@/lib/utils'

export interface DeliveryFeeInputs {
  local_delivery: string
  shipping: string
}

const FEE_FIELDS = [
  { mode: 'local_delivery', label: 'Frais de livraison locale' },
  { mode: 'shipping', label: "Frais d'expédition" },
] as const

/** Reads the fee of each selected mode. An empty field means free delivery. Throws on an invalid amount. */
export function parseDeliveryFees(
  modes: FulfillmentMode[],
  fees: DeliveryFeeInputs,
  currency: CurrencyCode,
) {
  const read = (mode: keyof DeliveryFeeInputs) =>
    modes.includes(mode) && fees[mode].trim() ? parseMajorToMinor(fees[mode], currency) : 0
  return {
    local_delivery_fee_minor: read('local_delivery'),
    shipping_fee_minor: read('shipping'),
  }
}

export function FulfillmentFields({
  modes,
  fees,
  currency,
  onToggleMode,
  onFeesChange,
}: {
  modes: FulfillmentMode[]
  fees: DeliveryFeeInputs
  currency: CurrencyCode
  onToggleMode: (mode: FulfillmentMode, checked: boolean) => void
  onFeesChange: (fees: DeliveryFeeInputs) => void
}) {
  const paidModes = FEE_FIELDS.filter((f) => modes.includes(f.mode))

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Modes de remise proposés *</Label>
        <div className="grid gap-3 sm:grid-cols-3">
          {ALL_FULFILLMENT_MODES.map((mode) => {
            const checked = modes.includes(mode)
            return (
              <label
                key={mode}
                className={cn(
                  'flex cursor-pointer items-center gap-2.5 rounded-xl border p-3.5 text-sm font-medium transition-colors',
                  checked
                    ? 'border-accent bg-accent/5 text-foreground'
                    : 'border-border bg-background text-muted-foreground hover:bg-secondary/30',
                )}
              >
                <Checkbox checked={checked} onCheckedChange={(v) => onToggleMode(mode, v === true)} />
                <span>{FULFILLMENT_LABELS[mode]}</span>
              </label>
            )
          })}
        </div>
      </div>

      {paidModes.length > 0 && (
        <div className="space-y-2">
          <div className="grid gap-4 sm:grid-cols-2">
            {paidModes.map((f) => (
              <div key={f.mode} className="space-y-1.5">
                <Label htmlFor={`fee-${f.mode}`}>
                  {f.label} ({CURRENCY_META[currency].label})
                </Label>
                <Input
                  id={`fee-${f.mode}`}
                  value={fees[f.mode]}
                  onChange={(e) => onFeesChange({ ...fees, [f.mode]: e.target.value })}
                  inputMode={isZeroDecimalCurrency(currency) ? 'numeric' : 'decimal'}
                  placeholder="0"
                />
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Laissez vide pour offrir la livraison. Si un client commande plusieurs de vos articles,
            seul le montant le plus élevé est facturé. Ces frais vous reviennent en entier.
            {modes.includes('local_delivery') && ' La livraison locale se limite à la ville de l\'annonce.'}
            {modes.includes('shipping') && currency === 'XAF' && (
              <>
                {' '}
                Pour un prix différent selon la ville, ouvrez « Frais par ville » dans{' '}
                <Link href="/vendeur/parametres" className="font-medium text-foreground underline underline-offset-4">
                  Ma boutique
                </Link>
                .
              </>
            )}
          </p>
        </div>
      )}
    </div>
  )
}
