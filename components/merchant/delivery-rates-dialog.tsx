'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Loader2, Plus, Trash2 } from '@/components/icons'
import { getErrorMessage } from '@/components/merchant/merchant-kit'
import { Button } from '@/components/ui/button'
import { CityField } from '@/components/ui/city-field'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cityKey } from '@/lib/cities'
import { v2Stores } from '@/lib/v2/client'
import { minorToMajorInput, parseMajorToMinor } from '@/lib/v2/money'
import type { Store } from '@/lib/v2/types'

interface Row {
  id: number
  city: string
  fee: string
}

/** What a store charges to send a parcel, city by city. */
export function DeliveryRatesDialog({ store, onClose }: { store: Store; onClose: () => void }) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [nextId, setNextId] = useState(1)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    v2Stores
      .deliveryRates(store.id)
      .then(({ rates }) => {
        if (!active) return
        const loaded = (rates ?? []).map((r, id) => ({
          id,
          city: r.city,
          fee: minorToMajorInput(r.fee_minor, 'XAF'),
        }))
        setRows(loaded.length > 0 ? loaded : [{ id: 0, city: '', fee: '' }])
        setNextId(loaded.length + 1)
      })
      .catch((err) => {
        if (!active) return
        toast.error(getErrorMessage(err, 'Impossible de lire vos frais par ville.'))
        onClose()
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onClose changes at every render of the page
  }, [store.id])

  const change = (id: number, patch: Partial<Row>) =>
    setRows((prev) => (prev ?? []).map((r) => (r.id === id ? { ...r, ...patch } : r)))

  const addRow = () => {
    setRows((prev) => [...(prev ?? []), { id: nextId, city: '', fee: '' }])
    setNextId(nextId + 1)
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const filled = (rows ?? []).filter((r) => r.city.trim() || r.fee.trim())
    const seen = new Set<string>()
    for (const r of filled) {
      const key = cityKey(r.city)
      if (!key) return void toast.error('Choisissez une ville pour chaque prix.')
      if (seen.has(key)) return void toast.error(`${r.city} apparaît deux fois.`)
      if (!r.fee.trim()) return void toast.error(`Indiquez le prix pour ${r.city}. Écrivez 0 si c'est gratuit.`)
      seen.add(key)
    }
    setSaving(true)
    try {
      await v2Stores.setDeliveryRates(
        store.id,
        filled.map((r) => ({ city: r.city.trim(), fee_minor: parseMajorToMinor(r.fee, 'XAF') })),
      )
      toast.success('Frais par ville enregistrés.')
      onClose()
    } catch (err) {
      toast.error(getErrorMessage(err, "Impossible d'enregistrer vos frais par ville."))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">Frais d'expédition par ville</DialogTitle>
          <DialogDescription>
            Pour ces villes, ce prix remplace les frais d'expédition de toutes les annonces en FCFA
            de {store.name}. Il est facturé une fois par commande et vous revient en entier.
          </DialogDescription>
        </DialogHeader>
        {rows === null ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Chargement" />
          </div>
        ) : (
          <form onSubmit={save} className="space-y-4">
            <ul className="space-y-3">
              {rows.map((r) => (
                <li key={r.id} className="grid grid-cols-[1fr_7.5rem_auto] items-start gap-2">
                  <CityField id={`rate-city-${r.id}`} value={r.city} onChange={(city) => change(r.id, { city })} />
                  <Input
                    value={r.fee}
                    onChange={(e) => change(r.id, { fee: e.target.value })}
                    inputMode="numeric"
                    placeholder="FCFA"
                    aria-label={`Prix en FCFA${r.city ? ` pour ${r.city}` : ''}`}
                    className="text-right tabular-nums"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Retirer ${r.city || 'cette ligne'}`}
                    onClick={() => setRows(rows.filter((x) => x.id !== r.id))}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
            <Button type="button" variant="outline" size="sm" onClick={addRow} className="gap-1.5">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Ajouter une ville
            </Button>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Annuler
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
