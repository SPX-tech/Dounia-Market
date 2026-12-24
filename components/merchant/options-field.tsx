'use client'

import { Plus, Trash2 } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { ListingVariant, ListingVariantInput } from '@/lib/v2/types'

const MAX_OPTIONS = 50

/** One option being typed. The id is missing until the listing is saved with it. */
export interface OptionDraft {
  key: number
  id?: string
  label: string
  stock: string
  /** The stock when the option was read. */
  savedStock?: string
}

let lastKey = 0
const emptyOption = (): OptionDraft => ({ key: (lastKey += 1), label: '', stock: '1' })

export const toOptionDrafts = (variants: ListingVariant[] | null | undefined): OptionDraft[] =>
  (variants ?? []).map((v) => ({ key: (lastKey += 1), id: v.id, label: v.label, stock: String(v.stock_qty), savedStock: String(v.stock_qty) }))

export const totalStock = (options: OptionDraft[]) =>
  options.reduce((sum, o) => sum + (Number.parseInt(o.stock, 10) || 0), 0)

/**
 * Reads the typed options, or throws a message for the seller. The stock of an option they did not touch is
 * left out: orders may have used some while the form was open.
 */
export function parseOptions(options: OptionDraft[]): ListingVariantInput[] {
  const seen = new Set<string>()
  return options.map((o) => {
    const label = o.label.trim().replace(/\s+/g, ' ')
    if (!label) throw new Error('Donnez un nom à chaque option, ou retirez celle qui est vide.')
    const key = label.toLowerCase()
    if (seen.has(key)) throw new Error(`L'option « ${label} » apparaît deux fois.`)
    seen.add(key)
    if (!/^\d{1,6}$/.test(o.stock.trim())) throw new Error(`Indiquez le stock de « ${label} ». Écrivez 0 s'il n'y en a plus.`)
    return { id: o.id, label, stock_qty: o.stock.trim() === o.savedStock ? undefined : Number(o.stock) }
  })
}

/** The sizes, colours or models of a listing, each with its own stock. */
export function OptionsField({
  options,
  onChange,
}: {
  options: OptionDraft[]
  onChange: (options: OptionDraft[]) => void
}) {
  const change = (key: number, patch: Partial<OptionDraft>) =>
    onChange(options.map((o) => (o.key === key ? { ...o, ...patch } : o)))

  if (options.length === 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">L'article existe en plusieurs tailles, couleurs ou modèles ?</p>
        <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => onChange([emptyOption(), emptyOption()])}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Ajouter des options
        </Button>
      </div>
    )
  }

  return (
    <fieldset className="space-y-3 border-t border-border pt-4">
      <legend className="sr-only">Options de l'article</legend>
      <div>
        <p className="text-sm font-medium text-foreground">Options</p>
        <p className="text-xs text-muted-foreground">
          L'acheteur en choisit une. Toutes ont le prix de l'annonce. Pour un prix différent, créez une autre annonce.
        </p>
      </div>
      <div className="grid grid-cols-[1fr_5.5rem_2.25rem] gap-2 text-xs text-muted-foreground" aria-hidden="true">
        <span>Nom</span>
        <span className="text-right">Stock</span>
      </div>
      <ul className="space-y-2">
        {options.map((o, i) => (
          <li key={o.key} className="grid grid-cols-[1fr_5.5rem_2.25rem] items-center gap-2">
            <Input
              value={o.label}
              maxLength={60}
              onChange={(e) => change(o.key, { label: e.target.value })}
              placeholder={i === 0 ? 'Ex : Bleu, taille M' : ''}
              aria-label={`Nom de l'option ${i + 1}`}
            />
            <Input
              value={o.stock}
              onChange={(e) => change(o.key, { stock: e.target.value })}
              inputMode="numeric"
              aria-label={`Stock de ${o.label || `l'option ${i + 1}`}`}
              className="text-right tabular-nums"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Retirer ${o.label || `l'option ${i + 1}`}`}
              onClick={() => onChange(options.filter((x) => x.key !== o.key))}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      {options.length < MAX_OPTIONS && (
        <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => onChange([...options, emptyOption()])}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Ajouter une option
        </Button>
      )}
    </fieldset>
  )
}
