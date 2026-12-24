'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  CheckCircle2,
  Clock,
  Copy,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
} from '@/components/icons'
import { toast } from 'sonner'
import { v2Orders } from '@/lib/v2/client'
import { formatMinor } from '@/lib/v2/money'
import { usePendingOrder } from '@/lib/v2/use-pending-order'
import type { HandoffPINInfo, Order } from '@/lib/v2/types'
import { useAuth } from '@/stores/auth'
import { OrderPayment } from '@/components/shop/order-payment'
import { OrderStatusBadge } from '@/components/shop/order-status-badge'
import { Button } from '@/components/ui/button'

function ConfirmationContent() {
  const params = useSearchParams()
  const authStatus = useAuth((s) => s.status)

  const orderId = params.get('orderId') || params.get('id') || ''
  const orderRefParam = params.get('ref') || params.get('orderReference') || ''

  const [order, setOrder] = useState<Order | null>(null)
  const [pins, setPins] = useState<HandoffPINInfo[]>([])
  const [loading, setLoading] = useState(Boolean(orderId))

  useEffect(() => {
    if (!orderId) {
      setLoading(false)
      return
    }
    try {
      const raw = sessionStorage.getItem(`dounia_handoff_pins:${orderId}`)
      if (raw) {
        const parsed = JSON.parse(raw) as HandoffPINInfo[]
        if (Array.isArray(parsed)) setPins(parsed)
      }
    } catch {
      // Ignore storage access errors.
    }

    if (authStatus !== 'authenticated') return

    let active = true
    setLoading(true)
    v2Orders
      .get(orderId)
      .then((res) => {
        if (active) setOrder(res)
      })
      .catch(() => {
        // Order reference may still be shown even if refresh fails.
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [orderId, authStatus])

  usePendingOrder(order, setOrder)

  async function copyPin(pin: string) {
    try {
      await navigator.clipboard.writeText(pin)
      toast.success('Code PIN copié')
    } catch {
      toast.error('Copie manuelle requise.')
    }
  }

  function clearStoredPins() {
    if (orderId) {
      try {
        sessionStorage.removeItem(`dounia_handoff_pins:${orderId}`)
      } catch {
        // Ignore.
      }
    }
    setPins([])
    toast.success('Codes masqués')
  }

  if (loading && !order && !orderRefParam) {
    return (
      <Shell>
        <Loader2 className="h-7 w-7 animate-spin text-primary" strokeWidth={1.75} aria-hidden="true" />
        <p className="mt-4 text-sm text-muted-foreground">Chargement de votre confirmation...</p>
      </Shell>
    )
  }

  if (!orderId && !orderRefParam) {
    return (
      <Shell>
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary/60 text-muted-foreground">
          <Clock className="h-7 w-7" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold tracking-tight">
          Aucune commande à confirmer
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Retrouvez l'ensemble de vos achats dans votre espace commandes.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/compte/commandes">Mes commandes</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/catalogue">Catalogue</Link>
          </Button>
        </div>
      </Shell>
    )
  }

  const displayRef = order?.reference || orderRefParam

  return (
    <Shell>
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
        <CheckCircle2 className="h-7 w-7" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h1 className="mt-5 font-display text-2xl font-bold tracking-tight">
        {order?.status === 'pending_payment' ? 'Commande enregistrée' : 'Commande confirmée'}
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        {order?.status === 'pending_payment'
          ? 'Les vendeurs préparent vos articles dès que le paiement est vérifié.'
          : order?.status === 'confirmed'
            ? `Préparez ${formatMinor(order.total_minor, order.currency)} en espèces pour la remise.`
            : 'Suivez son avancement depuis votre espace client.'}
      </p>

      {displayRef && (
        <div className="mt-5 w-full rounded-xl border border-border bg-secondary/30 p-4 text-center">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">
            Référence de commande
          </span>
          <div className="mt-1 font-mono text-lg font-bold text-foreground">{displayRef}</div>
          {order && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm">
              <OrderStatusBadge status={order.status} size="sm" />
              <span className="font-semibold tabular-nums">
                {formatMinor(order.total_minor, order.currency)}
              </span>
            </div>
          )}
        </div>
      )}

      {order?.status === 'pending_payment' && (
        <div className="mt-6 w-full">
          <OrderPayment order={order} onChange={setOrder} />
        </div>
      )}

      {/* One-time Handoff PINs */}
      {pins.length > 0 && (
        <div className="mt-6 w-full rounded-2xl border border-primary/30 bg-primary/5 p-5 text-left">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-foreground">
                {pins.length > 1 ? 'Vos codes PIN de remise' : 'Votre code PIN de remise'}
              </h2>
            </div>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Donnez ce code au vendeur ou au livreur seulement au moment de la remise, après avoir
            vérifié votre article. Vous le retrouverez dans le détail de la commande
            {order?.status === 'pending_payment' ? ' une fois le paiement confirmé.' : '.'}
          </p>

          <ul className="mt-4 space-y-2.5">
            {pins.map((item, idx) => (
              <li
                key={item.suborder_id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3"
              >
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Colis {idx + 1}
                  </p>
                  <p className="mt-0.5 font-mono text-2xl font-bold tracking-[0.3em] text-primary tabular-nums">
                    {item.pin}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => copyPin(item.pin)}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copier
                </Button>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Ne partagez jamais ce code par message.
            </span>
            <button
              type="button"
              onClick={clearStoredPins}
              className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground hover:underline"
            >
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              Masquer
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {orderId && (
          <Button asChild className="bg-accent text-accent-foreground hover:bg-accent/90">
            <Link href={`/compte/commandes/${encodeURIComponent(orderId)}`}>
              Voir le détail de la commande
            </Link>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link href="/catalogue">Continuer mes achats</Link>
        </Button>
      </div>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-page py-16 md:py-24">
      <div className="mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-border bg-card px-6 py-12 text-center shadow-soft">
        {children}
      </div>
    </div>
  )
}

export default function ConfirmationPage() {
  return (
    <Suspense
      fallback={
        <Shell>
          <Loader2 className="h-7 w-7 animate-spin text-primary" strokeWidth={1.75} aria-hidden="true" />
        </Shell>
      }
    >
      <ConfirmationContent />
    </Suspense>
  )
}
