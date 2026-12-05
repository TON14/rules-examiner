import { useMemo, useState } from 'react';
import type { GameSystem } from '../types/quiz';
import { buildExamLink } from '../utils/urlConfig';

interface StartScreenProps {
  systems: GameSystem[];
  selectedSystem: GameSystem;
  selectedTopicIds: string[];
  playerName: string;
  tableName: string;
  shuffleQuestions: boolean;
  isFromGmLink: boolean;
  onSelectSystem: (systemId: string) => void;
  onToggleTopic: (topicId: string) => void;
  onPlayerNameChange: (value: string) => void;
  onTableNameChange: (value: string) => void;
  onToggleShuffle: (value: boolean) => void;
  onStartExam: () => void;
}

export function StartScreen({
  systems,
  selectedSystem,
  selectedTopicIds,
  playerName,
  tableName,
  shuffleQuestions,
  isFromGmLink,
  onSelectSystem,
  onToggleTopic,
  onPlayerNameChange,
  onTableNameChange,
  onToggleShuffle,
  onStartExam,
}: StartScreenProps) {
  const [isGmPanelOpen, setIsGmPanelOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const topicQuestionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const question of selectedSystem.questions) {
      counts.set(question.topicId, (counts.get(question.topicId) ?? 0) + 1);
    }
    return counts;
  }, [selectedSystem]);

  const totalSelectedQuestions = useMemo(() => {
    const selectedSet = new Set(selectedTopicIds);
    return selectedSystem.questions.filter((q) => selectedSet.has(q.topicId)).length;
  }, [selectedSystem, selectedTopicIds]);

  const shareUrl = useMemo(() => {
    return buildExamLink({
      systemId: selectedSystem.id,
      topicIds: selectedTopicIds,
      tableName,
    });
  }, [selectedSystem.id, selectedTopicIds, tableName]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="exam-card" aria-label="Настройка экзамена">
      {systems.length > 1 && (
        <div className="system-tabs" role="tablist" aria-label="Выбор игровой системы">
          {systems.map((sys) => (
            <button
              key={sys.id}
              type="button"
              role="tab"
              aria-selected={sys.id === selectedSystem.id}
              className={`system-tab ${sys.id === selectedSystem.id ? 'active' : ''}`}
              onClick={() => onSelectSystem(sys.id)}
            >
              {sys.name}
            </button>
          ))}
        </div>
      )}

      <div className="system-header">
        <div>
          <p className="section-label">Экзаменационный билет</p>
          <h2 className="system-title">{selectedSystem.name}</h2>
          <p className="system-tagline">{selectedSystem.tagline}</p>
          {selectedSystem.rulesUrl && (
            <p className="rules-link-row">
              Освежить память перед тестом:{' '}
              <a
                href={selectedSystem.rulesUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {selectedSystem.rulesLinkLabel ?? 'Открыть правила'} ↗
              </a>
            </p>
          )}
        </div>
        <span className="dice-pill">
          {selectedSystem.diceNotation} · {selectedSystem.edition}
        </span>
      </div>

      {isFromGmLink && (
        <div className="gm-banner" role="status">
          <strong>Приглашение от Ведущего:</strong>{' '}
          {tableName.trim()
            ? `вас ждут за столом «${tableName.trim()}». Набор разделов уже предзаполнен.`
            : 'набор разделов экзамена уже настроен вашим Ведущим.'}
        </div>
      )}

      <div className="field-group">
        <label className="field-label" htmlFor="player-name-input">
          Имя игрока или персонажа (для удостоверения, необязательно)
        </label>
        <input
          id="player-name-input"
          className="text-input"
          type="text"
          placeholder="Например: Торин Железный Кулак"
          value={playerName}
          onChange={(e) => onPlayerNameChange(e.target.value)}
          maxLength={48}
        />
      </div>

      <div className="field-group">
        <span className="field-label">
          Разделы правил ({totalSelectedQuestions} вопросов выбрано)
        </span>
        <div className="topics-grid">
          {selectedSystem.topics.map((topic) => {
            const isChecked = selectedTopicIds.includes(topic.id);
            const count = topicQuestionCounts.get(topic.id) ?? 0;
            return (
              <label
                key={topic.id}
                className={`topic-option ${isChecked ? 'selected' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleTopic(topic.id)}
                />
                <div>
                  <div className="topic-title-row">
                    <span>{topic.title}</span>
                    <span className="topic-count">{count} вопр.</span>
                  </div>
                  <p className="topic-desc">{topic.description}</p>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      <label className="inline-toggle">
        <input
          type="checkbox"
          checked={shuffleQuestions}
          onChange={(e) => onToggleShuffle(e.target.checked)}
        />
        <span>Перемешивать порядок вопросов</span>
      </label>

      <div className="actions-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={totalSelectedQuestions === 0}
          onClick={onStartExam}
        >
          Начать экзамен ({totalSelectedQuestions})
        </button>
      </div>

      <div className="gm-panel">
        <button
          type="button"
          className="gm-panel-summary"
          aria-expanded={isGmPanelOpen}
          onClick={() => setIsGmPanelOpen((prev) => !prev)}
        >
          <span>{isGmPanelOpen ? '▾' : '▸'}</span>
          <span>Режим Ведущего: собрать ссылку для своей партии</span>
        </button>

        {isGmPanelOpen && (
          <div className="gm-panel-body">
            <label className="field-label" htmlFor="table-name-input">
              Название стола или кампании (необязательно)
            </label>
            <input
              id="table-name-input"
              className="text-input"
              type="text"
              placeholder="Например: Поход в Глубокие Чертоги (четверг)"
              value={tableName}
              onChange={(e) => onTableNameChange(e.target.value)}
              maxLength={48}
            />
            <div className="url-preview" title={shareUrl}>
              {shareUrl}
            </div>
            <div className="actions-row">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={selectedTopicIds.length === 0}
                onClick={handleCopyLink}
              >
                {copied ? '✓ Ссылка скопирована' : 'Скопировать ссылку для игроков'}
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="muted-note">
        Новые вопросы и другие НРИ-системы добавляются через JSON-файлы в{' '}
        <code>src/data/systems/</code> — без изменения интерфейса.
      </p>
    </section>
  );
}
