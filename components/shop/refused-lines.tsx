'use client'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useCart } from '@/stores/cart'

/** Articles a visitor had chosen before signing in and that their account's cart refused. Stays until closed. */
export function RefusedLines({ className }: { className?: string }) {
  const refused = useCart((s) => s.refused)
  const dismiss = useCart((s) => s.dismissRefused)
  if (refused.length === 0) return null

  return (
    <div role="status" className={cn('rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950', className)}>
      <p className="font-semibold">
        {refused.length === 1
          ? "Un article choisi avant de vous connecter n'est pas dans votre panier."
          : `${refused.length} articles choisis avant de vous connecter ne sont pas dans votre panier.`}
      </p>
      <ul className="mt-1.5 space-y-1">
        {refused.map((line, i) => (
          <li key={i} className="break-words">
            {line.title} : {line.reason}
          </li>
        ))}
      </ul>
      <Button type="button" variant="link" size="sm" className="mt-1 h-auto p-0 text-amber-950 underline" onClick={dismiss}>
        J&apos;ai compris
      </Button>
    </div>
  )
}
