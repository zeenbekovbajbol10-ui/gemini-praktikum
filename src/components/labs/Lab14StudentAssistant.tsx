import { useState } from 'react';
import { BookOpen, Loader2, Send, Sparkles } from 'lucide-react';
import { LabMetadata } from '../../types/labs';
import { LabChecklistCard } from '../LabChecklistCard';

interface Message {
  role: 'user' | 'model';
  text: string;
}

const SAMPLE_STUDENT_QUESTIONS = [
  {
    category: 'Программирование',
    text: 'Объясни разницу между циклом for и while в Python на коротком примере.',
  },
  {
    category: 'Экономика',
    text: 'Что такое точка безубыточности и по какой формуле она рассчитывается?',
  },
  {
    category: 'Подготовка к сессии',
    text: 'Составь план подготовки к устному зачёту по истории за 3 дня.',
  },
  {
    category: 'Иностранный язык',
    text: 'В чём разница между Present Simple и Present Continuous в английском?',
  },
];

interface Lab14Props {
  lab: LabMetadata;
  completedTasks: Record<string, boolean>;
  onToggleTask: (taskId: string) => void;
  onCompleteTasks: (taskIds: string[]) => void;
}

export function Lab14StudentAssistant({
  lab,
  completedTasks,
  onToggleTask,
  onCompleteTasks,
}: Lab14Props) {
  const [category, setCategory] = useState('Общие учебные дисциплины');
  const [questionInput, setQuestionInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      text: 'Привет! Я прототип приложения «Помощник студента». Введите свой учебный вопрос в поле ниже или выберите один из тестовых примеров справа.',
    },
  ]);
  const [testedCount, setTestedCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSendQuestion(customText?: string, customCategory?: string) {
    const text = (customText ?? questionInput).trim();
    if (!text) return;

    const activeCat = customCategory ?? category;
    if (customCategory) setCategory(customCategory);
    setQuestionInput('');
    setLoading(true);
    setError(null);

    const prevMessages = messages;
    setMessages([...prevMessages, { role: 'user', text }]);

    try {
      const res = await fetch('/api/student-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: text,
          category: activeCat,
          history: prevMessages,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось получить ответ от Gemini.');

      setMessages((curr) => [...curr, { role: 'model', text: data.reply }]);
      const nextCount = testedCount + 1;
      setTestedCount(nextCount);
      const completed = ['t1', 't2', 't3', 't4', 't5', 't6'];
      if (nextCount >= 3) completed.push('t7');
      onCompleteTasks(completed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка соединения с сервером.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Interactive Stage: Student Assistant App Prototype */}
      <div className="space-y-4 lg:col-span-8">
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-sky-600" />
              <h3 className="text-sm font-semibold text-slate-900">Приложение «Помощник студента»</h3>
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              Протестировано вопросов: {testedCount} (цель: 3+)
            </span>
          </div>

          <div className="h-[440px] space-y-4 overflow-y-auto p-5">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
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
            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Помощник студента формирует ответ...
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendQuestion();
            }}
            className="flex flex-col gap-2 border-t border-slate-200 p-4 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder="Введите ваш учебный вопрос для Gemini..."
              className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !questionInput.trim()}
              className="flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-sky-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Отправить
            </button>
          </form>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}
      </div>

      {/* Control Deck & Checklist */}
      <div className="space-y-5 lg:col-span-4">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Тестирование на разных вопросах</h3>

          <div>
            <label htmlFor="assistant-cat" className="block text-xs font-medium text-slate-700">
              Предметная область
            </label>
            <select
              id="assistant-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            >
              <option>Общие учебные дисциплины</option>
              <option>Программирование и информатика</option>
              <option>Экономика и финансы</option>
              <option>Подготовка к сессии</option>
              <option>Иностранные языки</option>
            </select>
          </div>

          <div className="space-y-2 pt-1">
            <p className="text-xs font-medium text-slate-500">Готовые вопросы для проверки:</p>
            {SAMPLE_STUDENT_QUESTIONS.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                disabled={loading}
                onClick={() => handleSendQuestion(sample.text, sample.category)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-left text-xs transition-colors hover:border-sky-300 hover:bg-sky-50/50 disabled:opacity-60"
              >
                <span className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <Sparkles className="h-3 w-3 text-sky-600" />
                  {sample.category}
                </span>
                <p className="mt-1 leading-snug text-slate-600">{sample.text}</p>
              </button>
            ))}
          </div>
        </section>

        <LabChecklistCard lab={lab} completedTasks={completedTasks} onToggleTask={onToggleTask} />
      </div>
    </div>
  );
}
