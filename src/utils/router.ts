import { GAME_SYSTEMS } from '../data/systems';

export type AppRoute =
  | { view: 'start' }
  | { view: 'game'; systemId: string }
  | { view: 'exam'; systemId: string; mode: 'full' | 'all' | 'topic'; topicId?: string };

function safeDecodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function parseRoute(hash: string, search: string): AppRoute {
  const cleaned = hash.replace(/^#?\/?/, '').trim();
  if (!cleaned) {
    if (!hash) {
      const params = new URLSearchParams(search);
      const legacySystem = params.get('system')?.trim();
      if (legacySystem && GAME_SYSTEMS.some((s) => s.id === legacySystem)) {
        return { view: 'game', systemId: legacySystem };
      }
    }
    return { view: 'start' };
  }

  const segments = cleaned.split('/').map(safeDecodeSegment).filter(Boolean);
  const [systemId, second] = segments;

  const system = GAME_SYSTEMS.find((s) => s.id === systemId);
  if (!system) {
    return { view: 'start' };
  }

  if (!second) {
    return { view: 'game', systemId: system.id };
  }

  if (second === 'full') {
    return { view: 'exam', systemId: system.id, mode: 'full' };
  }

  if (second === 'all') {
    return { view: 'exam', systemId: system.id, mode: 'all' };
  }

  if (system.topics.some((t) => t.id === second)) {
    return { view: 'exam', systemId: system.id, mode: 'topic', topicId: second };
  }

  return { view: 'game', systemId: system.id };
}

export function routeToHash(route: AppRoute): string {
  switch (route.view) {
    case 'start':
      return '#/';
    case 'game':
      return `#/${encodeURIComponent(route.systemId)}`;
    case 'exam':
      if (route.mode === 'full') {
        return `#/${encodeURIComponent(route.systemId)}/full`;
      }
      if (route.mode === 'all') {
        return `#/${encodeURIComponent(route.systemId)}/all`;
      }
      return `#/${encodeURIComponent(route.systemId)}/${encodeURIComponent(route.topicId ?? '')}`;
  }
}

export function navigateTo(route: AppRoute): void {
  const targetHash = routeToHash(route);
  if (window.location.hash !== targetHash) {
    window.location.hash = targetHash;
  }
}
