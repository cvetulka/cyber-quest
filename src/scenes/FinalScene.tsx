import { rectWorld } from '../data/layout'
import { FINAL } from '../data/phStages'
import { usePhPreload } from '../game/phProps'
import PlaceholderScene from './PlaceholderScene'

const world = rectWorld({
  spawn: { x: 0, z: 12.5, heading: Math.PI },
  walk: { x: 20.9, zMin: -16.6, zMax: 17.0 },
  ground: 0,
  cam: { x: 21.4, zMin: -17.4, zMax: 17.8 },
  obstacles: [],
})

/** Placeholder; the stage plan replaces this file completely. */
export default function FinalScene() {
  usePhPreload(FINAL.models)
  return <PlaceholderScene world={world} label="Финал" />
}
