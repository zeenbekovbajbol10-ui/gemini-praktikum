import { useState } from 'react';
import { Check, Code2, Download, Loader2, RotateCcw, Sparkles, X } from 'lucide-react';
import { DEFAULT_QUIZ_QUESTIONS, LabMetadata, QuizQuestion } from '../../types/labs';
import { downloadTextFile } from '../../utils/labStorage';
import { LabChecklistCard } from '../LabChecklistCard';

interface Lab9Props {
  lab: LabMetadata;
  completedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  onCompleteTasks: (taskIds: string[]) => void;
}

export function Lab9QuizBuilder({
  lab,
  completedTasks,
  onToggleTask,
  onCompleteTasks,
}: Lab9Props) {
  const [quizTitle, setQuizTitle] = useState('Основы искусственного интеллекта');
  const [questions, setQuestions] = useState<QuizQuestion[]>(DEFAULT_QUIZ_QUESTIONS);
  const [topicInput, setTopicInput] = useState('Искусственный интеллект, машинное обучение и нейросети');
  const [difficulty, setDifficulty] = useState('Базовый университетский');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [finished, setFinished] = useState(false);
  const [tab, setTab] = useState<'play' | 'code'>('play');
  const [standaloneHtml, setStandaloneHtml] = useState('');
  const [loading, setLoading] = useState<'quiz' | 'code' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentQuestion = questions[currentIndex];
  const selectedOption = answers[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const score = questions.reduce((acc, q, idx) => (answers[idx] === q.correctIndex ? acc + 1 : acc), 0);

  function handleSelectAnswer(optionIndex: number) {
    if (selectedOption !== undefined || finished) return;
    setAnswers((prev) => ({ ...prev, [currentIndex]: optionIndex }));
    onCompleteTasks(['t2', 't3', 't4', 't5']);
  }

  function handleNext() {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      setFinished(true);
      onCompleteTasks(['t6']);
    }
  }

  function handleRestart() {
    setAnswers({});
    setCurrentIndex(0);
    setFinished(false);
  }

  async function handleGenerateQuiz() {
    setLoading('quiz');
    setError(null);
    try {
      const res = await fetch('/api/lab9/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topicInput, difficulty }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось сгенерировать викторину.');
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        setQuizTitle(data.title || topicInput);
        setQuestions(data.questions.slice(0, 10));
        setAnswers({});
        setCurrentIndex(0);
        setFinished(false);
        setStandaloneHtml('');
        setTab('play');
        onCompleteTasks(['t2', 't3']);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка генерации вопросов.');
    } finally {
      setLoading(null);
    }
  }

  async function handleExportQuizCode() {
    setLoading('code');
    setError(null);
    try {
      const res = await fetch('/api/lab9/export-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: quizTitle, questions }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось сформировать код.');
      setStandaloneHtml(data.html);
      setTab('code');
      onCompleteTasks(['t1']);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка генерации HTML-кода.');
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Interactive Quiz Stage */}
      <div className="space-y-4 lg:col-span-8">
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setTab('play')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'play' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Прохождение викторины
              </button>
              <button
                type="button"
                onClick={() => setTab('code')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'code' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                HTML / CSS / JS код
              </button>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-600 font-mono tabular-nums">
              <span>Отвечено: {answeredCount}/{questions.length}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-900">Баллы: {score}</span>
            </div>
          </div>

          {tab === 'play' ? (
            <div className="p-6">
              {!finished && currentQuestion ? (
                <div>
                  <div className="flex items-center justify-between gap-4 text-xs text-slate-500">
                    <span>{quizTitle}</span>
                    <span className="font-mono tabular-nums">
                      Вопрос {currentIndex + 1} из {questions.length}
                    </span>
                  </div>

                  {/* Clean step progress track */}
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full bg-sky-600 transition-all duration-200"
                      style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                    />
                  </div>

                  <h3 className="mt-6 text-lg font-semibold leading-snug text-slate-900">
                    {currentQuestion.question}
                  </h3>

                  <div className="mt-5 space-y-2.5">
                    {currentQuestion.options.map((opt, idx) => {
                      const isSelected = selectedOption === idx;
                      const isCorrect = idx === currentQuestion.correctIndex;
                      const showResult = selectedOption !== undefined;

                      let buttonStyle =
                        'border-slate-200 bg-white text-slate-800 hover:border-sky-300 hover:bg-sky-50/40';
                      if (showResult) {
                        if (isCorrect) {
                          buttonStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                        } else if (isSelected) {
                          buttonStyle = 'border-red-400 bg-red-50 text-red-950';
                        } else {
                          buttonStyle = 'border-slate-200 bg-slate-50/60 text-slate-400';
                        }
                      }

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={showResult}
                          onClick={() => handleSelectAnswer(idx)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition-colors ${buttonStyle}`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                              {String.fromCharCode(65 + idx)}.
                            </span>
                            <span>{opt}</span>
                          </div>
                          {showResult && isCorrect && (
                            <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                              <Check className="h-4 w-4" /> Верно
                            </span>
                          )}
                          {showResult && isSelected && !isCorrect && (
                            <span className="flex items-center gap-1 text-xs font-semibold text-red-700 whitespace-nowrap shrink-0">
                              <X className="h-4 w-4" /> Неверно
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {selectedOption !== undefined && (
                    <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-xs font-semibold text-slate-800">
                        {selectedOption === currentQuestion.correctIndex
                          ? 'Ответ засчитан (+1 балл)'
                          : 'Неверный вариант (0 баллов)'}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        {currentQuestion.explanation}
                      </p>
                      <div className="mt-4 flex justify-end">
                        <button
                          type="button"
                          onClick={handleNext}
                          className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700"
                        >
                          {currentIndex < questions.length - 1 ? 'Следующий вопрос' : 'Завершить и показать итог'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-100 pb-5">
                    <div>
                      <p className="text-xs font-medium text-slate-500">Итоговый результат</p>
                      <h3 className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
                        {score} из {questions.length} баллов ({Math.round((score / questions.length) * 100)}%)
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Пройти заново
                    </button>
                  </div>

                  <div className="mt-5 divide-y divide-slate-100">
                    {questions.map((q, idx) => {
                      const ok = answers[idx] === q.correctIndex;
                      return (
                        <div key={q.id} className="flex items-start justify-between gap-4 py-3 text-xs">
                          <div>
                            <p className="font-medium text-slate-900">
                              <span className="mr-2 font-mono text-slate-400 tabular-nums">{idx + 1}.</span>
                              {q.question}
                            </p>
                            <p className="mt-1 text-slate-500">
                              Правильный ответ: {q.options[q.correctIndex]}
                            </p>
                          </div>
                          <span
                            className={`font-semibold whitespace-nowrap shrink-0 ${
                              ok ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {ok ? 'Верно (+1)' : 'Ошибка (0)'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-5 space-y-4">
              {standaloneHtml ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-slate-600">
                      Готовый автономный HTML/CSS/JS-файл викторины (можно открыть в любом браузере).
                    </p>
                    <button
                      type="button"
                      onClick={() => downloadTextFile('ai_quiz.html', standaloneHtml)}
                      className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-slate-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Скачать quiz.html
                    </button>
                  </div>
                  <pre className="max-h-[460px] overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                    <code>{standaloneHtml}</code>
                  </pre>
                </>
              ) : (
                <div className="py-12 text-center">
                  <p className="text-sm text-slate-600">
                    Сформируйте исходный HTML, CSS и JavaScript код для этой викторины с помощью Gemini.
                  </p>
                  <button
                    type="button"
                    disabled={loading !== null}
                    onClick={handleExportQuizCode}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700 disabled:opacity-60"
                  >
                    {loading === 'code' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Code2 className="h-4 w-4" />}
                    Сгенерировать HTML/CSS/JS викторины
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Control Deck & Checklist */}
      <div className="space-y-5 lg:col-span-4">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Настройка викторины в Gemini</h3>
          <div>
            <label htmlFor="quiz-topic" className="block text-xs font-medium text-slate-700">
              Тема 10 вопросов
            </label>
            <input
              id="quiz-topic"
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="quiz-diff" className="block text-xs font-medium text-slate-700">
              Сложность
            </label>
            <select
              id="quiz-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            >
              <option>Базовый университетский</option>
              <option>Продвинутый технический</option>
              <option>Для начинающих</option>
            </select>
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={loading !== null}
              onClick={handleGenerateQuiz}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700 disabled:opacity-60"
            >
              {loading === 'quiz' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Сгенерировать 10 вопросов
            </button>
            <button
              type="button"
              disabled={loading !== null}
              onClick={handleExportQuizCode}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50 disabled:opacity-60"
            >
              {loading === 'code' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Code2 className="h-3.5 w-3.5" />}
              Создать HTML/CSS/JS код викторины
            </button>
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}
        </section>

        <LabChecklistCard lab={lab} completedTasks={completedTasks} onToggleTask={onToggleTask} />
      </div>
    </div>
  );
}
