import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { toast } from 'sonner'
import { v2Cart, V2ApiError } from '@/lib/v2/client'
import { DEFAULT_CURRENCY, multiplyMinor, sumMinor } from '@/lib/v2/money'
import type { CartView, CurrencyCode } from '@/lib/v2/types'

/** What tells two lines apart: the listing and the chosen option. */
export interface CartLineKey {
  listingId: string
  variantId?: string
}

export const sameLine = (a: CartLineKey, b: CartLineKey) =>
  a.listingId === b.listingId && a.variantId === b.variantId

export const lineKey = (line: CartLineKey) => `${line.listingId}:${line.variantId ?? ''}`

export interface CartLineItem extends CartLineKey {
  variantLabel?: string
  sellerId?: string
  storeId?: string
  title: string
  slug?: string
  thumbnail?: string
  currency: CurrencyCode
  listPriceMinor: number
  unitPriceMinor: number
  qty: number
  lineTotalMinor: number
  stockQty?: number
  listingStatus?: string
  offerApplied: boolean
  offerId?: string
}

export interface AddCartLineInput extends CartLineKey {
  variantLabel?: string
  sellerId?: string
  storeId?: string
  title: string
  slug?: string
  thumbnail?: string
  currency?: CurrencyCode
  listPriceMinor?: number
  unitPriceMinor: number
  stockQty?: number
  listingStatus?: string
}

interface CartState {
  mode: 'guest' | 'server'
  cartId: string | null
  items: CartLineItem[]
  currency: CurrencyCode
  subtotalMinor: number
  isOpen: boolean
  loading: boolean
  error: string | null
  syncWithServer: (authenticated: boolean) => Promise<void>
  refresh: () => Promise<void>
  resetToGuest: () => void
  addItem: (item: AddCartLineInput, qty?: number) => Promise<void>
  setQty: (line: CartLineKey, qty: number) => Promise<void>
  increment: (line: CartLineKey) => Promise<void>
  decrement: (line: CartLineKey) => Promise<void>
  removeItem: (line: CartLineKey) => Promise<void>
  clear: () => Promise<void>
  open: () => void
  close: () => void
  toggle: () => void
}

function mapServerCart(view: CartView, fallbackMeta: Map<string, Partial<CartLineItem>>) {
  const items: CartLineItem[] = (view.items ?? []).map((item) => {
    const meta = fallbackMeta.get(item.listing_id)
    return {
      listingId: item.listing_id,
      variantId: item.variant_id,
      variantLabel: item.variant_label,
      sellerId: item.seller_id,
      storeId: item.store_id,
      title: item.title,
      slug: meta?.slug,
      thumbnail: meta?.thumbnail,
      currency: item.currency,
      listPriceMinor: item.list_price_minor,
      unitPriceMinor: item.unit_price_minor,
      qty: item.qty,
      lineTotalMinor: item.line_total_minor,
      stockQty: item.stock_qty,
      listingStatus: item.listing_status,
      offerApplied: item.offer_applied,
      offerId: item.offer_id,
    }
  })

  return {
    cartId: view.id,
    items,
    currency: view.currency ?? items[0]?.currency ?? DEFAULT_CURRENCY,
    subtotalMinor: view.subtotal_minor,
  }
}

function computeGuestSubtotal(items: CartLineItem[]): number {
  return sumMinor(items.map((item) => item.lineTotalMinor))
}

