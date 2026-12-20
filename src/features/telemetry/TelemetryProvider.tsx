import type { ReactNode } from 'react'
import { readReleaseId } from './release-id.ts'
import { TelemetryRoot } from './TelemetryRoot.tsx'

type TelemetryProviderProps = {
  children: ReactNode
}

export function TelemetryProvider({ children }: TelemetryProviderProps) {
  const releaseId = readReleaseId()
  return (
    <>
      <TelemetryRoot releaseId={releaseId} />
      {children}
    </>
  )
}
