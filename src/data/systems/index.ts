import type { GameSystem } from '../../types/quiz';
import dungeonWorldRaw from './dungeon-world.json';

const dungeonWorld = dungeonWorldRaw as GameSystem;

export const GAME_SYSTEMS: GameSystem[] = [dungeonWorld];

export function getSystemById(id: string | null | undefined): GameSystem {
  if (!id) {
    return GAME_SYSTEMS[0];
  }
  return GAME_SYSTEMS.find((system) => system.id === id) ?? GAME_SYSTEMS[0];
}