function buildMetaMap(items: CartLineItem[]): Map<string, Partial<CartLineItem>> {
  const map = new Map<string, Partial<CartLineItem>>()
  for (const item of items) {
    map.set(item.listingId, { slug: item.slug, thumbnail: item.thumbnail })
  }
  return map
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      mode: 'guest',
      cartId: null,
      items: [],
      currency: DEFAULT_CURRENCY,
      subtotalMinor: 0,
      isOpen: false,
      loading: false,
      error: null,

      syncWithServer: async (authenticated) => {
        if (!authenticated) {
          set({ mode: 'guest', cartId: null, loading: false, error: null })
          return
        }

        const wasGuest = get().mode === 'guest'
        const guestItems = wasGuest ? [...get().items] : []
        const metaMap = buildMetaMap(get().items)
        set({ mode: 'server', loading: true, error: null })

        // Merge any guest cart lines into the server cart once on login.
        const refused: Array<{ title: string; reason: string }> = []
        for (const { listingId, variantId, qty, title } of guestItems) {
          try {
            await v2Cart.addItem({ listing_id: listingId, variant_id: variantId, qty })
          } catch (err) {
            refused.push({ title, reason: err instanceof Error ? err.message : '' })
          }
        }
        if (refused.length > 0) {
          toast.error(
            refused.length === 1
              ? `« ${refused[0].title} » n'a pas pu rejoindre votre panier.`
              : `${refused.length} articles n'ont pas pu rejoindre votre panier.`,
            {
              description: refused.length === 1 ? refused[0].reason : refused.map((r) => r.title).join(', '),
              duration: 12_000,
            },
          )
        }

        try {
          const view = await v2Cart.get()
          set({
            ...mapServerCart(view, metaMap),
            mode: 'server',
            loading: false,
            error: null,
          })
        } catch (err) {
          const message = err instanceof V2ApiError ? err.message : 'Impossible de synchroniser le panier.'
          set({ loading: false, error: message })
        }
      },

      refresh: async () => {
        if (get().mode !== 'server') return
        const metaMap = buildMetaMap(get().items)
        set({ loading: true, error: null })
        try {
          const view = await v2Cart.get()
          set({ ...mapServerCart(view, metaMap), loading: false, error: null })
        } catch (err) {
          const message = err instanceof V2ApiError ? err.message : 'Impossible de charger le panier.'
          set({ loading: false, error: message })
        }
      },

      resetToGuest: () => {
        set({
          mode: 'guest',
          cartId: null,
          items: [],
          currency: DEFAULT_CURRENCY,
          subtotalMinor: 0,
          isOpen: false,
          loading: false,
          error: null,
        })
      },

      addItem: async (input, qty = 1) => {
        const safeQty = Math.max(1, Math.trunc(qty))
        const metaMap = buildMetaMap(get().items)
        metaMap.set(input.listingId, { slug: input.slug, thumbnail: input.thumbnail })

        if (get().mode === 'server') {
          set({ loading: true, error: null })
          try {
            const view = await v2Cart.addItem({
              listing_id: input.listingId,
              variant_id: input.variantId,
              qty: safeQty,
            })
            set({ ...mapServerCart(view, metaMap), isOpen: true, loading: false, error: null })
          } catch (err) {
            const message = err instanceof V2ApiError ? err.message : 'Ajout au panier impossible.'
            set({ loading: false, error: message })
            throw err
          }
          return
        }

        const currency = input.currency ?? get().currency ?? DEFAULT_CURRENCY
        const existing = get().items.find((i) => sameLine(i, input))
        let items: CartLineItem[]
        if (existing) {
          items = get().items.map((i) => {
            if (!sameLine(i, input)) return i
            const nextQty = i.qty + safeQty
            return {
              ...i,
              qty: nextQty,
              lineTotalMinor: multiplyMinor(i.unitPriceMinor, nextQty),
            }
          })
        } else {
          items = [
            ...get().items,
            {
              listingId: input.listingId,
              variantId: input.variantId,
              variantLabel: input.variantLabel,
              sellerId: input.sellerId,
              storeId: input.storeId,
              title: input.title,
              slug: input.slug,
              thumbnail: input.thumbnail,
              currency,
              listPriceMinor: input.listPriceMinor ?? input.unitPriceMinor,
              unitPriceMinor: input.unitPriceMinor,
              qty: safeQty,
              lineTotalMinor: multiplyMinor(input.unitPriceMinor, safeQty),
              stockQty: input.stockQty,
              listingStatus: input.listingStatus,
              offerApplied: false,
            },
          ]
        }

        set({
          items,
          currency: items[0]?.currency ?? currency,
          subtotalMinor: computeGuestSubtotal(items),
          isOpen: true,
          error: null,
        })
      },

      setQty: async (line, qty) => {
        const safeQty = Math.trunc(qty)
        if (safeQty <= 0) {
          await get().removeItem(line)
          return
        }

        const metaMap = buildMetaMap(get().items)
        if (get().mode === 'server') {
          set({ loading: true, error: null })
          try {
            const view = await v2Cart.updateItem(line.listingId, line.variantId, { qty: safeQty })
            set({ ...mapServerCart(view, metaMap), loading: false, error: null })
          } catch (err) {
            const message = err instanceof V2ApiError ? err.message : 'Mise à jour du panier impossible.'
            set({ loading: false, error: message })
            throw err
          }
          return
        }

        const items = get().items.map((i) =>
          sameLine(i, line)
            ? { ...i, qty: safeQty, lineTotalMinor: multiplyMinor(i.unitPriceMinor, safeQty) }
            : i,
        )
        set({ items, subtotalMinor: computeGuestSubtotal(items), error: null })
      },

      increment: async (line) => {
        const item = get().items.find((i) => sameLine(i, line))
        if (!item) return
        await get().setQty(line, item.qty + 1)
      },

      decrement: async (line) => {
        const item = get().items.find((i) => sameLine(i, line))
        if (!item) return
        if (item.qty <= 1) {
          await get().removeItem(line)
          return
        }
        await get().setQty(line, item.qty - 1)
      },

      removeItem: async (line) => {
        const metaMap = buildMetaMap(get().items)

        if (get().mode === 'server') {
          set({ loading: true, error: null })
          try {
            const view = await v2Cart.removeItem(line.listingId, line.variantId)
            set({ ...mapServerCart(view, metaMap), loading: false, error: null })
          } catch (err) {
            const message = err instanceof V2ApiError ? err.message : 'Suppression impossible.'
            set({ loading: false, error: message })
            throw err
          }
          return
        }

        const items = get().items.filter((i) => !sameLine(i, line))
        set({
          items,
          currency: items[0]?.currency ?? get().currency,
          subtotalMinor: computeGuestSubtotal(items),
          error: null,
        })
      },

      clear: async () => {
        if (get().mode === 'server') {
          const lines = get().items
          set({ loading: true, error: null })
          try {
            let lastView: CartView | null = null
            for (const line of lines) {
              lastView = await v2Cart.removeItem(line.listingId, line.variantId)
            }
            if (lastView) {
              set({ ...mapServerCart(lastView, new Map()), loading: false, error: null })
            } else {
              set({ items: [], subtotalMinor: 0, loading: false, error: null })
            }
          } catch (err) {
            const message = err instanceof V2ApiError ? err.message : 'Impossible de vider le panier.'
            set({ loading: false, error: message })
          }
          return
        }

        set({ items: [], subtotalMinor: 0, error: null })
      },

      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      toggle: () => set({ isOpen: !get().isOpen }),
    }),
    {
      name: 'dounia_market_cart_v2',
      partialize: (s) => ({
        items: s.mode === 'guest' ? s.items : [],
        currency: s.currency,
        subtotalMinor: s.mode === 'guest' ? s.subtotalMinor : 0,
      }),
    },
  ),
)

export const selectItemCount = (s: CartState) => s.items.reduce((sum, item) => sum + item.qty, 0)
export const selectSubtotalMinor = (s: CartState) => s.subtotalMinor
