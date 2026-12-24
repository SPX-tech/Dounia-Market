'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Loader2, Undo2 } from '@/components/icons'
import { toast } from 'sonner'
import { v2Returns } from '@/lib/v2/client'
import { RETURN_REASON_LABELS } from '@/components/shop/v2-labels'
import { formatCurrency, getErrorMessage } from '@/components/merchant/merchant-kit'
import type { OrderReturn, SellerSuborderView } from '@/lib/v2/types'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

type Action = 'accept' | 'refuse' | 'received'

/** A buyer's request to send items back, with the seller's next decision. */
export function ReturnDecision({
  sub,
  onChange,
}: {
  sub: SellerSuborderView
  onChange: (next: OrderReturn) => void
}) {
  const [busy, setBusy] = useState<Action | null>(null)
  const [asking, setAsking] = useState<Action | null>(null)
  const [note, setNote] = useState('')
  const ret = sub.return
  if (!ret) return null

  const cash = sub.payment_provider === 'cod'
  const amount = formatCurrency(ret.amount_minor, sub.currency)

  async function run(action: Action) {
    if (!ret) return
    setBusy(action)
    try {
      const next =
        action === 'accept'
          ? await v2Returns.accept(ret.id)
          : action === 'refuse'
            ? await v2Returns.refuse(ret.id, note.trim())
            : await v2Returns.received(ret.id)
      toast.success(
        action === 'accept' ? 'Retour accepté.' : action === 'refuse' ? 'Retour refusé.' : 'Retour terminé.',
      )
      setAsking(null)
      onChange(next)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Enregistrement impossible.'))
    } finally {
      setBusy(null)
    }
  }

  const texts: Record<string, { title: string; text: string }> = {
    requested: {
      title: "L'acheteur veut rendre un article",
      text: cash
        ? `Si vous acceptez, vous lui rendrez ${amount} en espèces quand vous aurez récupéré l'article.`
        : "Si vous acceptez, l'argent à rendre est mis de côté sur votre solde jusqu'à ce que vous ayez récupéré l'article. Notre commission sur ces articles vous est rendue.",
    },
    accepted: {
      title: "En attente de l'article",
      text: cash
        ? `Rendez ${amount} à l'acheteur quand vous avez récupéré l'article, puis confirmez ici. Notre commission vous est rendue.`
        : "Confirmez quand vous avez récupéré l'article : l'acheteur est alors remboursé.",
    },
    refused: { title: 'Retour refusé', text: `Votre réponse : ${ret.note ?? ''}` },
    refunded: {
      title: 'Retour terminé',
      text: `L'acheteur récupère ${amount}. Remettez l'article en stock depuis votre annonce s'il est encore vendable.`,
    },
    cancelled: {
      title: 'Retour annulé',
      text: ret.note ? `Explication de notre équipe : ${ret.note}` : "L'acheteur a retiré sa demande.",
    },
  }
  const shown = texts[ret.status]
  if (!shown) return null
  const open = ret.status === 'requested' || ret.status === 'accepted'

  return (
    <section
      aria-label="Retour"
      className={`rounded-xl border p-5 shadow-soft ${open ? 'border-accent/25 bg-accent/5' : 'border-border bg-card'}`}
    >
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Undo2 className="h-4 w-4 text-accent" aria-hidden="true" />
        {shown.title}
      </h3>
      <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-muted-foreground">{shown.text}</p>

      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-sm">
        <dt className="text-muted-foreground">Articles</dt>
        <dd className="min-w-0 break-words">
          {(ret.items ?? []).map((it) => `${it.title_snapshot} × ${it.qty}`).join(', ')}
        </dd>
        <dt className="text-muted-foreground">Motif</dt>
        <dd className="min-w-0 break-words">{RETURN_REASON_LABELS[ret.reason] ?? ret.reason}</dd>
        <dt className="text-muted-foreground">Message</dt>
        <dd className="min-w-0 break-words">{ret.details}</dd>
        <dt className="text-muted-foreground">Remboursement</dt>
        <dd className="font-semibold tabular-nums">{amount}</dd>
      </dl>

      {open && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {ret.status === 'requested' ? (
            <>
              <Button size="sm" onClick={() => run('accept')} disabled={busy !== null}>
                {busy === 'accept' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Accepter le retour
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="bg-card"
                disabled={busy !== null}
                onClick={() => {
                  setNote('')
                  setAsking('refuse')
                }}
              >
                Refuser
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => setAsking('received')} disabled={busy !== null}>
              {cash ? "Article récupéré et argent rendu" : "J'ai récupéré l'article"}
            </Button>
          )}
          <Button asChild size="sm" variant="ghost">
            <Link href="/messages">Écrire à l&apos;acheteur</Link>
          </Button>
        </div>
      )}

      <Dialog open={asking !== null} onOpenChange={(o) => !o && setAsking(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {asking === 'refuse' ? 'Refuser le retour' : cash ? 'Confirmer le retour' : "Rembourser l'acheteur"}
            </DialogTitle>
            <DialogDescription>
              {asking === 'refuse'
                ? "L'acheteur lira votre explication. S'il n'est pas d'accord, notre équipe examinera la demande."
                : cash
                  ? `Vous confirmez avoir récupéré l'article et rendu ${amount} en espèces.`
                  : `Vous confirmez avoir récupéré l'article. L'acheteur sera remboursé de ${amount}, et vous ne pourrez plus revenir en arrière.`}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (asking) void run(asking)
            }}
            className="space-y-4"
          >
            {asking === 'refuse' && (
              <div className="space-y-1.5">
                <Label htmlFor="refusal">Votre explication</Label>
                <Textarea
                  id="refusal"
                  rows={3}
                  maxLength={500}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="L'article a été porté et lavé."
                />
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAsking(null)} disabled={busy !== null}>
                Revenir
              </Button>
              <Button
                type="submit"
                variant={asking === 'refuse' ? 'destructive' : 'default'}
                disabled={busy !== null || (asking === 'refuse' && note.trim().length < 10)}
              >
                {busy !== null && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {asking === 'refuse' ? 'Refuser le retour' : 'Confirmer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
