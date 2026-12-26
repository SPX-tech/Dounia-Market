import React from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { getSellerLevelLabel } from '@/components/shop/v2-labels'
import { V2ApiError } from '@/lib/v2/client'
import { formatMinorOrDash, isSupportedCurrency } from '@/lib/v2/money'
import type {
  CurrencyCode,
  FulfillmentMode,
  ListingCondition,
  ListingType,
  SellerVerificationStatus,
  StoreType,
} from '@/lib/v2/types'

export function formatCurrency(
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

export function getInitials(displayName?: string | null, fallback = 'V'): string {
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

export function parseDeliveryAddress(raw: unknown): {
  recipientName: string
  phone: string
  line: string
  district: string
  city: string
  countryCode: string
  notes: string
} {
  if (!raw || typeof raw !== 'object') {
    return {
      recipientName: '',
      phone: '',
      line: '',
      district: '',
      city: '',
      countryCode: '',
      notes: '',
    }
  }
  const rec = raw as Record<string, unknown>
  const str = (keys: string[]) => {
    for (const k of keys) {
      const val = rec[k]
      if (typeof val === 'string' && val.trim()) return val.trim()
    }
    return ''
  }
  return {
    recipientName: str(['recipient_name', 'name', 'full_name']),
    phone: str(['phone', 'recipient_phone']),
    line: str(['address_line', 'address', 'line1', 'shipping_address_1']),
    district: str(['district', 'neighborhood']),
    city: str(['city', 'shipping_city']),
    countryCode: str(['country_code', 'country']),
    notes: str(['notes', 'instructions']),
  }
}

export const CONDITION_LABELS: Record<string, string> = {
  new: 'Neuf',
  like_new: 'Comme neuf',
  used: 'Occasion',
  for_parts: 'Pour pièces',
}

export const LISTING_TYPE_LABELS: Record<string, string> = {
  c2c: 'Particulier',
  b2c: 'Boutique',
}

export const FULFILLMENT_LABELS: Record<string, string> = {
  pickup: 'Retrait en main propre',
  local_delivery: 'Livraison locale',
  shipping: 'Expédition',
}

export const STORE_TYPE_LABELS: Record<string, string> = {
  personal: 'Boutique personnelle',
  business: 'Boutique professionnelle',
}

export const ALL_CONDITIONS: readonly ListingCondition[] = ['new', 'like_new', 'used', 'for_parts']
export const ALL_LISTING_TYPES: readonly ListingType[] = ['c2c', 'b2c']
export const ALL_FULFILLMENT_MODES: readonly FulfillmentMode[] = ['pickup', 'local_delivery', 'shipping']
export const ALL_STORE_TYPES: readonly StoreType[] = ['personal', 'business']

export const COUNTRY_OPTIONS = [
  { code: 'TD', label: 'Tchad (TD)' },
  { code: 'CM', label: 'Cameroun (CM)' },
  { code: 'SN', label: 'Sénégal (SN)' },
  { code: 'CI', label: "Côte d'Ivoire (CI)" },
  { code: 'FR', label: 'France (FR)' },
  { code: 'BE', label: 'Belgique (BE)' },
  { code: 'CA', label: 'Canada (CA)' },
  { code: 'US', label: 'États-Unis (US)' },
] as const

export function getVerificationSummary(status?: SellerVerificationStatus | string, tier?: number): string {
  const level = getSellerLevelLabel(tier)
  if (status === 'pending') return `${level} - dossier en examen`
  if (status === 'rejected') return `${level} - dossier refusé`
  return level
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
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-5">
      <div>
        <h1 className="font-sans text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-[28px]">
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
        'h-full rounded-2xl bg-[#F6F7F5] p-5 transition-colors dark:bg-secondary/60',
        href && 'hover:bg-[#EEF0EC] dark:hover:bg-secondary',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        {icon && (
          <span className="shrink-0 text-muted-foreground">{icon}</span>
        )}
      </div>
      <p className="mt-3 font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
  return href ? (
    <Link href={href} className="block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {inner}
    </Link>
  ) : (
    inner
  )
}

const BADGE_STYLES: Record<string, string> = {
  approved: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  active: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  verified: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  paid: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  delivered: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  completed: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  fulfilled: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  buyer_confirmed: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  auto_released: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  releasable: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  paid_out: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  confirmed: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
  pending: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  pending_payment: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  pending_capture: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  requested: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  suspended: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  preparing: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
  processing: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25',
  ready_for_pickup: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
  shipped: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25',
  partially_fulfilled: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  reserved: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  held: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  paused: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25',
  draft: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25',
  unverified: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25',
  sold: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/25',
  rejected: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  cancelled: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  disputed: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  frozen_dispute: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  removed: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  failed: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25',
  refunded: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/25',
}

const BADGE_LABELS: Record<string, string> = {
  approved: 'Approuvée',
  active: 'Active',
  verified: 'Vérifié',
  paid: 'Payée',
  delivered: 'Livrée',
  completed: 'Terminée',
  fulfilled: 'Expédiée',
  partially_fulfilled: 'Partielle',
  releasable: 'Versé au solde',
  buyer_confirmed: 'Versé au solde',
  auto_released: 'Versé au solde',
  paid_out: 'Versé au solde',
  confirmed: 'À préparer',
  pending: 'En attente',
  pending_payment: 'Paiement attendu',
  pending_capture: 'Paiement attendu',
  requested: 'Demandée',
  suspended: 'Suspendue',
  preparing: 'En préparation',
  processing: 'En cours',
  ready_for_pickup: 'Prête au retrait',
  shipped: 'Expédiée',
  reserved: 'Réservée',
  held: 'Argent bloqué',
  paused: 'En pause',
  draft: 'Brouillon',
  unverified: 'Non vérifié',
  sold: 'Vendue',
  rejected: 'Rejetée',
  cancelled: 'Annulée',
  disputed: 'Litige',
  frozen_dispute: 'Bloqué, litige',
  removed: 'Retirée',
  failed: 'Échec',
  refunded: 'Remboursée',
}

export function StatusBadge({ status, label }: { status?: string | null; label?: string }) {
  const normalized = (status || '').toLowerCase()
  const style = BADGE_STYLES[normalized] || 'border-border bg-secondary text-secondary-foreground'
  const text = label || BADGE_LABELS[normalized] || status || '-'

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap',
        style,
      )}
    >
      {text}
    </span>
  )
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string
  message: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F6F7F5] p-10 text-center dark:bg-secondary/40">
      <h3 className="font-sans text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function LoadingRows({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-2.5">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-12 w-full animate-pulse rounded-xl bg-[#F6F7F5] dark:bg-secondary/60" />
      ))}
    </div>
  )
}
