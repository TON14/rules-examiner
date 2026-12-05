import { useMemo, useState } from 'react';
import type { GameSystem, Question, QuizAnswerRecord } from '../types/quiz';
import { downloadPermitPng } from '../utils/certificate';
import { buildTextReport, evaluateQuiz } from '../utils/quizLogic';

interface ResultScreenProps {
  system: GameSystem;
  questions: Question[];
  answers: QuizAnswerRecord[];
  playerName: string;
  tableName: string;
  onRetry: () => void;
  onBackToStart: () => void;
}

export function ResultScreen({
  system,
  questions,
  answers,
  playerName,
  tableName,
  onRetry,
  onBackToStart,
}: ResultScreenProps) {
  const [copiedReport, setCopiedReport] = useState(false);
  const [showMistakes, setShowMistakes] = useState(true);

  const evaluation = useMemo(
    () => evaluateQuiz(system, questions, answers),
    [system, questions, answers],
  );

  const mistakes = useMemo(() => {
    const answerById = new Map(answers.map((a) => [a.questionId, a]));
    return questions
      .map((question) => {
        const record = answerById.get(question.id);
        if (!record || record.isCorrect) {
          return null;
        }
        return {
          question,
          chosenText: question.options[record.selectedIndex] ?? '—',
          correctText: question.options[question.correctIndex],
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [questions, answers]);

  const dateText = useMemo(
    () =>
      new Date().toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
    [],
  );

  const handleDownloadPng = () => {
    downloadPermitPng({
      system,
      evaluation,
      playerName,
      tableName,
    });
  };

  const handleCopyReport = async () => {
    const text = buildTextReport({
      system,
      evaluation,
      playerName,
      tableName,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2200);
    } catch {
      setCopiedReport(false);
    }
  };

  const displayPlayer = playerName.trim() || 'Безымянный авантюрист';

  return (
    <section className="exam-card" aria-label="Результаты экзамена">
      <div className="permit-card">
        <div className="permit-header">
          <div>
            <p className="section-label">
              Удостоверение допуска · {system.name} ({system.diceNotation})
            </p>
            <h2 className="permit-player">{displayPlayer}</h2>
            <div className="permit-meta">
              Дата: {dateText}
              {tableName.trim() ? ` · Стол: ${tableName.trim()}` : ''}
            </div>
          </div>

          <div className={`stamp-box ${evaluation.verdict.tone}`}>
            {evaluation.verdict.stamp}
          </div>
        </div>

        <div className="score-row">
          <span className="score-big">
            {evaluation.correctCount}/{evaluation.totalCount} ({evaluation.percent}%)
          </span>
          <h3 className="verdict-title">{evaluation.verdict.title}</h3>
        </div>

        <p className="verdict-subtitle">{evaluation.verdict.subtitle}</p>

        <div className="topic-bars">
          {evaluation.topicScores.map((topic) => (
            <div key={topic.topicId}>
              <div className="topic-bar-head">
                <span>{topic.title}</span>
                <span>
                  {topic.correct}/{topic.total}
                </span>
              </div>
              <div className="topic-bar-track">
                <div
                  className={`topic-bar-fill ${evaluation.verdict.tone}`}
                  style={{ width: `${topic.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="actions-row">
        <button type="button" className="btn btn-primary" onClick={handleDownloadPng}>
          Скачать удостоверение (PNG)
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleCopyReport}>
          {copiedReport ? '✓ Отчёт скопирован' : 'Скопировать отчёт для чата'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          Пройти заново
        </button>
        <button type="button" className="btn btn-ghost" onClick={onBackToStart}>
          К настройкам
        </button>
      </div>

      {mistakes.length === 0 ? (
        <div className="perfect-banner">
          Безупречный результат — ни одной ошибки! Мастер может спокойно начинать сессию без
          вводных лекций.
        </div>
      ) : (
        <div className="mistakes-section">
          <div className="actions-row" style={{ justifyContent: 'space-between' }}>
            <button
              type="button"
              className="gm-panel-summary"
              aria-expanded={showMistakes}
              onClick={() => setShowMistakes((prev) => !prev)}
            >
              <span>{showMistakes ? '▾' : '▸'}</span>
              <span>Разбор ошибок ({mistakes.length})</span>
            </button>
            {system.rulesUrl && (
              <a
                href={system.rulesUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: '0.9rem' }}
              >
                Открыть бесплатные правила ↗
              </a>
            )}
          </div>

          {showMistakes && (
            <div className="mistake-list">
              {mistakes.map(({ question, chosenText, correctText }) => (
                <article key={question.id} className="mistake-item">
                  <p className="mistake-question">{question.question}</p>
                  <p className="mistake-answers">
                    <span className="mistake-wrong">Ваш ответ: {chosenText}</span>
                    <br />
                    <span className="mistake-right">Правильно: {correctText}</span>
                  </p>
                  <p className="explanation-text" style={{ marginBottom: 6 }}>
                    {question.explanation}
                  </p>
                  <span className="rule-ref">{question.ruleRef}</span>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
