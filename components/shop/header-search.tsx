'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LocationPinIcon, Search } from '@/components/icons'
import { CHAD_CITIES } from '@/components/shop/categories-meta'
import {
  Select as RadixSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface HeaderSearchProps {
  className?: string
  compact?: boolean
}

export function HeaderSearch({ className, compact = false }: HeaderSearchProps) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [city, setCity] = useState('all')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams()
    const trimmed = query.trim()
    if (trimmed) params.set('q', trimmed)
    if (city && city !== 'all') params.set('ville', city)
    const qs = params.toString()
    router.push(qs ? `/catalogue?${qs}` : '/catalogue')
  }

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      aria-label="Rechercher sur Dounia Market"
      className={cn(
        'flex w-full min-w-0 items-center rounded-full bg-secondary transition-all duration-150 hover:bg-[#ECEEEB] focus-within:bg-background focus-within:ring-2 focus-within:ring-accent/20 focus-within:shadow-soft',
        compact ? 'h-10 pl-3.5 pr-1' : 'h-11 pl-4 pr-1.5',
        className,
      )}
    >
      <Search
        size={17}
        className="mr-2.5 shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        type="text"
        inputMode="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={compact ? 'Rechercher un article...' : 'iPhone, MacBook, baskets, canapé...'}
        aria-label="Rechercher un article ou une catégorie"
        className="h-full min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
      />
      {!compact && (
        <>
          <span className="mx-1.5 h-5 w-px shrink-0 bg-foreground/10" aria-hidden="true" />
          <RadixSelect value={city} onValueChange={setCity}>
            <SelectTrigger
              size="sm"
              aria-label="Choisir une ville"
              className="h-8 w-[150px] shrink-0 gap-1.5 rounded-full border-0 bg-transparent px-2.5 text-xs font-medium text-foreground shadow-none hover:bg-foreground/5 focus-visible:ring-0"
            >
              <LocationPinIcon size={14} accent="var(--accent)" className="shrink-0 text-muted-foreground" aria-hidden="true" />
              <SelectValue placeholder="Ville" />
            </SelectTrigger>
            <SelectContent align="end">
              {CHAD_CITIES.map((c) => (
                <SelectItem key={c.value} value={c.value} className="text-xs">
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </RadixSelect>
        </>
      )}
      <button
        type="submit"
        aria-label={compact ? 'Lancer la recherche' : undefined}
        className={cn(
          'inline-flex shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-medium text-background transition-all hover:bg-foreground/88 active:scale-95',
          compact ? 'h-8 w-8' : 'ml-1 h-8 px-4',
        )}
      >
        {compact ? <Search size={15} aria-hidden="true" /> : <span>Chercher</span>}
      </button>
    </form>
  )
}
