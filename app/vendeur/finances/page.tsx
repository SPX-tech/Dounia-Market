'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Wallet,
  Lock,
  Clock,
  ArrowDownLeft,
  ArrowUpRight,
  Send,
  Loader2,
} from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { createIdempotencyKey, v2Wallet } from '@/lib/v2/client'
import {
  formatMinor,
  isZeroDecimalCurrency,
  parseMajorToMinor,
  SUPPORTED_CURRENCIES,
} from '@/lib/v2/money'
import type { CurrencyCode, LedgerEntry, Payout, WalletBalance } from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  StatCard,
  StatusBadge,
  formatCurrency,
  formatDate,
  getErrorMessage,
} from '@/components/merchant/merchant-kit'
import { LEDGER_LABELS } from '@/components/shop/v2-labels'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select as UiSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const DESTINATION_TYPES = [
  { value: 'mobile_money', label: 'Mobile Money (Airtel / Moov / Orange)' },
  { value: 'bank_transfer', label: 'Virement bancaire local / international' },
  { value: 'sepa', label: 'Compte bancaire SEPA (EUR)' },
  { value: 'interac', label: 'Virement Interac (CAD)' },
] as const

const PROVIDERS = [
  { value: 'airtel_money', label: 'Airtel Money' },
  { value: 'moov_money', label: 'Moov Money' },
  { value: 'orange_money', label: 'Orange Money' },
  { value: 'manual_bank', label: 'Virement bancaire manuel' },
] as const

