import { useMemo, useState } from 'react';
import type { GameSystem } from '../types/quiz';
import { buildExamLink } from '../utils/urlConfig';

interface GmLinkScreenProps {
  systems: GameSystem[];
  selectedSystem: GameSystem;
  tableName: string;
  onSelectSystem: (systemId: string) => void;
  onTableNameChange: (value: string) => void;
  onBack: () => void;
}

export function GmLinkScreen({
  systems,
  selectedSystem,
  tableName,
  onSelectSystem,
  onTableNameChange,
  onBack,
}: GmLinkScreenProps) {
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>(() =>
    selectedSystem.topics.map((t) => t.id),
  );
  const [copied, setCopied] = useState(false);

  const topicCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of selectedSystem.questions) {
      counts.set(q.topicId, (counts.get(q.topicId) ?? 0) + 1);
    }
    return counts;
  }, [selectedSystem]);

  const totalSelected = useMemo(() => {
    const allowed = new Set(selectedTopicIds);
    return selectedSystem.questions.filter((q) => allowed.has(q.topicId)).length;
  }, [selectedSystem, selectedTopicIds]);

  const shareUrl = useMemo(() => {
    return buildExamLink({
      systemId: selectedSystem.id,
      topicIds: selectedTopicIds,
      tableName,
    });
  }, [selectedSystem.id, selectedTopicIds, tableName]);

  const handleSystemChange = (systemId: string) => {
    onSelectSystem(systemId);
    const nextSystem = systems.find((s) => s.id === systemId) ?? systems[0];
    setSelectedTopicIds(nextSystem.topics.map((t) => t.id));
  };

  const handleToggleTopic = (topicId: string) => {
    setSelectedTopicIds((prev) =>
      prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : [...prev, topicId],
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="exam-card" aria-label="Конструктор ссылки для Ведущего">
      {systems.length > 1 && (
        <div className="system-tabs" role="tablist" aria-label="Выбор системы">
          {systems.map((sys) => (
            <button
              key={sys.id}
              type="button"
              role="tab"
              aria-selected={sys.id === selectedSystem.id}
              className={`system-tab ${sys.id === selectedSystem.id ? 'active' : ''}`}
              onClick={() => handleSystemChange(sys.id)}
            >
              {sys.name}
            </button>
          ))}
        </div>
      )}

      <div className="compact-header">
        <h2 className="system-title">Собрать экзамен для партии</h2>
        <p className="compact-meta">
          {selectedSystem.name} · {totalSelected} вопросов по ссылке
        </p>
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="gm-table-input">
          Название стола или кампании (необязательно)
        </label>
        <input
          id="gm-table-input"
          className="text-input"
          type="text"
          placeholder="Например: Подземелья по четвергам"
          value={tableName}
          onChange={(e) => onTableNameChange(e.target.value)}
          maxLength={48}
        />
      </div>

      <div className="field-group">
        <span className="field-label">Разделы в экзамене</span>
        <div className="gm-topics-grid">
          {selectedSystem.topics.map((topic) => {
            const isChecked = selectedTopicIds.includes(topic.id);
            const count = topicCounts.get(topic.id) ?? 0;
            return (
              <label
                key={topic.id}
                className={`gm-topic-chip ${isChecked ? 'selected' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleToggleTopic(topic.id)}
                />
                <span>{topic.title}</span>
                <span className="topic-count">{count}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="url-preview" title={shareUrl}>
        {shareUrl}
      </div>

      <div className="actions-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={totalSelected === 0}
          onClick={handleCopy}
        >
          {copied ? '✓ Ссылка скопирована' : 'Скопировать ссылку'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          ← Назад
        </button>
      </div>
    </section>
  );
}
