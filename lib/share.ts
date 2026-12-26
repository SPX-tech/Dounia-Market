import { SITE_URL } from './site'
import type { Listing } from './v2/types'
import { formatMinor } from './v2/money'

type Shared = Pick<Listing, 'slug' | 'title' | 'price_minor' | 'currency' | 'city'>

export function listingUrl(slug: string): string {
  return `${SITE_URL}/produit/${encodeURIComponent(slug)}`
}

/** Some phones show an empty box for the narrow space used on the site. */
export function sharedPrice(listing: Pick<Listing, 'price_minor' | 'currency'>): string {
  return formatMinor(listing.price_minor, listing.currency).replace(/\u202f/g, '\u00a0')
}

export function whatsappUrl(listing: Shared): string {
  const text = `${listing.title}, ${sharedPrice(listing)} à ${listing.city} : ${listingUrl(listing.slug)}`
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}

/** Photos as the API names them: year/month/id.type */
export const PHOTO_PATH = /^\d{4}\/\d{1,2}\/[\w-]+\.(?:jpe?g|png|webp)$/i

/** The light version of a photo made for link previews, or nothing when the photo is not one of ours. */
export function previewUrl(photoUrl: string | undefined): string | undefined {
  const path = photoUrl?.split('/media/')[1]
  return path && PHOTO_PATH.test(path) ? `${SITE_URL}/apercu/${path}` : undefined
}
