export type ExamTier = 'basic' | 'intermediate' | 'advanced';

export interface TopicMeta {
  id: string;
  title: string;
  description: string;
  tier: ExamTier;
}

export interface Question {
  id: string;
  topicId: string;
  difficulty?: ExamTier;
  scenario: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  ruleRef: string;
}

export interface VerdictTier {
  minPercent: number;
  stamp: string;
  title: string;
  subtitle: string;
  tone: 'pass' | 'conditional' | 'fail';
}

export interface GameSystem {
  id: string;
  name: string;
  tagline: string;
  edition: string;
  diceNotation: string;
  licenseNotice: string;
  coverImage?: string;
  rulesUrl?: string;
  rulesLinkLabel?: string;
  fullExamPerTopic?: number;
  topics: TopicMeta[];
  verdicts: VerdictTier[];
  questions: Question[];
}

export interface QuizAnswerRecord {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
}
