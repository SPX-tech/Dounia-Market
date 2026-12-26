'use client'

import { toast } from 'sonner'
import { Copy, Share } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { listingUrl, whatsappUrl } from '@/lib/share'
import type { Listing } from '@/lib/v2/types'
import { cn } from '@/lib/utils'

/** Sends a listing by WhatsApp or copies its link. `quiet` is for people who came to buy, not to share. */
export function ShareButtons({
  listing,
  quiet = false,
  className,
}: {
  listing: Pick<Listing, 'slug' | 'title' | 'price_minor' | 'currency' | 'city'>
  quiet?: boolean
  className?: string
}) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(listingUrl(listing.slug))
      toast.success('Lien copié.')
    } catch {
      toast.error("Copie impossible. Copiez l'adresse de la page depuis votre navigateur.")
    }
  }

  const shape = quiet
    ? 'h-10 flex-1 rounded-full text-[13px] font-medium text-muted-foreground hover:bg-white hover:text-foreground'
    : 'h-11 flex-1 rounded-full text-sm font-medium'

  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      <Button
        asChild
        variant={quiet ? 'ghost' : 'default'}
        className={cn(shape, !quiet && 'bg-accent text-accent-foreground hover:bg-accent/90')}
      >
        <a href={whatsappUrl(listing)} target="_blank" rel="noopener noreferrer" aria-label="Partager sur WhatsApp">
          <Share size={16} aria-hidden="true" />
          {quiet ? 'WhatsApp' : 'Partager sur WhatsApp'}
        </a>
      </Button>
      <Button
        type="button"
        variant={quiet ? 'ghost' : 'outline'}
        className={cn(shape, !quiet && 'bg-white shadow-none')}
        onClick={copy}
      >
        <Copy size={16} aria-hidden="true" />
        Copier le lien
      </Button>
    </div>
  )
}
