import type {
  ExamTier,
  GameSystem,
  Question,
  QuizAnswerRecord,
  TopicMeta,
  VerdictTier,
} from '../types/quiz';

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

export const TIER_TARGET_QUESTIONS: Record<ExamTier, number> = {
  basic: 10,
  intermediate: 15,
  advanced: 20,
};

export const EXAM_TIER_PASS_STAMPS: Record<ExamTier, string> = {
  basic: 'БАЗОВЫЙ ДОПУСК',
  intermediate: 'СРЕДНИЙ ДОПУСК',
  advanced: 'ВЫСОКИЙ ДОПУСК',
};

const TIER_RANK: Record<ExamTier, number> = {
  basic: 0,
  intermediate: 1,
  advanced: 2,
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
  zeroTopicTitles: string[];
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

function getTopicWeightForExam(examTier: ExamTier, topicTier: ExamTier): number {
  if (examTier === 'basic') {
    return 1;
  }
  if (examTier === 'intermediate') {
    return topicTier === 'intermediate' ? 2 : 1;
  }
  return topicTier === 'advanced' ? 1.5 : 1;
}

export function allocateTierQuotas(
  system: GameSystem,
  tier: ExamTier,
  randomizeTieBreak = false,
): Map<string, number> {
  const availableByTopic = new Map<string, number>();
  for (const q of system.questions) {
    availableByTopic.set(q.topicId, (availableByTopic.get(q.topicId) ?? 0) + 1);
  }

  const eligibleTopics = getTopicsForTier(system, tier).filter(
    (topic) => (availableByTopic.get(topic.id) ?? 0) > 0,
  );
  if (eligibleTopics.length === 0) {
    return new Map();
  }

  const totalAvailable = eligibleTopics.reduce(
    (sum, topic) => sum + (availableByTopic.get(topic.id) ?? 0),
    0,
  );
  const target = Math.min(
    totalAvailable,
    Math.max(TIER_TARGET_QUESTIONS[tier], eligibleTopics.length),
  );

  const fixed = new Map<string, number>();
  let active = eligibleTopics.map((topic, index) => ({
    topic,
    index,
    available: availableByTopic.get(topic.id) ?? 0,
    weight: getTopicWeightForExam(tier, topic.tier),
    tieRand: randomizeTieBreak ? Math.random() : 0,
  }));
  let budget = target;

  while (active.length > 0) {
    const sumW = active.reduce((sum, entry) => sum + entry.weight, 0);
    if (sumW <= 0) {
      break;
    }

    const nextActive: typeof active = [];
    let clampedAny = false;

    for (const entry of active) {
      const ideal = (budget * entry.weight) / sumW;
      if (ideal < 1) {
        const val = Math.min(1, entry.available);
        fixed.set(entry.topic.id, val);
        budget -= val;
        clampedAny = true;
      } else if (ideal > entry.available) {
        fixed.set(entry.topic.id, entry.available);
        budget -= entry.available;
        clampedAny = true;
      } else {
        nextActive.push(entry);
      }
    }

    active = nextActive;
    if (!clampedAny) {
      break;
    }
  }

  if (active.length > 0 && budget > 0) {
    const sumW = active.reduce((sum, entry) => sum + entry.weight, 0);
    const remainders = active.map((entry) => {
      const ideal = sumW > 0 ? (budget * entry.weight) / sumW : 0;
      const floor = Math.min(entry.available, Math.floor(ideal));
      fixed.set(entry.topic.id, floor);
      return {
        entry,
        floor,
        rem: ideal - floor,
      };
    });

    let leftover = budget - remainders.reduce((sum, item) => sum + item.floor, 0);
    const prioritized = [...remainders].sort((a, b) => {
      const remDiff = b.rem - a.rem;
      if (Math.abs(remDiff) > 1e-9) {
        return remDiff;
      }
      const focusDiff =
        (b.entry.topic.tier === tier ? 1 : 0) -
        (a.entry.topic.tier === tier ? 1 : 0);
      if (focusDiff !== 0) {
        return focusDiff;
      }
      if (randomizeTieBreak && b.entry.tieRand !== a.entry.tieRand) {
        return b.entry.tieRand - a.entry.tieRand;
      }
      return a.entry.index - b.entry.index;
    });

    for (const item of prioritized) {
      if (leftover <= 0) {
        break;
      }
      const current = fixed.get(item.entry.topic.id) ?? 0;
      if (current < item.entry.available) {
        fixed.set(item.entry.topic.id, current + 1);
        leftover -= 1;
      }
    }
  }

  const orderedResult = new Map<string, number>();
  for (const topic of eligibleTopics) {
    orderedResult.set(topic.id, fixed.get(topic.id) ?? 0);
  }
  return orderedResult;
}

export function getTierExamQuestionCount(system: GameSystem, tier: ExamTier): number {
  const quotas = allocateTierQuotas(system, tier, false);
  let sum = 0;
  for (const count of quotas.values()) {
    sum += count;
  }
  return sum;
}

export function selectTierExamQuestions(
  system: GameSystem,
  tier: ExamTier,
): Question[] {
  const quotas = allocateTierQuotas(system, tier, true);
  const picked: Question[] = [];

  for (const [topicId, quota] of quotas.entries()) {
    if (quota <= 0) {
      continue;
    }
    const inTopic = system.questions.filter((q) => q.topicId === topicId);
    picked.push(...shuffleArray(inTopic).slice(0, quota));
  }

  return shuffleArray(picked).map(shuffleQuestionOptions);
}

export function getNextTier(
  system: GameSystem,
  currentTier: ExamTier,
): ExamTier | null {
  const currentIdx = EXAM_TIERS.indexOf(currentTier);
  if (currentIdx === -1) {
    return null;
  }
  const countsByTopic = new Map<string, number>();
  for (const q of system.questions) {
    countsByTopic.set(q.topicId, (countsByTopic.get(q.topicId) ?? 0) + 1);
  }
  for (let i = currentIdx + 1; i < EXAM_TIERS.length; i += 1) {
    const candidate = EXAM_TIERS[i];
    const hasQuestions = system.topics.some(
      (topic) =>
        topic.tier === candidate && (countsByTopic.get(topic.id) ?? 0) > 0,
    );
    if (hasQuestions) {
      return candidate;
    }
  }
  return null;
}

export function resolveVerdict(system: GameSystem, percent: number): VerdictTier {
  const sorted = [...system.verdicts].sort((a, b) => b.minPercent - a.minPercent);
  return sorted.find((tier) => percent >= tier.minPercent) ?? sorted[sorted.length - 1];
}

export function evaluateQuiz(
  system: GameSystem,
  questions: Question[],
  answers: QuizAnswerRecord[],
  examTier?: ExamTier,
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
  let zeroTopicTitles: string[] = [];

  if (topicScores.length > 1 && verdict.tone === 'pass') {
    const zeroTopics = topicScores.filter((topic) => topic.correct === 0);
    if (zeroTopics.length > 0) {
      const conditionalTier = system.verdicts.find((v) => v.tone === 'conditional');
      if (conditionalTier) {
        verdict = conditionalTier;
        downgradedByZeroTopic = true;
        zeroTopicTitles = zeroTopics.map((topic) => topic.title);
      }
    }
  }

  if (examTier && verdict.tone === 'pass') {
    verdict = {
      ...verdict,
      stamp: EXAM_TIER_PASS_STAMPS[examTier],
    };
  }

  return {
    correctCount,
    totalCount,
    percent,
    verdict,
    topicScores,
    downgradedByZeroTopic,
    zeroTopicTitles,
  };
}
