import type { GameSystem } from '../../types/quiz';
import dungeonWorldRaw from './dungeon-world.json';
import dungeonWorld2Raw from './dungeon-world-2.json';
import swordWorld1Raw from './sword-world-1.json';

const dungeonWorld = dungeonWorldRaw as GameSystem;
const swordWorld1 = swordWorld1Raw as GameSystem;
const dungeonWorld2 = dungeonWorld2Raw as GameSystem;

export const GAME_SYSTEMS: GameSystem[] = [
  dungeonWorld,
  swordWorld1,
  dungeonWorld2,
];

export function getSystemById(id: string | null | undefined): GameSystem {
  if (!id) {
    return GAME_SYSTEMS[0];
  }
  return GAME_SYSTEMS.find((system) => system.id === id) ?? GAME_SYSTEMS[0];
}
