'use client'

import { useState } from 'react'
import { Clock, Copy, Loader2, ShieldCheck } from '@/components/icons'
import { toast } from 'sonner'
import { v2Orders } from '@/lib/v2/client'
import { formatMinor } from '@/lib/v2/money'
import type { Order } from '@/lib/v2/types'
import { formatDateFr } from '@/components/shop/v2-labels'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const SUPPORT_EMAIL = 'support@douniamarket.com'

async function copy(value: string, done: string) {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(done)
  } catch {
    toast.error('Copie impossible. Sélectionnez le texte pour le copier.')
  }
}

/**
 * What the buyer must do while an order waits for its payment. `justPaid` is true when they come back
 * from the payment page: the provider may need a moment to tell us.
 */
export function OrderPayment({
  order,
  justPaid = false,
  onChange,
}: {
  order: Order
  justPaid?: boolean
  onChange: (order: Order) => void
}) {
  const payment = order.payment_intent
  if (order.status !== 'pending_payment' || !payment) return null

  const total = formatMinor(order.total_minor, order.currency)
  const deadline = order.payment_expires_at ? formatDateFr(order.payment_expires_at, true) : ''

  if (payment.received_at || (justPaid && payment.checkout_url)) {
    return (
      <section
        aria-live="polite"
        className="w-full rounded-2xl border border-primary/25 bg-primary/5 p-5 text-left"
      >
        <h2 className="flex items-center gap-2 font-display text-base font-semibold">
          <ShieldCheck className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
          {payment.received_at ? 'Paiement reçu, vérification en cours' : 'Nous attendons la réponse de votre opérateur'}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {payment.received_at
            ? 'Vos articles restent réservés pendant la vérification. Ne payez pas une seconde fois.'
            : 'Si vous avez payé, ne payez pas une seconde fois : cette page se met à jour toute seule.'}
        </p>
        {!payment.received_at && payment.checkout_url && (
          <a
            href={payment.checkout_url}
            className="mt-3 inline-block text-sm font-medium text-foreground underline underline-offset-4"
          >
            Je n'ai pas encore payé, reprendre le paiement
          </a>
        )}
      </section>
    )
  }

  if (payment.provider !== 'manual') {
    return (
      <section className="w-full rounded-2xl border border-border bg-card p-5 text-left shadow-soft">
        <h2 className="font-display text-base font-semibold">Payer {total}</h2>
        {deadline && <Deadline date={deadline} />}
        {payment.checkout_url && (
          <Button asChild className="mt-4 w-full bg-accent text-accent-foreground hover:bg-accent/90 sm:w-auto">
            <a href={payment.checkout_url}>Payer maintenant</a>
          </Button>
        )}
      </section>
    )
  }

  const accounts = payment.pay_to ?? []
  return (
    <section className="w-full rounded-2xl border border-border bg-card p-5 text-left shadow-soft">
      <h2 className="font-display text-base font-semibold">Payer {total}</h2>
      {deadline && <Deadline date={deadline} />}
      {accounts.length > 0 ? (
        <>
          <p className="mt-4 text-sm">
            Envoyez exactement {total} sur{' '}
            {accounts.length > 1 ? "l'un de ces comptes" : 'ce compte'}, avec la référence{' '}
            <span className="font-mono font-semibold">{order.reference}</span> si votre opérateur
            demande un motif.
          </p>
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {accounts.map((account) => (
              <li
                key={`${account.name}-${account.number}`}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">{account.name}</p>
                  <p className="font-mono text-base font-semibold whitespace-nowrap tabular-nums sm:text-lg">
                    {account.number}
                  </p>
                  <p className="text-sm">
                    Au nom de <span className="font-medium">{account.holder}</span>
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={`Copier le numéro ${account.name}`}
                  onClick={() => copy(account.number.replace(/\s/g, ''), 'Numéro copié')}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden min-[420px]:inline">Copier</span>
                </Button>
              </li>
            ))}
          </ul>
          <TransferReference order={order} onChange={onChange} />
        </>
      ) : (
        <p className="mt-4 text-sm">
          Écrivez à{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Paiement de la commande ${order.reference}`)}`}
            className="font-medium underline underline-offset-4"
          >
            {SUPPORT_EMAIL}
          </a>{' '}
          pour recevoir le numéro où envoyer votre paiement.
        </p>
      )}
    </section>
  )
}

function Deadline({ date }: { date: string }) {
  return (
    <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
      <Clock className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      Avant le {date}. Passé ce délai, les articles sont remis en vente.
    </p>
  )
}

function TransferReference({ order, onChange }: { order: Order; onChange: (order: Order) => void }) {
  const known = order.payment_intent?.buyer_reference
  const [editing, setEditing] = useState(!known)
  const [value, setValue] = useState(known ?? '')
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (value.trim().length < 4) {
      toast.error('Recopiez la référence du message de confirmation.')
      return
    }
    setSaving(true)
    try {
      onChange(await v2Orders.declarePayment(order.id, value.trim()))
      setEditing(false)
      toast.success('Référence envoyée. Nous vérifions votre paiement.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "La référence n'a pas pu être envoyée.")
    } finally {
      setSaving(false)
    }
  }

  if (known && !editing) {
    return (
      <div className="mt-4 text-sm" aria-live="polite">
        <p className="font-medium">
          Nous vérifions votre paiement <span className="font-mono">{known}</span>
        </p>
        <p className="mt-1 text-muted-foreground">
          La commande passera en « Payée » dès que le compte est contrôlé. Ne payez pas une seconde
          fois.
        </p>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="mt-2 font-medium underline underline-offset-4"
        >
          Corriger la référence
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="mt-4">
      <Label htmlFor="transfer-reference">Après l'envoi, donnez la référence du transfert</Label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <Input
          id="transfer-reference"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={100}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="font-mono"
          aria-describedby="transfer-reference-hint"
        />
        <Button type="submit" disabled={saving} className="shrink-0">
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Envoyer la référence
        </Button>
      </div>
      <p id="transfer-reference-hint" className="mt-2 text-xs text-muted-foreground">
        Elle se trouve dans le message de confirmation envoyé par Airtel, Moov ou votre banque.
      </p>
    </form>
  )
}
