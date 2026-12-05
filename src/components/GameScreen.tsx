import { useMemo } from 'react';
import type { GameSystem } from '../types/quiz';
import {
  ALL_QUESTIONS_LABEL,
  FULL_EXAM_LABEL,
  formatRussianQuestions,
  getFullExamQuestionCount,
} from '../utils/quizLogic';

interface GameScreenProps {
  system: GameSystem;
  onStartFullExam: () => void;
  onStartAllQuestions: () => void;
  onStartTopic: (topicId: string) => void;
}

export function GameScreen({
  system,
  onStartFullExam,
  onStartAllQuestions,
  onStartTopic,
}: GameScreenProps) {
  const topicCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of system.questions) {
      counts.set(q.topicId, (counts.get(q.topicId) ?? 0) + 1);
    }
    return counts;
  }, [system.questions]);

  const fullExamCount = getFullExamQuestionCount(system);
  const approxMinutes = Math.max(2, Math.round(fullExamCount / 3));
  const totalCount = system.questions.length;
  const approxAllMinutes = Math.max(2, Math.round(totalCount / 3));
  const hasAllQuestionsMode = totalCount > fullExamCount;

  return (
    <section className="exam-card game-card" aria-label={`Выбор темы: ${system.name}`}>
      <div className="game-screen-header">
        {system.coverImage && (
          <div className="game-thumb">
            <img src={system.coverImage} alt={system.name} />
          </div>
        )}
        <h1 className="game-screen-title">{system.name}</h1>
      </div>

      <div className="exam-modes-row">
        <button
          type="button"
          className="exam-full-btn"
          disabled={fullExamCount === 0}
          onClick={onStartFullExam}
        >
          <span className="exam-full-title">{FULL_EXAM_LABEL}</span>
          <span className="exam-full-meta">
            {formatRussianQuestions(fullExamCount)} · ~{approxMinutes} мин
          </span>
        </button>

        {hasAllQuestionsMode && (
          <button
            type="button"
            className="exam-all-btn"
            onClick={onStartAllQuestions}
          >
            <span className="exam-all-title">{ALL_QUESTIONS_LABEL}</span>
            <span className="exam-all-meta">
              {formatRussianQuestions(totalCount)} · ~{approxAllMinutes} мин
            </span>
          </button>
        )}
      </div>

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
