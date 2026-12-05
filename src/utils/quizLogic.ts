import type {
  GameSystem,
  Question,
  QuizAnswerRecord,
  VerdictTier,
} from '../types/quiz';

export interface TopicScore {
  topicId: string;
  title: string;
  correct: number;
  total: number;
  percent: number;
}

export interface QuizEvaluation {
  correctCount: number;
  totalCount: number;
  percent: number;
  verdict: VerdictTier;
  topicScores: TopicScore[];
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
      return {
        topicId: topic.id,
        title: topic.title,
        correct: stats.correct,
        total: stats.total,
        percent: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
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

export function buildTextReport(params: {
  system: GameSystem;
  evaluation: QuizEvaluation;
  playerName?: string;
  tableName?: string;
}): string {
  const { system, evaluation, playerName, tableName } = params;
  const player = playerName?.trim() || 'Безымянный авантюрист';
  const lines: string[] = [
    `📜 Экзамен по правилам: ${system.name}`,
    `Игрок: ${player}`,
  ];

  if (tableName?.trim()) {
    lines.push(`Стол / кампания: ${tableName.trim()}`);
  }

  lines.push(
    `Результат: ${evaluation.correctCount}/${evaluation.totalCount} (${evaluation.percent}%)`,
    `Вердикт: [${evaluation.verdict.stamp}] — ${evaluation.verdict.title}`,
    '',
    'По разделам:',
    ...evaluation.topicScores.map(
      (t) => `• ${t.title}: ${t.correct}/${t.total} (${t.percent}%)`,
    ),
  );

  return lines.join('\n');
}
