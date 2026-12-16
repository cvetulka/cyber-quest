import { rectWorld } from '../data/layout'
import { SCAMS } from '../data/phStages'
import { usePhPreload } from '../game/phProps'
import PlaceholderScene from './PlaceholderScene'

const world = rectWorld({
  spawn: { x: 0, z: 12.5, heading: Math.PI },
  walk: { x: 21.2, zMin: -17.0, zMax: 17.0 },
  ground: 0,
  cam: { x: 22.4, zMin: -18.4, zMax: 18.3 },
  obstacles: [],
})

/** Placeholder; the stage plan replaces this file completely. */
export default function ScamsScene() {
  usePhPreload(SCAMS.models)
  return <PlaceholderScene world={world} label="Измами" />
}
