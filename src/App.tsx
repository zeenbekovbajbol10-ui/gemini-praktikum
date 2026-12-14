import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { FinalProjectStudio } from './components/labs/FinalProjectStudio';
import { Lab10EconomicAnalysis } from './components/labs/Lab10EconomicAnalysis';
import { Lab11TextTranslation } from './components/labs/Lab11TextTranslation';
import { Lab12UniversityChatbot } from './components/labs/Lab12UniversityChatbot';
import { Lab13MultimodalVision } from './components/labs/Lab13MultimodalVision';
import { Lab14StudentAssistant } from './components/labs/Lab14StudentAssistant';
import { Lab8WebsiteBuilder } from './components/labs/Lab8WebsiteBuilder';
import { Lab9QuizBuilder } from './components/labs/Lab9QuizBuilder';
import { LabId, LABS_META } from './types/labs';
import { loadProgress, ProgressMap, saveProgress } from './utils/labStorage';

export default function App() {
  const [activeLabId, setActiveLabId] = useState<LabId>('lab8');
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress());
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const activeLab = useMemo(
    () => LABS_META.find((l) => l.id === activeLabId) ?? LABS_META[0],
    [activeLabId]
  );

  const totalTasks = useMemo(
    () => LABS_META.reduce((sum, lab) => sum + lab.tasks.length, 0),
    []
  );

  const completedTotal = useMemo(
    () =>
      LABS_META.reduce(
        (sum, lab) => sum + lab.tasks.filter((t) => progress[lab.id]?.[t.id]).length,
        0
      ),
    [progress]
  );

  function handleToggleTask(taskId: string) {
    setProgress((prev) => ({
      ...prev,
      [activeLabId]: {
        ...prev[activeLabId],
        [taskId]: !prev[activeLabId]?.[taskId],
      },
    }));
  }

  function handleCompleteTasks(taskIds: string[]) {
    setProgress((prev) => {
      const nextLab = { ...prev[activeLabId] };
      let changed = false;
      for (const id of taskIds) {
        if (!nextLab[id]) {
          nextLab[id] = true;
          changed = true;
        }
      }
      if (!changed) return prev;
      return { ...prev, [activeLabId]: nextLab };
    });
  }

  function handleNextLab() {
    const idx = LABS_META.findIndex((l) => l.id === activeLabId);
    const next = LABS_META[(idx + 1) % LABS_META.length];
    setActiveLabId(next.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleResetProgress() {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    const empty: ProgressMap = {
      lab8: {},
      lab9: {},
      lab10: {},
      lab11: {},
      lab12: {},
      lab13: {},
      lab14: {},
      final: {},
    };
    setProgress(empty);
    setConfirmReset(false);
  }

  const labProps = {
    lab: activeLab,
    completedTasks: progress[activeLabId] ?? {},
    onToggleTask: handleToggleTask,
    onCompleteTasks: handleCompleteTasks,
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveLabId('lab8');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Gemini Практикум
          </a>

          {/* Zone 2: 4 single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveLabId('lab8')}
              className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                activeLabId === 'lab8' || activeLabId === 'lab9' ? 'text-slate-900 underline' : ''
              }`}
            >
              Код и Викторина
            </button>
            <button
              type="button"
              onClick={() => setActiveLabId('lab10')}
              className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                activeLabId === 'lab10' || activeLabId === 'lab11' ? 'text-slate-900 underline' : ''
              }`}
            >
              Данные и Текст
            </button>
            <button
              type="button"
              onClick={() => setActiveLabId('lab12')}
              className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                activeLabId === 'lab12' || activeLabId === 'lab13' || activeLabId === 'lab14'
                  ? 'text-slate-900 underline'
                  : ''
              }`}
            >
              Чат-бот и Зрение
            </button>
            <button
              type="button"
              onClick={() => setActiveLabId('final')}
              className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                activeLabId === 'final' ? 'text-slate-900 underline' : ''
              }`}
            >
              Итоговый проект
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleNextLab}
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800"
            >
              Следующая работа
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-6 py-7 space-y-6">
        {/* Course Title & Lab Selector Strip */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Учебная лаборатория ИИ</span>
                <span aria-hidden="true">·</span>
                <span>Практические работы № 8–14 и итоговый проект</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-medium text-slate-700 tabular-nums">
                  Прогресс: {completedTotal}/{totalTasks}
                </span>
              </div>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {activeLab.number === 'Итог'
                  ? activeLab.title
                  : `Практическая работа ${activeLab.number}. ${activeLab.title}`}
              </h1>
            </div>
          </div>

          {/* Segmented Module Tabs */}
          <div
            role="tablist"
            aria-label="Выбор практической работы"
            className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5"
          >
            {LABS_META.map((lab) => {
              const isSelected = lab.id === activeLabId;
              const done = lab.tasks.filter((t) => progress[lab.id]?.[t.id]).length;
              const allDone = done === lab.tasks.length;
              return (
                <button
                  key={lab.id}
                  role="tab"
                  aria-selected={isSelected}
                  type="button"
                  onClick={() => setActiveLabId(lab.id)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-sky-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className={`font-mono tabular-nums ${isSelected ? 'text-sky-100' : 'text-slate-400'}`}>
                    {lab.number}
                  </span>
                  <span>{lab.shortTitle}</span>
                  <span
                    className={`flex items-center gap-0.5 font-mono text-[11px] tabular-nums ${
                      isSelected
                        ? 'text-sky-100'
                        : allDone
                          ? 'text-emerald-700'
                          : 'text-slate-400'
                    }`}
                  >
                    {allDone ? <Check className="h-3 w-3" /> : `${done}/${lab.tasks.length}`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Lab Interactive Sandbox */}
        <section aria-label={activeLab.title}>
          {activeLabId === 'lab8' && <Lab8WebsiteBuilder {...labProps} />}
          {activeLabId === 'lab9' && <Lab9QuizBuilder {...labProps} />}
          {activeLabId === 'lab10' && <Lab10EconomicAnalysis {...labProps} />}
          {activeLabId === 'lab11' && <Lab11TextTranslation {...labProps} />}
          {activeLabId === 'lab12' && <Lab12UniversityChatbot {...labProps} />}
          {activeLabId === 'lab13' && <Lab13MultimodalVision {...labProps} />}
          {activeLabId === 'lab14' && <Lab14StudentAssistant {...labProps} />}
          {activeLabId === 'final' && <FinalProjectStudio {...labProps} />}
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500">
          <span>Практикум по искусственному интеллекту · Работы № 8–14 и итоговый проект</span>
          <button
            type="button"
            onClick={handleResetProgress}
            className={`font-medium transition-colors ${
              confirmReset ? 'text-red-700 underline' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {confirmReset ? 'Нажмите ещё раз для подтверждения сброса' : 'Сбросить прогресс заданий'}
          </button>
        </div>
      </footer>
    </div>
  );
}
