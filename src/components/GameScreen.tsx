import { useMemo } from 'react';
import type { ExamTier, GameSystem, TopicMeta } from '../types/quiz';
import {
  ALL_QUESTIONS_LABEL,
  EXAM_TIERS,
  EXAM_TIER_TITLES,
  formatRussianQuestions,
  formatRussianTopics,
  getTierExamQuestionCount,
  getTopicsForTier,
} from '../utils/quizLogic';

interface GameScreenProps {
  system: GameSystem;
  onStartTierExam: (tier: ExamTier) => void;
  onStartAllQuestions: () => void;
  onStartTopic: (topicId: string) => void;
}

export function GameScreen({
  system,
  onStartTierExam,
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

  const topicsByTier = useMemo(() => {
    const grouped = new Map<ExamTier, TopicMeta[]>();
    for (const tier of EXAM_TIERS) {
      grouped.set(tier, []);
    }
    for (const topic of system.topics) {
      const list = grouped.get(topic.tier);
      if (list) {
        list.push(topic);
      }
    }
    return grouped;
  }, [system.topics]);

  const orderedTopics = useMemo(
    () => EXAM_TIERS.flatMap((tier) => topicsByTier.get(tier) ?? []),
    [topicsByTier],
  );

  const highestTierCount = getTierExamQuestionCount(system, 'advanced');
  const totalCount = system.questions.length;
  const approxAllMinutes = Math.max(2, Math.round(totalCount / 3));
  const hasAllQuestionsMode = totalCount > highestTierCount;

  return (
    <section className="exam-card game-card" aria-label={`Выбор режима: ${system.name}`}>
      <div className="game-screen-header">
        {system.coverImage && (
          <div className="game-thumb">
            <img src={system.coverImage} alt="" />
          </div>
        )}
        <h1 className="game-screen-title">{system.name}</h1>
      </div>

      <section className="game-mode-section" aria-label="Экзамены">
        <h2 className="game-section-heading">Экзамены</h2>
        <div className="tier-exam-list">
          {EXAM_TIERS.map((tier) => {
            const tierTopics = topicsByTier.get(tier) ?? [];
            if (tierTopics.length === 0) {
              return null;
            }
            const eligibleTopics = getTopicsForTier(system, tier);
            const tierExamCount = getTierExamQuestionCount(system, tier);
            const approxMinutes = Math.max(2, Math.round(tierExamCount / 3));

            let scopeLabel: string;
            if (tier === 'basic') {
              scopeLabel = tierTopics.map((t) => t.title).join(', ');
            } else if (tier === 'intermediate') {
              const hasBasicTopics = (topicsByTier.get('basic') ?? []).length > 0;
              const tierTopicNames = tierTopics.map((t) => t.title).join(', ');
              scopeLabel = hasBasicTopics
                ? `${EXAM_TIER_TITLES.basic} + ${tierTopicNames}`
                : tierTopicNames;
            } else {
              scopeLabel = 'Все разделы · сложные случаи';
            }

            return (
              <button
                key={tier}
                type="button"
                className={`tier-exam-btn tier-${tier}`}
                disabled={tierExamCount === 0}
                onClick={() => onStartTierExam(tier)}
              >
                <span className="tier-exam-head">
                  <span className="tier-exam-title">{EXAM_TIER_TITLES[tier]}</span>
                  <span className="tier-exam-meta">
                    {formatRussianTopics(eligibleTopics.length)} ·{' '}
                    {formatRussianQuestions(tierExamCount)} · ~{approxMinutes} мин
                  </span>
                </span>
                <span className="tier-exam-scope">{scopeLabel}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="game-mode-section" aria-label="Тренировка по темам">
        <h2 className="game-section-heading">Тренировка по темам</h2>
        <div className="topic-picker-grid">
          {orderedTopics.map((topic) => {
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
                <span className="topic-card-footer">
                  <span className={`topic-tier-badge tier-${topic.tier}`}>
                    {EXAM_TIER_TITLES[topic.tier]}
                  </span>
                  <span className="topic-card-count">{count} вопр.</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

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
    </section>
  );
}
