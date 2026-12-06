import type {
  ExamTier,
  GameSystem,
  Question,
  QuizAnswerRecord,
  TopicMeta,
  VerdictTier,
} from '../types/quiz';

export const ALL_QUESTIONS_LABEL = 'Марафон (все вопросы)';

export const EXAM_TIERS: ExamTier[] = ['basic', 'intermediate', 'advanced'];

export const EXAM_TIER_TITLES: Record<ExamTier, string> = {
  basic: 'Базовый',
  intermediate: 'Средний',
  advanced: 'Высокий',
};

export const EXAM_TIER_LABELS: Record<ExamTier, string> = {
  basic: 'Базовый уровень',
  intermediate: 'Средний уровень',
  advanced: 'Высокий уровень',
};

const TIER_RANK: Record<ExamTier, number> = {
  basic: 0,
  intermediate: 1,
  advanced: 2,
};

const TIER_DIFFICULTY_PRIORITY: Record<ExamTier, ExamTier[]> = {
  basic: ['basic', 'intermediate', 'advanced'],
  intermediate: ['intermediate', 'basic', 'advanced'],
  advanced: ['advanced', 'intermediate', 'basic'],
};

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
  downgradedByZeroTopic: boolean;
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

export function shuffleQuestionOptions(question: Question): Question {
  const indexed = question.options.map((text, index) => ({ text, index }));
  const shuffled = shuffleArray(indexed);
  return {
    ...question,
    options: shuffled.map((item) => item.text),
    correctIndex: shuffled.findIndex((item) => item.index === question.correctIndex),
  };
}

export function selectQuestions(
  system: GameSystem,
  topicIds: string[],
  shuffle = false,
): Question[] {
  const allowed = new Set(topicIds);
  const filtered = system.questions.filter((q) => allowed.has(q.topicId));
  if (!shuffle) {
    return filtered;
  }
  return shuffleArray(filtered).map(shuffleQuestionOptions);
}

export function getTopicsForTier(system: GameSystem, tier: ExamTier): TopicMeta[] {
  const maxRank = TIER_RANK[tier];
  return system.topics.filter((topic) => TIER_RANK[topic.tier] <= maxRank);
}

export function getTierTopicQuota(examTier: ExamTier, topicTier: ExamTier): number {
  if (examTier === 'basic') {
    return topicTier === 'basic' ? 6 : 0;
  }
  if (examTier === 'intermediate') {
    if (topicTier === 'basic') {
      return 3;
    }
    return topicTier === 'intermediate' ? 5 : 0;
  }
  return 3;
}

export function getTierExamQuestionCount(system: GameSystem, tier: ExamTier): number {
  const eligibleTopics = getTopicsForTier(system, tier);
  return eligibleTopics.reduce((sum, topic) => {
    const countInTopic = system.questions.filter(
      (q) => q.topicId === topic.id,
    ).length;
    const quota = getTierTopicQuota(tier, topic.tier);
    return sum + Math.min(countInTopic, quota);
  }, 0);
}

export function selectTierExamQuestions(
  system: GameSystem,
  tier: ExamTier,
): Question[] {
  const eligibleTopics = getTopicsForTier(system, tier);
  const priority = TIER_DIFFICULTY_PRIORITY[tier];
  const picked: Question[] = [];

  for (const topic of eligibleTopics) {
    const quota = getTierTopicQuota(tier, topic.tier);
    if (quota <= 0) {
      continue;
    }
    const inTopic = system.questions.filter((q) => q.topicId === topic.id);
    const chosen: Question[] = [];

    for (const diff of priority) {
      if (chosen.length >= quota) {
        break;
      }
      const bucket = shuffleArray(inTopic.filter((q) => q.difficulty === diff));
      chosen.push(...bucket.slice(0, quota - chosen.length));
    }
    picked.push(...chosen);
  }

  return shuffleArray(picked).map(shuffleQuestionOptions);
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
  let verdict = resolveVerdict(system, percent);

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

  let downgradedByZeroTopic = false;
  if (
    topicScores.length > 1 &&
    verdict.tone === 'pass' &&
    topicScores.some((topic) => topic.correct === 0)
  ) {
    const conditionalTier = system.verdicts.find((v) => v.tone === 'conditional');
    if (conditionalTier) {
      verdict = conditionalTier;
      downgradedByZeroTopic = true;
    }
  }

  return {
    correctCount,
    totalCount,
    percent,
    verdict,
    topicScores,
    downgradedByZeroTopic,
  };
}
