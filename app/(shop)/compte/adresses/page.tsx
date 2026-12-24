'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, MapPin, Pencil, Plus, Star, Trash2 } from '@/components/icons'
import { toast } from 'sonner'
import { v2Addresses } from '@/lib/v2/client'
import type { DeliveryAddress } from '@/lib/v2/types'
import { useAuth } from '@/stores/auth'
import { COUNTRY_OPTIONS } from '@/components/shop/v2-labels'
import { Button } from '@/components/ui/button'
import { CityField } from '@/components/ui/city-field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select as RadixSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

type Draft = {
  id?: string
  label: string
  recipient_name: string
  phone: string
  country_code: string
  city: string
  district: string
  address_line: string
  notes: string
  is_default: boolean
}

const EMPTY: Draft = {
  label: '',
  recipient_name: '',
  phone: '',
  country_code: 'TD',
  city: "N'Djamena",
  district: '',
  address_line: '',
  notes: '',
  is_default: false,
}

export default function AdressesPage() {
  const authStatus = useAuth((s) => s.status)
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await v2Addresses.list()
      setAddresses(res.addresses ?? [])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Impossible de charger les adresses.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true
    v2Addresses
      .list()
      .then((res) => {
        if (active) setAddresses(res.addresses ?? [])
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Impossible de charger les adresses.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [authStatus])

  function startAdd() {
    setEditing({ ...EMPTY, is_default: addresses.length === 0 })
  }

  function startEdit(a: DeliveryAddress) {
    setEditing({
      id: a.id,
      label: a.label,
      recipient_name: a.recipient_name,
      phone: a.phone,
      country_code: a.country_code || 'TD',
      city: a.city,
      district: a.district ?? '',
      address_line: a.address_line,
      notes: a.notes ?? '',
      is_default: a.is_default,
    })
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    if (
      !editing.recipient_name.trim() ||
      !editing.phone.trim() ||
      !editing.address_line.trim() ||
      !editing.city.trim()
    ) {
      toast.error("Renseignez le destinataire, le téléphone, l'adresse et la ville.")
      return
    }

    setSaving(true)
    try {
      const payload = {
        label: editing.label.trim() || editing.recipient_name.trim(),
        recipient_name: editing.recipient_name.trim(),
        phone: editing.phone.trim(),
        country_code: editing.country_code || 'TD',
        city: editing.city.trim(),
        district: editing.district.trim() || undefined,
        address_line: editing.address_line.trim(),
        notes: editing.notes.trim() || undefined,
        is_default: editing.is_default,
      }

      if (editing.id) {
        await v2Addresses.update(editing.id, payload)
        toast.success('Adresse mise à jour')
      } else {
        await v2Addresses.create(payload)
        toast.success('Adresse ajoutée')
      }
      setEditing(null)
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "L'enregistrement a échoué.")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    setSaving(true)
    try {
      await v2Addresses.remove(id)
      setAddresses((prev) => prev.filter((a) => a.id !== id))
      toast.success('Adresse supprimée')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'La suppression a échoué.')
    } finally {
      setSaving(false)
    }
  }

  async function makeDefault(id: string) {
    setSaving(true)
    try {
      await v2Addresses.update(id, { is_default: true })
      await load()
      toast.success('Adresse par défaut mise à jour')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Mise à jour impossible.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/compte"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Mon compte
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-sans text-3xl font-semibold tracking-[-0.025em]">Mes adresses</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Gérez les adresses de livraison de vos proches et vos points de retrait.
            </p>
          </div>
          {!editing && !loading && (
            <Button onClick={startAdd}>
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Ajouter
            </Button>
          )}
        </div>

        {loading || authStatus === 'idle' || authStatus === 'loading' ? (
          <div className="mt-8 space-y-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-2xl" />
            ))}
          </div>
        ) : editing ? (
          <form
            onSubmit={handleSave}
            className="mt-8 space-y-5 rounded-2xl border border-border bg-card p-6"
          >
            <h2 className="font-sans text-lg font-semibold">
              {editing.id ? "Modifier l'adresse" : 'Nouvelle adresse'}
            </h2>
            <div className="space-y-1.5">
              <Label htmlFor="addr-label">Libellé</Label>
              <Input
                id="addr-label"
                value={editing.label}
                onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                placeholder="Maison, Famille, Bureau..."
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="addr-recipient">Destinataire</Label>
                <Input
                  id="addr-recipient"
                  value={editing.recipient_name}
                  onChange={(e) => setEditing({ ...editing, recipient_name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="addr-phone">Téléphone</Label>
                <Input
                  id="addr-phone"
                  type="tel"
                  value={editing.phone}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                  placeholder="+235 66 00 00 00"
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="addr-line">Adresse complète</Label>
              <Input
                id="addr-line"
                value={editing.address_line}
                onChange={(e) => setEditing({ ...editing, address_line: e.target.value })}
                placeholder="Rue, avenue, repère..."
                required
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="addr-district">Quartier</Label>
                <Input
                  id="addr-district"
                  value={editing.district}
                  onChange={(e) => setEditing({ ...editing, district: e.target.value })}
                  placeholder="Moursal, Chagoua..."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="addr-city">Ville</Label>
                <CityField
                  id="addr-city"
                  value={editing.city}
                  onChange={(city) => setEditing({ ...editing, city: city })}
                  country={editing.country_code}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Pays</Label>
                <RadixSelect
                  value={editing.country_code}
                  onValueChange={(v) => setEditing({ ...editing, country_code: v })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRY_OPTIONS.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </RadixSelect>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="addr-notes">Instructions de livraison (optionnel)</Label>
              <Textarea
                id="addr-notes"
                rows={2}
                value={editing.notes}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                placeholder="Repère, horaire de présence..."
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm">
              <Checkbox
                checked={editing.is_default}
                onCheckedChange={(v) => setEditing({ ...editing, is_default: v === true })}
              />
              Définir comme adresse par défaut
            </label>

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setEditing(null)}
                disabled={saving}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Enregistrement
                  </>
                ) : (
                  'Enregistrer'
                )}
              </Button>
            </div>
          </form>
        ) : addresses.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-2xl bg-[#F6F7F5] px-6 py-16 text-center dark:bg-secondary/40">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-card text-secondary-foreground">
              <MapPin className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-4 font-sans text-lg font-semibold">Aucune adresse enregistrée</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Ajoutez une adresse pour accélérer vos prochaines commandes.
            </p>
            <Button className="mt-6" onClick={startAdd}>
              <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Ajouter une adresse
            </Button>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {addresses.map((a) => (
              <div
                key={a.id}
                className={cn(
                  'rounded-2xl border bg-card p-5',
                  a.is_default ? 'border-primary/40' : 'border-border',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{a.label || a.recipient_name}</p>
                      {a.is_default && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                          <Star className="h-3 w-3 fill-primary" strokeWidth={1.75} aria-hidden="true" />
                          Par défaut
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      <span className="text-foreground">{a.recipient_name}</span>
                      {a.phone ? ` - ${a.phone}` : ''}
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {[a.address_line, a.district, a.city, a.country_code]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                    {a.notes && <p className="mt-1 text-xs italic text-muted-foreground">{a.notes}</p>}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Modifier"
                      onClick={() => startEdit(a)}
                    >
                      <Pencil className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Supprimer"
                      onClick={() => handleDelete(a.id)}
                      disabled={saving}
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
                {!a.is_default && (
                  <button
                    type="button"
                    onClick={() => makeDefault(a.id)}
                    disabled={saving}
                    className="mt-3 text-sm font-medium text-primary hover:underline disabled:opacity-50"
                  >
                    Définir par défaut
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
