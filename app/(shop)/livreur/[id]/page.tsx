'use client'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, Phone } from '@/components/icons'
import { toast } from 'sonner'
import { v2Deliveries } from '@/lib/v2/client'
import { formatMinor } from '@/lib/v2/money'
import type { Delivery } from '@/lib/v2/types'
import { useAuth } from '@/stores/auth'
import {
  DELIVERY_OVER_STATUSES,
  formatDateFr,
  formatDeliveryAddressSummary,
} from '@/components/shop/v2-labels'
import { OrderStatusBadge } from '@/components/shop/order-status-badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'

export default function LivraisonDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const authStatus = useAuth((s) => s.status)
  const [delivery, setDelivery] = useState<Delivery | null>(null)
  const [error, setError] = useState('')
  const [pin, setPin] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true
    v2Deliveries
      .get(id)
      .then((d) => active && setDelivery(d))
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Réessayez dans un instant.')
      })
    return () => {
      active = false
    }
  }, [authStatus, id])

  async function confirm(e: React.FormEvent) {
    e.preventDefault()
    if (pin.length !== 6) return
    setSending(true)
    try {
      setDelivery(await v2Deliveries.confirm(id, pin))
      setPin('')
      toast.success('Livraison terminée.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Code PIN refusé.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/livreur"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Mes livraisons
        </Link>

        {error ? (
          <>
            <h1 className="mt-3 font-sans text-2xl font-semibold tracking-[-0.02em]">
              Livraison introuvable
            </h1>
            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
              {error} Le vendeur a peut-être repris ce colis : appelez-le avant de le livrer.
            </p>
          </>
        ) : !delivery ? (
          <div className="mt-6 space-y-4">
            <Skeleton className="h-10 w-2/3 rounded-xl" />
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-40 rounded-2xl" />
          </div>
        ) : (
          <DeliveryDetails delivery={delivery}>
            <form onSubmit={confirm} className="mt-8 border-t border-border pt-6">
              <Label htmlFor="pin" className="font-sans text-lg font-semibold">
                Code PIN de l&apos;acheteur
              </Label>
              <p id="pin-help" className="mt-1 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
                {delivery.collect_minor > 0
                  ? "Laissez l'acheteur vérifier le colis, encaissez, puis demandez-lui son code à 6 chiffres."
                  : "Laissez l'acheteur vérifier le colis, puis demandez-lui son code à 6 chiffres."}
              </p>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <Input
                  id="pin"
                  aria-describedby="pin-help"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="h-12 font-mono text-xl tracking-[0.3em] sm:w-52"
                />
                <Button type="submit" size="lg" className="h-12" disabled={sending || pin.length !== 6}>
                  {sending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Terminer la livraison
                </Button>
              </div>
            </form>
          </DeliveryDetails>
        )}
      </div>
    </div>
  )
}

function DeliveryDetails({ delivery: d, children }: { delivery: Delivery; children: React.ReactNode }) {
  const over = DELIVERY_OVER_STATUSES.has(d.status)
  const address = formatDeliveryAddressSummary(d.address)
  const amount = formatMinor(d.collect_minor, d.currency)

  return (
    <>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-sans text-3xl font-semibold tracking-[-0.025em]">
            {d.city ? `Colis pour ${d.city}` : 'Colis à livrer'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Commande <span className="font-mono">{d.order_reference}</span>
          </p>
        </div>
        <OrderStatusBadge status={d.status} kind="suborder" />
      </div>

      {d.status === 'completed' ? (
        <p className="mt-6 rounded-2xl bg-primary/5 p-5 text-sm leading-relaxed">
          Livraison terminée le {formatDateFr(d.completed_at, true)}.
          {d.collect_minor > 0 && ` Vous avez encaissé ${amount} pour ${d.store_name}.`}
        </p>
      ) : over ? (
        <p className="mt-6 rounded-2xl bg-destructive/5 p-5 text-sm leading-relaxed">
          Cette commande est annulée. Si vous avez le colis, rendez-le au vendeur.
        </p>
      ) : d.status === 'disputed' ? (
        <p className="mt-6 rounded-2xl bg-destructive/5 p-5 text-sm leading-relaxed">
          L&apos;acheteur a ouvert un litige. Appelez le vendeur avant de continuer.
        </p>
      ) : (
        <div className="mt-6 rounded-2xl bg-[var(--brand-dark)] p-6 text-white">
          <p className="text-sm text-white/75">
            {d.collect_minor > 0 ? 'À encaisser en espèces' : 'Déjà payé'}
          </p>
          <p className="mt-1 font-mono text-3xl font-semibold tabular-nums">
            {d.collect_minor > 0 ? amount : "N'encaissez rien"}
          </p>
        </div>
      )}

      <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
        {!over && (
          <div>
            <dt className="text-sm text-muted-foreground">Destinataire</dt>
            <dd className="mt-1 space-y-0.5">
              <p className="font-semibold">{address.recipient || 'Acheteur'}</p>
              {address.lines.map((line) => (
                <p key={line} className="text-sm">
                  {line}
                </p>
              ))}
              {address.notes && <p className="text-sm text-muted-foreground">{address.notes}</p>}
              {address.phone && <CallLink phone={address.phone} who="l'acheteur" />}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-sm text-muted-foreground">Vendeur</dt>
          <dd className="mt-1">
            <p className="font-semibold">{d.store_name}</p>
            {d.seller_phone && <CallLink phone={d.seller_phone} who="le vendeur" />}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-sm text-muted-foreground">Contenu</dt>
          <dd>
            <ul className="mt-1 space-y-1 text-sm">
              {d.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>

      {!over && d.status !== 'disputed' && children}
    </>
  )
}

function CallLink({ phone, who }: { phone: string; who: string }) {
  return (
    <a
      href={`tel:${phone.replace(/[^\d+]/g, '')}`}
      aria-label={`Appeler ${who} au ${phone}`}
      className="mt-2 inline-flex min-h-11 items-center gap-2 font-mono text-sm font-semibold text-accent hover:underline"
    >
      <Phone className="h-4 w-4" aria-hidden="true" />
      {phone}
    </a>
  )
}
