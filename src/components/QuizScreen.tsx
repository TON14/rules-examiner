import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GameSystem, Question, QuizAnswerRecord } from '../types/quiz';

interface QuizScreenProps {
  system: GameSystem;
  questions: Question[];
  showTopicPill?: boolean;
  instantFeedback?: boolean;
  onComplete: (answers: QuizAnswerRecord[]) => void;
  onEmptyBack?: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const LETTER_TO_INDEX: Record<string, number> = {
  a: 0,
  b: 1,
  c: 2,
  d: 3,
};

export function QuizScreen({
  system,
  questions,
  showTopicPill = true,
  instantFeedback = false,
  onComplete,
  onEmptyBack,
}: QuizScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);

  const questionHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);
  const explanationRef = useRef<HTMLDivElement | null>(null);

  const currentQuestion = questions[currentIndex];
  const topicTitle = useMemo(() => {
    if (!currentQuestion) {
      return '';
    }
    return (
      system.topics.find((t) => t.id === currentQuestion.topicId)?.title ??
      currentQuestion.topicId
    );
  }, [system.topics, currentQuestion]);

  useEffect(() => {
    if (currentIndex > 0) {
      const prefersReducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
    questionHeadingRef.current?.focus({ preventScroll: true });
  }, [currentIndex]);

  const hasSelection = selectedOption !== null;
  const isRevealed = instantFeedback && hasSelection;
  const isLastQuestion = currentIndex === questions.length - 1;
  const isCorrect =
    selectedOption !== null &&
    currentQuestion !== undefined &&
    selectedOption === currentQuestion.correctIndex;

  useEffect(() => {
    if (!hasSelection) {
      return;
    }
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = prefersReducedMotion ? 'auto' : 'smooth';

    if (instantFeedback && !isCorrect && explanationRef.current) {
      explanationRef.current.scrollIntoView({ behavior, block: 'nearest' });
    } else {
      nextBtnRef.current?.scrollIntoView({ behavior, block: 'nearest' });
    }
    if (instantFeedback) {
      nextBtnRef.current?.focus({ preventScroll: true });
    }
  }, [hasSelection, instantFeedback, isCorrect]);

  const handleSelectOption = useCallback(
    (optionIndex: number) => {
      if (!currentQuestion) {
        return;
      }
      if (instantFeedback && selectedOption !== null) {
        return;
      }
      setSelectedOption(optionIndex);
      if (instantFeedback) {
        setAnswers((prev) => [
          ...prev,
          {
            questionId: currentQuestion.id,
            selectedIndex: optionIndex,
            isCorrect: optionIndex === currentQuestion.correctIndex,
          },
        ]);
      }
    },
    [instantFeedback, selectedOption, currentQuestion],
  );

  const handleNext = useCallback(() => {
    if (selectedOption === null || !currentQuestion) {
      return;
    }

    let nextAnswers = answers;
    if (!instantFeedback) {
      nextAnswers = [
        ...answers,
        {
          questionId: currentQuestion.id,
          selectedIndex: selectedOption,
          isCorrect: selectedOption === currentQuestion.correctIndex,
        },
      ];
      setAnswers(nextAnswers);
    }

    if (isLastQuestion) {
      onComplete(nextAnswers);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedOption(null);
  }, [
    selectedOption,
    currentQuestion,
    answers,
    instantFeedback,
    isLastQuestion,
    onComplete,
  ]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!currentQuestion || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target?.closest('input, textarea, select') ||
        target?.isContentEditable
      ) {
        return;
      }

      const keyLower = event.key.toLowerCase();
      if (!instantFeedback || selectedOption === null) {
        let index: number | undefined;
        if (['1', '2', '3', '4'].includes(keyLower)) {
          index = Number(keyLower) - 1;
        } else if (keyLower in LETTER_TO_INDEX) {
          index = LETTER_TO_INDEX[keyLower];
        }
        if (
          index !== undefined &&
          index >= 0 &&
          index < currentQuestion.options.length
        ) {
          event.preventDefault();
          handleSelectOption(index);
          return;
        }
      }

      if (event.key === 'Enter' && selectedOption !== null) {
        if (target?.closest('button, a')) {
          return;
        }
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedOption, currentQuestion, instantFeedback, handleSelectOption, handleNext]);

  if (!currentQuestion) {
    return (
      <section className="exam-card" aria-label="Нет вопросов">
        <p className="empty-quiz-text">В выбранном разделе пока нет вопросов.</p>
        {onEmptyBack && (
          <button type="button" className="btn btn-secondary" onClick={onEmptyBack}>
            ← К темам
          </button>
        )}
      </section>
    );
  }

  const progressPercent = Math.max(
    4,
    Math.round(
      ((currentIndex + (hasSelection ? 1 : 0.35)) / questions.length) * 100,
    ),
  );
  const useSegments = questions.length <= 20;

  return (
    <div className="quiz-view">
      <div className="sr-only" aria-live="polite">
        {isRevealed
          ? `${isCorrect ? 'Верно.' : 'Ошибка.'} ${currentQuestion.explanation}`
          : ''}
      </div>

      <section className="exam-card" aria-label="Прохождение экзамена">
        <div className="quiz-meta">
          <span className="quiz-counter">
            {currentIndex + 1} / {questions.length}
          </span>
          {showTopicPill && <span className="topic-pill">{topicTitle}</span>}
        </div>

        {useSegments ? (
          <div
            className="progress-segments"
            role="progressbar"
            aria-label="Прогресс экзамена"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={`${currentIndex + 1} из ${questions.length}`}
          >
            {questions.map((q, idx) => {
              let segClass = 'progress-segment';
              if (idx < currentIndex) {
                if (instantFeedback) {
                  segClass += answers[idx]?.isCorrect ? ' is-correct' : ' is-wrong';
                } else {
                  segClass += ' is-done';
                }
              } else if (idx === currentIndex) {
                if (isRevealed) {
                  segClass += isCorrect ? ' is-correct' : ' is-wrong';
                } else if (hasSelection) {
                  segClass += ' is-done';
                } else {
                  segClass += ' is-current';
                }
              }
              return <span key={q.id} className={segClass} />;
            })}
          </div>
        ) : (
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Прогресс экзамена"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={`${currentIndex + 1} из ${questions.length}`}
          >
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        )}

        {currentQuestion.scenario && (
          <div className="scenario-box">{currentQuestion.scenario}</div>
        )}

        <h1
          ref={questionHeadingRef}
          className="question-heading"
          tabIndex={-1}
        >
          {currentQuestion.question}
        </h1>

        <div className="options-list">
          {currentQuestion.options.map((optionText, index) => {
            let className = 'option-btn';
            let statusMark: string | null = null;
            if (isRevealed) {
              if (index === currentQuestion.correctIndex) {
                className += ' correct';
                statusMark = '✓';
              } else if (index === selectedOption) {
                className += ' incorrect';
                statusMark = '✕';
              } else {
                className += ' dimmed';
              }
            } else if (index === selectedOption) {
              className += ' selected';
            }

            return (
              <button
                key={index}
                type="button"
                className={className}
                disabled={isRevealed}
                aria-pressed={!isRevealed ? index === selectedOption : undefined}
                onClick={() => handleSelectOption(index)}
              >
                <span className="option-letter">{OPTION_LETTERS[index]}</span>
                <span className="option-text">{optionText}</span>
                {statusMark && (
                  <span className="option-status-icon" aria-hidden="true">
                    {statusMark}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {hasSelection && (
        <>
          <div className="quiz-next-row">
            <button
              ref={nextBtnRef}
              type="button"
              className="btn btn-primary"
              onClick={handleNext}
            >
              {isLastQuestion ? 'Результат →' : 'Дальше →'}
            </button>
          </div>

          {isRevealed && (
            <div
              ref={explanationRef}
              className={`explanation-box ${isCorrect ? 'is-correct' : 'is-wrong'}`}
            >
              <p className="explanation-status">
                <span>{isCorrect ? '✓ Верно' : '✕ Ошибка'}</span>
              </p>
              <p className="explanation-text">{currentQuestion.explanation}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
