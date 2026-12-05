import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameSystem, Question, QuizAnswerRecord } from '../types/quiz';
import {
  downloadPermitPng,
  sharePermit,
  type SharePermitResult,
} from '../utils/certificate';
import { FULL_EXAM_LABEL, evaluateQuiz } from '../utils/quizLogic';

interface ResultScreenProps {
  system: GameSystem;
  questions: Question[];
  answers: QuizAnswerRecord[];
  playerName: string;
  tableName: string;
  examLabel?: string;
  onPlayerNameChange: (value: string) => void;
  onRetry: () => void;
}

export function ResultScreen({
  system,
  questions,
  answers,
  playerName,
  tableName,
  examLabel,
  onPlayerNameChange,
  onRetry,
}: ResultScreenProps) {
  const evaluation = useMemo(
    () => evaluateQuiz(system, questions, answers),
    [system, questions, answers],
  );

  const [pngSaved, setPngSaved] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [showMistakes, setShowMistakes] = useState(
    () => evaluation.verdict.tone === 'fail',
  );
  const savedTimerRef = useRef<number | null>(null);
  const shareTimerRef = useRef<number | null>(null);
  const isDownloadingRef = useRef(false);
  const isSharingRef = useRef(false);
  const verdictHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    verdictHeadingRef.current?.focus({ preventScroll: true });
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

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

  const handleDownloadPng = async () => {
    if (isDownloadingRef.current) {
      return;
    }
    isDownloadingRef.current = true;
    try {
      const ok = await downloadPermitPng({
        system,
        evaluation,
        playerName,
        tableName,
        examLabel,
      });
      if (!ok) {
        return;
      }
      setPngSaved(true);
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
      savedTimerRef.current = window.setTimeout(() => setPngSaved(false), 2200);
    } finally {
      isDownloadingRef.current = false;
    }
  };

  const handleShare = async () => {
    if (isSharingRef.current) {
      return;
    }
    isSharingRef.current = true;
    try {
      const result: SharePermitResult = await sharePermit({
        system,
        evaluation,
        playerName,
        tableName,
        examLabel,
      });
      const labelByResult: Partial<Record<SharePermitResult, string>> = {
        shared: '✓ Отправлено',
        'copied-image': '✓ Картинка скопирована',
        'copied-text': '✓ Текст скопирован',
        downloaded: '✓ PNG сохранён',
      };
      const message = labelByResult[result];
      if (!message) {
        return;
      }
      setShareFeedback(message);
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
      shareTimerRef.current = window.setTimeout(() => setShareFeedback(null), 2400);
    } finally {
      isSharingRef.current = false;
    }
  };

  const isFail = evaluation.verdict.tone === 'fail';
  const scopeTitle =
    examLabel && examLabel !== FULL_EXAM_LABEL
      ? `${system.name} · ${examLabel}`
      : system.name;

  return (
    <section className="result-view" aria-label="Результаты экзамена">
      <div className="permit-card">
        <div className="permit-top-band">
          <span className="permit-system">{scopeTitle}</span>
          <span className="permit-date">
            {dateText}
            {tableName.trim() ? ` · ${tableName.trim()}` : ''}
          </span>
        </div>

        <div className="permit-inner">
          <div className="permit-main-row">
            <div className="score-row">
              <span className={`score-big ${evaluation.verdict.tone}`}>
                {evaluation.correctCount}/{evaluation.totalCount} ({evaluation.percent}%)
              </span>
              <h1
                ref={verdictHeadingRef}
                className="verdict-title"
                tabIndex={-1}
              >
                {evaluation.verdict.title}
              </h1>
            </div>

            <div className={`stamp-box ${evaluation.verdict.tone}`}>
              {evaluation.verdict.stamp}
            </div>
          </div>

          {evaluation.topicScores.length > 1 && (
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
                      className={`topic-bar-fill ${topic.tone}`}
                      style={{ width: `${topic.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <input
            id="result-player-name"
            className="permit-player-input"
            type="text"
            aria-label="Имя для удостоверения"
            placeholder="Впишите имя (необязательно)"
            value={playerName}
            onChange={(e) => onPlayerNameChange(e.target.value)}
            maxLength={42}
          />
        </div>
      </div>

      <div className="actions-row result-actions-row">
        {isFail ? (
          <>
            <button type="button" className="btn btn-primary" onClick={onRetry}>
              Пройти ещё раз
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleShare}
            >
              {shareFeedback ?? 'Поделиться'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleDownloadPng}
            >
              {pngSaved ? '✓ PNG сохранён' : 'Скачать PNG'}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleShare}
            >
              {shareFeedback ?? 'Поделиться'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleDownloadPng}
            >
              {pngSaved ? '✓ PNG сохранён' : 'Скачать PNG'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onRetry}>
              Пройти ещё раз
            </button>
          </>
        )}
      </div>

      {mistakes.length > 0 && (
        <div className="mistakes-section">
          <button
            type="button"
            className="mistakes-toggle-btn"
            aria-expanded={showMistakes}
            onClick={() => setShowMistakes((prev) => !prev)}
          >
            <span>{showMistakes ? '▾' : '▸'}</span>
            <span>Разбор ошибок ({mistakes.length})</span>
          </button>

          {showMistakes && (
            <>
              <div className="mistake-list">
                {mistakes.map(({ question, chosenText, correctText }) => (
                  <article key={question.id} className="mistake-item">
                    {question.scenario && (
                      <p className="mistake-scenario">{question.scenario}</p>
                    )}
                    <p className="mistake-question">{question.question}</p>
                    <div className="mistake-answers">
                      <p className="mistake-answer-row mistake-wrong">
                        <span aria-hidden="true">✕</span>
                        <span>{chosenText}</span>
                      </p>
                      <p className="mistake-answer-row mistake-right">
                        <span aria-hidden="true">✓</span>
                        <span>{correctText}</span>
                      </p>
                    </div>
                    <p className="mistake-explanation">{question.explanation}</p>
                  </article>
                ))}
              </div>

              {mistakes.length >= 4 && (
                <div className="mistakes-footer-action">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={onRetry}
                  >
                    Пройти ещё раз
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
