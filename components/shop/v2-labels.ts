import type {
  EscrowStatus,
  FulfillmentMode,
  ListingCondition,
  ListingStatus,
  ListingType,
  OrderStatus,
  SellerVerificationStatus,
  SuborderStatus,
} from '@/lib/v2/types'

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

export const LISTING_STATUS_LABELS: Record<string, string> = {
  draft: 'Brouillon',
  active: 'Disponible',
  paused: 'En pause',
  reserved: 'Réservé',
  sold: 'Vendu',
  removed: 'Retiré',
}

export const FULFILLMENT_LABELS: Record<string, string> = {
  pickup: 'Retrait sur place',
  delivery: 'Livraison',
  local_delivery: 'Livraison locale',
  shipping: 'Expédition',
}

export const VERIFICATION_LABELS: Record<string, string> = {
  none: 'Standard',
  pending: 'Vérification en cours',
  verified: 'Vendeur vérifié',
  rejected: 'Refusé',
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }
> = {
  pending_payment: { label: 'En attente de paiement', tone: 'warning' },
  paid: { label: 'Payée', tone: 'info' },
  partially_fulfilled: { label: 'Partiellement livrée', tone: 'info' },
  fulfilled: { label: 'Expédiée / Livrée', tone: 'info' },
  completed: { label: 'Terminée', tone: 'success' },
  cancelled: { label: 'Annulée', tone: 'danger' },
  refunded: { label: 'Remboursée', tone: 'danger' },
}

export const SUBORDER_STATUS_META: Record<
  string,
  { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }
> = {
  pending_payment: { label: 'En attente de paiement', tone: 'warning' },
  paid: { label: 'Payée', tone: 'info' },
  preparing: { label: 'En préparation', tone: 'info' },
  ready_for_pickup: { label: 'Prête au retrait', tone: 'info' },
  shipped: { label: 'Expédiée', tone: 'info' },
  delivered: { label: 'Livrée', tone: 'success' },
  completed: { label: 'Terminée', tone: 'success' },
  cancelled: { label: 'Annulée', tone: 'danger' },
  disputed: { label: 'En litige', tone: 'danger' },
  refunded: { label: 'Remboursée', tone: 'danger' },
}

export const ESCROW_STATUS_META: Record<
  string,
  { label: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }
> = {
  held: { label: 'Fonds bloqués (séquestre)', tone: 'warning' },
  released: { label: 'Fonds libérés', tone: 'success' },
  refunded: { label: 'Remboursé', tone: 'danger' },
  disputed: { label: 'Litige ouvert', tone: 'danger' },
}

export const COUNTRY_OPTIONS = [
  { code: 'TD', label: 'Tchad' },
  { code: 'FR', label: 'France' },
  { code: 'BE', label: 'Belgique' },
  { code: 'CH', label: 'Suisse' },
  { code: 'CA', label: 'Canada' },
  { code: 'US', label: 'États-Unis' },
  { code: 'CM', label: 'Cameroun' },
  { code: 'SN', label: 'Sénégal' },
  { code: 'CI', label: "Côte d'Ivoire" },
  { code: 'GA', label: 'Gabon' },
] as const

export function getConditionLabel(condition: ListingCondition | string): string {
  return CONDITION_LABELS[condition] ?? condition
}

export function getListingTypeLabel(listingType: ListingType | string): string {
  return LISTING_TYPE_LABELS[listingType] ?? listingType
}

export function getListingStatusLabel(status: ListingStatus | string): string {
  return LISTING_STATUS_LABELS[status] ?? status
}

export function getFulfillmentLabel(mode: FulfillmentMode | string): string {
  return FULFILLMENT_LABELS[mode] ?? mode
}

export function getVerificationLabel(status: SellerVerificationStatus | string): string {
  return VERIFICATION_LABELS[status] ?? status
}

export function getOrderStatusMeta(status: OrderStatus | string) {
  return ORDER_STATUS_META[status] ?? { label: status, tone: 'neutral' as const }
}

export function getSuborderStatusMeta(status: SuborderStatus | string) {
  return SUBORDER_STATUS_META[status] ?? { label: status, tone: 'neutral' as const }
}

export function getEscrowStatusMeta(status: EscrowStatus | string) {
  return ESCROW_STATUS_META[status] ?? { label: status, tone: 'neutral' as const }
}

export function toneClasses(tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger'): string {
  switch (tone) {
    case 'success':
      return 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
    case 'info':
      return 'border-primary/20 bg-primary/10 text-primary'
    case 'warning':
      return 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400'
    case 'danger':
      return 'border-destructive/20 bg-destructive/10 text-destructive'
    default:
      return 'border-border bg-secondary text-secondary-foreground'
  }
}

export function formatDateFr(value?: string | null, withTime = false): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date)
}

export function formatTimeFr(value?: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function safeInternalPath(raw?: string | null, fallback = '/compte'): string {
  if (!raw) return fallback
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback
  }
  return trimmed
}

export function formatDeliveryAddressSummary(raw: unknown): {
  recipient?: string
  phone?: string
  lines: string[]
  notes?: string
} {
  if (!raw || typeof raw !== 'object') {
    return { lines: [] }
  }
  const obj = raw as Record<string, unknown>
  const recipient = typeof obj.recipient_name === 'string' ? obj.recipient_name : undefined
  const phone = typeof obj.phone === 'string' ? obj.phone : undefined
  const notes = typeof obj.notes === 'string' ? obj.notes : undefined
  const addressLine = typeof obj.address_line === 'string' ? obj.address_line : undefined
  const district = typeof obj.district === 'string' ? obj.district : undefined
  const city = typeof obj.city === 'string' ? obj.city : undefined
  const countryCode = typeof obj.country_code === 'string' ? obj.country_code : undefined
  const loc = [district, city, countryCode].filter(Boolean).join(', ')
  const lines = [addressLine, loc].filter((s): s is string => Boolean(s && s.trim()))
  return { recipient, phone, lines, notes }
}
