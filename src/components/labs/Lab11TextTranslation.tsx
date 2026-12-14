import { useState } from 'react';
import { Check, Copy, GitCompare, Languages, Loader2, Sparkles } from 'lucide-react';
import { DEFAULT_RU_TEXT, LabMetadata } from '../../types/labs';
import { LabChecklistCard } from '../LabChecklistCard';

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

interface Lab11Props {
  lab: LabMetadata;
  completedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  onCompleteTasks: (taskIds: string[]) => void;
}

export function Lab11TextTranslation({
  lab,
  completedTasks,
  onToggleTask,
  onCompleteTasks,
}: Lab11Props) {
  const [sourceText, setSourceText] = useState(DEFAULT_RU_TEXT);
  const [english, setEnglish] = useState('');
  const [kyrgyz, setKyrgyz] = useState('');
  const [scientific, setScientific] = useState('');
  const [summary, setSummary] = useState('');
  const [comparison, setComparison] = useState('');
  const [loadingTask, setLoadingTask] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sourceWords = countWords(sourceText);
  const summaryWords = countWords(summary);

  async function runTransform(task: 'all' | 'english' | 'kyrgyz' | 'scientific' | 'summary' | 'compare') {
    setLoadingTask(task);
    setError(null);
    try {
      const res = await fetch('/api/lab11/transform', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: sourceText,
          task,
          variants: { english, kyrgyz, scientific, summary },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось обработать текст.');

      if (task === 'all') {
        setEnglish(data.english ?? '');
        setKyrgyz(data.kyrgyz ?? '');
        setScientific(data.scientific ?? '');
        setSummary(data.summary ?? '');
        setComparison(data.comparison ?? '');
        onCompleteTasks(['t1', 't2', 't3', 't4', 't5', 't6']);
      } else if (task === 'english') {
        setEnglish(data.english ?? '');
        onCompleteTasks(['t1', 't2']);
      } else if (task === 'kyrgyz') {
        setKyrgyz(data.kyrgyz ?? '');
        onCompleteTasks(['t1', 't3']);
      } else if (task === 'scientific') {
        setScientific(data.scientific ?? '');
        onCompleteTasks(['t1', 't4']);
      } else if (task === 'summary') {
        setSummary(data.summary ?? '');
        onCompleteTasks(['t1', 't5']);
      } else if (task === 'compare') {
        setComparison(data.comparison ?? '');
        onCompleteTasks(['t6']);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка соединения с сервером.');
    } finally {
      setLoadingTask(null);
    }
  }

  function handleCopy(key: string, value: string) {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  const cards = [
    {
      key: 'english',
      title: 'Перевод на английский',
      value: english,
      task: 'english' as const,
      meta: `${countWords(english)} слов`,
    },
    {
      key: 'kyrgyz',
      title: 'Перевод на кыргызский',
      value: kyrgyz,
      task: 'kyrgyz' as const,
      meta: `${countWords(kyrgyz)} слов`,
    },
    {
      key: 'scientific',
      title: 'Научный стиль (русский)',
      value: scientific,
      task: 'scientific' as const,
      meta: `${countWords(scientific)} слов`,
    },
    {
      key: 'summary',
      title: 'Сокращение до 150 слов',
      value: summary,
      task: 'summary' as const,
      meta: summary
        ? summaryWords <= 150
          ? `${summaryWords} / 150 слов · Лимит соблюдён`
          : `${summaryWords} / 150 слов · Превышение`
        : 'Лимит: до 150 слов',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Translation & Comparison Matrix */}
      <div className="space-y-5 lg:col-span-8">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="lab11-source" className="text-sm font-semibold text-slate-900">
              Исходный текст (русский язык)
            </label>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {sourceWords} слов · {sourceText.length} символов
            </span>
          </div>
          <textarea
            id="lab11-source"
            rows={5}
            value={sourceText}
            onChange={(e) => {
              setSourceText(e.target.value);
              onCompleteTasks(['t1']);
            }}
            className="mt-2.5 w-full rounded-lg border border-slate-200 p-3 text-sm leading-relaxed text-slate-800 focus:border-sky-500 focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Можно выполнить все этапы одной кнопкой или запускать каждый вариант отдельно.
            </p>
            <button
              type="button"
              disabled={loadingTask !== null}
              onClick={() => runTransform('all')}
              className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700 disabled:opacity-60"
            >
              {loadingTask === 'all' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Выполнить все преобразования
            </button>
          </div>
        </div>

        {/* 4 Output Variants Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {cards.map((card) => (
            <section key={card.key} className="flex flex-col rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-2.5">
                <h3 className="text-sm font-semibold text-slate-900">{card.title}</h3>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums">{card.meta}</span>
              </div>

              <div className="mt-3 min-h-[140px] flex-1 text-sm leading-relaxed text-slate-700">
                {card.value ? (
                  <p className="whitespace-pre-wrap">{card.value}</p>
                ) : (
                  <p className="text-xs text-slate-400">
                    Результат появится после запуска обработки через Gemini.
                  </p>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                <button
                  type="button"
                  disabled={loadingTask !== null}
                  onClick={() => runTransform(card.task)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50 disabled:opacity-60"
                >
                  {loadingTask === card.task ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Languages className="h-3 w-3" />
                  )}
                  Обновить
                </button>
                <button
                  type="button"
                  disabled={!card.value}
                  onClick={() => handleCopy(card.key, card.value)}
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-slate-600 whitespace-nowrap shrink-0 hover:bg-slate-100 disabled:opacity-40"
                >
                  {copiedKey === card.key ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === card.key ? 'Скопировано' : 'Копировать'}
                </button>
              </div>
            </section>
          ))}
        </div>

        {/* Comparison Table & Narrative */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">Сравнение оригинала и полученных вариантов</h3>
            <button
              type="button"
              disabled={loadingTask !== null}
              onClick={() => runTransform('compare')}
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-slate-800 disabled:opacity-60"
            >
              {loadingTask === 'compare' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <GitCompare className="h-3.5 w-3.5" />}
              Сравнить варианты
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-medium">Вариант текста</th>
                  <th className="py-2 px-4 text-right font-medium">Слов</th>
                  <th className="py-2 px-4 text-right font-medium">Символов</th>
                  <th className="py-2 pl-4 text-right font-medium">Объём к оригиналу</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {[
                  { label: 'Оригинал (RU)', val: sourceText },
                  { label: 'Английский (EN)', val: english },
                  { label: 'Кыргызский (KY)', val: kyrgyz },
                  { label: 'Научный стиль (RU)', val: scientific },
                  { label: 'Сокращённый (<=150 слов)', val: summary },
                ].map((row) => {
                  const w = countWords(row.val);
                  const ratio = sourceWords > 0 && w > 0 ? Math.round((w / sourceWords) * 100) : 0;
                  return (
                    <tr key={row.label}>
                      <td className="py-2 pr-4 font-sans font-medium text-slate-800">{row.label}</td>
                      <td className="py-2 px-4 text-right text-slate-700">{w || '—'}</td>
                      <td className="py-2 px-4 text-right text-slate-700">{row.val.length || '—'}</td>
                      <td className="py-2 pl-4 text-right text-slate-700">{ratio ? `${ratio}%` : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {comparison && (
            <div className="rounded-lg bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
              {comparison}
            </div>
          )}
        </section>
      </div>

      {/* Control Deck & Checklist */}
      <div className="space-y-5 lg:col-span-4">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Быстрые действия</h3>
          <p className="text-xs leading-relaxed text-slate-600">
            Используйте свой текст или готовый учебный фрагмент. Модель выполнит перевод на английский и кыргызский, перепишет текст в академическом стиле и сожмёт объём до 150 слов.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              disabled={loadingTask !== null}
              onClick={() => runTransform('english')}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
            >
              На английский
            </button>
            <button
              type="button"
              disabled={loadingTask !== null}
              onClick={() => runTransform('kyrgyz')}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
            >
              На кыргызский
            </button>
            <button
              type="button"
              disabled={loadingTask !== null}
              onClick={() => runTransform('scientific')}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
            >
              Научный стиль
            </button>
            <button
              type="button"
              disabled={loadingTask !== null}
              onClick={() => runTransform('summary')}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
            >
              До 150 слов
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
