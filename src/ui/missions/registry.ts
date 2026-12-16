import type { MissionId } from '../../state/ui';

export const missionLoaders: Partial<Record<MissionId, () => Promise<unknown>>> = {};
