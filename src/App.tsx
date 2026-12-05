import { useCallback, useEffect, useState } from 'react';
import { GameScreen } from './components/GameScreen';
import { QuizScreen } from './components/QuizScreen';
import { ResultScreen } from './components/ResultScreen';
import { StartScreen } from './components/StartScreen';
import { GAME_SYSTEMS, getSystemById } from './data/systems';
import type { GameSystem, Question, QuizAnswerRecord } from './types/quiz';
import { selectQuestions } from './utils/quizLogic';
import { type AppRoute, navigateTo, parseRoute } from './utils/router';
import { parseExamUrl } from './utils/urlConfig';

interface ExamSession {
  runId: number;
  system: GameSystem;
  questions: Question[];
  label: string;
  showTopicPill: boolean;
  answers: QuizAnswerRecord[];
  isFinished: boolean;
}

function createExamSession(
  route: Extract<AppRoute, { view: 'exam' }>,
  runId: number,
): ExamSession {
  const system = getSystemById(route.systemId);
  if (route.mode === 'topic' && route.topicId) {
    const topic = system.topics.find((t) => t.id === route.topicId);
    return {
      runId,
      system,
      questions: selectQuestions(system, [route.topicId], true),
      label: topic?.title ?? route.topicId,
      showTopicPill: false,
      answers: [],
      isFinished: false,
    };
  }
  return {
    runId,
    system,
    questions: selectQuestions(
      system,
      system.topics.map((t) => t.id),
      true,
    ),
    label: 'Полный экзамен',
    showTopicPill: true,
    answers: [],
    isFinished: false,
  };
}

export function App() {
  const [initialUrl] = useState(() => parseExamUrl(window.location.search));
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRoute(window.location.hash, window.location.search),
  );
  const [playerName, setPlayerName] = useState('');
  const [tableName] = useState(initialUrl.tableName ?? '');
  const [examSession, setExamSession] = useState<ExamSession | null>(() => {
    const initialRoute = parseRoute(window.location.hash, window.location.search);
    return initialRoute.view === 'exam' ? createExamSession(initialRoute, 1) : null;
  });

  useEffect(() => {
    const handleHashChange = () => {
      const nextRoute = parseRoute(window.location.hash, window.location.search);
      setRoute(nextRoute);
      if (nextRoute.view === 'exam') {
        setExamSession((prev) => createExamSession(nextRoute, (prev?.runId ?? 0) + 1));
      } else {
        setExamSession(null);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleCompleteQuiz = useCallback((completedAnswers: QuizAnswerRecord[]) => {
    setExamSession((prev) =>
      prev
        ? {
            ...prev,
            answers: completedAnswers,
            isFinished: true,
          }
        : null,
    );
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleRetry = useCallback(() => {
    if (route.view !== 'exam') {
      return;
    }
    setExamSession((prev) => createExamSession(route, (prev?.runId ?? 0) + 1));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route]);

  const currentSystem =
    route.view === 'start' ? null : getSystemById(route.systemId);

  const activeTableName =
    initialUrl.systemId && currentSystem?.id === initialUrl.systemId
      ? tableName
      : '';

  return (
    <div className="app-shell">
      <header className="masthead">
        {route.view === 'start' ? (
          <h1 className="masthead-title">Допуск к столу</h1>
        ) : (
          <button
            type="button"
            className="masthead-link"
            onClick={() => navigateTo({ view: 'start' })}
          >
            Допуск к столу
          </button>
        )}
      </header>

      <main className="main-content">
        {route.view !== 'start' && currentSystem && (
          <nav className="breadcrumbs" aria-label="Навигация">
            <button
              type="button"
              className="breadcrumb-link"
              onClick={() => navigateTo({ view: 'start' })}
            >
              Все игры
            </button>
            <span className="breadcrumb-sep" aria-hidden="true">
              /
            </span>

            {route.view === 'game' ? (
              <span className="breadcrumb-current" aria-current="page">
                {currentSystem.name}
              </span>
            ) : (
              <>
                <button
                  type="button"
                  className="breadcrumb-link"
                  onClick={() =>
                    navigateTo({ view: 'game', systemId: currentSystem.id })
                  }
                >
                  {currentSystem.name}
                </button>
                <span className="breadcrumb-sep" aria-hidden="true">
                  /
                </span>
                <span className="breadcrumb-current" aria-current="page">
                  {examSession?.label ?? 'Экзамен'}
                </span>
              </>
            )}
          </nav>
        )}

        {route.view === 'start' && (
          <StartScreen
            systems={GAME_SYSTEMS}
            onSelectSystem={(systemId) =>
              navigateTo({ view: 'game', systemId })
            }
          />
        )}

        {route.view === 'game' && currentSystem && (
          <GameScreen
            system={currentSystem}
            onStartFullExam={() =>
              navigateTo({
                view: 'exam',
                systemId: currentSystem.id,
                mode: 'full',
              })
            }
            onStartTopic={(topicId) =>
              navigateTo({
                view: 'exam',
                systemId: currentSystem.id,
                mode: 'topic',
                topicId,
              })
            }
          />
        )}

        {route.view === 'exam' && examSession && !examSession.isFinished && (
          <QuizScreen
            key={examSession.runId}
            system={examSession.system}
            questions={examSession.questions}
            showTopicPill={examSession.showTopicPill}
            onComplete={handleCompleteQuiz}
            onEmptyBack={() =>
              navigateTo({ view: 'game', systemId: examSession.system.id })
            }
          />
        )}

        {route.view === 'exam' && examSession && examSession.isFinished && (
          <ResultScreen
            system={examSession.system}
            questions={examSession.questions}
            answers={examSession.answers}
            playerName={playerName}
            tableName={activeTableName}
            examLabel={examSession.label}
            onPlayerNameChange={setPlayerName}
            onRetry={handleRetry}
          />
        )}
      </main>
    </div>
  );
}

export default App;
