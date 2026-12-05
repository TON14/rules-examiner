import { useMemo, useState } from 'react';
import type { GameSystem } from '../types/quiz';
import { formatRussianTopics } from '../utils/quizLogic';

interface StartScreenProps {
  systems: GameSystem[];
  onSelectSystem: (systemId: string) => void;
}

function getInitialLetter(name: string): string {
  const first = name.trim().charAt(0).toUpperCase();
  return first || '#';
}

export function StartScreen({ systems, onSelectSystem }: StartScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});

  const sortedSystems = useMemo(
    () => [...systems].sort((a, b) => a.name.localeCompare(b.name, 'ru')),
    [systems],
  );

  const groupedSystems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = sortedSystems.filter(
      (sys) => !query || sys.name.toLowerCase().includes(query),
    );

    const groups = new Map<string, GameSystem[]>();
    for (const sys of filtered) {
      const letter = getInitialLetter(sys.name);
      const list = groups.get(letter) ?? [];
      list.push(sys);
      groups.set(letter, list);
    }
    return Array.from(groups.entries());
  }, [sortedSystems, searchQuery]);

  return (
    <section className="exam-card start-card" aria-label="Каталог игр">
      <div className="catalog-toolbar">
        <div className="search-field-wrap">
          <input
            type="search"
            className="text-input search-input"
            aria-label="Поиск правил"
            placeholder="Поиск правил..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              aria-label="Очистить поиск"
              onClick={() => setSearchQuery('')}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {groupedSystems.length === 0 ? (
        <div className="empty-catalog">
          <span>Ничего не найдено</span>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setSearchQuery('')}
          >
            Сбросить
          </button>
        </div>
      ) : (
        <div className="alpha-groups">
          {groupedSystems.map(([letter, items]) => (
            <div key={letter} className="alpha-group">
              <h2 className="alpha-heading">{letter}</h2>
              <div className="system-picker-grid">
                {items.map((sys) => {
                  const count = sys.questions.length;
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      className="system-card-btn"
                      onClick={() => onSelectSystem(sys.id)}
                    >
                      <div className="system-card-cover">
                        {sys.coverImage && !failedCovers[sys.id] ? (
                          <img
                            src={sys.coverImage}
                            alt=""
                            loading="lazy"
                            onError={() =>
                              setFailedCovers((prev) => ({
                                ...prev,
                                [sys.id]: true,
                              }))
                            }
                          />
                        ) : (
                          <div className="system-card-cover-fallback">
                            {getInitialLetter(sys.name)}
                          </div>
                        )}
                      </div>
                      <div className="system-card-body">
                        <span className="system-card-name">{sys.name}</span>
                        <span className="system-card-meta">
                          {formatRussianTopics(sys.topics.length)} · {count} вопр.
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
