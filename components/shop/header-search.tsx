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
        'flex w-full min-w-0 items-center rounded-lg border border-input bg-background transition-colors focus-within:border-accent focus-within:bg-card',
        compact ? 'h-10 p-1' : 'h-10 p-0.5',
        className,
      )}
    >
      {compact && (
        <span className="inline-flex h-8 w-9 shrink-0 items-center justify-center text-muted-foreground">
          <Search size={17} aria-hidden="true" />
        </span>
      )}
      <input
        type="text"
        inputMode="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={compact ? 'Rechercher un article...' : 'Rechercher un téléphone, véhicule, vêtement...'}
        aria-label="Rechercher un article ou une catégorie"
        className={cn(
          'h-8 min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none',
          !compact && 'pl-3.5',
        )}
      />
      {!compact && (
        <>
          <span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden="true" />
          <RadixSelect value={city} onValueChange={setCity}>
            <SelectTrigger
              size="sm"
              aria-label="Choisir une ville"
              className="h-8 w-[156px] shrink-0 gap-1.5 border-0 bg-transparent px-2.5 text-xs font-medium text-foreground shadow-none hover:bg-secondary/70 focus-visible:ring-0"
            >
              <LocationPinIcon size={15} accent="var(--accent)" className="shrink-0 text-muted-foreground" aria-hidden="true" />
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
        aria-label="Lancer la recherche"
        className={cn(
          'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-primary text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 active:scale-95',
          compact ? 'h-8 w-8' : 'h-[34px] px-4',
        )}
      >
        {compact ? <Search size={15} aria-hidden="true" /> : <span>Chercher</span>}
      </button>
    </form>
  )
}
