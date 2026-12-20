import React from 'react'
import { cn } from '@/lib/utils'
import { V2ApiError } from '@/lib/v2/client'
import { formatMinorOrDash, isSupportedCurrency } from '@/lib/v2/money'
import type { CurrencyCode } from '@/lib/v2/types'

export function formatMoney(
  amountMinor: number | null | undefined,
  currency: CurrencyCode | string = 'XAF',
): string {
  const code: CurrencyCode = isSupportedCurrency(currency) ? currency : 'XAF'
  return formatMinorOrDash(amountMinor, code)
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatShortDate(value: string | null | undefined): string {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function getInitials(displayName?: string | null, fallback = 'A'): string {
  const cleaned = (displayName || '').trim()
  if (!cleaned) return fallback
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase() || fallback
}

export function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof V2ApiError) return err.message || fallback
  if (err instanceof Error && err.message) return err.message
  return fallback
}

export function shortId(id?: string | null, len = 8): string {
  if (!id) return '-'
  if (id.length <= len + 2) return id
  return `${id.slice(0, len)}...`
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string
  subtitle?: string
  action?: React.ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  href,
}: {
  label: string
  value: React.ReactNode
  hint?: string
  icon?: React.ReactNode
  href?: string
}) {
  const inner = (
    <div
      className={cn(
        'rounded-xl border border-border bg-card p-5 shadow-soft',
        href && 'transition-colors hover:border-accent/40',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {icon && (
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
            {icon}
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-2xl font-bold tracking-tight text-foreground tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
  return href ? <a href={href}>{inner}</a> : inner
}

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  approved: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  verified: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  paid: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  delivered: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  completed: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  resolved: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  released: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  fulfilled: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  open: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  pending: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  pending_payment: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  reviewing: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
  preparing: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
  processing: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
  ready_for_pickup: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
  shipped: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25',
  held: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  suspended: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  paused: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25',
  draft: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25',
  dismissed: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25',
  none: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25',
  sold: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/25',
  banned: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  rejected: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  removed: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  disputed: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  cancelled: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  failed: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  refunded: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/25',
}

const STATUS_LABELS: Record<string, string> = {
  active: 'Actif',
  approved: 'Approuvé',
  verified: 'Vérifié',
  paid: 'Payée',
  delivered: 'Livrée',
  completed: 'Terminée',
  resolved: 'Résolu',
  released: 'Libéré',
  fulfilled: 'Expédiée',
  open: 'Ouvert',
  pending: 'En attente',
  pending_payment: 'Paiement attendu',
  reviewing: 'En cours',
  preparing: 'En préparation',
  processing: 'Traitement',
  ready_for_pickup: 'Prête au retrait',
  shipped: 'Expédiée',
  held: 'En séquestre',
  suspended: 'Suspendu',
  paused: 'En pause',
  draft: 'Brouillon',
  dismissed: 'Classé sans suite',
  none: 'Non vérifié',
  sold: 'Vendue',
  banned: 'Banni',
  rejected: 'Rejeté',
  removed: 'Retirée',
  disputed: 'Litige',
  cancelled: 'Annulée',
  failed: 'Échec',
  refunded: 'Remboursée',
}

export function StatusBadge({ status, label }: { status?: string | null; label?: string }) {
  const key = String(status || '').toLowerCase()
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap',
        STATUS_STYLES[key] || 'border-border bg-secondary text-secondary-foreground',
      )}
    >
      {label || STATUS_LABELS[key] || status || '-'}
    </span>
  )
}

export function LoadingRows({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 w-full animate-pulse rounded-lg bg-secondary/60" />
      ))}
    </div>
  )
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string
  hint?: string
  action?: React.ReactNode
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
      <p className="font-display text-lg font-semibold text-foreground">{title}</p>
      {hint && <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{hint}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}
