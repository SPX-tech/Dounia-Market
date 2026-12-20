import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v2Cart, V2ApiError } from '@/lib/v2/client'
import { DEFAULT_CURRENCY, formatMinor, multiplyMinor, sumMinor } from '@/lib/v2/money'
import type { CartView, CurrencyCode } from '@/lib/v2/types'

export interface CartLineItem {
  listingId: string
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

export interface AddCartLineInput {
  listingId: string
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
  setQty: (listingId: string, qty: number) => Promise<void>
  increment: (listingId: string) => Promise<void>
  decrement: (listingId: string) => Promise<void>
  removeItem: (listingId: string) => Promise<void>
  clear: () => Promise<void>
  setCurrency: (currency: CurrencyCode) => void
  open: () => void
  close: () => void
  toggle: () => void
  format: (amountMinor: number, currency?: CurrencyCode) => string
}

function mapServerCart(view: CartView, fallbackMeta: Map<string, Partial<CartLineItem>>) {
  const items: CartLineItem[] = (view.items ?? []).map((item) => {
    const meta = fallbackMeta.get(item.listing_id)
    return {
      listingId: item.listing_id,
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
        if (guestItems.length > 0) {
          for (const guestItem of guestItems) {
            try {
              await v2Cart.addItem({ listing_id: guestItem.listingId, qty: guestItem.qty })
            } catch {
              // Skip unavailable or incompatible guest items and load canonical cart.
            }
          }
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
            const view = await v2Cart.addItem({ listing_id: input.listingId, qty: safeQty })
            set({ ...mapServerCart(view, metaMap), isOpen: true, loading: false, error: null })
          } catch (err) {
            const message = err instanceof V2ApiError ? err.message : 'Ajout au panier impossible.'
            set({ loading: false, error: message })
            throw err
          }
          return
        }

        const currency = input.currency ?? get().currency ?? DEFAULT_CURRENCY
        const existing = get().items.find((i) => i.listingId === input.listingId)
        let items: CartLineItem[]
        if (existing) {
          items = get().items.map((i) => {
            if (i.listingId !== input.listingId) return i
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

      setQty: async (listingId, qty) => {
        const safeQty = Math.trunc(qty)
        if (safeQty <= 0) {
          await get().removeItem(listingId)
          return
        }

        const metaMap = buildMetaMap(get().items)
        if (get().mode === 'server') {
          set({ loading: true, error: null })
          try {
            const view = await v2Cart.updateItem(listingId, { qty: safeQty })
            set({ ...mapServerCart(view, metaMap), loading: false, error: null })
          } catch (err) {
            const message = err instanceof V2ApiError ? err.message : 'Mise a jour du panier impossible.'
            set({ loading: false, error: message })
            throw err
          }
          return
        }

        const items = get().items.map((i) =>
          i.listingId === listingId
            ? { ...i, qty: safeQty, lineTotalMinor: multiplyMinor(i.unitPriceMinor, safeQty) }
            : i,
        )
        set({ items, subtotalMinor: computeGuestSubtotal(items), error: null })
      },

      increment: async (listingId) => {
        const item = get().items.find((i) => i.listingId === listingId)
        if (!item) return
        await get().setQty(listingId, item.qty + 1)
      },

      decrement: async (listingId) => {
        const item = get().items.find((i) => i.listingId === listingId)
        if (!item) return
        if (item.qty <= 1) {
          await get().removeItem(listingId)
          return
        }
        await get().setQty(listingId, item.qty - 1)
      },

      removeItem: async (listingId) => {
        const metaMap = buildMetaMap(get().items)
        metaMap.delete(listingId)

        if (get().mode === 'server') {
          set({ loading: true, error: null })
          try {
            const view = await v2Cart.removeItem(listingId)
            set({ ...mapServerCart(view, metaMap), loading: false, error: null })
          } catch (err) {
            const message = err instanceof V2ApiError ? err.message : 'Suppression impossible.'
            set({ loading: false, error: message })
            throw err
          }
          return
        }

        const items = get().items.filter((i) => i.listingId !== listingId)
        set({
          items,
          currency: items[0]?.currency ?? get().currency,
          subtotalMinor: computeGuestSubtotal(items),
          error: null,
        })
      },

      clear: async () => {
        if (get().mode === 'server') {
          const listingIds = get().items.map((i) => i.listingId)
          set({ loading: true, error: null })
          try {
            let lastView: CartView | null = null
            for (const listingId of listingIds) {
              lastView = await v2Cart.removeItem(listingId)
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

      setCurrency: (currency) => set({ currency }),
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      toggle: () => set({ isOpen: !get().isOpen }),
      format: (amountMinor, currency) => formatMinor(amountMinor, currency ?? get().currency),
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
