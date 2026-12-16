import { rectWorld } from '../data/layout'
import { ACADEMY_MODELS } from '../data/phDecor'
import { usePhPreload } from '../game/phProps'
import PlaceholderScene from './PlaceholderScene'

const world = rectWorld({
  spawn: { x: 0, z: 5.5, heading: Math.PI },
  walk: { x: 13.0, zMin: -11.4, zMax: 10.2 },
  ground: 0.1,
  cam: { x: 13.2, zMin: -11.8, zMax: 10.4 },
  obstacles: [],
})

/** Placeholder; the stage plan replaces this file completely. */
export default function AcademyScene() {
  usePhPreload(ACADEMY_MODELS)
  return <PlaceholderScene world={world} label="Академия" />
}
