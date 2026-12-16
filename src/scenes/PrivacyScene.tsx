import { rectWorld } from '../data/layout'
import { PRIVACY } from '../data/phStages'
import { usePhPreload } from '../game/phProps'
import PlaceholderScene from './PlaceholderScene'

const world = rectWorld({
  spawn: { x: 0, z: 12.5, heading: Math.PI },
  walk: { x: 19.9, zMin: -17.0, zMax: 17.2 },
  ground: 0,
  cam: { x: 21.0, zMin: -18.0, zMax: 17.3 },
  obstacles: [],
})

/** Placeholder; the stage plan replaces this file completely. */
export default function PrivacyScene() {
  usePhPreload(PRIVACY.models)
  return <PlaceholderScene world={world} label="Поверителност" />
}
