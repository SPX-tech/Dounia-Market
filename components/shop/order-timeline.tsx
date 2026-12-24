import {
  Ban,
  Banknote,
  CheckCircle2,
  CreditCard,
  MapPin,
  Package,
  PackageCheck,
  ShieldAlert,
  Truck,
} from '@/components/icons'
import type { SuborderStatus } from '@/lib/v2/types'
import { formatDateFr } from './v2-labels'
import { cn } from '@/lib/utils'

function orderSteps(cash: boolean, pickup: boolean) {
  return [
    { key: 'pending_payment', label: 'Commande enregistrée', icon: Package },
    cash
      ? { key: 'confirmed', label: 'Confirmée, à payer à la remise', icon: Banknote }
      : { key: 'paid', label: 'Paiement confirmé', icon: CreditCard },
    { key: 'preparing', label: 'Préparation en cours', icon: PackageCheck },
    pickup
      ? { key: 'ready_for_pickup', label: 'Prête au retrait', icon: MapPin }
      : { key: 'shipped', label: 'En cours de livraison', icon: Truck },
    { key: 'delivered', label: 'Remise au destinataire', icon: CheckCircle2 },
  ]
}

function stageIndex(status: SuborderStatus): number {
  switch (status) {
    case 'pending_payment':
      return 0
    case 'confirmed':
    case 'paid':
      return 1
    case 'preparing':
      return 2
    case 'ready_for_pickup':
    case 'shipped':
      return 3
    case 'delivered':
    case 'completed':
      return 4
    default:
      return 0
  }
}

export function OrderTimeline({
  status,
  createdAt,
  deliveredAt,
  completedAt,
  cancelNote,
  cash = false,
  pickup = false,
}: {
  status: SuborderStatus | string
  createdAt?: string
  deliveredAt?: string
  completedAt?: string
  cancelNote?: string
  cash?: boolean
  pickup?: boolean
}) {
  if (status === 'cancelled' || status === 'refunded') {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
        <Ban className="mt-0.5 h-5 w-5 shrink-0 text-destructive" strokeWidth={1.75} aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-destructive">
            {status === 'refunded' ? 'Colis annulé et remboursé' : 'Colis annulé'}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {cancelNote
              ? `Motif du vendeur : ${cancelNote}`
              : 'Contactez notre support si vous avez une question sur cette commande.'}
          </p>
        </div>
      </div>
    )
  }

  if (status === 'disputed') {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" strokeWidth={1.75} aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-destructive">Litige en cours d'arbitrage</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Les fonds sont bloques sous sequestre jusqu'a la decision de l'equipe Dounia Market.
          </p>
        </div>
      </div>
    )
  }

  const currentIdx = stageIndex(status)
  const steps = orderSteps(cash, pickup)

  return (
    <ol className="space-y-0">
      {steps.map((step, i) => {
        const Icon = step.icon
        const done = i < currentIdx || status === 'completed'
        const active = i === currentIdx && status !== 'completed'
        const date =
          i === 0
            ? formatDateFr(createdAt, true)
            : i === 4
              ? formatDateFr(completedAt || deliveredAt, true)
              : ''

        return (
          <li key={step.key} className="relative flex gap-4 pb-5 last:pb-0">
            {i < steps.length - 1 && (
              <span
                className={cn(
                  'absolute left-[15px] top-8 h-[calc(100%-1rem)] w-0.5',
                  done ? 'bg-primary' : 'bg-border',
                )}
                aria-hidden="true"
              />
            )}
            <span
              className={cn(
                'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border',
                done && 'border-primary bg-primary text-primary-foreground',
                active && 'border-accent bg-accent text-accent-foreground',
                !done && !active && 'border-border bg-card text-muted-foreground',
              )}
            >
              {done ? (
                <CheckCircle2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </span>
            <div className="pt-1">
              <p
                className={cn(
                  'text-sm font-medium',
                  done || active ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {step.label}
                {active && <span className="sr-only"> (etape actuelle)</span>}
              </p>
              {date && <p className="mt-0.5 text-xs text-muted-foreground">{date}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
