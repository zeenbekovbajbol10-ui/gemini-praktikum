import { useState } from 'react';
import { Code2, Download, Loader2, Play, Sparkles } from 'lucide-react';
import { FINAL_PROJECT_TEMPLATES, FinalProjectTemplate, LabMetadata } from '../../types/labs';
import { downloadTextFile } from '../../utils/labStorage';
import { LabChecklistCard } from '../LabChecklistCard';

interface FinalProjectProps {
  lab: LabMetadata;
  completedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  onCompleteTasks: (taskIds: string[]) => void;
}

export function FinalProjectStudio({
  lab,
  completedTasks,
  onToggleTask,
  onCompleteTasks,
}: FinalProjectProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<FinalProjectTemplate>(FINAL_PROJECT_TEMPLATES[0]);
  const [appTitle, setAppTitle] = useState(FINAL_PROJECT_TEMPLATES[0].defaultTitle);
  const [goal, setGoal] = useState(FINAL_PROJECT_TEMPLATES[0].goal);
  const [systemPrompt, setSystemPrompt] = useState(FINAL_PROJECT_TEMPLATES[0].systemPrompt);
  const [userInput, setUserInput] = useState(FINAL_PROJECT_TEMPLATES[0].sampleInput);
  const [output, setOutput] = useState('');
  const [prototypeHtml, setPrototypeHtml] = useState('');
  const [stageTab, setStageTab] = useState<'test' | 'preview'>('test');
  const [loading, setLoading] = useState<'run' | 'export' | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleSelectTemplate(tpl: FinalProjectTemplate) {
    setSelectedTemplate(tpl);
    setAppTitle(tpl.defaultTitle);
    setGoal(tpl.goal);
    setSystemPrompt(tpl.systemPrompt);
    setUserInput(tpl.sampleInput);
    setOutput('');
    setPrototypeHtml('');
    setStageTab('test');
    onCompleteTasks(['t1', 't2']);
  }

  async function handleRunProject() {
    setLoading('run');
    setError(null);
    try {
      const res = await fetch('/api/final-project/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateName: selectedTemplate.name,
          appTitle,
          goal,
          systemPrompt,
          userInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось выполнить запрос проекта.');
      setOutput(data.output ?? '');
      setStageTab('test');
      onCompleteTasks(['t1', 't2', 't3']);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка запуска ИИ-приложения.');
    } finally {
      setLoading(null);
    }
  }

  async function handleExportPrototype() {
    setLoading('export');
    setError(null);
    try {
      const res = await fetch('/api/final-project/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateName: selectedTemplate.name,
          appTitle,
          goal,
          systemPrompt,
          samplePrompt: userInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось сформировать HTML-прототип.');
      setPrototypeHtml(data.html ?? '');
      setStageTab('preview');
      onCompleteTasks(['t4']);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка генерации HTML-прототипа.');
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Studio Stage */}
      <div className="space-y-5 lg:col-span-8">
        {/* 10 Project Topics Selector */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">1. Выбор направления итогового проекта</h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">10 тем на выбор</span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {FINAL_PROJECT_TEMPLATES.map((tpl, idx) => {
              const active = selectedTemplate.id === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl)}
                  className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-colors ${
                    active
                      ? 'border-sky-500 bg-sky-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900">{tpl.name}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">{tpl.goal}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Live Runner & HTML Prototype Preview */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setStageTab('test')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  stageTab === 'test' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Play className="h-3.5 w-3.5" />
                Тестирование приложения
              </button>
              <button
                type="button"
                onClick={() => setStageTab('preview')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  stageTab === 'preview' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                HTML-прототип проекта
              </button>
            </div>

            {prototypeHtml && (
              <button
                type="button"
                onClick={() => downloadTextFile(`${selectedTemplate.id}_project.html`, prototypeHtml)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Скачать HTML
              </button>
            )}
          </div>

          {stageTab === 'test' ? (
            <div className="p-5 space-y-4">
              <div>
                <h4 className="text-base font-semibold text-slate-900">{appTitle}</h4>
                <p className="mt-0.5 text-xs text-slate-500">{goal}</p>
              </div>

              <div>
                <label htmlFor="final-input" className="block text-xs font-medium text-slate-700">
                  Тестовый запрос пользователя
                </label>
                <textarea
                  id="final-input"
                  rows={3}
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={loading !== null}
                  onClick={handleRunProject}
                  className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700 disabled:opacity-60"
                >
                  {loading === 'run' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  Запустить в Gemini
                </button>
                <button
                  type="button"
                  disabled={loading !== null}
                  onClick={handleExportPrototype}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50 disabled:opacity-60"
                >
                  {loading === 'export' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Code2 className="h-3.5 w-3.5" />}
                  Создать HTML-прототип
                </button>
              </div>

              {output && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-800">Ответ приложения «{appTitle}»:</p>
                  <div className="mt-2 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                    {output}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-5">
              {prototypeHtml ? (
                <iframe
                  title="Предпросмотр итогового ИИ-проекта"
                  srcDoc={prototypeHtml}
                  sandbox="allow-scripts"
                  className="h-[480px] w-full rounded-lg border border-slate-200 bg-white"
                />
              ) : (
                <div className="py-14 text-center">
                  <p className="text-sm text-slate-600">
                    Сформируйте готовый HTML/CSS/JS-прототип выбранного вами итогового проекта.
                  </p>
                  <button
                    type="button"
                    disabled={loading !== null}
                    onClick={handleExportPrototype}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700 disabled:opacity-60"
                  >
                    {loading === 'export' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Code2 className="h-4 w-4" />}
                    Сгенерировать HTML-прототип
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Control Deck: App Architect & Checklist */}
      <div className="space-y-5 lg:col-span-4">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5">
          <h3 className="text-sm font-semibold text-slate-900">2. Архитектура вашего приложения</h3>

          <div>
            <label htmlFor="final-title" className="block text-xs font-medium text-slate-700">
              Название проекта
            </label>
            <input
              id="final-title"
              type="text"
              value={appTitle}
              onChange={(e) => {
                setAppTitle(e.target.value);
                onCompleteTasks(['t2']);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="final-goal" className="block text-xs font-medium text-slate-700">
              Цель и целевая аудитория
            </label>
            <textarea
              id="final-goal"
              rows={2}
              value={goal}
              onChange={(e) => {
                setGoal(e.target.value);
                onCompleteTasks(['t2']);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="final-sys" className="block text-xs font-medium text-slate-700">
              Системная инструкция для Gemini
            </label>
            <textarea
              id="final-sys"
              rows={5}
              value={systemPrompt}
              onChange={(e) => {
                setSystemPrompt(e.target.value);
                onCompleteTasks(['t2']);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs leading-relaxed text-slate-800 focus:border-sky-500 focus:outline-none"
            />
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