export default function MerchantFinancesPage() {
  const authStatus = useAuth((s) => s.status)

  const [loading, setLoading] = useState(true)
  const [balances, setBalances] = useState<WalletBalance[]>([])
  const [entries, setEntries] = useState<LedgerEntry[]>([])
  const [payouts, setPayouts] = useState<Payout[]>([])
  const [entryCurrencyFilter, setEntryCurrencyFilter] = useState<string>('ALL')

  // Payout form state + idempotency key pinned until fields change or request succeeds
  const [payoutCurrency, setPayoutCurrency] = useState<CurrencyCode>('XAF')
  const [amountInput, setAmountInput] = useState('')
  const [destinationType, setDestinationType] = useState('mobile_money')
  const [provider, setProvider] = useState('airtel_money')
  const [destinationMasked, setDestinationMasked] = useState('')
  const idempotencyKeyRef = useRef<string | null>(null)
  const [submittingPayout, setSubmittingPayout] = useState(false)

  const refreshAll = useCallback(async (currFilter: string) => {
    setLoading(true)
    const [balRes, entRes, payRes] = await Promise.allSettled([
      v2Wallet.balances(),
      v2Wallet.entries({
        currency: currFilter !== 'ALL' ? (currFilter as CurrencyCode) : undefined,
        limit: 50,
      }),
      v2Wallet.listPayouts({ limit: 50 }),
    ])
    if (balRes.status === 'fulfilled') setBalances(balRes.value.balances ?? [])
    if (entRes.status === 'fulfilled') setEntries(entRes.value.entries ?? [])
    if (payRes.status === 'fulfilled') setPayouts(payRes.value.payouts ?? [])
    if (balRes.status === 'rejected') {
      toast.error(getErrorMessage(balRes.reason, 'Impossible de charger les soldes.'))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true

    Promise.allSettled([
      v2Wallet.balances(),
      v2Wallet.entries({
        currency: entryCurrencyFilter !== 'ALL' ? (entryCurrencyFilter as CurrencyCode) : undefined,
        limit: 50,
      }),
      v2Wallet.listPayouts({ limit: 50 }),
    ])
      .then(([balRes, entRes, payRes]) => {
        if (!active) return
        if (balRes.status === 'fulfilled') setBalances(balRes.value.balances ?? [])
        if (entRes.status === 'fulfilled') setEntries(entRes.value.entries ?? [])
        if (payRes.status === 'fulfilled') setPayouts(payRes.value.payouts ?? [])
        if (balRes.status === 'rejected') {
          toast.error(getErrorMessage(balRes.reason, 'Impossible de charger le portefeuille.'))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authStatus, entryCurrencyFilter])

  const resetIdempotency = () => {
    idempotencyKeyRef.current = null
  }

  const selectedBalance = balances.find((b) => b.currency === payoutCurrency)

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!destinationMasked.trim()) {
      toast.error('Veuillez renseigner le numéro ou compte de destination.')
      return
    }

    let amountMinor: number
    try {
      amountMinor = parseMajorToMinor(amountInput, payoutCurrency)
      if (amountMinor <= 0) {
        toast.error('Le montant du retrait doit être supérieur à 0.')
        return
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Montant invalide.')
      return
    }

    if (selectedBalance && amountMinor > selectedBalance.available_minor) {
      toast.error(
        `Solde insuffisant. Disponible: ${formatMinor(selectedBalance.available_minor, payoutCurrency)}.`,
      )
      return
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createIdempotencyKey()
    }
    const requestKey = idempotencyKeyRef.current

    setSubmittingPayout(true)
    try {
      await v2Wallet.createPayout(
        {
          currency: payoutCurrency,
          amount_minor: amountMinor,
          destination_type: destinationType,
          destination_masked: destinationMasked.trim(),
          provider,
        },
        requestKey,
      )
      toast.success('Demande de retrait enregistrée.')
      setAmountInput('')
      setDestinationMasked('')
      idempotencyKeyRef.current = null
      await refreshAll(entryCurrencyFilter)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de soumettre la demande de retrait.'))
    } finally {
      setSubmittingPayout(false)
    }
  }

  let amountPreview: string | null = null
  let amountError: string | null = null
  if (amountInput.trim()) {
    try {
      amountPreview = formatMinor(parseMajorToMinor(amountInput, payoutCurrency), payoutCurrency)
    } catch (err) {
      amountError = err instanceof Error ? err.message : 'Montant invalide'
    }
  }

  const zeroDecimal = isZeroDecimalCurrency(payoutCurrency)

  return (
    <div className="space-y-8">
      <PageHeader
        title="Portefeuille et versements"
        subtitle="Soldes multi-devises, écritures du grand livre et demandes de retrait idempotentes."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshAll(entryCurrencyFilter)}
            disabled={loading}
          >
            Actualiser
          </Button>
        }
      />

      {loading ? (
        <LoadingRows count={4} />
      ) : (
        <>
          {/* Multi-currency Balances */}
          <div className="space-y-4">
            {balances.length === 0 ? (
              <div className="grid gap-4 sm:grid-cols-3">
                <StatCard
                  label="Solde disponible (XAF)"
                  value={formatMinor(0, 'XAF')}
                  hint="Prêt pour retrait"
                  icon={<Wallet className="h-5 w-5" />}
                />
                <StatCard
                  label="En séquestre (XAF)"
                  value={formatMinor(0, 'XAF')}
                  hint="Commandes en cours de livraison"
                  icon={<Lock className="h-5 w-5" />}
                />
                <StatCard
                  label="Retraits en cours (XAF)"
                  value={formatMinor(0, 'XAF')}
                  hint="En attente de validation"
                  icon={<Clock className="h-5 w-5" />}
                />
              </div>
            ) : (
              balances.map((b) => (
                <div key={b.currency} className="space-y-2">
                  <h2 className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
                    Portefeuille {b.currency}
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard
                      label={`Disponible (${b.currency})`}
                      value={formatCurrency(b.available_minor, b.currency)}
                      hint="Retirable immédiatement"
                      icon={<Wallet className="h-5 w-5" />}
                    />
                    <StatCard
                      label={`En séquestre (${b.currency})`}
                      value={formatCurrency(b.held_in_escrow_minor, b.currency)}
                      hint="Libéré après livraison confirmée"
                      icon={<Lock className="h-5 w-5" />}
                    />
                    <StatCard
                      label={`Retraits en attente (${b.currency})`}
                      value={formatCurrency(b.pending_payouts_minor, b.currency)}
                      hint="En cours de traitement"
                      icon={<Clock className="h-5 w-5" />}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Idempotent Payout Request Form */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-soft">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-foreground">
                  Demander un retrait
                </h2>
                <p className="text-xs text-muted-foreground">
                  Chaque demande dispose d'une clé d'idempotence unique pour éviter tout double débit.
                </p>
              </div>
              <span className="rounded-md border border-border bg-secondary/40 px-2 py-1 font-mono text-[10px] text-muted-foreground">
                Clé idempotente générée automatiquement
              </span>
            </div>

            <form onSubmit={handleRequestPayout} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Devise *</Label>
                <UiSelect
                  value={payoutCurrency}
                  onValueChange={(v) => {
                    setPayoutCurrency(v as CurrencyCode)
                    resetIdempotency()
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPORTED_CURRENCIES.map((cur) => (
                      <SelectItem key={cur} value={cur}>
                        {cur}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </UiSelect>
                {selectedBalance && (
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    Disponible: {formatMinor(selectedBalance.available_minor, payoutCurrency)}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="payout-amount">Montant ({payoutCurrency}) *</Label>
                <Input
                  id="payout-amount"
                  value={amountInput}
                  onChange={(e) => {
                    setAmountInput(e.target.value)
                    resetIdempotency()
                  }}
                  inputMode={zeroDecimal ? 'numeric' : 'decimal'}
                  placeholder={zeroDecimal ? 'Ex : 15000' : 'Ex : 50.00'}
                  required
                />
                {amountError ? (
                  <p className="text-[11px] text-destructive">{amountError}</p>
                ) : amountPreview ? (
                  <p className="text-[11px] font-medium text-accent tabular-nums">{amountPreview}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label>Type de destination *</Label>
                <UiSelect
                  value={destinationType}
                  onValueChange={(v) => {
                    setDestinationType(v)
                    resetIdempotency()
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DESTINATION_TYPES.map((dt) => (
                      <SelectItem key={dt.value} value={dt.value}>
                        {dt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </UiSelect>
              </div>

              <div className="space-y-1.5">
                <Label>Opérateur / Canal</Label>
                <UiSelect
                  value={provider}
                  onValueChange={(v) => {
                    setProvider(v)
                    resetIdempotency()
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROVIDERS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </UiSelect>
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                <Label htmlFor="payout-dest">Coordonnées de versement (masquées ou référence) *</Label>
                <Input
                  id="payout-dest"
                  value={destinationMasked}
                  onChange={(e) => {
                    setDestinationMasked(e.target.value)
                    resetIdempotency()
                  }}
                  placeholder="Ex : +235 66 ** ** 42 ou FR76 **** 9012"
                  required
                />
              </div>

              <div className="flex items-end">
                <Button type="submit" disabled={submittingPayout} className="w-full gap-2">
                  {submittingPayout ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Demander le retrait
                </Button>
              </div>
            </form>
          </div>

          {/* Ledger Entries Table */}
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
              <div>
                <h2 className="font-display text-base font-bold text-foreground">
                  Écritures du grand livre
                </h2>
                <p className="text-xs text-muted-foreground">
                  Historique comptable immuable de vos crédits et débits.
                </p>
              </div>
              <UiSelect
                value={entryCurrencyFilter}
                onValueChange={(v) => {
                  setLoading(true)
                  setEntryCurrencyFilter(v)
                }}
              >
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Toutes devises</SelectItem>
                  {SUPPORTED_CURRENCIES.map((cur) => (
                    <SelectItem key={cur} value={cur}>
                      {cur}
                    </SelectItem>
                  ))}
                </SelectContent>
              </UiSelect>
            </div>

            {entries.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="Aucune écriture enregistrée"
                  message="Les ventes libérées du séquestre et vos retraits apparaîtront ici."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-secondary/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Type / Référence</th>
                      <th className="px-5 py-3">Sens</th>
                      <th className="px-5 py-3 text-right">Montant</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {entries.map((entry) => {
                      const isCredit = entry.direction === 'CREDIT'
                      return (
                        <tr key={entry.id} className="hover:bg-secondary/20">
                          <td className="px-5 py-3 text-xs text-muted-foreground">
                            {formatDate(entry.created_at)}
                          </td>
                          <td className="px-5 py-3">
                            <p className="text-xs font-medium text-foreground">
                              {LEDGER_LABELS[entry.reference_type] ?? entry.reference_type}
                            </p>
                            {entry.reference_id && (
                              <p className="font-mono text-[11px] text-muted-foreground">
                                {entry.reference_id}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                isCredit
                                  ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                  : 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {isCredit ? (
                                <ArrowDownLeft className="h-3 w-3" />
                              ) : (
                                <ArrowUpRight className="h-3 w-3" />
                              )}
                              {isCredit ? 'Crédit' : 'Débit'}
                            </span>
                          </td>
                          <td
                            className={`px-5 py-3 text-right font-semibold tabular-nums ${
                              isCredit
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-foreground'
                            }`}
                          >
                            {isCredit ? '+' : '-'}
                            {formatCurrency(entry.amount_minor, entry.currency)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payout History Table */}
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-soft">
            <div className="border-b border-border p-5">
              <h2 className="font-display text-base font-bold text-foreground">
                Historique des demandes de retrait
              </h2>
              <p className="text-xs text-muted-foreground">
                Suivi des virements et transferts Mobile Money demandés.
              </p>
            </div>

            {payouts.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="Aucun retrait demandé"
                  message="Utilisez le formulaire ci-dessus dès que vous disposez d'un solde disponible."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-secondary/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Destination</th>
                      <th className="px-5 py-3">Canal</th>
                      <th className="px-5 py-3">Montant</th>
                      <th className="px-5 py-3">Statut</th>
                      <th className="px-5 py-3">Réf. prestataire</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {payouts.map((p) => (
                      <tr key={p.id} className="hover:bg-secondary/20">
                        <td className="px-5 py-3 text-xs text-muted-foreground">
                          {formatDate(p.created_at)}
                        </td>
                        <td className="px-5 py-3">
                          <p className="font-mono text-xs font-medium text-foreground">
                            {p.destination_masked}
                          </p>
                          <p className="text-[11px] text-muted-foreground">{p.destination_type}</p>
                        </td>
                        <td className="px-5 py-3 text-xs text-muted-foreground">{p.provider}</td>
                        <td className="px-5 py-3 font-semibold text-foreground tabular-nums">
                          {formatCurrency(p.amount_minor, p.currency)}
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-muted-foreground">
                          {p.provider_ref || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
