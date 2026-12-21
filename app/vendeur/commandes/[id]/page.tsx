'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Package,
  Truck,
  Clock,
  PackageCheck,
  MapPin,
  User,
  Phone,
  Lock,
} from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { v2Escrow, v2SellerOrders } from '@/lib/v2/client'
import type { EscrowHold, SellerSuborderNextStatus, SellerSuborderView } from '@/lib/v2/types'
import {
  FULFILLMENT_LABELS,
  LoadingRows,
  PageHeader,
  StatusBadge,
  formatCurrency,
  formatDate,
  getErrorMessage,
  parseDeliveryAddress,
} from '@/components/merchant/merchant-kit'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function MerchantOrderDetailPage() {
  const params = useParams()
  const suborderId = String(params?.id || '')
  const authStatus = useAuth((s) => s.status)

  const [suborder, setSuborder] = useState<SellerSuborderView | null>(null)
  const [escrow, setEscrow] = useState<EscrowHold | null>(null)
  const [trackingCode, setTrackingCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<SellerSuborderNextStatus | null>(null)

  useEffect(() => {
    if (authStatus !== 'authenticated' || !suborderId) return
    let active = true

    Promise.allSettled([
      v2SellerOrders.list({ limit: 100 }),
      v2Escrow.get(suborderId),
    ])
      .then(([ordersRes, escrowRes]) => {
        if (!active) return
        if (ordersRes.status === 'fulfilled') {
          const found = (ordersRes.value.suborders ?? []).find((s) => s.id === suborderId) || null
          setSuborder(found)
          if (found?.tracking_code) {
            setTrackingCode(found.tracking_code)
          }
        } else {
          toast.error(getErrorMessage(ordersRes.reason, 'Impossible de charger la sous-commande.'))
        }
        if (escrowRes.status === 'fulfilled') {
          setEscrow(escrowRes.value)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authStatus, suborderId])

  const handleTransition = async (nextStatus: SellerSuborderNextStatus) => {
    if (!suborder) return
    setUpdating(nextStatus)
    try {
      const updated = await v2SellerOrders.updateStatus(suborder.id, {
        status: nextStatus,
        tracking_code: nextStatus === 'shipped' && trackingCode.trim() ? trackingCode.trim() : undefined,
      })
      setSuborder((prev) =>
        prev
          ? {
              ...prev,
              status: updated.status,
              tracking_code: updated.tracking_code ?? prev.tracking_code,
              updated_at: updated.updated_at,
            }
          : prev,
      )
      toast.success('Statut de la sous-commande mis à jour.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Erreur lors de la mise à jour du statut.'))
    } finally {
      setUpdating(null)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <LoadingRows count={6} />
      </div>
    )
  }

  if (!suborder) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 py-12 text-center">
        <h2 className="font-display text-xl font-bold text-foreground">Sous-commande introuvable</h2>
        <p className="text-sm text-muted-foreground">
          Cette sous-commande n'existe pas ou n'est pas rattachée à votre compte vendeur.
        </p>
        <Button asChild variant="outline">
          <Link href="/vendeur/commandes">Retour aux commandes</Link>
        </Button>
      </div>
    )
  }

  const addr = parseDeliveryAddress(suborder.delivery_address)
  const items = suborder.items ?? []
  const canPrepare = suborder.status === 'paid'
  const canReady = suborder.status === 'preparing'
  const canShip = suborder.status === 'preparing' || suborder.status === 'ready_for_pickup'

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm" className="gap-1.5 text-xs text-muted-foreground">
          <Link href="/vendeur/commandes">
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour aux commandes
          </Link>
        </Button>
      </div>

      <PageHeader
        title={`Commande ${suborder.order_reference}`}
        subtitle={`Créée le ${formatDate(suborder.created_at)} | ${FULFILLMENT_LABELS[suborder.fulfillment_mode] || suborder.fulfillment_mode}`}
        action={<StatusBadge status={suborder.status} />}
      />

      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-6 md:col-span-2">
          {/* Transition Panel */}
          {(canPrepare || canReady || canShip) && (
            <div className="space-y-4 rounded-xl border border-accent/25 bg-accent/5 p-5 shadow-soft">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Truck className="h-4 w-4 text-accent" />
                  Actions de préparation et d'expédition
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Faites évoluer le statut au fur et à mesure de la préparation. L'acheteur est notifié et les fonds sous séquestre sont libérés après confirmation de livraison.
                </p>
              </div>

              {canShip && (
                <div className="space-y-1.5">
                  <Label htmlFor="tracking-code" className="text-xs">
                    Code de suivi (optionnel pour l'expédition)
                  </Label>
                  <Input
                    id="tracking-code"
                    placeholder="Ex : DM-TRK-2026-0042"
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    className="bg-card font-mono text-xs"
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {canPrepare && (
                  <Button
                    size="sm"
                    onClick={() => handleTransition('preparing')}
                    disabled={updating !== null}
                    className="gap-1.5 text-xs"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {updating === 'preparing' ? 'Mise à jour...' : 'Passer en préparation'}
                  </Button>
                )}
                {canReady && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleTransition('ready_for_pickup')}
                    disabled={updating !== null}
                    className="gap-1.5 bg-card text-xs"
                  >
                    <PackageCheck className="h-3.5 w-3.5" />
                    {updating === 'ready_for_pickup' ? 'Mise à jour...' : 'Prête au retrait'}
                  </Button>
                )}
                {canShip && (
                  <Button
                    size="sm"
                    onClick={() => handleTransition('shipped')}
                    disabled={updating !== null}
                    className="gap-1.5 text-xs"
                  >
                    <Truck className="h-3.5 w-3.5" />
                    {updating === 'shipped' ? 'Mise à jour...' : 'Marquer comme expédiée'}
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Items */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-soft">
            <h3 className="mb-4 flex items-center gap-2 font-display text-sm font-bold text-foreground">
              <Package className="h-4 w-4 text-accent" />
              Articles commandés
            </h3>

            {items.length === 0 ? (
              <p className="text-xs text-muted-foreground">Aucun article détaillé.</p>
            ) : (
              <div className="divide-y divide-border">
                {items.map((it) => (
                  <div key={it.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{it.title_snapshot}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        Quantité: {it.qty} x {formatCurrency(it.unit_price_minor, suborder.currency)}
                        {it.offer_id ? ' | Offre acceptée' : ''}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold text-foreground tabular-nums">
                      {formatCurrency(it.line_total_minor, suborder.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 space-y-2 border-t border-border pt-4 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>Sous-total articles</span>
                <span className="tabular-nums">
                  {formatCurrency(suborder.subtotal_minor, suborder.currency)}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Livraison</span>
                <span className="tabular-nums">
                  {formatCurrency(suborder.shipping_minor, suborder.currency)}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Commission plateforme</span>
                <span className="tabular-nums">
                  -{formatCurrency(suborder.commission_minor, suborder.currency)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-sm font-bold text-foreground">
                <span>Net vendeur</span>
                <span className="text-accent tabular-nums">
                  {formatCurrency(suborder.seller_net_minor, suborder.currency)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-soft">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-foreground">
              <User className="h-4 w-4 text-accent" />
              Destinataire et remise
            </h3>
            <div className="space-y-2 text-xs text-muted-foreground">
              <p className="text-sm font-medium text-foreground">
                {addr.recipientName || 'Acheteur Dounia Market'}
              </p>
              {addr.phone && (
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 shrink-0" />
                  <span>{addr.phone}</span>
                </p>
              )}
              {(addr.line || addr.city || addr.district) && (
                <p className="flex items-start gap-1.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    {addr.line && (
                      <>
                        {addr.line}
                        <br />
                      </>
                    )}
                    {[addr.district, addr.city, addr.countryCode].filter(Boolean).join(', ')}
                  </span>
                </p>
              )}
              {addr.notes && (
                <p className="rounded-lg bg-secondary/40 p-2.5 text-[11px] text-foreground">
                  Note: {addr.notes}
                </p>
              )}
              {suborder.tracking_code && (
                <p className="rounded-lg border border-border bg-secondary/30 p-2 font-mono text-[11px] text-foreground">
                  Suivi: {suborder.tracking_code}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-card p-5 shadow-soft">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-foreground">
                <Lock className="h-4 w-4 text-accent" />
                Séquestre
              </h3>
              {escrow && <StatusBadge status={escrow.status} />}
            </div>
            {escrow ? (
              <div className="space-y-1.5 text-xs text-muted-foreground">
                <div className="flex justify-between">
                  <span>Montant brut</span>
                  <span className="font-medium text-foreground tabular-nums">
                    {formatCurrency(escrow.gross_minor, escrow.currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Net vendeur</span>
                  <span className="font-medium text-foreground tabular-nums">
                    {formatCurrency(escrow.seller_net_minor, escrow.currency)}
                  </span>
                </div>
                {escrow.auto_release_at && escrow.status === 'held' && (
                  <p className="pt-1 text-[11px]">
                    Libération auto prévue: {formatDate(escrow.auto_release_at)}
                  </p>
                )}
                {escrow.released_at && (
                  <p className="pt-1 text-[11px]">Libéré le: {formatDate(escrow.released_at)}</p>
                )}
                {escrow.disputed_at && (
                  <p className="pt-1 text-[11px] text-rose-600">
                    Litige ouvert le: {formatDate(escrow.disputed_at)}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Aucun blocage séquestre actif renseigné pour cette sous-commande.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
