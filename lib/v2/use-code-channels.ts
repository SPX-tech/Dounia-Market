'use client'

import { useEffect, useState } from 'react'
import { v2Auth } from './client'
import type { OtpChannel } from './types'

/** Channels on which the server can really deliver a sign-in code. Empty until known. */
export function useCodeChannels(): OtpChannel[] {
  const [channels, setChannels] = useState<OtpChannel[]>([])
  useEffect(() => {
    let active = true
    v2Auth
      .methods()
      .then((res) => active && setChannels(res.code_channels ?? []))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  return channels
}
