import type { SceneId } from '../../state/ui'
import type { MinimapDrawer } from './kit'
import { lobbyDrawer } from './lobby'

/** Stage plans add one import and one entry per scene. */
export const MINIMAP_DRAWERS: Partial<Record<SceneId, MinimapDrawer>> = {
  lobby: lobbyDrawer,
}
