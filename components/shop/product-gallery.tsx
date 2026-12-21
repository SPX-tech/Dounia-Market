'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ShoppingBagIcon } from '@/components/icons'
import { cn } from '@/lib/utils'

export function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const valid = images.filter(Boolean)
  const [active, setActive] = useState(0)

  if (valid.length === 0) {
    return (
      <div className="flex aspect-[4/5] w-full items-center justify-center rounded-2xl bg-secondary text-muted-foreground sm:aspect-square">
        <ShoppingBagIcon size={40} accent="var(--accent)" aria-hidden="true" />
      </div>
    )
  }

  const current = valid[Math.min(active, valid.length - 1)]

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-secondary sm:aspect-square">
        <Image
          src={current}
          alt={title}
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
          priority
        />
      </div>

      {valid.length > 1 && (
        <div className="grid grid-cols-5 gap-2.5">
          {valid.slice(0, 5).map((img, i) => (
            <button
              key={img + i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Voir l'image ${i + 1}`}
              aria-pressed={i === active}
              className={cn(
                'relative aspect-square overflow-hidden rounded-xl bg-secondary transition-opacity',
                i === active ? 'ring-2 ring-accent ring-offset-2' : 'opacity-75 hover:opacity-100',
              )}
            >
              <Image src={img} alt="" fill sizes="20vw" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
