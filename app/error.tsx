'use client'

import { ErrorScreen } from '@/components/error-screen'

export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen retry={retry} />
}
