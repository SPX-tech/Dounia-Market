import { cn } from '@/lib/utils'

interface BrandMarkProps {
  className?: string
  compact?: boolean
  inverted?: boolean
}

export function BrandMark({ className, compact = false, inverted = false }: BrandMarkProps) {
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-2.5', className)}>
      <svg
        data-brand-logo="true"
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-7 w-7 shrink-0"
        stroke="#C9872B"
        strokeWidth="7"
        strokeLinecap="round"
      >
        <g transform="rotate(-30 50 50)">
          <path d="M 21 20 Q 50 45 79 20" />
          <path d="M 9 35 Q 50 60 91 35" />
          <path d="M 5 50 Q 50 75 95 50" />
          <path d="M 9 65 Q 50 90 91 65" />
          <path d="M 21 80 Q 50 105 79 80" />
        </g>
      </svg>
      {!compact && (
        <span className="whitespace-nowrap text-[17px] leading-none tracking-[-0.02em]">
          <span
            className={cn(
              'font-semibold',
              inverted ? 'text-white' : 'text-[#111A31] dark:text-foreground',
            )}
          >
            Dounia
          </span>
          <span
            className={cn(
              'font-normal',
              inverted ? 'text-white/75' : 'text-[#111A31]/70 dark:text-muted-foreground',
            )}
          >
            {' '}
            Market
          </span>
        </span>
      )}
    </span>
  )
}
