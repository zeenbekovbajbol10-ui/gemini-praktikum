import { ChangeEvent, useState } from 'react';
import { GitCompare, Image as ImageIcon, Loader2, Sparkles, Table2, Upload } from 'lucide-react';
import { DetectedObjectRow, LabMetadata, SAMPLE_IMAGES } from '../../types/labs';
import { LabChecklistCard } from '../LabChecklistCard';

interface Lab13Props {
  lab: LabMetadata;
  completedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  onCompleteTasks: (taskIds: string[]) => void;
}

export function Lab13MultimodalVision({
  lab,
  completedTasks,
  onToggleTask,
  onCompleteTasks,
}: Lab13Props) {
  const [selectedSample, setSelectedSample] = useState(SAMPLE_IMAGES[0]);
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string | null>(null);
  const [uploadedMimeType, setUploadedMimeType] = useState<string | null>(null);
  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  const [tab, setTab] = useState<'analyze' | 'objects' | 'compare'>('analyze');
  const [taskPrompt, setTaskPrompt] = useState(
    'Опиши сцену на фотографии: определи место действия, освещение, назначение предметов и общую атмосферу.'
  );
  const [analysisText, setAnalysisText] = useState('');
  const [followUpInput, setFollowUpInput] = useState('');
  const [qaHistory, setQaHistory] = useState<Array<{ q: string; a: string }>>([]);

  const [objectsSummary, setObjectsSummary] = useState('');
  const [objectsTable, setObjectsTable] = useState<DetectedObjectRow[]>([]);

  const [promptA, setPromptA] = useState('Перечисли кратко только технические устройства и рабочие инструменты в кадре.');
  const [promptB, setPromptB] = useState('Дай развёрнутое описание эргономики, освещения и организации пространства на этом фото.');
  const [compareResult, setCompareResult] = useState<{
    resultA: string;
    resultB: string;
    comparison: string;
  } | null>(null);

  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Пожалуйста, выберите файл изображения (JPG, PNG или WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedDataUrl(reader.result);
        setUploadedMimeType(file.type);
        setImageLoadFailed(false);
        setAnalysisText('');
        setObjectsTable([]);
        setQaHistory([]);
        setCompareResult(null);
        onCompleteTasks(['t1']);
      }
    };
    reader.readAsDataURL(file);
  }

  function getImagePayload() {
    if (uploadedDataUrl && uploadedMimeType) {
      return { imageBase64: uploadedDataUrl, mimeType: uploadedMimeType };
    }
    return { assetPath: selectedSample.assetPath };
  }

  async function runVisionAction(mode: 'analyze' | 'objects' | 'question' | 'compare', customQuestion?: string) {
    setLoading(mode);
    setError(null);
    try {
      const payload = {
        ...getImagePayload(),
        mode,
        prompt: mode === 'question' ? customQuestion : mode === 'compare' ? promptA : taskPrompt,
        secondPrompt: mode === 'compare' ? promptB : undefined,
      };
      const res = await fetch('/api/lab13/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось проанализировать изображение.');

      if (mode === 'analyze') {
        setAnalysisText(data.answer ?? '');
        onCompleteTasks(['t1', 't2', 't3']);
      } else if (mode === 'objects') {
        setObjectsSummary(data.summary ?? '');
        setObjectsTable(data.objects ?? []);
        setTab('objects');
        onCompleteTasks(['t1', 't4']);
      } else if (mode === 'question' && customQuestion) {
        setQaHistory((prev) => [...prev, { q: customQuestion, a: data.answer ?? '' }]);
        setFollowUpInput('');
        onCompleteTasks(['t5']);
      } else if (mode === 'compare') {
        setCompareResult(data);
        setTab('compare');
        onCompleteTasks(['t6']);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка мультимодального анализа.');
    } finally {
      setLoading(null);
    }
  }

  const activeImgSrc = uploadedDataUrl || selectedSample.assetPath;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Multimodal Stage */}
      <div className="space-y-5 lg:col-span-8">
        {/* Image Frame & Sample Selector */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
            <h3 className="text-sm font-semibold text-slate-900">Исследуемое изображение</h3>
            <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5" />
              Загрузить своё фото
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12 items-stretch">
            <div className="md:col-span-8 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
              {!imageLoadFailed ? (
                <img
                  src={activeImgSrc}
                  alt={uploadedDataUrl ? 'Загруженная пользователем фотография' : selectedSample.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImageLoadFailed(true)}
                  className="h-72 w-full object-cover"
                />
              ) : (
                <div className="flex h-72 w-full flex-col items-center justify-center gap-2 bg-slate-100 text-slate-500">
                  <ImageIcon className="h-8 w-8" />
                  <span className="text-xs">Изображение не загрузилось</span>
                </div>
              )}
            </div>

            <div className="md:col-span-4 flex flex-col justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">Учебные образцы:</p>
              <div className="space-y-2">
                {SAMPLE_IMAGES.map((sample) => {
                  const isActive = !uploadedDataUrl && selectedSample.id === sample.id;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => {
                        setUploadedDataUrl(null);
                        setUploadedMimeType(null);
                        setSelectedSample(sample);
                        setImageLoadFailed(false);
                        onCompleteTasks(['t1']);
                      }}
                      className={`w-full rounded-lg border p-2.5 text-left transition-colors ${
                        isActive
                          ? 'border-sky-500 bg-sky-50/70'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <p className="text-xs font-semibold text-slate-900">{sample.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">{sample.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Results Tabs */}
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setTab('analyze')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'analyze' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Анализ и вопросы
              </button>
              <button
                type="button"
                onClick={() => setTab('objects')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'objects' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Таблица объектов
              </button>
              <button
                type="button"
                onClick={() => setTab('compare')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'compare' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GitCompare className="h-3.5 w-3.5" />
                Сравнение запросов
              </button>
            </div>
          </div>

          {tab === 'analyze' && (
            <div className="p-5 space-y-5">
              {analysisText ? (
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
                  {analysisText}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                  Нажмите «Проанализировать изображение» справа, чтобы получить развёрнутое описание сцены.
                </div>
              )}

              {/* Additional Q&A */}
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <h4 className="text-xs font-semibold text-slate-900">Дополнительные вопросы по изображению</h4>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (followUpInput.trim()) runVisionAction('question', followUpInput.trim());
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={followUpInput}
                    onChange={(e) => setFollowUpInput(e.target.value)}
                    placeholder="Например: Какие надписи видны на предметах? Какое время суток на фото?"
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading !== null || !followUpInput.trim()}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-slate-800 disabled:opacity-50"
                  >
                    {loading === 'question' ? 'Запрос...' : 'Спросить'}
                  </button>
                </form>

                {qaHistory.length > 0 && (
                  <div className="space-y-3 pt-2">
                    {qaHistory.map((item, idx) => (
                      <div key={idx} className="rounded-lg border border-slate-200 p-3.5 text-sm">
                        <p className="font-medium text-slate-900">Вопрос: {item.q}</p>
                        <p className="mt-1.5 leading-relaxed text-slate-600 whitespace-pre-wrap">{item.a}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'objects' && (
            <div className="p-5 space-y-4">
              {objectsTable.length > 0 ? (
                <>
                  {objectsSummary && <p className="text-xs text-slate-600">{objectsSummary}</p>}
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pr-3 font-medium">Объект</th>
                          <th className="py-2.5 px-3 font-medium">Категория</th>
                          <th className="py-2.5 px-3 text-right font-medium">Кол-во</th>
                          <th className="py-2.5 px-3 font-medium">Расположение</th>
                          <th className="py-2.5 pl-3 font-medium">Детали / признаки</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {objectsTable.map((obj, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70">
                            <td className="py-2.5 pr-3 font-semibold text-slate-900">{obj.name}</td>
                            <td className="py-2.5 px-3 text-slate-600">{obj.category}</td>
                            <td className="py-2.5 px-3 text-right font-mono text-slate-900 tabular-nums">
                              {obj.count}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">{obj.position}</td>
                            <td className="py-2.5 pl-3 text-slate-600">{obj.attributes}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="py-10 text-center">
                  <p className="text-xs text-slate-500">
                    Попросите Gemini распознать объекты и составить структурированную таблицу.
                  </p>
                  <button
                    type="button"
                    disabled={loading !== null}
                    onClick={() => runVisionAction('objects')}
                    className="mt-3 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700 disabled:opacity-60"
                  >
                    {loading === 'objects' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Table2 className="h-3.5 w-3.5" />}
                    Составить таблицу объектов
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'compare' && (
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="cmp-a" className="block text-xs font-medium text-slate-700">
                    Запрос А (узкий / предметный)
                  </label>
                  <textarea
                    id="cmp-a"
                    rows={2}
                    value={promptA}
                    onChange={(e) => setPromptA(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cmp-b" className="block text-xs font-medium text-slate-700">
                    Запрос Б (контекстный / аналитический)
                  </label>
                  <textarea
                    id="cmp-b"
                    rows={2}
                    value={promptB}
                    onChange={(e) => setPromptB(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={loading !== null}
                onClick={() => runVisionAction('compare')}
                className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700 disabled:opacity-60"
              >
                {loading === 'compare' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <GitCompare className="h-3.5 w-3.5" />}
                Сравнить результаты двух запросов
              </button>

              {compareResult && (
                <div className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 p-3.5">
                      <p className="text-xs font-semibold text-slate-900">Результат запроса А</p>
                      <p className="mt-2 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
                        {compareResult.resultA}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3.5">
                      <p className="text-xs font-semibold text-slate-900">Результат запроса Б</p>
                      <p className="mt-2 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
                        {compareResult.resultB}
                      </p>
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-900">Вывод о влиянии формулировки запроса</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{compareResult.comparison}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Control Deck & Checklist */}
      <div className="space-y-5 lg:col-span-4">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Текстовая задача для фото</h3>
          <div>
            <label htmlFor="lab13-prompt" className="block text-xs font-medium text-slate-700">
              Описание задачи
            </label>
            <textarea
              id="lab13-prompt"
              rows={3}
              value={taskPrompt}
              onChange={(e) => {
                setTaskPrompt(e.target.value);
                onCompleteTasks(['t2']);
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-200 p-2.5 text-xs leading-relaxed text-slate-800 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => runVisionAction('analyze')}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700 disabled:opacity-60"
            >
              {loading === 'analyze' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Проанализировать изображение
            </button>

            <button
              type="button"
              disabled={loading !== null}
              onClick={() => runVisionAction('objects')}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50 disabled:opacity-60"
            >
              {loading === 'objects' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Table2 className="h-3.5 w-3.5" />}
              Составить таблицу объектов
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
