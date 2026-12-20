import type { ReactNode } from 'react'
import { TelemetryRoot } from './TelemetryRoot.tsx'

type TelemetryProviderProps = {
  children: ReactNode
}

export function TelemetryProvider({ children }: TelemetryProviderProps) {
  return (
    <>
      <TelemetryRoot />
      {children}
    </>
  )
}
