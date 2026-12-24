'use client'

import { useState } from 'react'
import { Copy, Loader2, Phone, Send, Truck } from '@/components/icons'
import { toast } from 'sonner'
import { v2Deliveries } from '@/lib/v2/client'
import { formatCurrency, formatDate, getErrorMessage } from '@/components/merchant/merchant-kit'
import type { Courier, SellerSuborderView } from '@/lib/v2/types'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

/** Hands a parcel to a courier: a link to send, then who has taken it. */
export function CourierPanel({
  sub,
  open,
  onChange,
}: {
  sub: SellerSuborderView
  /** Whether the parcel can still be handed to somebody. */
  open: boolean
  onChange: (courier: Courier | undefined) => void
}) {
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null)
  const [busy, setBusy] = useState<'share' | 'withdraw' | null>(null)
  const [asking, setAsking] = useState(false)
  const courier = sub.courier
  if (!open && !courier) return null

  const cash = sub.payment_provider === 'cod'
  // During a dispute nobody new can take the parcel, but the courier still sees the address.
  const canTakeBack = open || sub.status === 'disputed'
  const total = formatCurrency(sub.subtotal_minor + sub.shipping_minor, sub.currency)

  async function share() {
    setBusy('share')
    try {
      const res = await v2Deliveries.share(sub.id)
      if (res.courier) onChange(res.courier)
      else setLink({ url: `${window.location.origin}/livraison/${res.code}`, expiresAt: res.expires_at })
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de créer le lien.'))
    } finally {
      setBusy(null)
    }
  }

  async function withdraw() {
    setBusy('withdraw')
    try {
      await v2Deliveries.withdraw(sub.id)
      setLink(null)
      setAsking(false)
      onChange(undefined)
      toast.success(courier ? 'Vous avez repris la livraison.' : 'Le lien ne marche plus.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Enregistrement impossible.'))
    } finally {
      setBusy(null)
    }
  }

  async function copy() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link.url)
      toast.success('Lien copié.')
    } catch {
      toast.error('Copie impossible. Sélectionnez le lien pour le copier.')
    }
  }

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-soft">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Truck className="h-4 w-4 text-accent" aria-hidden="true" />
        {courier ? 'Livreur' : 'Confier à un livreur'}
      </h3>

      {courier ? (
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div className="text-sm">
            <p className="font-medium text-foreground">{courier.name}</p>
            {courier.phone ? (
              <a
                href={`tel:${courier.phone}`}
                className="mt-1 inline-flex items-center gap-1.5 font-mono text-accent hover:underline"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                {courier.phone}
              </a>
            ) : (
              <p className="mt-1 text-xs text-muted-foreground">Pas de numéro sur son compte.</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              A pris la livraison le {formatDate(courier.claimed_at)}.
              {cash && open && ` Doit encaisser ${total} pour vous.`}
            </p>
          </div>
          {canTakeBack && (
            <Button type="button" size="sm" variant="outline" onClick={() => setAsking(true)}>
              Reprendre la livraison
            </Button>
          )}
        </div>
      ) : link ? (
        <div className="mt-3 space-y-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Envoyez ce lien à une seule personne de confiance : la première qui l&apos;ouvre et
            l&apos;accepte prend la livraison. Il marche jusqu&apos;au {formatDate(link.expiresAt)}.
          </p>
          <p className="select-all break-all rounded-lg bg-secondary/50 p-3 font-mono text-xs">{link.url}</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Bonjour, voici un colis à livrer pour ma boutique sur Dounia Market : ${link.url}`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                Envoyer par WhatsApp
              </a>
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={copy}>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copier
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-muted-foreground"
              onClick={withdraw}
              disabled={busy !== null}
            >
              Annuler le lien
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-1 space-y-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {cash
              ? `Envoyez-lui un lien. Il verra l'adresse, le numéro de l'acheteur et les ${total} à encaisser, puis saisira le code PIN à votre place.`
              : "Envoyez-lui un lien. Il verra l'adresse et le numéro de l'acheteur, puis saisira le code PIN à votre place."}
          </p>
          <Button type="button" size="sm" variant="outline" onClick={share} disabled={busy !== null}>
            {busy === 'share' && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            Obtenir le lien
          </Button>
        </div>
      )}

      <Dialog open={asking} onOpenChange={setAsking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reprendre la livraison ?</DialogTitle>
            <DialogDescription>
              {courier?.name} ne verra plus l&apos;adresse et ne pourra plus saisir le code PIN. Si le
              colis est déjà parti, appelez d&apos;abord.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAsking(false)}>
              Retour
            </Button>
            <Button type="button" onClick={withdraw} disabled={busy !== null}>
              {busy === 'withdraw' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Reprendre la livraison
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
