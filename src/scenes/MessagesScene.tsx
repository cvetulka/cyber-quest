import { rectWorld } from '../data/layout'
import { MESSAGES } from '../data/phStages'
import { usePhPreload } from '../game/phProps'
import PlaceholderScene from './PlaceholderScene'

const world = rectWorld({
  spawn: { x: 0, z: 10.2, heading: Math.PI },
  walk: { x: 19.4, zMin: -16.9, zMax: 14.4 },
  ground: 0,
  cam: { x: 20.6, zMin: -17.6, zMax: 14.9 },
  obstacles: [],
})

/** Placeholder; the stage plan replaces this file completely. */
export default function MessagesScene() {
  usePhPreload(MESSAGES.models)
  return <PlaceholderScene world={world} label="Съобщения" />
}
