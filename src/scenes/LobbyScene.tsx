import { lobbyWorld } from '../data/layout'
import { LOBBY_MODELS } from '../data/phDecor'
import { usePhPreload } from '../game/phProps'
import PlaceholderScene from './PlaceholderScene'

/** Placeholder; the lobby plan replaces this file completely. */
export default function LobbyScene() {
  usePhPreload(LOBBY_MODELS)
  return <PlaceholderScene world={lobbyWorld} label="Лоби" />
}
