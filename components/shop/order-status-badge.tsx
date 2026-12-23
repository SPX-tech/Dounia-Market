import { Ban, CheckCircle2, Clock, PackageCheck, ShieldAlert, Truck } from '@/components/icons'
import { cn } from '@/lib/utils'
import {
  getEscrowStatusMeta,
  getOrderStatusMeta,
  getSuborderStatusMeta,
  toneClasses,
} from './v2-labels'

export function OrderStatusBadge({
  status,
  kind = 'order',
  size = 'md',
  className,
}: {
  status: string | { key: string; label: string }
  kind?: 'order' | 'suborder' | 'escrow'
  size?: 'sm' | 'md'
  className?: string
}) {
  const code = typeof status === 'string' ? status : status.key
  const meta =
    kind === 'suborder'
      ? getSuborderStatusMeta(code)
      : kind === 'escrow'
        ? getEscrowStatusMeta(code)
        : typeof status === 'string'
          ? getOrderStatusMeta(status)
          : {
              label: status.label,
              tone: code === 'cancelled' ? ('danger' as const) : ('info' as const),
            }

  const Icon =
    meta.tone === 'danger'
      ? code === 'disputed' || code === 'frozen_dispute'
        ? ShieldAlert
        : Ban
      : meta.tone === 'success'
        ? CheckCircle2
        : meta.tone === 'warning'
          ? Clock
          : code === 'shipped'
            ? Truck
            : PackageCheck

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border font-semibold',
        size === 'sm' ? 'gap-1 px-2.5 py-0.5 text-xs' : 'gap-1.5 px-3 py-1 text-sm',
        toneClasses(meta.tone),
        className,
      )}
    >
      <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} strokeWidth={1.75} aria-hidden="true" />
      {meta.label}
    </span>
  )
}
