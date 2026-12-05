import type {
  GameSystem,
  Question,
  QuizAnswerRecord,
  VerdictTier,
} from '../types/quiz';

export const FULL_EXAM_LABEL = 'Экзамен на допуск';
export const ALL_QUESTIONS_LABEL = 'Марафон (все вопросы)';

export interface TopicScore {
  topicId: string;
  title: string;
  correct: number;
  total: number;
  percent: number;
  tone: VerdictTier['tone'];
}

export interface QuizEvaluation {
  correctCount: number;
  totalCount: number;
  percent: number;
  verdict: VerdictTier;
  topicScores: TopicScore[];
}

export function formatRussianQuestions(count: number): string {
  const abs = Math.abs(count) % 100;
  const lastDigit = abs % 10;
  if (abs > 10 && abs < 20) {
    return `${count} вопросов`;
  }
  if (lastDigit === 1) {
    return `${count} вопрос`;
  }
  if (lastDigit >= 2 && lastDigit <= 4) {
    return `${count} вопроса`;
  }
  return `${count} вопросов`;
}

export function formatRussianTopics(count: number): string {
  const abs = Math.abs(count) % 100;
  const lastDigit = abs % 10;
  if (abs > 10 && abs < 20) {
    return `${count} тем`;
  }
  if (lastDigit === 1) {
    return `${count} тема`;
  }
  if (lastDigit >= 2 && lastDigit <= 4) {
    return `${count} темы`;
  }
  return `${count} тем`;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function selectQuestions(
  system: GameSystem,
  topicIds: string[],
  shuffle = false,
): Question[] {
  const allowed = new Set(topicIds);
  const filtered = system.questions.filter((q) => allowed.has(q.topicId));
  return shuffle ? shuffleArray(filtered) : filtered;
}

export function getFullExamQuestionCount(system: GameSystem): number {
  const perTopic = system.fullExamPerTopic;
  if (!perTopic || perTopic <= 0) {
    return system.questions.length;
  }
  return system.topics.reduce((sum, topic) => {
    const countInTopic = system.questions.filter(
      (q) => q.topicId === topic.id,
    ).length;
    return sum + Math.min(countInTopic, perTopic);
  }, 0);
}

export function selectFullExamQuestions(system: GameSystem): Question[] {
  const perTopic = system.fullExamPerTopic;
  if (!perTopic || perTopic <= 0) {
    return selectQuestions(
      system,
      system.topics.map((t) => t.id),
      true,
    );
  }
  const picked: Question[] = [];
  for (const topic of system.topics) {
    const inTopic = system.questions.filter((q) => q.topicId === topic.id);
    picked.push(...shuffleArray(inTopic).slice(0, perTopic));
  }
  return shuffleArray(picked);
}

export function resolveVerdict(system: GameSystem, percent: number): VerdictTier {
  const sorted = [...system.verdicts].sort((a, b) => b.minPercent - a.minPercent);
  return sorted.find((tier) => percent >= tier.minPercent) ?? sorted[sorted.length - 1];
}

export function evaluateQuiz(
  system: GameSystem,
  questions: Question[],
  answers: QuizAnswerRecord[],
): QuizEvaluation {
  const answerMap = new Map<string, QuizAnswerRecord>(
    answers.map((a) => [a.questionId, a]),
  );

  let correctCount = 0;
  const byTopic = new Map<string, { correct: number; total: number }>();

  for (const question of questions) {
    const record = answerMap.get(question.id);
    const isCorrect = Boolean(record?.isCorrect);
    if (isCorrect) {
      correctCount += 1;
    }

    const bucket = byTopic.get(question.topicId) ?? { correct: 0, total: 0 };
    bucket.total += 1;
    if (isCorrect) {
      bucket.correct += 1;
    }
    byTopic.set(question.topicId, bucket);
  }

  const totalCount = questions.length;
  const percent = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const verdict = resolveVerdict(system, percent);

  const topicScores: TopicScore[] = system.topics
    .filter((topic) => byTopic.has(topic.id))
    .map((topic) => {
      const stats = byTopic.get(topic.id)!;
      const topicPercent =
        stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
      return {
        topicId: topic.id,
        title: topic.title,
        correct: stats.correct,
        total: stats.total,
        percent: topicPercent,
        tone: resolveVerdict(system, topicPercent).tone,
      };
    });

  return {
    correctCount,
    totalCount,
    percent,
    verdict,
    topicScores,
  };
}
