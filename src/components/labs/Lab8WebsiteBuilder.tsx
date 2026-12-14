import { useState } from 'react';
import { Bug, Code2, Download, Eye, Loader2, Monitor, Smartphone, Sparkles, Wrench } from 'lucide-react';
import { LabMetadata } from '../../types/labs';
import { downloadTextFile } from '../../utils/labStorage';
import { LabChecklistCard } from '../LabChecklistCard';

const STARTER_HTML = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Университетский центр ИИ</title>
  <style>
    body {
      margin: 0;
      font-family: system-ui, -apple-system, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      line-height: 1.6;
    }
    .container {
      max-width: 820px;
      margin: 32px auto;
      padding: 28px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
    }
    h1 {
      margin-top: 0;
      font-size: 28px;
      color: #0f172a;
    }
    .gallery {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 16px;
      margin: 20px 0;
    }
    .gallery img {
      width: 100%;
      height: 180px;
      object-fit: cover;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }
    .btn {
      background: #0284c7;
      color: #ffffff;
      border: none;
      padding: 10px 18px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn:hover { background: #0369a1; }
    .fact-box {
      margin-top: 14px;
      padding: 12px 16px;
      background: #f1f5f9;
      border-radius: 8px;
      font-size: 14px;
      display: none;
    }
  </style>
</head>
<body>
  <main class="container">
    <h1>Лаборатория цифровых технологий и ИИ</h1>
    <p>
      Добро пожаловать на учебную веб-страницу, созданную в рамках практической работы № 8.
      Здесь объединены семантическая HTML-разметка, каскадные таблицы стилей CSS и интерактивный JavaScript.
    </p>
    <div class="gallery">
      <img src="/src/assets/images/lab_alpine_campus_1797236859096.jpg" alt="Горный кампус университета" />
      <img src="/src/assets/images/lab_campus_library_1797236860435.jpg" alt="Читальный зал библиотеки" />
    </div>
    <button id="toggleFactBtn" class="btn" type="button">Показать факт о веб-разработке</button>
    <div id="factBox" class="fact-box">
      HTML отвечает за структуру документа, CSS задаёт оформление, а JavaScript добавляет поведение и отклик на действия пользователя.
    </div>
  </main>
  <script>
    const btn = document.getElementById('toggleFactBtn');
    const box = document.getElementById('factBox');
    let visible = false;
    btn.addEventListener('click', () => {
      visible = !visible;
      box.style.display = visible ? 'block' : 'none';
      btn.textContent = visible ? 'Скрыть факт' : 'Показать факт о веб-разработке';
    });
  </script>
</body>
</html>`;

interface Lab8Props {
  lab: LabMetadata;
  completedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  onCompleteTasks: (taskIds: string[]) => void;
}

export function Lab8WebsiteBuilder({
  lab,
  completedTasks,
  onToggleTask,
  onCompleteTasks,
}: Lab8Props) {
  const [topic, setTopic] = useState('Учебный портал о горных исследованиях и экологии Тянь-Шаня');
  const [requirements, setRequirements] = useState(
    'Заголовок h1, 2 текстовых абзаца, 2 фотографии с подписями, аккуратная карточная сетка на CSS и кнопка интерактивного переключения подробностей на JavaScript.'
  );
  const [bugPrompt, setBugPrompt] = useState(
    'Найди и исправь синтаксические ошибки HTML, проблемы с вёрсткой и неработающие обработчики JavaScript.'
  );
  const [htmlCode, setHtmlCode] = useState(STARTER_HTML);
  const [viewMode, setViewMode] = useState<'preview' | 'code'>('preview');
  const [previewWidth, setPreviewWidth] = useState<'desktop' | 'mobile'>('desktop');
  const [loading, setLoading] = useState<'create' | 'fix' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiReport, setAiReport] = useState<{ summary: string; fixes: string[] } | null>(null);

  async function handleGenerateWebsite() {
    setLoading('create');
    setError(null);
    try {
      const res = await fetch('/api/lab8/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'create', topic, requirements }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось сгенерировать сайт.');
      setHtmlCode(data.html);
      setAiReport({ summary: data.summary, fixes: data.fixes ?? [] });
      setViewMode('preview');
      onCompleteTasks(['t1', 't2', 't3', 't4', 't5']);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка соединения с сервером.');
    } finally {
      setLoading(null);
    }
  }

  async function handleFixBugs() {
    setLoading('fix');
    setError(null);
    try {
      const res = await fetch('/api/lab8/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'fix', currentHtml: htmlCode, bugReport: bugPrompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось проверить код.');
      setHtmlCode(data.html);
      setAiReport({ summary: data.summary, fixes: data.fixes ?? [] });
      setViewMode('preview');
      onCompleteTasks(['t5', 't6']);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка соединения с сервером.');
    } finally {
      setLoading(null);
    }
  }

  function handleInjectSampleBug() {
    const broken = htmlCode
      .replace('getElementById(\'toggleFactBtn\')', 'getElementById(\'wrongButtonId\')')
      .replace('</h1>', '<p>Незакрытый заголовок и сломанный ID кнопки');
    setHtmlCode(broken);
    setViewMode('code');
    setAiReport({
      summary: 'В код внесена учебная ошибка (незакрытый тег <h1> и неверный ID кнопки в JS). Нажмите «Найти и исправить ошибки», чтобы Gemini восстановил страницу.',
      fixes: ['Сломанный селектор в JavaScript', 'Нарушенная структура тега <h1>'],
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Interactive Stage: Browser Preview & Code Editor */}
      <div className="space-y-4 lg:col-span-8">
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setViewMode('preview');
                  onCompleteTasks(['t5']);
                }}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  viewMode === 'preview' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Просмотр в браузере
              </button>
              <button
                type="button"
                onClick={() => setViewMode('code')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  viewMode === 'code' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                HTML / CSS / JS код
              </button>
            </div>

            <div className="flex items-center gap-2">
              {viewMode === 'preview' && (
                <div className="hidden sm:flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setPreviewWidth('desktop')}
                    aria-label="Широкий экран"
                    className={`rounded-md p-1.5 transition-colors ${
                      previewWidth === 'desktop' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewWidth('mobile')}
                    aria-label="Мобильный экран"
                    className={`rounded-md p-1.5 transition-colors ${
                      previewWidth === 'mobile' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => downloadTextFile('my_webpage.html', htmlCode)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Скачать HTML
              </button>
            </div>
          </div>

          <div className="bg-slate-100/70 p-4">
            {viewMode === 'preview' ? (
              <div className="flex justify-center">
                <iframe
                  title="Предпросмотр созданной веб-страницы"
                  srcDoc={htmlCode}
                  sandbox="allow-scripts"
                  className={`h-[520px] rounded-lg border border-slate-200 bg-white transition-all ${
                    previewWidth === 'mobile' ? 'w-[375px]' : 'w-full'
                  }`}
                />
              </div>
            ) : (
              <textarea
                value={htmlCode}
                onChange={(e) => setHtmlCode(e.target.value)}
                spellCheck={false}
                className="h-[520px] w-full rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 focus:border-sky-500 focus:outline-none"
              />
            )}
          </div>
        </div>

        {aiReport && (
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h4 className="text-sm font-semibold text-slate-900">Комментарий Gemini по коду</h4>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{aiReport.summary}</p>
            {aiReport.fixes.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-slate-600">
                {aiReport.fixes.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-sky-600">0{idx + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Control Deck & Checklist */}
      <div className="space-y-5 lg:col-span-4">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">1. Генерация веб-страницы</h3>
          <div>
            <label htmlFor="lab8-topic" className="block text-xs font-medium text-slate-700">
              Тема сайта
            </label>
            <input
              id="lab8-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              placeholder="Например: Портфолио студента-программиста"
            />
          </div>

          <div>
            <label htmlFor="lab8-req" className="block text-xs font-medium text-slate-700">
              Требования (HTML, изображения, CSS, кнопка JS)
            </label>
            <textarea
              id="lab8-req"
              rows={3}
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs leading-relaxed text-slate-800 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={loading !== null}
            onClick={handleGenerateWebsite}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-sky-700 disabled:opacity-60"
          >
            {loading === 'create' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Создать сайт через Gemini
          </button>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">2. Поиск и исправление ошибок</h3>
            <textarea
              rows={2}
              value={bugPrompt}
              onChange={(e) => setBugPrompt(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-sky-500 focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={loading !== null}
                onClick={handleFixBugs}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800 disabled:opacity-60"
              >
                {loading === 'fix' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wrench className="h-3.5 w-3.5" />}
                Найти и исправить ошибки
              </button>
              <button
                type="button"
                onClick={handleInjectSampleBug}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
                title="Внести тестовую ошибку для проверки ИИ"
              >
                <Bug className="h-3.5 w-3.5 text-amber-600" />
                Тест-ошибка
              </button>
            </div>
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
