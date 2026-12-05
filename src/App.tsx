import { useCallback, useState } from 'react';
import { QuizScreen } from './components/QuizScreen';
import { ResultScreen } from './components/ResultScreen';
import { StartScreen } from './components/StartScreen';
import { GAME_SYSTEMS, getSystemById } from './data/systems';
import type { Question, QuizAnswerRecord } from './types/quiz';
import { selectQuestions } from './utils/quizLogic';
import { parseExamUrl } from './utils/urlConfig';

type ScreenState = 'start' | 'quiz' | 'result';

function getValidTopicIds(systemId: string, requestedTopics?: string[]): string[] {
  const system = getSystemById(systemId);
  const available = system.topics.map((t) => t.id);
  if (!requestedTopics || requestedTopics.length === 0) {
    return available;
  }
  const allowed = new Set(available);
  const filtered = requestedTopics.filter((id) => allowed.has(id));
  return filtered.length > 0 ? filtered : available;
}

export function App() {
  const [initialUrl] = useState(() => parseExamUrl(window.location.search));
  const [selectedSystemId, setSelectedSystemId] = useState(() =>
    getSystemById(initialUrl.systemId).id,
  );
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>(() =>
    getValidTopicIds(getSystemById(initialUrl.systemId).id, initialUrl.topicIds),
  );
  const [playerName, setPlayerName] = useState('');
  const [tableName, setTableName] = useState(initialUrl.tableName ?? '');
  const [shuffleQuestions, setShuffleQuestions] = useState(false);

  const [screen, setScreen] = useState<ScreenState>('start');
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);

  const selectedSystem = getSystemById(selectedSystemId);

  const handleSelectSystem = useCallback((systemId: string) => {
    const nextSystem = getSystemById(systemId);
    setSelectedSystemId(nextSystem.id);
    setSelectedTopicIds(nextSystem.topics.map((t) => t.id));
  }, []);

  const handleToggleTopic = useCallback((topicId: string) => {
    setSelectedTopicIds((prev) =>
      prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : [...prev, topicId],
    );
  }, []);

  const handleStartExam = useCallback(() => {
    const chosen = selectQuestions(
      selectedSystem,
      selectedTopicIds,
      shuffleQuestions,
    );
    if (chosen.length === 0) {
      return;
    }
    setActiveQuestions(chosen);
    setAnswers([]);
    setScreen('quiz');
  }, [selectedSystem, selectedTopicIds, shuffleQuestions]);

  const handleCompleteQuiz = useCallback((completedAnswers: QuizAnswerRecord[]) => {
    setAnswers(completedAnswers);
    setScreen('result');
  }, []);

  return (
    <div className="app-shell">
      <header className="masthead">
        <h1 className="masthead-title">Допуск к столу · Экзамен по НРИ</h1>
        <span className="masthead-badge">MVP · Static</span>
      </header>

      <main className="main-content">
        {screen === 'start' && (
          <StartScreen
            systems={GAME_SYSTEMS}
            selectedSystem={selectedSystem}
            selectedTopicIds={selectedTopicIds}
            playerName={playerName}
            tableName={tableName}
            shuffleQuestions={shuffleQuestions}
            isFromGmLink={initialUrl.isFromGmLink}
            onSelectSystem={handleSelectSystem}
            onToggleTopic={handleToggleTopic}
            onPlayerNameChange={setPlayerName}
            onTableNameChange={setTableName}
            onToggleShuffle={setShuffleQuestions}
            onStartExam={handleStartExam}
          />
        )}

        {screen === 'quiz' && (
          <QuizScreen
            system={selectedSystem}
            questions={activeQuestions}
            onComplete={handleCompleteQuiz}
            onAbort={() => setScreen('start')}
          />
        )}

        {screen === 'result' && (
          <ResultScreen
            system={selectedSystem}
            questions={activeQuestions}
            answers={answers}
            playerName={playerName}
            tableName={tableName}
            onRetry={handleStartExam}
            onBackToStart={() => setScreen('start')}
          />
        )}
      </main>

      <footer className="app-footer">
        <span>{selectedSystem.licenseNotice}</span>
        {selectedSystem.rulesUrl && (
          <span>
            Правила системы:{' '}
            <a
              href={selectedSystem.rulesUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {selectedSystem.rulesLinkLabel ?? selectedSystem.rulesUrl}
            </a>
          </span>
        )}
      </footer>
    </div>
  );
}

export default App;
