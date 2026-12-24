'use client'

import { useEffect, useState } from 'react'
import { v2Auth } from './client'
import type { OtpChannel } from './types'

/** Channels on which the server can really deliver a sign-in code, or null until known. */
export function useKnownCodeChannels(): OtpChannel[] | null {
  const [channels, setChannels] = useState<OtpChannel[] | null>(null)
  useEffect(() => {
    let active = true
    v2Auth
      .methods()
      .then((res) => active && setChannels(res.code_channels ?? []))
      .catch(() => active && setChannels([]))
    return () => {
      active = false
    }
  }, [])
  return channels
}

const NONE: OtpChannel[] = []

/** Same as useKnownCodeChannels, empty until known. */
export function useCodeChannels(): OtpChannel[] {
  return useKnownCodeChannels() ?? NONE
}
