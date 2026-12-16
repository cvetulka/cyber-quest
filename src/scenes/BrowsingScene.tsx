import { rectWorld } from '../data/layout'
import { BROWSING } from '../data/phStages'
import { usePhPreload } from '../game/phProps'
import PlaceholderScene from './PlaceholderScene'

const world = rectWorld({
  spawn: { x: 0, z: 12.5, heading: Math.PI },
  walk: { x: 21.2, zMin: -14.4, zMax: 17.0 },
  ground: 0,
  cam: { x: 24, zMin: -27, zMax: 19 },
  obstacles: [],
})

/** Placeholder; the stage plan replaces this file completely. */
export default function BrowsingScene() {
  usePhPreload(BROWSING.models)
  return <PlaceholderScene world={world} label="Сърфиране" />
}
