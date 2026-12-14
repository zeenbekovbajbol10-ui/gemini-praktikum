import { useState } from 'react';
import { Code2, Download, Loader2, MessageSquare, Send, Sparkles } from 'lucide-react';
import {
  DEFAULT_BOT_RULES,
  DEFAULT_BOT_SYSTEM,
  LabMetadata,
  UNIVERSITY_STUDENT_QUESTIONS,
} from '../../types/labs';
import { downloadTextFile } from '../../utils/labStorage';
import { LabChecklistCard } from '../LabChecklistCard';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface Lab12Props {
  lab: LabMetadata;
  completedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  onCompleteTasks: (taskIds: string[]) => void;
}

export function Lab12UniversityChatbot({
  lab,
  completedTasks,
  onToggleTask,
  onCompleteTasks,
}: Lab12Props) {
  const [universityName, setUniversityName] = useState('Университет «Ала-Тоо Политех»');
  const [botPurpose, setBotPurpose] = useState(
    'Оперативная справочная поддержка студентов по расписанию занятий, правилам сессии и экзаменов, услугам библиотеки и содержанию учебных дисциплин.'
  );
  const [systemInstruction, setSystemInstruction] = useState(DEFAULT_BOT_SYSTEM);
  const [rules, setRules] = useState(DEFAULT_BOT_RULES);
  const [tab, setTab] = useState<'chat' | 'questions' | 'prototype'>('chat');

  const [history, setHistory] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: 'Здравствуйте! Я учебный чат-бот университета. Задайте вопрос о расписании пар, экзаменах, библиотеке или учебных дисциплинах.',
    },
  ]);
  const [inputMsg, setInputMsg] = useState('');
  const [testedTopics, setTestedTopics] = useState<Record<string, boolean>>({});
  const [prototypeHtml, setPrototypeHtml] = useState('');
  const [prototypeNotes, setPrototypeNotes] = useState('');
  const [loading, setLoading] = useState<'chat' | 'prototype' | null>(null);
  const [error, setError] = useState<string | null>(null);

  function detectTopic(text: string) {
    const lower = text.toLowerCase();
    const updates: Record<string, boolean> = {};
    if (lower.includes('расписан') || lower.includes('пар') || lower.includes('аудитор')) {
      updates['Расписание'] = true;
    }
    if (lower.includes('экзамен') || lower.includes('сесси') || lower.includes('пересдач') || lower.includes('допуск')) {
      updates['Экзамены'] = true;
    }
    if (lower.includes('библиотек') || lower.includes('книг') || lower.includes('читальн')) {
      updates['Библиотека'] = true;
    }
    if (lower.includes('дисциплин') || lower.includes('курс') || lower.includes('силлабус') || lower.includes('электив')) {
      updates['Дисциплины'] = true;
    }
    if (Object.keys(updates).length > 0) {
      setTestedTopics((prev) => {
        const next = { ...prev, ...updates };
        if (next['Расписание'] && next['Экзамены'] && next['Библиотека'] && next['Дисциплины']) {
          onCompleteTasks(['t4']);
        }
        return next;
      });
    }
  }

  async function sendChatMessage(customMessage?: string) {
    const msg = (customMessage ?? inputMsg).trim();
    if (!msg) return;

    setTab('chat');
    setInputMsg('');
    setLoading('chat');
    setError(null);
    detectTopic(msg);

    const prevHistory = history;
    setHistory([...prevHistory, { role: 'user', text: msg }]);

    try {
      const res = await fetch('/api/lab12/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: `Название вуза: ${universityName}. Назначение: ${botPurpose}.\n${systemInstruction}`,
          rules,
          history: prevHistory,
          message: msg,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось получить ответ чат-бота.');

      setHistory((curr) => [...curr, { role: 'model', text: data.reply }]);
      onCompleteTasks(['t1', 't2', 't3', 't5']);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка соединения.');
    } finally {
      setLoading(null);
    }
  }

  async function handleBuildPrototype() {
    setLoading('prototype');
    setError(null);
    try {
      const res = await fetch('/api/lab12/prototype', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          universityName,
          botPurpose,
          systemInstruction,
          rules,
          sampleQuestions: UNIVERSITY_STUDENT_QUESTIONS.slice(0, 6).map((q) => q.question),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось создать прототип.');
      setPrototypeHtml(data.html);
      setPrototypeNotes(data.notes ?? '');
      setTab('prototype');
      onCompleteTasks(['t6']);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка генерации прототипа.');
    } finally {
      setLoading(null);
    }
  }

  const quickPresets = [
    { topic: 'Расписание', q: UNIVERSITY_STUDENT_QUESTIONS[0].question },
    { topic: 'Экзамены', q: UNIVERSITY_STUDENT_QUESTIONS[5].question },
    { topic: 'Библиотека', q: UNIVERSITY_STUDENT_QUESTIONS[8].question },
    { topic: 'Дисциплины', q: UNIVERSITY_STUDENT_QUESTIONS[12].question },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Interactive Stage */}
      <div className="space-y-4 lg:col-span-8">
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setTab('chat')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'chat' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Тестовый чат
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('questions');
                  onCompleteTasks(['t2']);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'questions' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                15 вопросов студентов
              </button>
              <button
                type="button"
                onClick={() => setTab('prototype')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'prototype' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                HTML/CSS/JS прототип
              </button>
            </div>

            <div className="text-xs text-slate-500 font-mono tabular-nums">
              Проверено тем: {Object.keys(testedTopics).length}/4
            </div>
          </div>

          {tab === 'chat' && (
            <div className="flex flex-col">
              {/* Quick Test Bar across 4 required topics */}
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
                <span className="text-xs font-medium text-slate-500">Быстрая проверка тем:</span>
                {quickPresets.map((item) => (
                  <button
                    key={item.topic}
                    type="button"
                    disabled={loading !== null}
                    onClick={() => sendChatMessage(item.q)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      testedTopics[item.topic]
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                    }`}
                  >
                    {item.topic} {testedTopics[item.topic] ? '✓' : ''}
                  </button>
                ))}
              </div>

              {/* Message Feed */}
              <div className="h-[400px] space-y-4 overflow-y-auto p-5">
                {history.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-sky-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-800'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
                {loading === 'chat' && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-500">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Чат-бот готовит ответ...
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendChatMessage();
                }}
                className="flex items-center gap-2 border-t border-slate-200 p-4"
              >
                <input
                  type="text"
                  value={inputMsg}
                  onChange={(e) => setInputMsg(e.target.value)}
                  placeholder="Спросите о расписании, экзамене, библиотеке или дисциплине..."
                  className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading !== null || !inputMsg.trim()}
                  className="flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  Отправить
                </button>
              </form>
            </div>
          )}

          {tab === 'questions' && (
            <div className="divide-y divide-slate-100 p-5">
              <p className="pb-3 text-xs text-slate-600">
                Типовой список из 15 вопросов студентов. Нажмите на любой вопрос, чтобы сразу проверить работу чат-бота.
              </p>
              {UNIVERSITY_STUDENT_QUESTIONS.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono tabular-nums">#{String(item.id).padStart(2, '0')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-600">{item.topic}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-900">{item.question}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => sendChatMessage(item.question)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
                  >
                    Спросить бота
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'prototype' && (
            <div className="p-5 space-y-4">
              {prototypeHtml ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-600">{prototypeNotes || 'Готовый HTML/CSS/JS прототип чат-бота.'}</p>
                    <button
                      type="button"
                      onClick={() => downloadTextFile('university_chatbot.html', prototypeHtml)}
                      className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-slate-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Скачать прототип (.html)
                    </button>
                  </div>
                  <iframe
                    title="Прототип университетского чат-бота"
                    srcDoc={prototypeHtml}
                    sandbox="allow-scripts"
                    className="h-[460px] w-full rounded-lg border border-slate-200 bg-white"
                  />
                </>
              ) : (
                <div className="py-14 text-center">
                  <p className="text-sm text-slate-600">
                    Создайте автономный веб-прототип университетского чат-бота на HTML, CSS и JavaScript с помощью Gemini.
                  </p>
                  <button
                    type="button"
                    disabled={loading !== null}
                    onClick={handleBuildPrototype}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700 disabled:opacity-60"
                  >
                    {loading === 'prototype' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    Создать HTML/CSS/JS прототип
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Control Deck & Checklist */}
      <div className="space-y-5 lg:col-span-4">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5">
          <h3 className="text-sm font-semibold text-slate-900">Концепция и инструкции Gemini</h3>

          <div>
            <label htmlFor="uni-name" className="block text-xs font-medium text-slate-700">
              Университет
            </label>
            <input
              id="uni-name"
              type="text"
              value={universityName}
              onChange={(e) => setUniversityName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bot-purpose" className="block text-xs font-medium text-slate-700">
              1. Назначение чат-бота
            </label>
            <textarea
              id="bot-purpose"
              rows={2}
              value={botPurpose}
              onChange={(e) => {
                setBotPurpose(e.target.value);
                onCompleteTasks(['t1']);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-800 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bot-sys" className="block text-xs font-medium text-slate-700">
              2. Системная инструкция и база знаний
            </label>
            <textarea
              id="bot-sys"
              rows={5}
              value={systemInstruction}
              onChange={(e) => {
                setSystemInstruction(e.target.value);
                onCompleteTasks(['t3']);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs leading-relaxed text-slate-800 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bot-rules" className="block text-xs font-medium text-slate-700">
              3. Ограничения и правила работы
            </label>
            <textarea
              id="bot-rules"
              rows={4}
              value={rules}
              onChange={(e) => {
                setRules(e.target.value);
                onCompleteTasks(['t5']);
              }}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs leading-relaxed text-slate-800 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            disabled={loading !== null}
            onClick={handleBuildPrototype}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-slate-800 disabled:opacity-60"
          >
            {loading === 'prototype' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Code2 className="h-3.5 w-3.5" />}
            Сгенерировать HTML/CSS/JS прототип
          </button>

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
