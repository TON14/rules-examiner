import { useCallback, useEffect, useMemo, useState } from 'react';
import type { GameSystem, Question, QuizAnswerRecord } from '../types/quiz';

interface QuizScreenProps {
  system: GameSystem;
  questions: Question[];
  onComplete: (answers: QuizAnswerRecord[]) => void;
  onAbort: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function QuizScreen({
  system,
  questions,
  onComplete,
  onAbort,
}: QuizScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);

  const currentQuestion = questions[currentIndex];
  const topicTitle = useMemo(() => {
    return (
      system.topics.find((t) => t.id === currentQuestion.topicId)?.title ??
      currentQuestion.topicId
    );
  }, [system.topics, currentQuestion.topicId]);

  const isAnswered = selectedOption !== null;
  const isLastQuestion = currentIndex === questions.length - 1;
  const progressPercent = Math.round(
    ((currentIndex + (isAnswered ? 1 : 0)) / questions.length) * 100,
  );

  const handleSelectOption = useCallback(
    (optionIndex: number) => {
      if (selectedOption !== null) {
        return;
      }
      setSelectedOption(optionIndex);
      setAnswers((prev) => [
        ...prev,
        {
          questionId: currentQuestion.id,
          selectedIndex: optionIndex,
          isCorrect: optionIndex === currentQuestion.correctIndex,
        },
      ]);
    },
    [selectedOption, currentQuestion.id, currentQuestion.correctIndex],
  );

  const handleNext = useCallback(() => {
    if (selectedOption === null) {
      return;
    }
    if (isLastQuestion) {
      onComplete(answers);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedOption(null);
  }, [selectedOption, isLastQuestion, onComplete, answers]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (selectedOption === null && ['1', '2', '3', '4'].includes(event.key)) {
        const index = Number(event.key) - 1;
        if (index >= 0 && index < currentQuestion.options.length) {
          event.preventDefault();
          handleSelectOption(index);
        }
      } else if (selectedOption !== null && event.key === 'Enter') {
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedOption, currentQuestion.options.length, handleSelectOption, handleNext]);

  const isCorrect =
    selectedOption !== null && selectedOption === currentQuestion.correctIndex;

  return (
    <section className="exam-card" aria-label="Прохождение экзамена">
      <div className="quiz-topbar">
        <div className="quiz-meta">
          <span className="quiz-counter">
            Вопрос {currentIndex + 1} из {questions.length}
          </span>
          <span className="topic-pill">{topicTitle}</span>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onAbort}>
          Прервать
        </button>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
      </div>

      <div className="scenario-box">{currentQuestion.scenario}</div>

      <h2 className="question-heading">{currentQuestion.question}</h2>

      <div className="options-list">
        {currentQuestion.options.map((optionText, index) => {
          let className = 'option-btn';
          if (isAnswered) {
            if (index === currentQuestion.correctIndex) {
              className += ' correct';
            } else if (index === selectedOption) {
              className += ' incorrect';
            } else {
              className += ' dimmed';
            }
          }

          return (
            <button
              key={index}
              type="button"
              className={className}
              disabled={isAnswered}
              onClick={() => handleSelectOption(index)}
            >
              <span className="option-letter">{OPTION_LETTERS[index]}</span>
              <span>{optionText}</span>
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div
          className={`explanation-box ${isCorrect ? 'is-correct' : 'is-wrong'}`}
          role="status"
        >
          <p className="explanation-status">
            <span>{isCorrect ? '✓ Верно!' : '✕ Ошибка'}</span>
            <span className="rule-ref">{currentQuestion.ruleRef}</span>
          </p>
          <p className="explanation-text">{currentQuestion.explanation}</p>
          <button type="button" className="btn btn-primary" onClick={handleNext}>
            {isLastQuestion ? 'Получить вердикт →' : 'Следующий вопрос →'}
          </button>
        </div>
      )}

      <p className="kbd-hint">
        Подсказка: клавиши 1–4 для выбора ответа, Enter — для перехода дальше.
      </p>
    </section>
  );
}
