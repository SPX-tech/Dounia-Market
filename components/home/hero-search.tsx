'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function HeroSearch() {
  const router = useRouter()
  const [query, setQuery] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) {
      router.push('/catalogue')
      return
    }
    router.push(`/catalogue?q=${encodeURIComponent(trimmed)}`)
  }

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      aria-label="Rechercher sur Dounia Market"
      className="flex w-full items-center gap-2 rounded-xl border border-input bg-card p-1.5 shadow-soft transition-colors focus-within:border-accent"
    >
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center text-muted-foreground">
        <Search className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <input
        type="text"
        inputMode="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="iPhone 13, canapé, moto, chaussures..."
        aria-label="Rechercher un article ou une catégorie"
        className="h-10 min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none sm:text-[15px]"
      />
      <Button
        type="submit"
        size="sm"
        className="h-10 shrink-0 rounded-lg bg-primary px-4 font-medium text-primary-foreground hover:bg-primary/90 sm:px-5"
      >
        Rechercher
      </Button>
    </form>
  )
}
