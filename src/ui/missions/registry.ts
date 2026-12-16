import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { MissionId } from '../../state/ui'
import type { MissionProps } from './shared'

export type MissionLoader = () => Promise<{ default: ComponentType<MissionProps> }>

/** Stage plans add `N: () => import('./MissionN'),` lines. */
export const missionLoaders: Partial<Record<MissionId, MissionLoader>> = {
  1: () => import('./Mission1'),
  2: () => import('./Mission2'),
  3: () => import('./Mission3'),
  4: () => import('./Mission4'),
  5: () => import('./Mission5'),
  6: () => import('./Mission6'),
  7: () => import('./Mission7'),
  8: () => import('./Mission8'),
  9: () => import('./Mission9'),
  10: () => import('./Mission10'),
}

type CertificateProps = { onClose: () => void }

/** The Stages 4–6 plan sets this to `() => import('./Certificate')`. */
export const certificateLoader: (() => Promise<{ default: ComponentType<CertificateProps> }>) | null = null

const bodies = new Map<MissionId, LazyExoticComponent<ComponentType<MissionProps>>>()

export function missionBody(id: MissionId): LazyExoticComponent<ComponentType<MissionProps>> | null {
  const loader = missionLoaders[id]
  if (!loader) return null
  let body = bodies.get(id)
  if (!body) {
    body = lazy(loader)
    bodies.set(id, body)
  }
  return body
}

let certificate: LazyExoticComponent<ComponentType<CertificateProps>> | null = null

export function certificateBody(): LazyExoticComponent<ComponentType<CertificateProps>> | null {
  if (!certificateLoader) return null
  certificate ??= lazy(certificateLoader)
  return certificate
}
