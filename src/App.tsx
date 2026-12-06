import { useCallback, useEffect, useState } from 'react';
import { GameScreen } from './components/GameScreen';
import { QuizScreen } from './components/QuizScreen';
import { ResultScreen } from './components/ResultScreen';
import { StartScreen } from './components/StartScreen';
import { GAME_SYSTEMS, getSystemById } from './data/systems';
import type {
  ExamTier,
  GameSystem,
  Question,
  QuizAnswerRecord,
} from './types/quiz';
import {
  EXAM_TIER_LABELS,
  selectQuestions,
  selectTierExamQuestions,
} from './utils/quizLogic';
import { type AppRoute, navigateTo, parseRoute } from './utils/router';
import {
  applyTheme,
  getInitialTheme,
  getStoredTheme,
  persistTheme,
  type Theme,
} from './utils/theme';
import { parseExamUrl } from './utils/urlConfig';

interface ExamSession {
  runId: number;
  mode: 'tier' | 'topic';
  tier?: ExamTier;
  system: GameSystem;
  questions: Question[];
  label: string;
  showTopicPill: boolean;
  instantFeedback: boolean;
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
      mode: 'topic',
      system,
      questions: selectQuestions(system, [route.topicId], true),
      label: topic?.title ?? route.topicId,
      showTopicPill: false,
      instantFeedback: true,
      answers: [],
      isFinished: false,
    };
  }
  const tier = route.tier ?? 'basic';
  return {
    runId,
    mode: 'tier',
    tier,
    system,
    questions: selectTierExamQuestions(system, tier),
    label: EXAM_TIER_LABELS[tier],
    showTopicPill: true,
    instantFeedback: false,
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
  const [theme, setTheme] = useState<Theme>(() => getInitialTheme());
  const [examSession, setExamSession] = useState<ExamSession | null>(() => {
    const initialRoute = parseRoute(window.location.hash, window.location.search);
    return initialRoute.view === 'exam' ? createExamSession(initialRoute, 1) : null;
  });

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = (e: MediaQueryListEvent) => {
      if (getStoredTheme() === null) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };
    mediaQuery.addEventListener('change', handleSystemThemeChange);
    return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === 'dark' ? 'light' : 'dark';
      persistTheme(next);
      return next;
    });
  }, []);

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
        <button
          type="button"
          className="theme-toggle-btn"
          onClick={handleToggleTheme}
          aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
          title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
        >
          {theme === 'dark' ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2" />
              <path d="M12 20v2" />
              <path d="m4.93 4.93 1.41 1.41" />
              <path d="m17.66 17.66 1.41 1.41" />
              <path d="M2 12h2" />
              <path d="M20 12h2" />
              <path d="m6.34 17.66-1.41 1.41" />
              <path d="m19.07 4.93-1.41 1.41" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </svg>
          )}
        </button>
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
            onStartTierExam={(tier) =>
              navigateTo({
                view: 'exam',
                systemId: currentSystem.id,
                mode: 'tier',
                tier,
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
            instantFeedback={examSession.instantFeedback}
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
            mode={examSession.mode}
            tier={examSession.tier}
            playerName={playerName}
            tableName={activeTableName}
            examLabel={examSession.label}
            onPlayerNameChange={setPlayerName}
            onRetry={handleRetry}
            onStartTopic={(topicId) =>
              navigateTo({
                view: 'exam',
                systemId: examSession.system.id,
                mode: 'topic',
                topicId,
              })
            }
            onStartTierExam={(nextTier) =>
              navigateTo({
                view: 'exam',
                systemId: examSession.system.id,
                mode: 'tier',
                tier: nextTier,
              })
            }
            onBackToGame={() =>
              navigateTo({ view: 'game', systemId: examSession.system.id })
            }
          />
        )}
      </main>
    </div>
  );
}

export default App;
