import { useMemo } from 'react';
import type { GameSystem } from '../types/quiz';
import { formatRussianQuestions } from '../utils/quizLogic';

interface GameScreenProps {
  system: GameSystem;
  onStartFullExam: () => void;
  onStartTopic: (topicId: string) => void;
}

export function GameScreen({
  system,
  onStartFullExam,
  onStartTopic,
}: GameScreenProps) {
  const topicCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of system.questions) {
      counts.set(q.topicId, (counts.get(q.topicId) ?? 0) + 1);
    }
    return counts;
  }, [system.questions]);

  const totalCount = system.questions.length;
  const approxMinutes = Math.max(2, Math.round(totalCount / 3));

  return (
    <section className="exam-card game-card" aria-label={`Выбор темы: ${system.name}`}>
      <div className="game-screen-header">
        {system.coverImage && (
          <div className="game-thumb">
            <img src={system.coverImage} alt={system.name} />
          </div>
        )}
        <h2 className="game-screen-title">{system.name}</h2>
      </div>

      <button
        type="button"
        className="exam-full-btn"
        disabled={totalCount === 0}
        onClick={onStartFullExam}
      >
        <span className="exam-full-title">Полный экзамен</span>
        <span className="exam-full-meta">
          {formatRussianQuestions(totalCount)} · ~{approxMinutes} мин
        </span>
      </button>

      <div className="topic-picker-grid">
        {system.topics.map((topic) => {
          const count = topicCounts.get(topic.id) ?? 0;
          return (
            <button
              key={topic.id}
              type="button"
              className="topic-card-btn"
              disabled={count === 0}
              onClick={() => onStartTopic(topic.id)}
            >
              <span className="topic-card-title">{topic.title}</span>
              <span className="topic-card-count">{count} вопр.</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
