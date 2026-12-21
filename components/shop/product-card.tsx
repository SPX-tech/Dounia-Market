'use client'

import Link from 'next/link'
import Image from 'next/image'
import {
  LocationPinIcon,
  PlusAddIcon,
  ShoppingBagIcon,
  StarFavoriteIcon,
  WishlistIcon,
} from '@/components/icons'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { formatMinor, formatRatingFromBp } from '@/lib/v2/money'
import type { ListingSummary } from '@/lib/v2/types'
import { useCart } from '@/stores/cart'
import { useFavorites } from '@/stores/favorites'
import { getConditionLabel, getListingStatusLabel, getListingTypeLabel } from './v2-labels'

export function ProductCard({ listing }: { listing: ListingSummary }) {
  const addItem = useCart((s) => s.addItem)
  const toggleFav = useFavorites((s) => s.toggle)
  const isFav = useFavorites((s) => s.items.some((i) => i.listing_id === listing.id))

  const href = `/produit/${encodeURIComponent(listing.slug || listing.id)}`
  const image = listing.primary_media?.public_url || ''
  const available = listing.status === 'active' && listing.stock_qty > 0
  const hasRating = listing.seller.rating_count > 0

  async function add() {
    if (!available) return
    try {
      await addItem({
        listingId: listing.id,
        sellerId: listing.seller_id,
        storeId: listing.store_id,
        title: listing.title,
        slug: listing.slug,
        thumbnail: image || undefined,
        currency: listing.currency,
        listPriceMinor: listing.price_minor,
        unitPriceMinor: listing.price_minor,
        stockQty: listing.stock_qty,
        listingStatus: listing.status,
      })
      toast.success('Ajouté au panier', { description: listing.title })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ajout au panier impossible.')
    }
  }

  async function fav() {
    try {
      await toggleFav({
        listing_id: listing.id,
        title: listing.title,
        slug: listing.slug,
        price_minor: listing.price_minor,
        currency: listing.currency,
        status: listing.status,
        city: listing.city,
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Mise à jour des favoris impossible.')
    }
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/25">
      <div className="relative">
        <Link href={href} className="block aspect-square overflow-hidden bg-secondary/50">
          {image ? (
            <Image
              src={image}
              alt={listing.title}
              width={480}
              height={480}
              className={cn(
                'h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]',
                !available && 'opacity-60 grayscale',
              )}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <ShoppingBagIcon size={30} accent="var(--accent)" aria-hidden="true" />
            </div>
          )}
        </Link>

        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
          {!available && (
            <span className="rounded-md bg-foreground/90 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-background">
              {getListingStatusLabel(listing.status)}
            </span>
          )}
          <span className="rounded-md border border-border bg-card/95 px-2 py-0.5 text-[10px] font-medium text-foreground">
            {getConditionLabel(listing.condition)}
          </span>
        </div>

        <button
          type="button"
          aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          aria-pressed={isFav}
          onClick={fav}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card/95 text-muted-foreground transition-colors hover:text-foreground"
        >
          <WishlistIcon
            size={17}
            color={isFav ? 'var(--accent)' : undefined}
            accent={isFav ? 'var(--accent)' : undefined}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-3.5">
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-medium text-muted-foreground">
          <span className="truncate">
            {listing.category?.name || getListingTypeLabel(listing.listing_type)}
          </span>
          {listing.is_negotiable && (
            <span className="shrink-0 rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent">
              Négociable
            </span>
          )}
        </div>

        <Link href={href} className="font-medium leading-snug text-foreground transition-colors hover:text-accent">
          <h3 className="line-clamp-2 min-h-[2.4rem] text-[13px] sm:text-sm">{listing.title}</h3>
        </Link>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
          {listing.city && (
            <span className="inline-flex items-center gap-1">
              <LocationPinIcon size={13} aria-hidden="true" />
              {listing.city}
            </span>
          )}
          {hasRating && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums">
              <StarFavoriteIcon size={13} accent="var(--accent)" aria-hidden="true" />
              {formatRatingFromBp(listing.seller.rating_avg_bp)}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="font-mono text-[15px] font-semibold tracking-tight tabular-nums text-foreground">
            {formatMinor(listing.price_minor, listing.currency)}
          </span>

          {available ? (
            <button
              type="button"
              aria-label={`Ajouter ${listing.title} au panier`}
              onClick={add}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground transition-colors hover:bg-accent/90 active:scale-95"
            >
              <PlusAddIcon size={16} bold aria-hidden="true" />
            </button>
          ) : (
            <Link href={href} className="text-xs font-medium text-accent hover:underline">
              Voir
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}
